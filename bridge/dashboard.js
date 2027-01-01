'use strict';
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const {vendor,sessionType,chatResource}=require('./controls');
const cli=path.join(os.homedir(),'.gemini','bin','agy.exe');
// These entries are informational. They came from the desktop plan screen,
// not from ACP and are never advertised as invokable models.
const desktopPaid=['Gemini Carbon','Gemini Neon','Claude Opus 5.5','Claude Sonnet 5.5'];
function inactive(models) {
  return desktopPaid.filter(name=>!models.some(m=>m.name.toLowerCase().startsWith(name.toLowerCase())));
}
function quotaRows(result) {
  return (result.command?.data?.groups||[]).flatMap(g=>(g.buckets||[]).map(b=>{
    const percentage=Number.isFinite(b.remaining_fraction)?(b.remaining_fraction*100).toFixed(1)+'%':'—';
    const when=Date.parse(b.reset_time);
    return {label:'$(graph) '+g.name+' · '+percentage,description:b.name,
      detail:[Number.isFinite(when)?'Resets '+new Date(when).toLocaleString():b.description,g.description].filter(Boolean).join(' · ')};
  }));
}
function extraGroups(icon,models,tier) {
  const command=(id,title)=>({command:'localAntigravity.'+id,title});
  return [
    {id:'overview',name:'Models & Usage',items:[
      {id:'overview',name:'Models & Usage',icon:icon('dashboard'),default:true,description:tier||'Antigravity CLI'},
      ...models.map(m=>({id:'avail-'+m.id,name:m.name,icon:icon('sparkle'),description:'Available',tooltip:'Select '+m.name})),
      ...inactive(models).map((name,i)=>({id:'paid-'+i,name,locked:true,icon:icon('lock'),description:'Paid plan'}))
    ],commands:[command('usage','View Usage…'),command('refreshModels','Refresh Models'),command('manageModels','Manage Models…')]},
    {id:'remote',name:'Remote Connections',items:[
      {id:'remote',name:'Remote Connections',icon:icon('radio-tower'),default:true,description:'VS Code',tooltip:'VS Code and Antigravity CLI'}
    ],commands:[command('connections','Remote Connections…'),command('github','GitHub Environments…'),
      command('tunnel','Dev Tunnels…'),command('status','Antigravity remote status…')]}
  ];
}
function register(vscode,ctx,catalog,sessions,scratch) {
  const {window:ui,commands}=vscode;
  const bind=(name,fn)=>ctx.subscriptions.push(commands.registerCommand('localAntigravity.'+name,async(...args)=>{
    try{return await fn(...args);}catch(e){ui.showErrorMessage('Antigravity · '+String(e.message).split('\n')[0].slice(0,220));}
  }));
  async function run(args) {
    fs.mkdirSync(scratch,{recursive:true});
    const {stdout}=await promisify(execFile)(cli,args,{cwd:scratch,windowsHide:true,timeout:30000,encoding:'utf8'});
    return stdout;
  }
  const launch=(id)=>commands.executeCommand('localAntigravity.'+id);
  const native=async id=>{
    if(!(await commands.getCommands(true)).includes(id))throw new Error('This version of VS Code does not expose that action.');
    return commands.executeCommand(id);
  };
  bind('selectModel',async id=>{
    const model=catalog().find(m=>m.id===id);
    if(!model)throw new Error('This model is unavailable. Run Refresh Models.');
    await commands.executeCommand('workbench.action.chat.changeModel',{vendor,id:model.id,family:model.id.split('-')[0]});
  });
  bind('manageModels',async()=>{
    // Same action as the + in VS Code's built-in model picker.
    await commands.executeCommand('workbench.action.chat.manage',undefined,sessionType);
  });
  bind('catalog',async(resource)=>{
    const rows=catalog().map(m=>({label:'$(sparkle) '+m.name,description:'Available',id:m.id,
      detail:[m.levels.map(o=>o.name).join(' · '),m.context?m.context.toLocaleString()+' tokens':''].filter(Boolean).join('  |  '),action:'choose'}));
    rows.push({label:'Antigravity desktop · Paid plan',kind:vscode.QuickPickItemKind.Separator},
      ...inactive(catalog()).map(name=>({label:'$(lock) '+name,description:'Paid plan',detail:'Not offered by the current CLI session.'})),
      {label:'Account',kind:vscode.QuickPickItemKind.Separator},
      {label:'$(graph) View Usage',action:'usage'},{label:'$(refresh) Refresh Models',action:'refreshModels'},
      {label:'$(add) Manage Models…',description:'VS Code',action:'manageModels'});
    const choice=await ui.showQuickPick(rows,{title:catalog.tier()||'Antigravity · Models',placeHolder:'Select an available model in Antigravity Chat. Locked entries are for reference only.'});
    if (choice?.action==='choose')return commands.executeCommand('localAntigravity.selectModel',choice.id);
    if(choice?.action)return commands.executeCommand('localAntigravity.'+choice.action,resource);
  });
  bind('usage',async arg=>{
    const resource=chatResource(arg);
    const rows=[];
    const current=resource?sessions.get(resource.toString()):[...sessions.values()].filter(s=>s.usage).sort((a,b)=>b.time-a.time)[0];
    const u=current?.usage;
    if(u)rows.push({label:'$(pie-chart) '+u.name,description:'Context · '+(100*u.used/u.size).toFixed(1)+'%',
      detail:u.used.toLocaleString()+' / '+u.size.toLocaleString()+' tokens · last reported by this chat'});
    const data=await ui.withProgress({location:vscode.ProgressLocation.Window,title:'Antigravity · Checking quota…'},
      async()=>JSON.parse(await run(['usage','--json'])));
    const buckets=quotaRows(data);
    rows.push(...buckets);
    if(!buckets.length)rows.push({label:'No quota data returned by Antigravity CLI.'});
    await ui.showQuickPick(rows,{title:(catalog.tier()||'Antigravity')+' · Usage',placeHolder:'Account quota and conversation context are separate.'});
  });
  bind('connections',async()=>{
    const selected=await ui.showQuickPick([
      {label:'$(github) GitHub Environments',description:'VS Code · requires GitHub sign-in',action:'github'},
      {label:'$(radio-tower) Dev Tunnels',description:'VS Code · remote tunnel controls',action:'tunnel'},
      {label:'$(remote) Remote window',description:'VS Code connection menu',action:'window'},
      {label:'$(info) Antigravity remote status',description:'Google CLI · status only',action:'status'}
    ],{title:'Remote Connections',placeHolder:'VS Code shares this computer separately from Google Antigravity.'});
    if(selected?.action==='window')return native('workbench.action.remote.showMenu');
    if(selected)return launch(selected.action);
  });
  bind('status',async()=>{
    const status=await run(['remote-control','status']);
    ui.showInformationMessage('Antigravity · '+(status.trim().split('\n')[0]||'No status returned.'));
  });
  bind('github',async()=>{
    const answer=await ui.showWarningMessage('Open VS Code GitHub environment sharing?',{modal:true,
      detail:'Continuing can make this computer available through your GitHub account. This does not publish the Antigravity conversation.'},'Continue to VS Code');
    if(answer==='Continue to VS Code')return native('sessions.shareThisComputerAsGitHubEnvironment');
  });
  bind('tunnel',async()=>{
    const a=await ui.showQuickPick([{label:'Manage Dev Tunnel',id:'manage'},{label:'Turn on remote tunnel…',id:'turnOn'},{label:'Turn off remote tunnel…',id:'turnOff'}],
      {title:'VS Code · Dev Tunnels',placeHolder:'Remote access to this computer'});
    if(!a)return;
    if(a.id!=='manage' && await ui.showWarningMessage(a.label,{modal:true,detail:'This changes VS Code remote access to this computer.'},'Continue')!=='Continue')return;
    return native('workbench.remoteTunnel.actions.'+a.id);
  });
}
module.exports={extraGroups,register,inactive,quotaRows};
