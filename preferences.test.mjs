import test from 'node:test'
import assert from 'node:assert/strict'
import {characterSlot} from './models.js'
import {configure,snapshot,subscribe} from './preferences.js'

test('default and delayed loads never instantiate the legacy actor',async()=>{
  assert.equal(snapshot().model,'whale')
  let simple=0,resolve
  const statuses=[],actor={dispose(){}}
  const slot=characterSlot(()=>simple++,v=>statuses.push(v),()=>new Promise(r=>resolve=r))
  for(let i=0;i<40;i++)assert.equal(slot.sync(snapshot()),null)
  resolve(actor);await Promise.resolve()
  assert.equal(slot.sync(snapshot()),actor);assert.equal(simple,0)
  assert.deepEqual(statuses,['loading','whale']);slot.clear()
})
test('failed load can retry; stale result is released and never shown',async t=>{
  t.mock.method(console,'warn',()=>{})
  const statuses=[],legacy={dispose(){}},requests=[]
  const slot=characterSlot(()=>legacy,v=>statuses.push(v),()=>new Promise((resolve,reject)=>requests.push({resolve,reject})))
  slot.sync({});requests[0].reject(Error('offline'));await new Promise(setImmediate)
  assert.equal(statuses.at(-1),'loadError');assert.equal(slot.sync({}),null)
  slot.sync({revision:1});assert.equal(requests.length,2)
  assert.equal(slot.sync({model:'simple'}),legacy)
  let released=false;requests[1].resolve({dispose(){released=true}});await Promise.resolve()
  assert.equal(released,true);assert.equal(slot.ready,legacy);slot.clear()
})
test('settings changes reach the open viewport, including after remount',()=>{
  const seen=[],stop=subscribe(()=>seen.push(snapshot().fps))
  configure({fps:15});stop();configure({fps:60})
  assert.deepEqual(seen,[15]);assert.equal(snapshot().fps,60)
})
