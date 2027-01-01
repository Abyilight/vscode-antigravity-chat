'use strict';
const controls=require('./controls');
const {Conversations,configuration}=require('./conversations');
const ROOT='ahp-root://',PROVIDER='antigravity';
function agents(catalog) {
  const models=controls.pickerModels(catalog,controls.sessionType,id=>({id})).map(info=>{
    const properties={};
    for(const [key,item] of Object.entries(info.configurationSchema?.properties||{})){
      const {enumItemLabels,...rest}=item;
      properties[key]={...rest,enumLabels:enumItemLabels};
    }
    return {id:info.id,name:info.name,provider:PROVIDER,
      maxContextWindow:info.maxContextWindowTokens,maxPromptTokens:info.maxInputTokens||undefined,
      supportsVision:info.capabilities.imageInput,configSchema:{type:'object',properties},
      ...(info.warningText?{_meta:{rowWarning:info.tooltip,warningText:info.warningText}}:{})};
  });
  return [{provider:PROVIDER,displayName:'Antigravity',description:'Google Antigravity CLI · Local ACP',models,protectedResources:[]}];
}
class LocalHost{
  constructor({scratch,log,ask,ctx,vscode}){
    Object.assign(this,{scratch,log,ask,ctx,vscode});
    this.clients=new Set();this.seq=0;
    this.catalog=ctx.globalState.get('catalog.v3')?.models||require('./models.json');
    this.conversations=new Conversations(this);
  }
  update(catalog){
    this.catalog=catalog;
    this.log('Agents models available: '+catalog.map(m=>m.id).join(', '));
    this.action(ROOT,{type:'root/agentsChanged',agents:agents(catalog)});
  }
  connect(send){
    const c={send,subs:new Set(),receive:message=>this.handle(c,message),
      close:()=>{this.clients.delete(c);if(!this.clients.size)this.cancelOnDisconnect();}};
    this.clients.add(c);return c;
  }
  cancelOnDisconnect(){
    for(const s of this.conversations.sessions.values())s.cancel?.();
  }
  notify(method,params){
    for(const c of this.clients)if(c.subs.has(params.channel))c.send({jsonrpc:'2.0',method,params});
  }
  action(channel,action,origin,rejectionReason){
    this.notify('action',{channel,action,origin,serverSeq:++this.seq,rejectionReason});
  }
  async snapshot(resource){
    if(resource===ROOT)return {resource,state:{agents:agents(this.catalog),activeSessions:0,terminals:[]},fromSeq:this.seq};
    const state=await this.conversations.state(resource);
    return {resource,state,fromSeq:this.seq};
  }
  async handle(c,message){
    if(!message||typeof message!=='object')return;
    const {id,method}=message,p=message.params??{};
    if(typeof method!=='string')return;
    const channel=p.channel;
    const respond=result=>{if(id!==undefined)c.send({jsonrpc:'2.0',id,result});};
    try{
      if(method==='initialize')this.log('Agents client connected');
      if(!c.id&&!['initialize','reconnect'].includes(method))throw new Error('Initialize before use');
      switch(method){
        case 'initialize':{
          const protocolVersion=['1.1.0','1.0.0'].find(v=>p.protocolVersions?.includes(v));
          if(!p.clientId||!protocolVersion)throw new Error('Expected AHP 1.0 or 1.1');
          this.log('Negotiated AHP '+protocolVersion);
          c.id=p.clientId;c.subs.add(ROOT);
          return respond({protocolVersion,serverSeq:this.seq,serverInfo:{name:'Antigravity Local',version:require('./package.json').version},
            snapshots:[await this.snapshot(ROOT)],environment:{pathStyle:'windows'}});
        }
        case 'reconnect':{
          c.id=p.clientId;c.subs.add(ROOT);
          const snapshots=[];
          for(const key of new Set([ROOT,...p.subscriptions||[]])){
            try{snapshots.push(await this.snapshot(key));c.subs.add(key);}catch{}
          }
          return respond({type:'snapshot',snapshots});
        }
        case 'subscribe':{const snapshot=await this.snapshot(channel);c.subs.add(channel);return respond({snapshot});}
        case 'unsubscribe':c.subs.delete(channel);return respond({});
        case 'setClientManagedSettingsPermissions':case 'ping':return respond({});
        case 'listSessions':return respond({items:this.conversations.list()});
        case 'sessionConfigCompletions':case 'completions':return respond({items:[]});
        case 'resolveSessionConfig':return respond(configuration());
        case 'createSession':this.conversations.create(p);return respond({});
        case 'disposeSession':this.conversations.remove(channel);return respond({});
        case 'dispatchAction':{
          const origin={clientId:c.id,clientSeq:p.clientSeq};
          if(channel===ROOT||typeof p.action?.type!=='string')return;
          if(!c.subs.has(channel))throw new Error('Subscribe before sending actions');
          try{this.conversations.dispatch(channel,p.action,origin);}
          catch(e){this.log('Rejected '+p.action.type+': '+e.message);this.action(channel,p.action,origin,e.message);}
          return;
        }
        default:throw Object.assign(new Error('Unsupported command: '+method),{code:-32601});
      }
    }catch(e){
      this.log('AHP request failed: '+method+' '+e.message);
      if(id!==undefined)c.send({jsonrpc:'2.0',id,error:{code:Number.isInteger(e.code)?e.code:-32602,message:e.message}});
    }
  }
  dispose(){this.clients.clear();this.conversations.dispose();}
}
module.exports={LocalHost,agents};
