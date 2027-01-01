'use strict';
const http=require('node:http');
const {randomBytes,timingSafeEqual}=require('node:crypto');
const path=require('node:path');
const {WebSocketServer}=require('./vendor/ws');
const {LocalHost}=require('./host');
const {discover}=require('./controls');
const loopback='127.0.0.1';

async function listen(host,preferred,log){
  const secret=randomBytes(32).toString('hex');
  const server=http.createServer((_req,res)=>{res.writeHead(404);res.end();});
  const wss=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:16*1024*1024});
  const start=port=>new Promise((resolve,reject)=>{
    const failed=e=>reject(e);
    server.once('error',failed);
    server.listen({host:loopback,port,exclusive:true},()=>{server.off('error',failed);resolve();});
  });
  try{await start(preferred||0);}catch(e){
    if(e.code!=='EADDRINUSE'||!preferred)throw e;
    await start(0);
  }
  const {port}=server.address(), address=loopback+':'+port;
  server.on('error',e=>log('Agents listener: '+e.code));
  server.on('upgrade',(req,socket,head)=>{
    socket.on('error',()=>{});
    let token;
    try{token=new URL(req.url,'http://'+address).searchParams.get('tkn');}catch{}
    if(req.socket.remoteAddress!==loopback||req.headers.host!==address||
       !token||Buffer.byteLength(token)!==secret.length||!timingSafeEqual(Buffer.from(secret),Buffer.from(token))){
      log('Rejected unauthenticated Agents connection');
      socket.destroy();return;
    }
    wss.handleUpgrade(req,socket,head,ws=>{
      ws.on('error',e=>log('Agents connection: '+(e.code||e.name)));
      const client=host.connect(packet=>{if(ws.readyState===1)ws.send(JSON.stringify(packet));});
      ws.on('message',(buf,binary)=>{
        if(binary)return ws.close(1003);
        try{client.receive(JSON.parse(buf.toString())).catch(()=>ws.close(1011));}catch{ws.close(1007);}
      });
      ws.once('close',()=>client.close());
    });
  });
  return {port,descriptor:{address,name:'Antigravity (Local)',connectionToken:secret},dispose(){
    for(const ws of wss.clients)ws.terminate();
    wss.close();server.close();server.closeAllConnections();host.dispose();
  }};
}
async function register(vscode,ctx,log,ask){
  if(vscode.env.remoteName||!vscode.workspace.isTrusted)return;
  const scratch=path.join(ctx.globalStorageUri.fsPath,'agents-empty');
  const host=new LocalHost({scratch,log,ask,ctx,vscode});
  ctx.subscriptions.push(vscode.commands.registerCommand('localAntigravity.plans',()=>vscode.env.openExternal(vscode.Uri.parse(require('./controls').planUrl))));
  ctx.subscriptions.push(vscode.commands.registerCommand('localAntigravity.manageModels',()=>vscode.commands.executeCommand('workbench.action.chat.manage')));
  const listener=await listen(host,ctx.globalState.get('agents.port'),log);
  ctx.subscriptions.push(listener);
  await ctx.globalState.update('agents.port',listener.port);
  try{ctx.subscriptions.push(vscode.chat.registerRemoteAgentHost(listener.descriptor));}
  catch(e){listener.dispose();throw e;}
  log('Registered Antigravity (Local) in Agents');
  const refresh=async()=>{
    const result=await discover(scratch,host.catalog,log);
    host.update(result.models);
  };
  ctx.subscriptions.push(vscode.commands.registerCommand('localAntigravity.refreshModels',async()=>{
    try{await refresh();vscode.window.showInformationMessage('Antigravity · '+host.catalog.map(m=>m.name).join(', '));}
    catch(e){vscode.window.showErrorMessage('Antigravity · '+e.message);}
  }));
  refresh().catch(e=>log('Model refresh: '+e.message));
}
module.exports={register,listen};
