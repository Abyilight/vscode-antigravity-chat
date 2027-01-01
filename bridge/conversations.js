'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {Acp}=require('./acp');
const controls=require('./controls');
const ROOT='ahp-root://', provider='antigravity';
const now=()=>new Date().toISOString();
const clean=value=>String(value??'').trim().replace(/\s+/g,' ').slice(0,84);
const status={idle:1,active:8,read:32,archived:64};
function configuration(){
  return {schema:{type:'object',properties:{}},values:{}};
}
function chatInfo(s){
  const {resource,title,status,modifiedAt,provider}=s.chat;
  return {resource,title,status,modifiedAt,provider};
}
function summary(s){
  return {resource:s.resource,provider,title:s.chat.title,status:s.chat.status,_meta:{workspaceless:true},
    createdAt:s.createdAt,modifiedAt:s.chat.modifiedAt,chats:[chatInfo(s)],defaultChat:s.chat.resource};
}
function messageBlocks(message){
  const blocks=[];
  for(const a of message.attachments||[]){
    if(a.type==='embeddedResource'&&/^image\/(jpeg|png|webp|gif)$/i.test(a.contentType)&&typeof a.data==='string'){
      blocks.push({type:'image',mimeType:a.contentType,data:a.data});
    }else if(a.type==='embeddedResource'&&a.contentType?.startsWith('text/')&&typeof a.data==='string'){
      blocks.push({type:'text',text:'Attached text:\n'+Buffer.from(a.data,'base64').toString('utf8')});
    }else if(a.type==='simple'&&a.modelRepresentation){
      blocks.push({type:'text',text:String(a.modelRepresentation)});
    }else throw new Error('Attach an image or paste text directly in this Antigravity chat.');
  }
  if(message.text)blocks.push({type:'text',text:message.text});
  if(!blocks.length)throw new Error('Enter a message first.');
  return blocks;
}
function replay(updates){
  const turns=[];
  for(const item of updates){
    const text=item.content?.text;
    if(!text)continue;
    let t=turns.at(-1);
    if(item.sessionUpdate==='user_message_chunk'){
      if(!t||t.responseParts.length){
        t={id:randomUUID(),state:'complete',message:{text:'',origin:{kind:'user'}},responseParts:[]};
        turns.push(t);
      }
      t.message.text+=text;
    }else if(t&&item.sessionUpdate==='agent_message_chunk'){
      if(!t.responseParts.length)t.responseParts.push({id:randomUUID(),kind:'markdown',content:''});
      t.responseParts[0].content+=text;
    }
  }
  return turns;
}
class Conversations{
  constructor(host){
    this.host=host;
    this.sessions=new Map();
    this.chats=new Map();
    for(const rec of host.ctx.globalState.get('agents.sessions.v1',[])){
      if(rec.acpId)this.add(rec);
    }
  }
  add({resource,chat='ahp-chat:/'+randomUUID(),key=randomUUID(),acpId,createdAt=now(),modifiedAt=createdAt,title='Antigravity',flags=status.idle|status.read,model}){
    if(this.sessions.has(resource))return this.sessions.get(resource);
    if(!/^ahp-session:\/[-a-z0-9]{1,120}$/i.test(resource)||!/^ahp-chat:\/[-a-z0-9]{1,120}$/i.test(chat)||!/^[a-f0-9-]{36}$/i.test(key)||this.chats.has(chat))throw new Error('Invalid session identifier');
    const s={resource,key,acpId,createdAt,model,config:configuration(),hydrated:!acpId,
      chat:{resource:chat,provider,title,modifiedAt,status:flags,turns:[]}};
    this.sessions.set(resource,s);this.chats.set(chat,s);
    return s;
  }
  create(p){
    if(p.provider!==provider)throw new Error('Select Antigravity for this environment.');
    if(p.workingDirectories?.length)throw new Error('Choose Chat without a workspace for this local environment.');
    const s=this.add({resource:p.channel});
    this.host.log('Agents draft created');
    return s;
  }
  save(){
    const records=[...this.sessions.values()].filter(s=>s.acpId)
      .sort((a,b)=>b.chat.modifiedAt.localeCompare(a.chat.modifiedAt)).slice(0,100)
      .map(s=>({resource:s.resource,chat:s.chat.resource,createdAt:s.createdAt,modifiedAt:s.chat.modifiedAt,
        key:s.key,acpId:s.acpId,title:s.chat.title,model:s.model,flags:(s.chat.status&96)|status.idle}));
    return this.host.ctx.globalState.update('agents.sessions.v1',records).catch(e=>this.host.log('Session save failed: '+e.name));
  }
  list(){return [...this.sessions.values()].filter(s=>s.acpId||s.chat.turns.length||s.chat.activeTurn).map(summary);}
  async state(channel){
    const s=this.sessions.get(channel);
    if(s)return {...summary(s),lifecycle:'ready',activeClients:[],config:s.config,customizations:[],changesets:[],serverTools:[]};
    const other=this.chats.get(channel);
    if(!other)throw Object.assign(new Error('Unknown subscription'),{code:-32001});
    if(!other.hydrated)await this.connect(other);
    return other.chat;
  }
  close(s){
    clearTimeout(s.idle);
    s.cli?.stop();s.cli=undefined;
  }
  idle(s){
    clearTimeout(s.idle);
    s.idle=setTimeout(()=>{if(!s.cancel)this.close(s);},300000);
    s.idle.unref();
  }
  async connect(s){
    if(s.opening)return s.opening;
    if(s.cli&&!s.cli.closed)return;
    const cwd=path.join(this.host.scratch,s.key);
    fs.mkdirSync(cwd,{recursive:true});
    const cli=s.cli=new Acp(cwd,async params=>{
      const cancel=s.cancel;
      return !!cancel&&await this.host.ask(params)&&s.cancel===cancel;
    },this.host.log);
    const updates=[];
    s.opening=cli.open(s.acpId,u=>{if(!s.hydrated)updates.push(u);}).then(id=>{
      if(!s.hydrated){
        s.chat.turns=replay(updates);
        const last=s.chat.turns.at(-1);
        if(last&&s.model)last.message.model=s.model;
        s.hydrated=true;
      }
      s.acpId=id;this.idle(s);
    }).catch(e=>{this.close(s);throw e;}).finally(()=>{s.opening=undefined;});
    return s.opening;
  }
  remove(resource){
    const s=this.sessions.get(resource);
    if(!s)return;
    s.cancel?.();this.close(s);this.sessions.delete(resource);this.chats.delete(s.chat.resource);
    this.save();this.host.notify('root/sessionRemoved',{channel:ROOT,session:resource});
  }
  publish(s){
    this.host.action(s.resource,{type:'session/chatUpdated',chat:s.chat.resource,changes:chatInfo(s)});
    this.host.notify('root/sessionSummaryChanged',{channel:ROOT,session:s.resource,changes:summary(s)});
  }
  dispatch(channel,a,origin){
    const s=this.chats.get(channel)||this.sessions.get(channel);
    if(!s)throw new Error('Unknown Antigravity chat');
    const ack=()=>this.host.action(channel,a,origin);
    const chat=s.chat;
    switch(a.type){
      case 'chat/turnStarted':
        if(channel!==chat.resource||chat.activeTurn||!a.message||!a.turnId)throw new Error('Invalid or busy chat');
        ack();void this.turn(s,a).catch(e=>this.host.log('Turn handler failed: '+e.name));return;
      case 'chat/turnCancelled':
        if(chat.activeTurn?.id!==a.turnId)throw new Error('Turn already ended');
        s.cancel?.(origin);return;
      case 'session/isReadChanged':case 'chat/isReadChanged':
        chat.status=a.isRead?chat.status|status.read:chat.status&~status.read;break;
      case 'session/isArchivedChanged':case 'chat/isArchivedChanged':
        chat.status=a.isArchived?chat.status|status.archived:chat.status&~status.archived;break;
      case 'session/titleChanged':chat.title=clean(a.title)||chat.title;break;
      case 'session/activeClientSet':case 'session/activeClientRemoved':
      case 'session/configChanged':case 'chat/configChanged':case 'chat/draftChanged':ack();return;
      default:throw new Error('Unsupported action: '+a.type);
    }
    ack();this.publish(s);this.save();
  }
  async turn(s,a){
    const {chat}=s,{turnId,message}=a,start=Date.now();
    const active=chat.activeTurn={id:turnId,startedAt:a.startedAt||now(),message,responseParts:[]};
    const emit=(type,data={},origin)=>this.host.action(chat.resource,{type:'chat/'+type,turnId,...data},origin);
    const token=new this.host.vscode.CancellationTokenSource();
    let cancelledBy;
    s.cancel=origin=>{cancelledBy=origin;token.cancel();};
    chat.status=(chat.status&96)|status.active;chat.modifiedAt=now();
    if(!s.acpId&&!chat.turns.length){
      chat.title=clean(message.text)||'Antigravity';
      this.host.notify('root/sessionAdded',{channel:ROOT,summary:summary(s)});
      this.host.action(s.resource,{type:'session/titleChanged',title:chat.title});
    }
    this.publish(s);
    const text=value=>{
      if(!value||token.token.isCancellationRequested)return;
      const last=active.responseParts.at(-1);
      if(last?.kind==='markdown'){
        last.content+=value;emit('delta',{partId:last.id,content:value});
      }else{
        const part={id:randomUUID(),kind:'markdown',content:value};
        active.responseParts.push(part);emit('responsePart',{part});
      }
    };
    let error;
    try{
      const model=message.model??s.model??{id:this.host.catalog[0]?.id};
      if(controls.isPlanPreview(model.id)){
        this.host.log('Paid plan preview blocked locally');
        text('**Paid plan preview.** No prompt was sent. Select an available model or [view Google AI plans]('+controls.planUrl+').');
        return;
      }
      const selected=controls.settings(this.host.catalog,{model,modelConfiguration:model.config},controls.defaults);
      if(selected.thought_level&&!this.host.catalog.find(m=>m.id===model.id)?.levels.some(l=>l.value===selected.thought_level))
        throw new Error('Select an available thinking level.');
      const blocks=messageBlocks(message);
      this.host.log('Agents selected: '+JSON.stringify(selected));
      await this.connect(s);
      s.model={id:selected.model,...(selected.thought_level?{config:{reasoningEffort:selected.thought_level}}:{})};
      await this.save();
      const cli=s.cli;
      if(token.token.isCancellationRequested)return;
      await cli.configure(s.acpId,selected,token.token);
      if(token.token.isCancellationRequested)return;
      const reason=await cli.prompt(s.acpId,blocks,u=>{
        if(token.token.isCancellationRequested)return;
        if(u.sessionUpdate==='agent_message_chunk'&&u.content?.type==='text')text(u.content.text);
        if(u.sessionUpdate==='usage_update'&&Number.isSafeInteger(u.used)&&u.used>0){
          active.usage={inputTokens:u.used,model:selected.model};
          emit('usage',{usage:active.usage});
        }
      },token.token);
      this.host.log('Agents turn finished: '+reason);
      if(!active.responseParts.length||reason!=='end_turn')text('\n\nAntigravity · '+reason);
    }catch(e){
      if(!token.token.isCancellationRequested){
        error={kind:'error',error:{errorType:'antigravity',message:String(e.message).slice(0,400)}};
        active.responseParts.push(error);
        this.host.log('Agents request stopped: '+e.name);
      }
      this.close(s);
    }finally{
      const cancelled=token.token.isCancellationRequested,duration=Date.now()-start;
      delete chat.activeTurn;delete s.cancel;token.dispose();
      chat.turns.push({...active,duration,state:cancelled?'cancelled':error?'error':'complete'});
      chat.status=(chat.status&96)|status.idle;chat.modifiedAt=now();
      emit(cancelled?'turnCancelled':error?'error':'turnComplete',{duration,...(error?{part:error}:{})},cancelledBy);
      if(this.sessions.has(s.resource)){this.publish(s);this.idle(s);await this.save();}
    }
  }
  dispose(){
    for(const s of this.sessions.values()){s.cancel?.();this.close(s);}
    this.sessions.clear();this.chats.clear();
  }
}
module.exports={Conversations,configuration,summary,chatInfo,messageBlocks,replay};
