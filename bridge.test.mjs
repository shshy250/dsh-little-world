import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply} from './bundle/index.js'
import {useWorld} from './data.js'
import {readFile} from 'node:fs/promises'
test('authenticated model resource serves exactly the credited file',async()=>{
  let route
  await apply({sessionProjections:{register(){}},effect:fn=>fn(),webServer:{register(spec){route=spec;return ()=>{}}}})
  assert.equal(route.auth,'required');assert.equal(route.path,'/little-world/whale.glb')
  const response=await route.resource()
  assert.equal(response.headers.get('content-type'),'model/gltf-binary')
  assert.ok(Buffer.from(await response.arrayBuffer()).equals(await readFile('./bundle/whale.glb')))
})
let def
await apply({sessionProjections:{register(d){def=d}}})

test('projection folds parallel actions without exposing source, tool contents or inherited events',()=>{
  let state=def.init({},1), n=0
  function emit(type,data={}) {
    state=def.apply(state,{type,data,seq:n++,time:100+n})
    def.stateSchema.parse(state)
    return def.wire.viewSchema.parse(def.wire.view(state))
  }
  assert.equal(emit('turn/start').kind,'idle')
  emit('turn/start')
  const read={name:'read',callId:'a',arguments:JSON.stringify({file_path:'C:\\private\\draft.md'})}
  emit('tool/call',read)
  const patch={name:'apply_patch',callId:'b',arguments:JSON.stringify({input:'*** Begin Patch\n*** Update File: private/draft.md\n+private content\n*** Add File: notes.md\n*** End Patch'})}
  emit('tool/call',patch)
  const partial=emit('tool/result',{message:{toolCallId:'a'}})
  assert.equal(partial.kind,'write');assert.equal(partial.active,true)
  const final=emit('tool/result',{message:{toolCallId:'b'}})
  assert.equal(final.active,false)
  assert.deepEqual(final.files,[{name:'notes.md',kind:'write',count:1},{name:'draft.md',kind:'write',count:2}])
  assert.ok(!JSON.stringify(final).includes('private'))
  emit('tool/call',read)
  assert.equal(emit('tool/result',{message:{toolCallId:'a',isError:true}}).kind,'error')
  assert.equal(emit('turn/end',{reason:{kind:'completed'}}).kind,'done')
  assert.equal(emit('turn/start').files.length,0)
})
test('current and adjacent sessions stay isolated; interaction takes precedence',()=>{
  const byId={s:{id:'s',running:true},t:{id:'t',running:false},c:{id:'c',origin:'subagent',parentId:'s',running:true}}
  const props={sessionId:'s',useProjection:k=>k==='timeline'?{trees:[{id:'p',tasks:[{id:1,title:'A',status:'done'}]}],activeTreeId:'p'}:{kind:'write'},useSessionStatus:f=>f(new Map([['s',{pendingInteraction:{}}]])),useSession:f=>f(byId.s),useSessions:f=>f({ids:Object.keys(byId),byId,projectionsBySession:{}})}
  const main=useWorld(props)
  assert.equal(main.kind,'wait');assert.equal(main.workers,1);assert.equal(main.sessions.length,2);assert.equal(main.tasks[0].done,true)
  assert.equal(useWorld(props,'t').kind,'idle')
})
