import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3} from 'three'
import {loadAvatar,validateAvatar} from './avatar.js'

const original=readFileSync(new URL('./bundle/whale.glb',import.meta.url))
const jsonEnd=20+original.readUInt32LE(12)
const json=JSON.parse(original.toString('utf8',20,jsonEnd))
function assemble(data){
  const encoded=Buffer.from(JSON.stringify(data)),size=(encoded.length+3)&~3
  const result=Buffer.alloc(20+size+original.length-jsonEnd,32)
  original.copy(result,0,0,20);encoded.copy(result,20);original.copy(result,20+size,jsonEnd)
  result.writeUInt32LE(result.length,8);result.writeUInt32LE(size,12)
  return result.buffer
}
test('embedded model passes, malformed or external resources are rejected',()=>{
  validateAvatar(original.buffer.slice(original.byteOffset,original.byteOffset+original.length))
  assert.throws(()=>validateAvatar(new ArrayBuffer(32)),/header/)
  assert.throws(()=>validateAvatar(assemble({...json,images:[{uri:'https://example.org/image.png'}]})),/External/)
  assert.throws(()=>validateAvatar(assemble({...json,buffers:[{uri:'file:///x'}]})),/External/)
})
test('real whale rig, animation mapping and disposal (geometry only, no browser texture decoder)',async()=>{
  assert.equal(json.animations.length,16);assert.equal(json.skins.length,9)
  // Keep all binary geometry, skin, animations; omit texture bindings for headless Node.
  const actor=await loadAvatar(assemble({...json,materials:json.materials.map(()=>({})),textures:[],images:[]}))
  const box=new Box3().setFromObject(actor.root,true)
  assert.ok(Math.abs(box.min.y)<.12);assert.ok(Math.abs(box.max.y-2.2)<.15)
  const find=k=>actor.root.getObjectByName(k)
  assert.ok(find('OpenBook').position.z>0&&find('WhaleTail').position.z<0)
  let t=0
  function tick(kind,walking=false){for(let i=0;i<15;i++)actor.update(t+=.033,kind,walking)}
  tick('read');assert.ok(find('OpenBook').scale.x>.5)
  tick('walk',true);assert.ok(find('OpenBook').scale.x<.01)
  const before=find('LegL').quaternion.clone();actor.update(t+=.07,'walk',true)
  assert.ok(before.angleTo(find('LegL').quaternion)>.001)
  for(const kind of ['search','write','run','error','plan','busy','wait','reply','done','idle'])tick(kind)
  actor.dispose();actor.dispose();assert.equal(actor.root.children.length,0)
})
