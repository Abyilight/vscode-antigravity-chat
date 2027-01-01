'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {LocalHost}=require('./bridge/host');
const {listen}=require('./bridge/agents');
const {replay,messageBlocks}=require('./bridge/conversations');
const {WebSocket}=require('./bridge/vendor/ws');
const root='ahp-root://',session='ahp-session:/1234abcd',provider='antigravity';
const start={id:1,method:'initialize',params:{channel:root,protocolVersions:['1.0.0','0.10.0'],clientId:'test'}};
function makeHost(){
  const storage=new Map(),out=[];
  const ctx={globalState:{get:(k,d)=>storage.get(k)??d,update:async(k,v)=>storage.set(k,v)}};
  const vscode={CancellationTokenSource:class{
    token={isCancellationRequested:false};cancel(){this.token.isCancellationRequested=true;} dispose(){}
  }};
  const host=new LocalHost({log:()=>{},ctx,vscode,ask:async()=>false});
  const client=host.connect(p=>out.push(structuredClone(p)));
  return {storage,out,host,client};
}
test('Agents activation retains editor session and integration is declared',()=>{
  const manifest=require('./bridge/package.json');
  assert.equal(manifest.capabilities.agentsWindow.supported,true);
  assert.ok(manifest.enabledApiProposals.includes('remoteAgentHost'));
  assert.equal(manifest.contributes.chatSessions[0].type,'remote-antigravity.acp');
});
test('Agents negotiates 1.0 and publishes a separate local provider with four plan rows',async()=>{
  const {client,out,host}=makeHost();
  await client.receive(start);
  const init=out[0].result;
  assert.equal(init.protocolVersion,'1.0.0');
  const [agent]=init.snapshots[0].state.agents;
  assert.equal(agent.provider,provider);
  assert.equal(agent.models.length,6);
  assert.equal(agent.models.filter(m=>m._meta?.warningText).length,4);
  assert.deepEqual(agent.models[1].configSchema.properties.reasoningEffort.enumLabels,['Low','Medium','High','Extra']);
  host.update([...host.catalog,{id:'gemini-carbon',name:'Gemini Carbon',levels:[]}]);
  assert.equal(out.at(-1).params.action.agents[0].models.filter(m=>m._meta?.warningText).length,3);
  host.dispose();
});
test('a draft is workspaceless and never silently operates on an editor project',async()=>{
  const {client,out,host}=makeHost();await client.receive(start);
  await client.receive({id:2,method:'createSession',params:{channel:session,provider,workingDirectories:['file:///D:/testProject']}});
  assert.match(out.at(-1).error.message,/workspace/);
  await client.receive({id:3,method:'createSession',params:{channel:session,provider}});
  await client.receive({id:4,method:'subscribe',params:{channel:session}});
  const state=out.at(-1).result.snapshot.state;
  assert.equal(state._meta.workspaceless,true);
  assert.equal(state.defaultChat,state.chats[0].resource);
  assert.deepEqual(host.conversations.list(),[]);
  await client.receive({id:5,method:'resourceRead',params:{channel:root,uri:'file:///D:/example'}});
  assert.equal(out.at(-1).error.code,-32601);
  await client.receive({id:6,method:'disposeSession',params:{channel:session}});
  assert.equal(host.conversations.sessions.size,0);
  host.dispose();
});
test('paid preview never opens ACP, does not persist the prompt and sends a local result',async()=>{
  const {client,out,host,storage}=makeHost();await client.receive(start);
  const item=host.conversations.create({channel:session,provider});
  const channel=item.chat.resource;
  await client.receive({id:2,method:'subscribe',params:{channel}});
  let connected=false;
  host.conversations.connect=async()=>{connected=true;throw Error('unexpected ACP');};
  const a={type:'chat/turnStarted',turnId:'t1',message:{text:'test',model:{id:'antigravity-plan-gemini-neon'}}};
  await client.receive({method:'dispatchAction',params:{channel,action:a,clientSeq:9}});
  const actions=out.filter(p=>p.method==='action'&&p.params.channel===channel);
  assert.deepEqual(actions.map(p=>p.params.action.type),['chat/turnStarted','chat/responsePart','chat/turnComplete']);
  assert.deepEqual(actions[0].params.origin,{clientId:'test',clientSeq:9});
  assert.match(actions[1].params.action.part.content,/No prompt was sent/);
  assert.equal(connected,false);assert.deepEqual(storage.get('agents.sessions.v1'),[]);
  host.dispose();
});
test('real selections stream, persist only metadata, recover through a subscription and stop on cancellation',async()=>{
  const {host,out,client,storage}=makeHost();await client.receive(start);
  const s=host.conversations.create({channel:session,provider});
  const channel=s.chat.resource;
  await client.receive({id:2,method:'subscribe',params:{channel}});
  let selected;
  const fake={configure:async(_id,value)=>{selected=value;},prompt:async(id,blocks,send)=>{
    for(const text of ['4','7'])send({sessionUpdate:'agent_message_chunk',content:{type:'text',text}});
    return 'end_turn';
  },stop(){}};
  host.conversations.connect=async s=>{s.acpId='test-acp';s.cli=fake;};
  const a={type:'chat/turnStarted',turnId:'t1',message:{text:'calculate',model:{id:'gemini-4-hydrogen',config:{reasoningEffort:'medium'}}}};
  await host.conversations.turn(s,a);
  assert.deepEqual(selected,{model:'gemini-4-hydrogen',thought_level:'medium',mode:'default'});
  assert.equal(s.chat.turns[0].responseParts[0].content,'47');
  assert.equal(storage.get('agents.sessions.v1')[0].acpId,'test-acp');
  assert.ok(!Object.hasOwn(storage.get('agents.sessions.v1')[0],'turns'));
  await client.receive({id:3,method:'reconnect',params:{clientId:'test',subscriptions:[channel]}});
  assert.equal(out.at(-1).result.snapshots[1].state.turns.length,1);
  let finish;
  fake.prompt=async()=>new Promise(resolve=>{finish=resolve;});
  const pending=host.conversations.turn(s,{...a,turnId:'t2'});
  await new Promise(resolve=>setImmediate(resolve));
  client.close();finish('cancelled');await pending;
  assert.equal(s.chat.turns[1].state,'cancelled');
  host.dispose();
});
test('restored ACP history joins streamed chunks and rejects unsupported attachments',()=>{
  const update=(sessionUpdate,text)=>({sessionUpdate,content:{type:'text',text}});
  const turns=replay([update('user_message_chunk','Q1'),update('agent_message_chunk','4'),update('agent_message_chunk','7'),
    update('user_message_chunk','Q2'),update('agent_message_chunk','52')]);
  assert.deepEqual(turns.map(t=>t.responseParts[0].content),['47','52']);
  assert.throws(()=>messageBlocks({text:'go',attachments:[{type:'resource',uri:'file:///C:/outside'}]}),/paste text/);
});
test('localhost endpoint accepts only its own temporary connection token',async t=>{
  const {host}=makeHost();
  const server=await listen(host,0,()=>{});t.after(()=>server.dispose());
  assert.match(server.descriptor.address,/^127\.0\.0\.1:\d+$/);
  const url='ws://'+server.descriptor.address;
  const missing=new WebSocket(url);await once(missing,'error');
  const ws=new WebSocket(url+'?tkn='+server.descriptor.connectionToken);
  await once(ws,'open');
  const reply=once(ws,'message');ws.send(JSON.stringify(start));
  const [data]=await reply;assert.equal(JSON.parse(data).result.protocolVersion,'1.0.0');
  ws.close();await once(ws,'close');
});
