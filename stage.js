import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { maid } from './maid.js'
import {characterSlot} from './models.js'
import { room } from './room.js'
import { town,mind } from './realms.js'

const stations={read:'shelf',search:'shelf',write:'desk',run:'lab',error:'lab',plan:'board'}
const V=T.Vector3
function dispose(group){
  const resources=new Set()
  group.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map)}o.shadow?.dispose()})
  resources.forEach(r=>r.dispose());group.clear()
}
export function stage(canvas,ref,select,onError,onModel=()=>{}){
  const view=canvas.ownerDocument.defaultView
  let backgroundTimer
  function schedule(fn){
    if(view.document.hidden&&ref.current.mirroring){
      backgroundTimer=view.setTimeout(()=>fn(view.performance.now()),70)
      return 0
    }
    return view.requestAnimationFrame(fn)
  }
  function reschedule(){
    view.cancelAnimationFrame(frame);view.clearTimeout(backgroundTimer)
    frame=schedule(safeTick)
  }
  const slot=characterSlot(()=>{
    const a=maid()
    return {...a,dispose(){a.root.removeFromParent();dispose(a.root)}}
  },onModel)
  const render=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  render.shadowMap.enabled=true; render.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-7,7,6,-6,.1,100)
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=true;controls.dampingFactor=.14;controls.minZoom=.55;controls.maxZoom=4
  controls.maxPolarAngle=1.49;controls.minPolarAngle=.16;controls.zoomToCursor=true
  const key=new T.DirectionalLight(0xffead2,2.15);key.position.set(4,9,5);key.castShadow=true
  Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.4,far:28});key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias=.022;key.shadow.bias=-.0003;key.shadow.mapSize.set(1024,1024)
  const rim=new T.DirectionalLight(0x9ccaff,1.25);rim.position.set(-4,6,-7)
  const root=new T.Group();scene.add(root,key,rim,new T.HemisphereLight(0xfffaff,0xf8c7b6,1.65))
  let mode='',actor,world,helpers=[],version,follow=false,frame=0,last=0,pointer,elapsed=0,goal,queued,at=0,via
  function reset(){
    follow=false;camera.near=.1;controls.target.set(0,mode==='room'?1.34:1,0);camera.position.copy(controls.target).add(mode==='mind'?new V(3,4,15):new V(7,8,13));camera.zoom=1;camera.updateProjectionMatrix();controls.update()
  }
  function resize(){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1,aspect=w/h,span=Math.max(10.8,14/aspect)
    render.setPixelRatio(Math.min(1.65,view.devicePixelRatio||1));render.setSize(w,h,false)
    Object.assign(camera,{top:span/2,bottom:-span/2,left:-span*aspect/2,right:span*aspect/2});camera.updateProjectionMatrix()
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  function build(s){
    slot.ready?.root.removeFromParent();dispose(root);actor=null;helpers=[];goal=queued=via=null;at=0
    if(mode!==s.mode){mode=s.mode;reset()}
    key.castShadow=mode==='room'
    if(mode==='room'){
      world=room(root)
      const lamp=new T.PointLight(0x96dfff,3,4);lamp.position.set(0,1.8,-2.25);root.add(lamp)
    }else world=mode==='town'?town(root,s.sessions):mind(root,s.files)
  }
  function attach(next){
    const body=next.root
    body.position.set(.45,.07,1.36);body.rotation.y=.48
    actor=next;body.userData.hit='maid';root.add(body)
    actor.baseSize??=body.scale.x
  }
  function direct(s,t,dt){
    // Coalesce short bursts rather than making the actor chase a backlog.
    const target=stations[s.kind]||'front'
    if(queued!==target){queued=target;at=t+(goal && !['wait','error','done'].includes(s.kind)?.5:0)}
    const body=actor.root,p=body.position
    if(t>=at&&goal!==queued){
      via=goal&&p.z<-.85&&Math.abs(p.x)>.9?new V(p.x,.07,.38):null
      goal=queued
    }
    const [x,z,yaw]=world.spots[goal]||[.45,1.36,.48]
    const end=via||new V(x,.07,z),dir=end.clone().sub(p),dist=dir.length(),walking=dist>.045
    if(walking)p.addScaledVector(dir,Math.min(1,dt*4.8/dist));else via=null
    const angle=(walking?Math.atan2(dir.x,dir.z):yaw)-body.rotation.y
    body.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*11)
    body.scale.setScalar(actor.baseSize*s.size)
    actor.update(t,s.kind,walking)
    if(follow){
      const shift=p.clone().add(new V(0,1,0)).sub(controls.target).multiplyScalar(Math.min(1,dt*9));controls.target.add(shift);camera.position.add(shift)
      if(!walking && follow!==goal){
        const angle=yaw+.48
        camera.position.copy(controls.target).add(new V(Math.sin(angle),.28,Math.cos(angle)).normalize().multiplyScalar(16))
        camera.near=14.95;camera.updateProjectionMatrix();follow=goal
      }
    }
    const n=Math.min(4,s.workers||0)
    while(helpers.length<n){const a=maid();a.root.scale.setScalar(.61);root.add(a.root);helpers.push(a)}
    helpers.forEach((a,i)=>{a.root.visible=i<n;if(!a.root.visible)return
      a.root.position.set([-1.45,1.6,2.84,-1.28][i],.07,[-1.2,-1.18,1.27,2.34][i]);a.root.rotation.y=[2.35,-2.55,.1,1.3][i];a.update(t+i,'read',false)})
  }
  function tick(ms){
    if((view.document.hidden&&!ref.current.mirroring)||ms-last<1000/ref.current.fps-1){frame=schedule(safeTick);return}
    const dt=Math.min(.07,(ms-last)/1000);last=ms;elapsed+=dt
    const s=ref.current,tag=s.mode+':'+s.id+(s.mode==='room'?'':JSON.stringify(s.mode==='town'?s.sessions:s.files))
    if(tag!==version){version=tag;build(s)}
    if(mode==='room'){
      const next=slot.sync(s)
      if(!next){actor=null;helpers.forEach(a=>a.root.visible=false)}
      else{
        if(actor!==next)attach(next)
        direct(s,elapsed,dt)
      }
    }
    key.castShadow=mode==='room'&&s.shadows
    world.update(elapsed,s);controls.update();render.render(scene,camera);frame=schedule(safeTick)
  }
  function safeTick(ms){try{tick(ms)}catch(err){onError(err)}}
  const ray=new T.Raycaster()
  function down(e){pointer=[e.clientX,e.clientY]}
  function up(e){
    if(!pointer||Math.hypot(e.clientX-pointer[0],e.clientY-pointer[1])>5)return
    const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
    for(const pick of ray.intersectObject(root,true)){
      let o=pick.object,hit
      while(o){if(!o.visible)break;hit ||= o.userData.hit;o=o.parent}
      if(!o&&hit){select(hit);return}
    }
    select('')
  }
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up)
  view.document.addEventListener('visibilitychange',reschedule)
  function close(){slot.clear();view.document.removeEventListener('visibilitychange',reschedule);view.clearTimeout(backgroundTimer);view.cancelAnimationFrame(frame);observer.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);controls.dispose();dispose(scene);render.dispose()}
  try{tick(view.performance.now()+33)}catch(e){close();throw e}
  return {reset,reschedule,focus(){if(!actor)return false;follow=true;camera.zoom=3.15;camera.updateProjectionMatrix();return true},close}
}
