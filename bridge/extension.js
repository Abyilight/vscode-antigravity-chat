'use strict';
const vscode = require('vscode');
const {Acp} = require('./acp');
const {randomUUID} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const controls=require('./controls');
const {sessionType:TYPE,chatResource}=controls;
const label = text => (text || '').trim().replace(/\s+/g,' ').slice(0,65) || 'Antigravity';
const md = text => new vscode.MarkdownString(text);
const requestTurn = text => new vscode.ChatRequestTurn(text,undefined,[],TYPE,[]);
const responseTurn = text => new vscode.ChatResponseTurn([new vscode.ChatResponseMarkdownPart(md(text))],{},TYPE);

async function ask({toolCall:tool}) {
  const detail = [tool?.title,tool?.kind,tool?.locations?.map(l=>l.path).join('\n'),
    tool?.rawInput && JSON.stringify(tool.rawInput,null,2),
    tool?.content && JSON.stringify(tool.content,null,2)].filter(Boolean).join('\n');
  if (!detail || detail.length>6000) return false;
  return await vscode.window.showWarningMessage('Antigravity · Allow this action once?',
    {modal:true,detail},'Allow once')==='Allow once';
}

async function activate(ctx) {
  const output=vscode.window.createOutputChannel('Antigravity · Chat bridge',{log:true});
  ctx.subscriptions.push(output);
  const log=text=>output.info(text);
  const commands=await vscode.commands.getCommands(true);
  // The editor also has a harness picker. These commands are specific to
  // the standalone Agents window in VS Code 1.151.
  const agents=['sessions.copyAgentHostSessionLink','sessions.showSessionsPicker','sessions.openInVSCode']
    .some(id=>commands.includes(id));
  log('Window: '+(agents?'Agents':'editor')+'; trusted='+vscode.workspace.isTrusted+'; host API='+typeof vscode.chat.registerRemoteAgentHost);
  if(agents){
    await require('./agents').register(vscode,ctx,log,ask);
    return;
  }
  const {chat,workspace,Uri,ChatSessionStatus:Status}=vscode;
  const icon=id=>new vscode.ThemeIcon(id);
  const dashboard=require('./dashboard');
  const drafts=new Map();
  const controller=chat.createChatSessionItemController(TYPE,async()=>{});
  ctx.subscriptions.push(controller);
  const sessions=new Map();
  const scratch=path.join(ctx.globalStorageUri.fsPath,'empty-workspace');
  const catalog=controls.registerModels(vscode,ctx,TYPE,scratch,log);
  dashboard.register(vscode,ctx,catalog,sessions,scratch);
  const groups=(values)=>[...controls.groups(icon,values,catalog.auto()),...dashboard.extraGroups(icon,catalog(),catalog.tier())];
  // VS Code seeds a new Agent Host draft from the item controller, before
  // asking the content provider for an actual conversation.
  controller.getChatSessionInputState=(resource,{previousInputState}={})=>{
    if(workspace.isTrusted&&!vscode.env.remoteName)catalog.check();
    const key=chatResource(resource)?.toString();
    // When committing a draft, VS Code passes the selected options in a
    // temporary state. Reuse it instead of creating an unbound controller state.
    if(!key&&previousInputState?.groups?.length)return previousInputState;
    const values=sessions.get(key)?.options||drafts.get(key)||controls.selection(previousInputState);
    return controller.createChatSessionInputState(groups(values));
  };
  function directory() {
    if (!workspace.isTrusted || vscode.env.remoteName) throw new Error('Open a trusted local workspace to use Antigravity.');
    const folders=workspace.workspaceFolders || [];
    if (!folders.length) {fs.mkdirSync(scratch,{recursive:true});return scratch;}
    if (folders[0].uri.scheme!=='file') throw new Error('Antigravity requires a local folder.');
    return folders[0].uri.fsPath;
  }
  const save=()=>ctx.workspaceState.update('sessions',Array.from(sessions.values()).filter(s=>s.id)
    .sort((a,b)=>b.time-a.time).slice(0,60).map(s=>({id:s.id,key:s.key,workflow:s.options.workflow,title:s.item.label,created:s.created,time:s.time,archived:s.item.archived})));
  function make({key=randomUUID(),title,id,created=Date.now(),time=created,archived=false,workflow,options}) {
    const uri=Uri.from({scheme:TYPE,path:'/'+key});
    const item=controller.createChatSessionItem(uri,title);
    item.iconPath=new vscode.ThemeIcon('rocket');
    item.status=Status.Completed;
    item.archived=archived;
    item.timing={created,lastRequestStarted:time,lastRequestEnded:time};
    const opts={...controls.defaults,...(workflow?{workflow}:{}),...options};
    sessions.set(uri.toString(),{key,id,item,created,time,history:[],options:opts});
    return item;
  }
  for (const rec of ctx.workspaceState.get('sessions',[])) controller.items.add(make(rec));
  controller.newChatSessionItemHandler=({request,inputState})=>{
    log('Creating chat item');
    const options=controls.selection(inputState);
    log('New chat settings: '+JSON.stringify(options));
    return make({title:label(request.prompt),options});
  };
  ctx.subscriptions.push(controller.onDidChangeChatSessionItemState(()=>void save()));
  function close(s) {
    clearTimeout(s.idle);
    s.server?.stop();s.server=undefined;
  }
  function idle(s) {
    clearTimeout(s.idle);
    s.idle=setTimeout(()=>{if (!s.busy) close(s);},300000);
  }
  ctx.subscriptions.push({dispose(){for(const s of sessions.values())close(s);}});
  async function connect(s,turbo=false) {
    const cwd=directory();
    if (s.opening) await s.opening;
    if (s.server && !s.server.closed && s.server.cwd===cwd && s.server.turbo===turbo) return;
    close(s);
    const server=s.server=new Acp(cwd,params=>s.askOnly?false:ask(params),log,turbo);
    const turns=[];
    s.opening=server.open(s.id,u=>{
      if (u?.content?.type!=='text') return;
      const who=u.sessionUpdate;
      if (who!=='user_message_chunk' && who!=='agent_message_chunk') return;
      if (turns.at(-1)?.who===who) turns.at(-1).text+=u.content.text;
      else turns.push({who,text:u.content.text});
    }).then(id=>{
      s.id=id;
      if (turns.length) s.history=turns.map(t=>t.who==='user_message_chunk'?requestTurn(t.text):responseTurn(t.text));
      idle(s);
    }).catch(e=>{close(s);throw e;}).finally(()=>{s.opening=undefined;});
    return s.opening;
  }
  ctx.subscriptions.push(chat.registerChatAttachContextProvider('sessions',{
    provideAttachChatContext(){
      if(!workspace.isTrusted||vscode.env.remoteName)return [];
      return [...sessions.values()].filter(s=>s.id&&!s.busy&&!s.item.archived).sort((a,b)=>b.time-a.time)
        .map(s=>({label:s.item.label+' · '+new Date(s.time).toLocaleString(),iconPath:icon('rocket'),sessionKey:s.item.resource.toString()}));
    },
    async resolveAttachChatContext(item,token){
      const s=sessions.get(item.sessionKey);
      if(token.isCancellationRequested||!s||!s.id||s.busy||!workspace.isTrusted||vscode.env.remoteName)throw new vscode.CancellationError();
      const allow=await vscode.window.showWarningMessage('Attach this Antigravity conversation as text?',{
        modal:true,detail:item.label+'\n\nThe selected chat provider will receive the conversation text, including any sensitive details, when you send the message.'},'Attach text');
      if(allow!=='Attach text'||token.isCancellationRequested||s.busy)throw new vscode.CancellationError();
      if(!s.history.length)await connect(s);
      if(token.isCancellationRequested||s.busy)throw new vscode.CancellationError();
      const value=controls.transcript(s.history);
      return {...item,value};
    }
  }));
  async function run(resource,req,stream,token,inputState) {
    // A third-party row in VS Code's picker can be selected. Stop here,
    // before changing session history, reading attachments or connecting.
    if(controls.isPlanPreview(req.model?.id)){
      log('Paid plan preview: blocked locally before dispatch');
      controls.showPlanPreview(stream);
      return {};
    }
    const s=sessions.get(chatResource(resource)?.toString());
    if(!s){stream.markdown('Please start a new Antigravity session in the Chat picker.');return {};}
    if(s.busy){stream.markdown('Antigravity is still processing the previous request.');return {};}
    s.busy=true;
    let reply='',usage;
    const begin=Date.now();
    s.item.status=Status.InProgress;
    s.item.timing={created:s.created,lastRequestStarted:begin};
    log('Starting turn');
    try {
      const opts={...s.options,...controls.selection(inputState)};
      if(req.modeInstructions2?.isBuiltin&&req.modeInstructions2.name?.toLowerCase()==='ask')opts.workflow='ask';
      const selected=controls.settings(catalog(),req,opts);
      log('Requested: '+JSON.stringify(selected)+' · '+(req.modeInstructions2?.isBuiltin===false?'custom agent':'standard agent'));
      const turbo=opts.approval==='turbo' && !['ask','plan'].includes(opts.workflow);
      s.askOnly=opts.workflow==='ask';
      if(turbo) {
        const allow=await vscode.window.showWarningMessage('Run this request in Antigravity Turbo?',
          {modal:true,detail:'Antigravity can run commands, edit files outside this workspace and access the network without further review. This applies to this one request only.'},'Use Turbo once');
        if(allow!=='Use Turbo once'||token.isCancellationRequested){
          stream.markdown('Cancelled. Choose Request Review to review tool requests.');return {};
        }
      }
      if (selected.mode==='accept-edits' && !s.editsConfirmed) {
        const allow=await vscode.window.showWarningMessage('Let Antigravity automatically accept workspace edits in this chat?',
          {modal:true,detail:'Applies to Interactive and Autopilot. Change back to Request Review to stop.'},'Allow for this chat');
        if (allow!=='Allow for this chat') {stream.markdown('Cancelled. Choose Request Review to ask before edits.');return {};}
        s.editsConfirmed=true;
      } else if (selected.mode!=='accept-edits') s.editsConfirmed=false;
      const parts=await controls.promptParts(req,directory(),opts.workflow);
      if(token.isCancellationRequested)return {};
      if((s.askOnly||opts.workflow==='plan') && opts.approval!=='default') stream.progress('Using '+opts.workflow+' without automatic approvals.');
      if (!s.server || s.server.closed) stream.progress('Connecting to Antigravity…');
      await connect(s,turbo);
      clearTimeout(s.idle);
      if (token.isCancellationRequested) return {};
      await save();
      await s.server.configure(s.id,selected,token);
      const reason=await s.server.prompt(s.id,parts,u=>{
        if (!u || token.isCancellationRequested) return;
        if (u.sessionUpdate==='agent_message_chunk' && u.content?.type==='text') {
          reply+=u.content.text;stream.markdown(md(u.content.text));
        } else if (u.sessionUpdate==='usage_update' && Number.isSafeInteger(u.size) && u.size>0 && Number.isSafeInteger(u.used) && u.used>=0) {
          usage=s.usage={used:u.used,size:u.size,name:req.model.name||selected.model};
          catalog.measure(selected.model,u.size);
          log('Context used: '+u.used+' / '+u.size);
        } else if (u.sessionUpdate==='tool_call') stream.progress('Antigravity · '+label(u.title));
      },token);
      if(!token.isCancellationRequested)controls.acknowledgeUsage(stream,usage,log);
      log('Turn finished: '+reason+' ('+reply.length+' chars)');
      if(!token.isCancellationRequested && (!reply || reason!=='end_turn')) {
        const note='\n\nAntigravity · '+reason;
        reply+=note;stream.markdown(md(note));
      }
      s.history.push(requestTurn(req.prompt),responseTurn(reply || '(Cancelled)'));
    } catch (e) {
      close(s);
      if (!token.isCancellationRequested) {
        s.item.status=Status.Failed;
        output.error('Turn failed: '+(e.code||e.name));
        stream.markdown(new vscode.MarkdownString().appendText('Antigravity · '+e.message));
      }
    } finally {
      if(s.server?.turbo)close(s);
      s.askOnly=false;
      s.busy=false;
      s.time=Date.now();
      if (s.item.status===Status.InProgress) s.item.status=Status.Completed;
      s.item.timing={created:s.created,lastRequestStarted:begin,lastRequestEnded:s.time};
      idle(s);await save();
    }
    return {};
  }
  const agent=chat.createChatParticipant(TYPE,(req,context,stream,token)=>
    run(context.chatSessionContext?.chatSessionItem?.resource,req,stream,token,context.chatSessionContext?.inputState));
  agent.iconPath=new vscode.ThemeIcon('rocket');
  ctx.subscriptions.push(agent);
  const optionChanges=new vscode.EventEmitter();
  ctx.subscriptions.push(optionChanges);
  for (const optionId of Object.keys(controls.defaults)) {
    ctx.subscriptions.push(vscode.commands.registerCommand('localAntigravity.'+optionId+'Details',async arg=>{
      const resource=chatResource(arg);
      if(!resource)return;
      const key=resource.toString(),current=()=>sessions.get(key)?.options||drafts.get(key)||controls.defaults;
      const group=controls.groups(icon,current(),catalog.auto()).find(g=>g.id===optionId);
      const rows=controls.detailRows(group);
      if(optionId==='approval')rows.push({label:'',kind:vscode.QuickPickItemKind.Separator},
        {label:'$(link-external) Antigravity permissions guide',docs:true});
      const choice=await vscode.window.showQuickPick(rows,{
        title:'Antigravity · '+group.name,matchOnDetail:true,
        placeHolder:optionId==='approval'?'Choose permissions for this chat':'Choose how to work with Antigravity'
      });
      if(!choice)return;
      if(choice.docs)return vscode.env.openExternal(Uri.parse('https://antigravity.google/docs/permissions/'));
      if(choice.locked){vscode.window.showInformationMessage(choice.detail);return;}
      if(choice.value===current()[optionId]||!groups().find(g=>g.id===optionId)?.items.some(i=>i.id===choice.value&&!i.locked))return;
      const updates=[{optionId,value:choice.value}];
      provider.provideHandleOptionsChange(resource,updates);
      optionChanges.fire({resource,updates});
    }));
  }
  const provider={
    onDidChangeChatSessionOptions:optionChanges.event,
    onDidChangeChatSessionProviderOptions:catalog.onChange,
    provideChatSessionProviderOptions(){return {optionGroups:groups()};},
    provideHandleOptionsChange(resource,changes){
      const key=chatResource(resource)?.toString();
      if(!key)return;
      const s=sessions.get(key);
      const opts=s?.options||drafts.get(key)||{...controls.defaults};
      for (const {optionId,value} of changes) {
        if(optionId==='overview' && value?.startsWith('avail-')) {
          optionChanges.fire({resource,updates:[{optionId,value:'overview'}]});
          void vscode.commands.executeCommand('localAntigravity.selectModel',value.slice(6));
        }
        if(!Object.hasOwn(controls.defaults,optionId))continue;
        if(groups().find(g=>g.id===optionId)?.items.some(i=>!i.locked&&i.id===value)) opts[optionId]=value;
      }
      if(!s) drafts.set(key,opts);
      if(s && opts.approval!=='accept-edits')s.editsConfirmed=false;
      log('Chat options: '+JSON.stringify(opts));
    },
    async provideChatSessionContent(resource,token,context) {
      if(workspace.isTrusted&&!vscode.env.remoteName)catalog.check();
      const key=chatResource(resource)?.toString();
      const s=sessions.get(key);
      log('Opening '+(s?'saved':'untitled')+' chat');
      if (s?.id && !s.history.length && !s.busy) await connect(s);
      const options=s?.options||drafts.get(key)||{...controls.defaults,...controls.selection(context?.inputState)};
      return {options:{...options,overview:'overview',remote:'remote'},title:s?.item.label,history:s?.history.slice()||[],
        requestHandler:(req,context,stream,token)=>run(resource,req,stream,token)};
    }
  };
  ctx.subscriptions.push(chat.registerChatSessionContentProvider(TYPE,provider,agent,{supportsInterruptions:true}));
  log('Antigravity provider ready');
}
module.exports={activate};
