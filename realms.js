import * as T from 'three'

function group(parent,x=0,y=0,z=0){
  const g=new T.Group(); parent.add(g); g.position.set(x,y,z);return g
}
function mesh(parent,geo,color,x,y,z,lit=true){
  const Material=lit?T.MeshStandardMaterial:T.MeshBasicMaterial
  const m=new T.Mesh(geo,new Material({color}));m.position.set(x,y,z);parent.add(m);return m
}
function label(parent,text,y,accent='#fff',max=2.5){
  const c=document.createElement('canvas'); c.width=640;c.height=112
  const ctx=c.getContext('2d');ctx.font='bold 52px system-ui, sans-serif'
  let str=String(text).replace(/[\r\n]/g,' ').slice(0,50)
  while(ctx.measureText(str).width>530) str=str.slice(0,-2)+'…'
  const w=ctx.measureText(str).width+70
  ctx.fillStyle='#101d37ee';ctx.strokeStyle=accent;ctx.lineWidth=4
  ctx.beginPath();ctx.roundRect(320-w/2,6,w,100,45);ctx.fill();ctx.stroke()
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,320,55)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const s=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,depthTest:false}));s.renderOrder=20
  s.position.y=y;s.scale.set(max,max*112/640,1);parent.add(s);s.userData.hit=parent.userData.hit
}
export function town(root,sessions){
  const g=group(root);g.rotation.y=Math.atan2(7,12)
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,14,10)
  function shape(p,geo,c,x,y,z,a,b,d,lit=true){const m=mesh(p,geo,c,x,y,z,lit);m.scale.set(a,b,d);return m}
  const box=(p,...a)=>shape(p,cube,...a), oval=(p,...a)=>shape(p,ball,...a)
  const disk=(c,y,r,h)=>mesh(g,new T.CylinderGeometry(r,r-.08,h,64),c,0,y,0).scale.z=.82
  disk(0x387da4,-.77,6,.35);disk(0x59cde1,-.49,6,.23);disk(0x8fe9eb,-.36,5.33,.05)
  disk(0xf7d18b,-.15,4.95,.44);disk(0x91d49a,.08,4.57,.17)
  oval(g,0x7ac594,0,.07,-1.5,3.86,.83,1.92)
  for(let i=0;i<12;i++)oval(g,0xffe1a8,Math.sin(i*.72)*.14,.18,3.6-.29*i,.29,.035,.13)
  for(const sign of [-1,1])for(let i=1;i<=7;i++)oval(g,0xffe1a8,sign*.34*i,.18,.66,.15,.032,.2)
  const positions=[[0,0,1.58],[-2.57,0,1.35],[2.57,0,1.35],[0,.8,-1.54],[-2.38,.59,-1.5],[2.38,.59,-1.5]]
  const roofs=[0xfa7260,0x409dc6,0xffb246,0x8d77cc,0xfb968b,0x388d86],smoke=[]
  for(const [i,pos] of positions.entries()){
    const p=group(g,...pos),s=sessions[i]
    p.rotation.y=(i%2?1:-1)*.25
    if(s||i===0){
      p.userData.hit=s?'session:'+s.id:'home'
      box(p,0x935648,0,.22,0,1.61,.32,1.36)
      box(p,0xffedca,0,.84,0,1.5,1.04,1.25)
      mesh(p,new T.ConeGeometry(1.36,.84,4),roofs[i],0,1.73,0).rotation.y=Math.PI/4
      box(p,0x6d4853,-.24,.73,.65,.42,.77,.09)
      oval(p,0xffc769,-.11,.69,.71,.045,.045,.04)
      box(p,0x99534b,.36,.93,.65,.54,.56,.08)
      box(p,s?.running?0xffda75:0x8db9d2,.36,.93,.7,.45,.47,.06,false)
      box(p,0xffedca,.36,.93,.74,.04,.47,.02)
      box(p,0xaf6254,.49,1.85,-.24,.25,.7,.26)
      if(s?.running)for(let k=0;k<3;k++)smoke.push([oval(p,0xfff6e2,.49,2.2,-.24,.1,.1,.1),k])
      label(p,s?.title||'工作室',2.54,s?.running?'#51ffbf':'#fff3cd')
    }else{
      for(const x of [-.47,.08,.55]){
        box(p,0xa27250,x,.26,x*.5,.14,.8,.14)
        oval(p,x<0?0x439876:0x57b578,x,.95-x*.39,x*.5,.49,.68,.48)
        oval(p,0xffb54e,x,.96-x*.39,x*.5+.48,.11,.11,.1)
      }
    }
  }
  const mill=group(g,-3.95,.12,-.37)
  mesh(mill,new T.CylinderGeometry(.28,.5,1.95,12),0xfff4cc,0,.95,0)
  mesh(mill,new T.ConeGeometry(.51,.64,12),0xe87358,0,2.19,0)
  const rotor=group(mill,0,1.66,.53)
  for(let k=0;k<4;k++){
    const arm=group(rotor);arm.rotation.z=k*Math.PI/2
    box(arm,0x905458,0,.52,0,.07,1.04,.05);box(arm,0xfff5e0,.12,.7,0,.2,.68,.04)
  }
  oval(rotor,0xffb848,0,0,.05,.16,.16,.1)
  for(let i=0;i<4;i++)box(g,0xad7460,0,.11,3.72+i*.25,1,.16,.21)
  const boat=group(g);oval(boat,0xd56855,0,0,0,.62,.21,.27)
  box(boat,0x81434a,0,.56,0,.05,1,.05)
  mesh(boat,new T.ConeGeometry(.42,.82,3),0xfffbde,0,.66,0).scale.z=.14
  const waves=[]
  for(let i=0;i<32;i++)waves.push(box(g,0xc7fbfa,5.58*Math.cos(i*.19635),-.36,4.59*Math.sin(i*.19635),.23,.02,.048))
  return {update(t){
    rotor.rotation.z=t*.62;boat.position.set(5.55*Math.sin(t*.17+.39),-.21+.03*Math.cos(t*3),4.52*Math.cos(t*.17+.39));boat.rotation.y=t*.17+.39
    waves.forEach((m,i)=>m.scale.x=.19+.14*Math.sin(i+t*2))
    for(const [m,k] of smoke){const a=(t*.65+k/3)%1;m.position.set(.49+.42*a,2.16+a,-.24);m.scale.setScalar(.16*Math.sin(a*Math.PI))}
  }}
}

export function mind(root,files){
  const g=group(root,0,1,0);g.rotation.order='YXZ';g.rotation.y=Math.atan2(7,12);g.rotation.x=-.35
  const stars=[]
  for(let i=0;i<850;i++)stars.push(Math.sin(i*57)*8,Math.cos(i*i)*6,-.65-4*(i%13)/13)
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({color:0x90d5ff,size:.035}));g.add(dust)
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d'),f=ctx.createRadialGradient(64,64,1,64,64,64)
  f.addColorStop(0,'white');f.addColorStop(.33,'#ffffff68');f.addColorStop(1,'#ffffff00');ctx.fillStyle=f;ctx.fillRect(0,0,128,128)
  const glow=new T.CanvasTexture(c)
  function orb(p,color,r){
    const s=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(7*r);p.add(s)
    const core=mesh(p,new T.IcosahedronGeometry(r,1),color,0,0,0,false);core.material.wireframe=true
    mesh(p,new T.OctahedronGeometry(.64*r),color,0,0,0,false)
    return core
  }
  const home=group(g);home.userData.hit='home';const sun=orb(home,0x6efaff,.74)
  label(home,files.length?'工作室':'等待文件活动',-1,'#74efff')
  const rings=[1,2.65,4.9].map((r,i)=>{
    const o=mesh(g,new T.TorusGeometry(r,.012,6,112),i===1?0xad90ff:0x50a6df,0,0,0,false);o.scale.y=.83;return o
  })
  const paths=files.slice(0,16).map(({name,count,kind},i)=>{
    const outer=i>=6,n=outer?files.length-6:Math.min(files.length,6),a=(i%6+(i>=12?6:0))*2*Math.PI/n+Math.PI/2
    const r=outer?4.9:2.65,x=r*Math.cos(a),y=.83*r*Math.sin(a),z=.54*Math.sin(i*7)
    const p=group(g,x,y,z);p.userData.hit='file:'+name
    const color=kind==='write'?0xffac79:kind==='search'?0xcf99ff:0x64e2ff
    const node=orb(p,color,.18+Math.min(.1,count*.01))
    label(p,name.split(/[\\/]/).pop(),-.47,'#'+color.toString(16),2.2)
    const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),p.position]),new T.LineBasicMaterial({color,transparent:true,opacity:.37}));g.add(line)
    const spark=mesh(g,new T.SphereGeometry(.055,8,6),0xffffff,0,0,0,false)
    return {p,node,spark}
  })
  return {update(t){
    sun.rotation.set(t*.4,t*.57,0);rings[0].rotation.set(.7,t*.52,t*.15);dust.rotation.z=t*.008
    paths.forEach(({p,node,spark},i)=>{node.rotation.y=t+i;spark.position.copy(p.position).multiplyScalar((i*.31+t*.37)%1)})
  }}
}
