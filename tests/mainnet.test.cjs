'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {name,account,selection,classify,allowed,change}=require('../setup/windows/pilot/lifecycle.cjs');
const host='C:\\Program Files\\Token Depot Mainnet\\service\\host.exe';
const bound={Name:name,PathName:'"'+host+'" '+name,StartName:account,ServiceType:'Own Process',State:'Running'};
function state(svc,files='complete'){return classify({svc,files,host})}
for(const altered of [
  {Name:'MyKAI'},{StartName:'LocalSystem'},{ServiceType:'Share Process'},
  {PathName:'"C:\\MyKAI\\kaspad.exe" '+name},{PathName:bound.PathName+' --testnet'},
  {PathName:'"'+host+'" osp-node-testnet-10'}
])test('refuse '+JSON.stringify(altered),()=>assert.throws(()=>state({...bound,...altered})));
test('no action on unknown ownership, partial payload or busy SCM',()=>{
  for(const files of ['clean','saved','partial','foreign'])assert.throws(()=>state(bound,files));
  assert.deepEqual(allowed(state({...bound,State:'Stop Pending'})),[]);
  assert.deepEqual(allowed(state(null,'partial')),['uninstall']);
  assert.deepEqual(allowed(state(null,'saved')),['install']);
});
test('no CLI target names, application paths or arbitrary arguments',()=>{
  for(const args of [['uninstall'],['pause','MyKAI'],['status','--confirm-mainnet'],
    ['install','--confirm-mainnet','C:\\MyKAI'],['testnet','--confirm-mainnet']])
    assert.throws(()=>selection(args));
  assert.equal(selection([]),'gui');
  assert.equal(selection(['uninstall','--confirm-mainnet']),'uninstall');
});
function machine(initial='absent',bad=''){
  let current=initial;
  const calls=[];
  const op=(n,state)=>()=>{calls.push(n);if(bad===n)throw Error(n);if(state)current=state};
  return {calls,inspect:()=>current,preflight:op('preflight'),stage:op('stage','interrupted'),
    register:op('register','stopped'),start:op('start','running'),stop:op('stop','paused'),
    unregister:op('unregister','interrupted'),remove:op('remove','saved')};
}
test('fresh install, pause, resume, remove and reuse retained data',async()=>{
  const m=machine();
  for(const [action,state] of [['install','running'],['pause','paused'],['resume','running'],['uninstall','saved'],['install','running']]){
    await change(action,m);assert.equal(m.inspect(),state);
  }
});
test('port or disk refusal creates nothing',async()=>{
  const m=machine('absent','preflight');await assert.rejects(change('install',m));
  assert.deepEqual(m.calls,['preflight']);
});
test('failed service registration cannot confer ownership or delete any service',async()=>{
  const m=machine('absent','register');await assert.rejects(change('install',m));
  assert.deepEqual(m.calls,['preflight','stage','register']);
});
test('rollback registered service and retain data on failed startup',async()=>{
  const m=machine('saved','start');await assert.rejects(change('install',m));
  assert.equal(m.inspect(),'saved');assert.deepEqual(m.calls.slice(-3),['stop','unregister','remove']);
});
test('pending stop or unregister does not touch files',async()=>{
  for(const step of ['stop','unregister']){
    const m=machine('running',step);await assert.rejects(change('uninstall',m));assert.ok(!m.calls.includes('remove'));
  }
});
test('refuse an unexpected recovery or duplicate install',async()=>{
  const m=machine('running');await assert.rejects(change('install',m));assert.deepEqual(m.calls,[]);
  m.stop=()=>{};await assert.rejects(change('uninstall',m));assert.deepEqual(m.calls,[]);
});
test('finish interrupted file removal without attempting service control',async()=>{
  const m=machine('interrupted');await change('uninstall',m);assert.deepEqual(m.calls,['remove']);
});
