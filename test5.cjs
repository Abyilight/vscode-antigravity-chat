'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const controls=require('./bridge/controls');
const dashboard=require('./bridge/dashboard');
const models=require('./bridge/models.json');
const manifest=require('./bridge/package.json').contributes;
const icon=id=>({id});
const list=catalog=>controls.pickerModels(catalog,controls.sessionType,icon);
const paid=['Gemini Carbon','Gemini Neon','Claude Opus 5.5','Claude Sonnet 5.5'];
const preview=m=>controls.isPlanPreview(m.id);
test('native picker and the dashboard show the same four locked names on Starter',()=>{
  const all=list(models);
  assert.equal(all.length,6);
  assert.deepEqual(all.slice(0,2),models.map(m=>controls.modelInfo(m,controls.sessionType)));
  assert.deepEqual(all.filter(preview).map(m=>m.name),paid.map(n=>'Paid plan · '+n));
  assert.deepEqual(dashboard.extraGroups(icon,models)[0].items.filter(m=>m.locked).map(m=>m.name),paid);
  const sorted=all.slice().sort((a,b)=>a.name.localeCompare(b.name));
  assert.deepEqual(sorted.slice(0,2).map(m=>m.id),models.map(m=>m.id));
  for(const m of all.filter(preview)){
    assert.equal(m.statusIcon.id,'lock');
    assert.equal(m.targetChatSessionType,controls.sessionType);
    assert.ok(m.warningText.plan.includes(controls.planUrl));
    assert.equal(m.configurationSchema.properties.access.readOnly,true);
    assert.equal(m.maxInputTokens,0);
    assert.equal(m.capabilities.toolCalling,false);
    assert.equal(m.capabilities.imageInput,false);
    assert.equal(m.configurationSchema.properties.reasoningEffort,undefined);
    assert.throws(()=>controls.settings([...models,m],{model:m},controls.defaults),/Paid plan preview/);
  }
});
test('partial or full plan access replaces previews with real IDs and thinking levels',()=>{
  const more=[
    {id:'gemini-4-carbon',name:'Gemini 4 Carbon (High)'},
    {id:'gemini-neon',name:'GEMINI NEON'},
    {id:'claude-opus-5-5',name:'Claude Opus 5.5 (thinking)'},
    {id:'claude-sonnet-5-5',name:'Claude Sonnet 5.5'}
  ].map(m=>({...m,levels:[{name:'High',value:'high'}],defaultLevel:'high'}));
  for(let i=0;i<=4;i++){
    const catalog=[...models,...more.slice(0,i)];
    const rows=list(catalog);
    assert.equal(rows.length,6);
    assert.deepEqual(controls.inactive(catalog),paid.slice(i));
    assert.equal(rows.filter(preview).length,4-i);
    for(const m of rows.filter(m=>!preview(m)).slice(2)){
      assert.equal(m.statusIcon,undefined);
      assert.deepEqual(controls.settings(catalog,{model:m},controls.defaults),
        {mode:'default',model:m.id,thought_level:'high'});
    }
  }
  assert.equal(controls.inactive([{name:'Claude Opus 5.50'},{id:'gemini-neonlite'}]).length,4);
  const before=list(models).filter(preview);
  assert.equal(list([...models,more[1]]).filter(preview)[1].id,before[2].id);
});
test('choosing a preview reports local rejection, allows reselect and refresh',()=>{
  const buttons=[],message=[];
  controls.showPlanPreview({markdown:x=>message.push(x),button:b=>buttons.push(b.command)});
  assert.deepEqual(buttons,['workbench.action.chat.openModelPicker','localAntigravity.refreshModels']);
  assert.match(message.join(''),/No prompt was sent/);
  assert.ok(message.join('').includes(controls.planUrl));
});
test('plan link opens only on explicit command and is scoped to the preview IDs',async()=>{
  const urls=[],cmds=new Map();
  const vscode={Uri:{parse:x=>new URL(x)},env:{openExternal:u=>urls.push(u.href)},
    commands:{registerCommand:(k,fn)=>cmds.set(k,fn)}};
  dashboard.register(vscode,{subscriptions:[]},()=>models,new Map(),process.cwd());
  const item=manifest.menus['chat/input/status'][0];
  assert.equal(item.when,'chatModelId =~ /^antigravity-plan-/');
  assert.equal(urls.length,0);
  await cmds.get(item.command)();
  assert.deepEqual(urls,['https://antigravity.google/pricing/']);
});
test('refresh replaces only confirmed options, handles downgrade, and never caches previews',async t=>{
  const {Acp}=require('./bridge/acp');
  let entitled=false,saved,provider,confirmed=[],opened=0,closed=0;
  const paidId='gemini-4-carbon';
  const choices=[...models.slice(0,1),{id:paidId,name:'Gemini Carbon'},...models.slice(1)];
  class MockAcp {
    async open(){
      opened++;
      this.options=[{id:'model',options:choices.map(m=>({value:m.id,name:m.name}))}];
      return 'test';
    }
    async call(method,p){
      if(method==='session/close'){closed++;return {};}
      assert.equal(method,'session/set_config_option');
      assert.ok(choices.some(m=>m.id===p.value));
      confirmed.push(p.value);
      if(!entitled&&p.value===paidId)throw new Error('not on this plan');
      return {configOptions:[{id:'model',currentValue:p.value}]};
    }
    stop(){}
  }
  const acpPath=require.resolve('./bridge/acp'),ctrlPath=require.resolve('./bridge/controls');
  const savedModule=require.cache[ctrlPath];
  require.cache[acpPath].exports.Acp=MockAcp;
  delete require.cache[ctrlPath];
  t.after(()=>{require.cache[acpPath].exports.Acp=Acp;require.cache[ctrlPath]=savedModule;});
  const c=require('./bridge/controls');
  const vscode={ThemeIcon:class{constructor(id){this.id=id;}},EventEmitter:class extends EventEmitter{fire(){this.emit('change');}},
    lm:{registerLanguageModelChatProvider:(v,p)=>{assert.equal(v,c.vendor);provider=p;},
      selectChatModels:async()=>provider.provideLanguageModelChatInformation()},
    commands:{registerCommand:()=>{}}};
  const ctx={subscriptions:[],globalState:{get:(_k,d)=>d,update:(k,v)=>{assert.equal(k,'catalog.v3');saved=v;}}};
  const get=c.registerModels(vscode,ctx,c.sessionType,__dirname,()=>{});
  for(entitled of [false,true,false]){
    confirmed=[];
    await Promise.all([get.refresh(),get.refresh()]);
    assert.deepEqual(confirmed,choices.map(m=>m.id));
    assert.ok(!saved.models.some(preview));
    const rows=provider.provideLanguageModelChatInformation();
    assert.equal(rows.length,6);
    assert.equal(rows.filter(preview).length,entitled?3:4);
    assert.equal(rows.some(m=>m.id===paidId),entitled);
    assert.equal(rows.filter(m=>m.name.includes('Gemini Carbon')).length,1);
    assert.throws(()=>provider.provideLanguageModelChatResponse(),/harness/);
  }
  assert.equal(opened,3);assert.equal(closed,3);
});
