const assert=require('node:assert/strict');
const {test}=require('node:test');
const {Acp}=require('./bridge/acp.js');
const options=[{kind:'allow_always',optionId:'always'},{kind:'allow_once',optionId:'yes'},{kind:'reject_once',optionId:'no'}];
function fake(ask) {
  const packets=[];
  const a=Object.assign(Object.create(Acp.prototype),{ask,write:x=>packets.push(x),listeners:new Map(),packets});
  return a;
}
test('inactive requests cannot approve',async()=>{
  const a=fake(async()=>true);
  await a.permission(1,{options});
  assert.equal(a.packets[0].result.outcome.outcome,'cancelled');
});
test('permission routing is scoped to a turn and grants at most once',async()=>{
  for (const [yes,optionId] of [[true,'yes'],[false,'no']]) {
    const a=fake(async()=>yes);
    const listener={active:true};
    a.listeners.set('s',listener);
    await a.permission(1,{options,sessionId:'s'},listener);
    assert.deepEqual(a.packets[0].result.outcome,{outcome:'selected',optionId});
    const promise=a.permission(2,{options,sessionId:'s'},listener);
    listener.active=false;
    await promise;
    assert.equal(a.packets[1].result.outcome.outcome,'cancelled');
  }
});
test('never grant permanent-only permission',async()=>{
  const a=fake(async()=>true);const listener={active:true};a.listeners.set('s',listener);
  await a.permission(1,{options:options.slice(0,1),sessionId:'s'},listener);
  assert.equal(a.packets[0].result.outcome.outcome,'cancelled');
});
test('cancel routes to matching ACP session, releases listener and stops timer',async()=>{
  const a=fake(async()=>false);
  let cancel,finish,disposed=false;
  a.call=()=>new Promise(resolve=>finish=resolve);
  const job=a.prompt('s','test',()=>{},{onCancellationRequested(fn){cancel=fn;return{dispose(){disposed=true}}}});
  cancel();finish({stopReason:'cancelled'});
  assert.equal(await job,'cancelled');
  assert.deepEqual(a.packets,[{method:'session/cancel',params:{sessionId:'s'}}]);
  assert.equal(a.listeners.size,0);assert(disposed);
});
test('undeclared ACP file requests refused',()=>{
  const a=fake(async()=>true);
  a.receive({id:1,method:'fs/write_text_file',params:{}});
  assert.equal(a.packets[0].error.code,-32601);
});
