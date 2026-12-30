'use strict';
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const path = require('node:path');
const os = require('node:os');

const cancelPermission = () => ({ outcome: { outcome: 'cancelled' } });
class Acp {
  constructor(cwd, ask, log, turbo=false) {
    this.cwd = cwd;
    this.ask = ask;
    this.log = log;
    this.pending = new Map();
    this.listeners = new Map();
    this.serial = 0;
    const exe = path.join(os.homedir(), '.gemini', 'bin', 'agy.exe');
    this.turbo=turbo===true;
    const args=this.turbo?['acp','--dangerously-skip-permissions']:['acp'];
    this.child = spawn(exe, args, { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    this.child.on('error', e => this.stop(e));
    this.child.stdin.on('error', e => this.stop(e));
    this.child.on('exit', code => this.stop(new Error('Antigravity CLI stopped (' + code + '). Check agy login --status.')));
    createInterface({input:this.child.stdout, crlfDelay:Infinity}).on('line', line => {
      try { this.receive(JSON.parse(line)); } catch (e) { this.stop(e); }
    });
    this.ready = this.call('initialize', {protocolVersion:1, clientCapabilities:{},
      clientInfo:{name:'local-antigravity-chat', version:require('./package.json').version}}).then(r => {
      if (r.protocolVersion !== 1) throw new Error('Unsupported ACP protocol version.');
      log('ACP connected, version ' + r.agentInfo?.version);
      return r.agentCapabilities;
    });
  }
  write(obj) {
    if (!this.closed) this.child.stdin.write(JSON.stringify({jsonrpc:'2.0', ...obj}) + '\n');
  }
  call(method, params, timeout=60000) {
    if (this.closed) return Promise.reject(new Error('Antigravity disconnected.'));
    const id=++this.serial;
    return new Promise((resolve, reject) => {
      const timer=setTimeout(() => this.stop(new Error(method+' timed out.')),timeout);
      this.pending.set(id,{resolve,reject,timer});
      this.write({id,method,params});
    });
  }
  receive({id,method,params,result,error}) {
    if (method) {
      const listener=this.listeners.get(params?.sessionId);
      if (id == null) {
        if (method==='session/update') listener?.update(params.update);
      } else if (method==='session/request_permission') {
        this.permission(id,params,listener).catch(()=>this.write({id,result:cancelPermission()}));
      } else this.write({id,error:{code:-32601,message:'Method not supported'}});
      return;
    }
    const entry=this.pending.get(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    this.pending.delete(id);
    if (error) entry.reject(new Error('ACP '+error.code+' · '+String(error.message).slice(0,600)));
    else entry.resolve(result);
  }
  async permission(id,params,listener) {
    const allow=params.options?.find(o=>o.kind==='allow_once');
    if (allow && listener?.active && await this.ask(params) && listener.active && this.listeners.get(params.sessionId)===listener) {
      return this.write({id,result:{outcome:{outcome:'selected',optionId:allow.optionId}}});
    }
    const deny=params.options?.find(o=>o.kind==='reject_once');
    this.write({id,result:listener?.active && deny ? {outcome:{outcome:'selected',optionId:deny.optionId}} : cancelPermission()});
  }
  async open(sessionId,update) {
    await this.ready;
    const params={cwd:this.cwd,mcpServers:[]};
    if (!sessionId) {
      const fresh=await this.call('session/new',params);
      this.options=fresh.configOptions;
      this.tier=fresh._meta?.antigravity?.tier?.name;
      if (!fresh.sessionId) throw new Error('Antigravity returned no session ID.');
      this.log('New Antigravity session, model: '+(fresh.models?.currentModelId || 'default'));
      return fresh.sessionId;
    }
    this.listeners.set(sessionId,{update,active:false});
    try {
      const restored=await this.call('session/load',{...params,sessionId});
      this.options=restored.configOptions;
      this.tier=restored._meta?.antigravity?.tier?.name;
      return sessionId;
    }
    finally { this.listeners.delete(sessionId); }
  }
  async configure(sessionId,values,token) {
    for (const [configId,value] of Object.entries(values)) {
      if (token.isCancellationRequested) return;
      const opt=this.options?.find(o=>o.id===configId);
      if (opt?.currentValue===value) continue;
      if (!opt?.options?.some(o=>o.value===value))
        throw new Error('Unavailable '+configId+' ('+value+'). Run Antigravity Chat: Refresh Models.');
      const r=await this.call('session/set_config_option',{sessionId,configId,value});
      this.options=r.configOptions;
    }
    for (const [key,value] of Object.entries(values)) {
      if (this.options?.find(o=>o.id===key)?.currentValue!==value)
        throw new Error('Antigravity did not confirm '+key+'. Stopped before sending.');
    }
    this.log('Confirmed by ACP: '+JSON.stringify(values));
  }
  async prompt(sessionId,text,update,token) {
    if (token.isCancellationRequested) return 'cancelled';
    const listener={update,active:true};
    this.listeners.set(sessionId,listener);
    let timer;
    const sub=token.onCancellationRequested(()=>{
      listener.active=false;
      this.write({method:'session/cancel',params:{sessionId}});
      timer=setTimeout(()=>this.stop(new Error('Cancelled.')),8000);
    });
    try {
      const reply=await this.call('session/prompt',{sessionId,prompt:Array.isArray(text)?text:[{type:'text',text}]},3600000);
      return reply.stopReason;
    } finally {
      listener.active=false;
      sub.dispose(); clearTimeout(timer); this.listeners.delete(sessionId);
    }
  }
  stop(error=new Error('Antigravity disconnected.')) {
    if (this.closed) return;
    this.closed=true;
    for (const job of this.pending.values()) { clearTimeout(job.timer);job.reject(error); }
    this.pending.clear();
    this.listeners.clear();
    if (this.child.exitCode===null && this.child.pid) this.child.kill();
  }
}
module.exports={Acp};
