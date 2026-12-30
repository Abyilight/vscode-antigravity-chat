const assert=require('node:assert/strict');
const {test}=require('node:test');
const dashboard=require('./bridge/dashboard');
const controls=require('./bridge/controls');
const models=require('./bridge/models.json');
test('context meter uses the latest aggregate and skips missing counters',()=>{
 const values=[],stream={usage:data=>values.push(data)};
 controls.acknowledgeUsage(stream,undefined);
 controls.acknowledgeUsage(stream,{used:0,size:1048576});
 controls.acknowledgeUsage(stream,{used:13049,size:1048576});
 assert.deepEqual(values,[{promptTokens:13049,completionTokens:0}]);
});
test('explicit Antigravity session context exports only prompts and response text',()=>{
 const data=controls.transcript([{prompt:'hello',privateId:'not for export'},{response:[{value:{value:'there'}},{token:'private'}]}]);
 assert.match(data,/User: hello/);assert.match(data,/Antigravity: there/);assert.doesNotMatch(data,/private|for export/);
 assert.throws(()=>controls.transcript([]),/No conversation/);
});
test('the dashboard only enables discovered models, handles new plan access',()=>{
 const [group,remote]=dashboard.extraGroups(x=>x,models,'Starter');
 assert.equal(group.items.filter(x=>x.locked).length,4);
 assert.deepEqual(group.items.filter(x=>x.id.startsWith('avail-')&&!x.locked).map(x=>x.name),models.map(x=>x.name));
 assert.equal(remote.items[0].default,true);
 assert.equal(dashboard.inactive([...models,{name:'Gemini Carbon'}]).includes('Gemini Carbon'),false);
 assert.deepEqual(dashboard.quotaRows({}),[]);
 const rows=dashboard.quotaRows({command:{data:{groups:[{name:'Gemini',buckets:[{name:'Week',remaining_fraction:.927}]}]}}});
 assert.match(rows[0].label,/92\.7%/);
});
test('select model passes the specific Antigravity provider and rejects unavailable models',async()=>{
 const commands=new Map(),sent=[],errors=[];
 const vscode={commands:{registerCommand:(id,fn)=>commands.set(id,fn),executeCommand:(...args)=>sent.push(args)}, window:{showErrorMessage:t=>errors.push(t)}};
 dashboard.register(vscode,{subscriptions:[]},()=>models,new Map(),process.cwd());
 const choose=commands.get('localAntigravity.selectModel');
 await choose('unavailable');assert.equal(errors.length,1);assert.equal(sent.length,0);
 await choose(models[1].id);
 assert.deepEqual(sent,[['workbench.action.chat.changeModel',{id:models[1].id,vendor:controls.vendor,family:'gemini'}]]);
});
test('Ask and Plan do not request automatic approvals, Auto is locked by default',async()=>{
 const [m,p]=controls.groups(x=>x);
 assert.equal(p.selected.name,'Request Review');
 assert(p.items.find(x=>x.id==='auto').locked);
 const r={model:models[0],prompt:'test'};
 for(const approval of ['accept-edits','turbo','auto']){
  assert.equal(controls.settings(models,r,{approval,workflow:'ask'}).mode,'default');
  assert.equal(controls.settings(models,r,{approval,workflow:'plan'}).mode,'plan');
 }
 assert.match((await controls.promptParts(r,'.','ask'))[0].text,/Do not edit/);
 assert.match((await controls.promptParts(r,'.','autopilot'))[0].text,/within existing permissions/);
 assert.equal(m.selected.id,'interactive');
});
test('input references handle diagnostics, URLs, and explicitly reject unsupported types',async()=>{
 const uri={scheme:'file',fsPath:require('path').resolve('example.js')};
 const r={references:[{value:{diagnostics:[[uri,[{message:'no match',range:{start:{line:2}}}]]]}},{value:{scheme:'https',toString:()=>'https://github.com/test/repo/issues/2'}}]};
 const data=(await controls.promptParts(r,process.cwd()))[0].text;
 assert.match(data,/example.js:3 no match/);assert.match(data,/issues\/2/);
 await assert.rejects(controls.promptParts({references:[{value:{}}]},'.'),/Unsupported attachment/);
});

