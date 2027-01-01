const assert=require('node:assert/strict');
const {test}=require('node:test');
const controls=require('./bridge/controls');
const {Acp}=require('./bridge/acp');
const catalog=require('./bridge/models.json');
test('model and level mapping for all eight choices',()=>{
 for(const m of catalog)for(const level of m.levels){
  const config=controls.settings(catalog,{model:m,modelConfiguration:{reasoningEffort:level.value}},controls.defaults);
  assert.deepEqual(config,{model:m.id,thought_level:level.value,mode:'default'});
  const info=controls.modelInfo(m,controls.sessionType);
  assert.equal(info.configurationSchema.properties.reasoningEffort.group,'navigation');
  assert.equal(info.maxContextWindowTokens,1048576);
 }
});
test('group selections, plan overrides approval, safe defaults',()=>{
 const opts=controls.selection({groups:controls.groups(x=>x)});
 assert.deepEqual(opts,{workflow:'interactive',approval:'default'});
 const req={model:catalog[0]};opts.approval='accept-edits';
 assert.equal(controls.settings(catalog,req,opts).mode,'accept-edits');
 opts.workflow='plan';assert.equal(controls.settings(catalog,req,opts).mode,'plan');
 assert.throws(()=>controls.settings(catalog,{model:{id:'foreign'}},opts));
});
test('no prompt on unconfirmed changes',async()=>{
 const acp=Object.assign(Object.create(Acp.prototype),{options:[{id:'mode',options:[{value:'plan'}],currentValue:'default'}]});
 acp.call=async()=>({configOptions:acp.options});
 await assert.rejects(acp.configure('s',{mode:'plan'},{}),/did not confirm/);
});
test('custom agent instructions, explicit workspace paths, local images',async()=>{
 const item={prompt:'run',modeInstructions2:{content:'test instruction',name:'sample'},references:[
 {id:'path',value:{scheme:'file',fsPath:require('node:path').resolve('file.txt')}},
 {id:'img',value:{mimeType:'image/png',data:async()=>Uint8Array.from([1,2,3])}}]};
 const data=await controls.promptParts(item,process.cwd());
 assert.match(data[0].text,/test instruction/);
 assert.equal(data[1].type,'image');assert.match(data[2].text,/file.txt/);assert.equal(data[3].text,'run');
 item.references[0].value.fsPath=require('node:path').resolve('../outside.txt');
 await assert.rejects(controls.promptParts(item,process.cwd()),/first workspace/);
});

