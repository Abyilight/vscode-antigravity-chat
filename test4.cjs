const assert=require('node:assert/strict');
const {test}=require('node:test');
const controls=require('./bridge/controls');
const dashboard=require('./bridge/dashboard');
const icon=id=>({id});
test('compact menu labels never inline long explanations',()=>{
  const [m,p]=controls.groups(icon);
  for(const group of [m,p]){
    assert.equal(group.commands.length,1);
    assert.equal(group.commands[0].command,'localAntigravity.'+group.id+'Details');
    for(const item of group.items){
      assert(item.description.length<=26);
      assert(item.tooltip.length>item.description.length);
      assert(item.name.length+item.description.length<=40);
    }
    assert.deepEqual(controls.detailRows(group).map(x=>x.detail),group.items.map(x=>x.tooltip));
    assert.equal(controls.detailRows(group).filter(x=>x.description?.includes('Current')).length,1);
  }
  assert.equal(m.items[1].id,'plan');
  assert.equal(p.items.at(-1).icon.id,'warning');
});
test('both menu presentations share the current mode and do not unlock Auto',()=>{
  const [m,p]=controls.groups(icon,{workflow:'ask',approval:'auto'},false);
  assert.equal(m.selected.id,'ask');
  assert.equal(p.selected.id,'default');
  assert(controls.detailRows(p).find(i=>i.value==='auto').locked);
  const available=controls.groups(icon,{workflow:'plan',approval:'auto'},true)[1];
  assert.equal(available.selected.id,'auto');
  assert.equal(controls.detailRows(available).find(i=>i.value==='auto').locked,false);
});
test('dashboard opens the native language model manager for this provider',async()=>{
  const cmds=new Map(),calls=[];
  const commands={registerCommand:(id,fn)=>cmds.set(id,fn),executeCommand:(...args)=>calls.push(args)};
  const models=require('./bridge/models.json');
  dashboard.register({commands},{subscriptions:[]},()=>models,new Map(),process.cwd());
  const action=dashboard.extraGroups(icon,models,'Starter')[0].commands.find(a=>a.title==='Manage Models…');
  await cmds.get(action.command)();
  const manifest=require('./bridge/package.json').contributes;
  assert(manifest.commands.some(c=>c.command===action.command));
  assert.deepEqual(calls,[['workbench.action.chat.manage',undefined,manifest.chatSessions[0].type]]);
});
test('the model pool, controller and legacy URIs identify the same Antigravity session',()=>{
  const {sessionType,chatResource}=controls;
  const legacy={scheme:'antigravity-acp',path:'/test',with(change){return {...this,...change}}};
  const current=chatResource(legacy);
  assert.equal(current.scheme,sessionType);
  assert.equal(current.path,legacy.path);
  assert.equal(chatResource({sessionResource:current}),current);
  assert.equal(chatResource({scheme:'file',path:'/test'}),undefined);
  assert.equal(chatResource(undefined),undefined);
  assert.equal(sessionType,'remote-antigravity.acp');
  for(const model of require('./bridge/models.json')){
    const info=controls.modelInfo(model,sessionType);
    assert.equal(info.targetChatSessionType,current.scheme);
  }
  assert.equal(controls.vendor,'local-antigravity-acp');
});
