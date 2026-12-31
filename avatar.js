import {AnimationMixer,Box3,Group,LoadingManager,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Self-contained GLBs only. Validate before GLTFLoader can initiate a request.
export function validateAvatar(buffer){
  const size=buffer?.byteLength
  if(!size || size<24 || size>64*1024*1024)throw Error('GLB size must be within 64 MiB')
  const header=new DataView(buffer),get=i=>header.getUint32(i,true)
  if(get(0)!==0x46546c67||get(4)!==2||get(8)!==size||get(16)!==0x4e4f534a||get(12)>size-20)throw Error('Invalid GLB 2.0 header')
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,get(12))))
  if(!json.meshes?.length||!json.nodes?.length||json.buffers?.length!==1)throw Error('Expected a GLB with embedded geometry')
  if(json.buffers[0].uri!=null||json.images?.some(i=>i.uri!=null||!Number.isInteger(i.bufferView)))throw Error('External resources are not supported; embed all textures and buffers')
  if(json.nodes.length>20000 || json.images?.length>256 || json.accessors?.some(a=>a.count>16000000))throw Error('GLB exceeds avatar complexity limits')
}

const gestures={
  idle:['idle','stand','breathing','待机'],walk:['walk','walking','run','走路'],
  read:['read','reading','look'],search:['look','search','read'],write:['write','typing','type'],
  run:['listen','look','work'],error:['contact','surprise','look'],plan:['paint','think','look'],
  busy:['listen','think','look'],wait:['look','listen'],reply:['write','talk','typing'],done:['pet','wave','happy']
}

export async function loadAvatar(buffer){
  validateAvatar(buffer)
  const manager=new LoadingManager()
  manager.setURLModifier(url=>{if(!url.startsWith('blob:'))throw Error('External resources denied');return url})
  const {scene,animations,scenes}=await new GLTFLoader(manager).parseAsync(buffer,'')
  const root=new Group(),pivot=new Group(),mixer=new AnimationMixer(scene)
  root.add(pivot);pivot.add(scene)
  const meshes=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set()
  for(const model of scenes)model.traverse(o=>{
    if(o.isMesh)o.castShadow=true
    if(o.geometry)meshes.add(o.geometry)
    if(o.skeleton)skeletons.add(o.skeleton)
    if(o.isLight)o.visible=false
    if(o.material)for(const m of [o.material].flat()){
      materials.add(m)
      for(const value of Object.values(m))if(value?.isTexture)textures.add(value)
    }
  })
  let released=false,active,last
  function dispose(){
    if(released)return
    released=true;mixer.stopAllAction();mixer.uncacheRoot(scene)
    for(const set of [skeletons,meshes,materials,textures])for(const resource of set)resource.dispose()
    for(const image of new Set([...textures].map(texture=>texture.image)))image?.close?.()
    root.removeFromParent();root.clear()
  }
  try{
    // Bake the rest-pose transform on a separate parent so root animation stays intact.
    scene.updateMatrixWorld(true)
    for(const skeleton of skeletons)skeleton.update()
    const bounds=new Box3().setFromObject(scene,true),center=bounds.getCenter(new Vector3()),height=bounds.max.y-bounds.min.y
    if(!Number.isFinite(height)||height<1e-6||!Number.isFinite(center.x+center.z))throw Error('No visible avatar geometry')
    const scale=2.2/height
    pivot.scale.setScalar(scale);pivot.position.set(-center.x,-bounds.min.y,-center.z).multiplyScalar(scale)
    const clips=animations.filter(c=>c.duration>0&&c.tracks.length)
    const byName=new Map(clips.map(c=>[c.name.toLowerCase().trim(),c]))
    function match(keys){
      for(const k of keys)if(byName.has(k))return byName.get(k)
      return clips.find(c=>keys.some(k=>c.name.toLowerCase().split(/[ .|:_-]/).includes(k)))
    }
    const idle=match(gestures.idle)||clips[0]
    const mapped=new Map(Object.entries(gestures).map(([k,keys])=>[k,match(keys)||idle]))
    function update(t,kind,walking){
      if(released)return
      const dt=last==null?0:Math.max(0,Math.min(.1,t-last));last=t
      const clip=mapped.get(walking?'walk':kind)||idle
      if(!clip){
        pivot.position.y=-bounds.min.y*scale+(walking?.06*Math.abs(Math.sin(t*10)):.01*(1+Math.sin(t*2)))
        return
      }
      if(active?.getClip()!==clip){
        const next=mixer.clipAction(clip).reset().play()
        if(active)next.crossFadeFrom(active,.18,false)
        active=next
      }
      mixer.update(dt)
    }
    update(0,'idle',false)
    return {root,update,dispose}
  }catch(err){dispose();throw err}
}
