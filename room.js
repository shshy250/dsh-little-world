import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function room(root){
  const oak=0xc07a53, dark=0x704751, cream=0xffeaca, blue=0x33738a, ink=0x263b56, mint=0x7cdac8, red=0xf58270, sun=0xffc56f
  const spots={desk:[0,-1.54,Math.PI],board:[1.79,-1.43,2.58],lab:[3.28,-.08,2.96],shelf:[-3.24,-1.97,-1.57],rest:[-2.08,1.45,-1.57]}
  const mats=new Map(), batches=new Map()
  function station(name,x,z,yaw=0){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;g.userData.hit=name;root.add(g);return g}
  function add(g,geo,c,x,y,z,rot=0,live=false){
    if(!mats.has(c))mats.set(c,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:.78}))
    const material=mats.get(c)
    if(live){const m=new T.Mesh(geo,material);m.position.set(x,y,z);g.add(m);return m}
    if(!batches.has(g))batches.set(g,new Map())
    const group=batches.get(g);if(!group.has(material))group.set(material,[])
    geo.rotateZ(rot).translate(x,y,z);group.get(material).push(geo.index?geo.toNonIndexed():geo)
  }
  const box=(g,c,x,y,z,w,h,d,r=0,a=0)=>add(g,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,a)
  function oval(g,c,x,y,z,w,h,d,a=0){add(g,new T.SphereGeometry(1,20,12).scale(w,h,d),c,x,y,z,a)}
  function art(w,h,paint){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    paint?.(ctx);return new T.MeshBasicMaterial({map,toneMapped:false})
  }
  function plant(g,x,y,z){
    add(g,new T.CylinderGeometry(.23,.16,.35,16),cream,x,y+.17,z)
    for(let i=-2;i<=2;i++)oval(g,i%2?0x449880:0x87bf79,x+i*.125,y+.56-Math.abs(i*.04),z+(i%2)*.09,.11,.31,.085,-i*.54)
  }
  box(root,dark,0,-.28,0,10.42,.52,8.42,.18)
  for(let i=0;i<16;i++)box(root,[0xe8ac79,0xeab887,0xeeb982,0xe5a776][i%4],0,-.075,i/2-3.75,10,.15,.5,.017)
  box(root,cream,0,2,-4.09,10.25,4,.22,.06);box(root,0xf0d1ae,-5.1,2,0,.24,4,8,.05)
  for(const [y,h] of [[.15,.3],[4,.14]]){box(root,oak,0,y,-4,10.37,h,.36,.04);box(root,oak,-5,y,0,.36,h,8.2,.04)}
  for(let i=0;i<3;i++)oval(root,[blue,cream,0x67bcbc][i],.1,.009+i*.009,.6,3.16-i*.135,.022,2.34-i*.13)
  for(let i=0;i<36;i++){let a=i*Math.PI/18;oval(root,cream,.1+2.66*Math.cos(a),.043,.6+1.86*Math.sin(a),.048,.012,.048)}
  const sky=art(768,384,c=>{
    let s=22;const rand=()=>((s=s*16807%2147483647)/2147483647)
    const grad=c.createLinearGradient(0,0,0,384);grad.addColorStop(0,'#132756');grad.addColorStop(.63,'#647fc4');grad.addColorStop(1,'#ffad99');c.fillStyle=grad;c.fillRect(0,0,768,384)
    c.fillStyle='#fff4c8';for(let i=0;i<92;i++)c.fillRect(rand()*768,rand()*240,3,3)
    c.shadowColor='#ffeeaa';c.shadowBlur=42;c.beginPath();c.arc(523,96,54,0,7);c.fill();c.shadowBlur=0
    for(let k=0;k<2;k++)for(let i=0;i<22;i++){
      const y=165+k*74+rand()*115;c.fillStyle=k?'#253765':'#44578e';c.fillRect(i*36,y,38,250)
      for(let j=0;j<3;j++)for(let r=y+10;r<384;r+=15)if(rand()>.54){c.fillStyle=rand()>.5?'#ffda93':'#9cdcfa';c.fillRect(i*36+j*10+5,r,5,8)}
    }
  })
  box(root,oak,-.82,2.53,-3.87,4.68,2.56,.16,.06);box(root,sky,-.82,2.53,-3.776,4.42,2.32,.035)
  box(root,oak,-.82,2.53,-3.71,.095,2.45,.12);box(root,cream,-.82,1.3,-3.66,4.86,.15,.52,.045)
  for(let i=0;i<3;i++)for(let side of [-1,1])box(root,i%2?blue:0x4b99aa,-.82+side*(2+i*.145),2.55,-3.59, .23,2.6,.25,.11)
  plant(root,-2.42,1.37,-3.65)
  const desk=station('desk',-.29,-3),shelf=station('shelf',-4.54,-2.22,Math.PI/2),board=station('board',3.23,-3.84),lab=station('lab',3.57,-2),rest=station('rest',-3.8,1.42,Math.PI/2)
  box(desk,oak,0,1,0,4.4,.17,1.44,.065)
  for(let x of [-1.69,1.69]){
    box(desk,blue,x,.49,0,.79,.96,1.12,.07)
    for(let i=0;i<3;i++){box(desk,cream,x,.2+i*.29,.56,.71,.25,.065,.018);box(desk,oak,x,.2+i*.29,.61,.27,.06,.06,.02)}
  }
  box(desk,ink,0,1.35,-.28,.18,.58,.15);box(desk,ink,0,1.91,-.22,2.01,1.11,.15,.065)
  const screen=art(512,256,c=>{
    c.fillStyle='#13324d';c.fillRect(0,0,512,256)
    for(let i=0;i<3;i++){c.fillStyle=['#ff8080','#ffd986','#4effce'][i];c.beginPath();c.arc(24+20*i,19,6,0,7);c.fill()}
    for(let i=0;i<10;i++){c.fillStyle=['#6cf3ea','#b0aafa','#ffd89e'][i%3];c.fillRect(24+i%4*20,48+i*20,82+(131*i)%218,9)}
  })
  box(desk,screen,0,1.91,-.138,1.87,.96,.01);box(desk,ink,0,1.114,.39,1.35,.06,.41,.02)
  for(let i=0;i<12;i++)for(let j=0;j<3;j++)box(desk,i===11?red:cream,i*.109-.6,1.15,.265+.119*j,.093,.03,.1)
  oval(desk,cream,.93,1.13,.4,.108,.07,.15);plant(desk,-1.7,1.09,-.28)
  const files=Array.from({length:8},(_,i)=>add(desk,new T.BoxGeometry(.69,.07,.58),i%2?cream:red,1.65,1.13+i*.073,.1,0,true))
  box(shelf,dark,0,1.7,-.31,2.84,3.4,.09)
  for(let i of [-1,1])box(shelf,oak,i*1.38,1.7,0,.13,3.46,.89)
  for(let j=0;j<=4;j++){
    box(shelf,oak,0,.12+j*.82,0,2.96,.13,.89,.034)
    if(j<4)for(let i=0;i<11;i++){
      let h=.42+((i*5+j)%7)*.038,x=-1.16+i*.23,y=.19+j*.82
      box(shelf,[mint,cream,red,sun,blue][(i*3+j)%5],x,y+h/2,0,.209,h,.62,.018);box(shelf,cream,x,y+.13,.312,.162,.044,.01)
    }
  }
  box(board,oak,0,2.61,0,2.84,1.92,.16,.08)
  const note=art(512,320);box(board,note,0,2.61,.09,2.6,1.69,.04)
  box(lab,ink,0,.55,0,2.12,1.1,1.45,.13);box(lab,cream,0,1.1,0,2.27,.18,1.55,.06)
  for(let y of [1.31,2.44])add(lab,new T.CylinderGeometry(.68,.73,.24,32),blue,0,y,0)
  for(let x of [-.58,.58])box(lab,ink,x,1.85,0,.084,1.2,.12)
  const light=new T.MeshBasicMaterial({color:mint}),core=add(lab,new T.OctahedronGeometry(.39),light,0,1.86,0,0,true)
  for(let i=0;i<3;i++)box(lab,i?blue:light,-.55+i*.52,.65,.727,.39,.17,.048,.02)
  box(rest,blue,0,.36,0,3.34,.69,1.57,.21);box(rest,blue,0,.92,-.64,3.34,1.5,.49,.22)
  for(let i of [-1,1]){box(rest,blue,i*1.51,.75,0,.46,.83,1.62,.21);box(rest,mint,i*.64,.716,.11,1.26,.32,1.26,.15);box(rest,i<0?red:sun,i*.86,1.18,-.143,.78,.75,.38,.17,i*.24)}
  plant(rest,2.03,0,0)
  for(const [g,group] of batches)for(const [m,geos] of group){const mesh=new T.Mesh(mergeGeometries(geos),m);mesh.castShadow=mesh.receiveShadow=!m.isMeshBasicMaterial;g.add(mesh)}
  batches.clear()
  let prev
  return {spots,update(t,state){
    const busy=['lab','test','run','exec'].includes(state.kind)
    light.color.set(state.error?red:busy?sun:mint);core.rotation.y=t*(busy?4:.6);core.position.y=1.86+.086*Math.sin(t*3)
    files.forEach((f,i)=>{f.visible=i<(state.files?.length||0);f.rotation.y=.12*Math.sin(i*3.7)})
    const tasks=state.tasks?.slice(0,4)||[],key=JSON.stringify(tasks);if(key===prev)return;prev=key
    const c=note.map.image.getContext('2d');c.fillStyle='#fff5df';c.fillRect(0,0,512,320);c.fillStyle='#365678';c.font='bold 34px sans-serif';c.fillText('TODAY   /   计划',24,48)
    for(let i=0;i<4;i++){const y=78+i*59;c.fillStyle=[ '#ef947c','#ffca70','#71c1c0','#98b1e7'][i];c.fillRect(24,y,36,36);if(tasks[i]){c.fillStyle='#2d445e';c.font='bold 30px sans-serif';if(tasks[i].done)c.fillText('✓',30,y+30);c.fillText(String(tasks[i].title).slice(0,14),83,y+28,402)}else c.fillRect(83,y+9,305-i%3*57,15)}
    note.map.needsUpdate=true
  }}
}
