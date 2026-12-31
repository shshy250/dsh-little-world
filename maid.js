import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Little tide: every movable part is baked into one coloured mesh.
export function maid() {
  const root = new T.Group(), parts = new Map()
  const blue=0x3170ed, dark=0x16274b, ink=0x121733, hair=0x2959c5, sky=0x65dbff,
    pink=0xff789f, cream=0xfffaf0, skin=0xffd4bc, gold=0xffbd46, light=0xbce9ff
  const sphere=new T.SphereGeometry(1,18,12), box=new T.BoxGeometry(2,2,2)
  const group=(parent,x=0,y=0,z=0)=>{
    const p=new T.Group(); parent.add(p); p.position.set(x,y,z); parts.set(p,[]); return p
  }
  function dot(p,c,x,y,z,w,h=w,d=w,rz=0,rx=0,ry=0,geo=sphere) {
    const g=geo.clone().scale(w,h,d).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z)
    const colors=new Float32Array(g.attributes.position.count*3), col=new T.Color(c)
    for(let i=0;i<colors.length;i+=3) col.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3)); parts.get(p).push(g)
  }
  const sides=[-1,1], {sin,cos,PI}=Math
  const body=group(root), head=group(body,0,1.32,0), eyes=group(head,0,-.043,0)
  const legs=[], arms=[], locks=[]
  function bow(p,x,y,z,r,c) {
    for(const s of sides) dot(p,c,x+s*r,y,z,r,r*.78,r*.43,s*.23)
    dot(p,gold,x,y,z+.022,r*.52)
  }
  // Round cheeks, dark lashes, blue gradient irises, twin catchlights.
  dot(head,hair,0,.04,-.095,.523,.512,.425)
  dot(head,skin,0,-.015,.055,.469,.406,.402)
  for(const s of sides){
    dot(head,skin,s*.45,-.096,0,.067,.085,.066)
    dot(head,gold,s*.46,-.161,.047,.038)
    dot(head,0xff96a0,s*.269,-.136,.367,.079,.035,.014,.06*s,0,.52*s)
    dot(eyes,ink,s*.182,0,.426,.082,.113,.033,0,0,.38*s)
    dot(eyes,0x204598,s*.182,-.012,.433,.070,.098,.031,0,0,.38*s)
    dot(eyes,sky,s*.185,-.061,.444,.055,.04,.013,0,0,.38*s)
    dot(eyes,ink,s*.187,.012,.453,.047,.074,.017,0,0,.38*s)
    dot(eyes,0xffffff,s*.187-.021,.046,.48,.027)
    dot(eyes,cream,s*.195+.015,-.039,.466,.013)
    dot(eyes,ink,s*.238,.071,.41,.056,.015,.021,s*.55,0,s*.42)
    dot(head,ink,s*.023,-.161,.433,.029,.009,.009,s*.31)
    // Long curled twin locks and tapered fringe.
    const lock=group(head,s*.405,.066,-.09); locks.push(lock)
    dot(lock,hair,s*.06,-.39,-.09,.163,.48,.183,s*.13,.19)
    dot(lock,blue,s*.1,-.38,-.015,.106,.427,.13,s*.16,.26)
    dot(lock,sky,s*.137,-.628,-.105,.055,.156,.042,s*.22,.29)
    dot(head,hair,s*.395,.026,.216,.103,.297,.095,s*.20)
    dot(head,blue,s*.35,.092,.29,.09,.224,.07,s*.3)
    dot(head,blue,s*.212,.219,.35,.143,.199,.085,s*.58)
    dot(head,0x7ebaff,s*.248,.2,.439,.042,.016,.009,.23*s)
    dot(head,cream,s*.431,.041,.309,.044)
    dot(head,gold,s*.407,.074,.32,.035)
  }
  dot(head,blue,-.024,.244,.389,.134,.193,.081,-.54)
  dot(head,0x7ebaff,-.036,.21,.471,.061,.016,.007)
  // Puff of lace below the tiny whale beret.
  for(let i=0;i<22;i++){
    const a=i*PI/11
    dot(head,cream,.426*sin(a),.314+.012*cos(a),.371*cos(a),.086,.091,.083)
  }
  const hat=group(head,0,.425,-.016)
  dot(hat,0x229df8,0,0,0,.43,.235,.376)
  dot(hat,cream,0,-.072,.232,.329,.108,.156)
  const tail=group(hat,0,.038,-.305)
  dot(tail,blue,0,.053,-.08,.094,.1,.151,0,.46)
  for(const s of sides){
    dot(hat,blue,s*.412,-.018,0,.16,.06,.111,-s*.43)
    dot(hat,ink,s*.225,.02,.317,.035,.041,.025)
    dot(hat,cream,s*.225-.008,.034,.341,.011)
    dot(hat,pink,s*.278,-.021,.28,.038,.016,.022,0,0,.64*s)
    dot(hat,dark,s*.023,-.029,.386,.026,.008,.007,s*.34)
    dot(tail,0x219efd,s*.099,.15,-.165,.152,.061,.07,s*.49)
    dot(hat,sky,s*.039,.256,0,.025,.069,.025,-s*.58)
    dot(hat,sky,s*.116,.326,0,.035)
  }
  dot(hat,sky,0,.325,0,.025,.055,.025)
  // Bell skirt, scalloped petticoat and lace apron.
  dot(body,dark,0,.794,0,.239,.259,.191)
  dot(body,dark,0,.482,0,.396,.242,.343)
  dot(body,cream,0,.381,0,.39,.098,.332)
  dot(body,cream,0,.726,.146,.151,.181,.067)
  dot(body,cream,0,.631,0,.306,.063,.261)
  dot(body,cream,0,.503,.238,.233,.174,.113,0,-.51)
  for(let i=0;i<28;i++){
    const a=i*PI/14
    dot(body,cream,.373*sin(a),.36,.319*cos(a),.054)
    if(cos(a)<.78)dot(body,dark,.345*sin(a),.462,.291*cos(a),.068,.096,.069)
  }
  bow(body,0,.838,.241,.087,pink); bow(body,0,.612,-.275,.127,light)
  for(const s of sides){
    const leg=group(body,s*.128,.377,0), arm=group(body,s*.234,.793,0)
    legs.push(leg); arms.push(arm)
    dot(leg,cream,0,-.146,0,.082,.177,.081)
    dot(leg,dark,0,-.303,.036,.103,.078,.141)
    dot(leg,dark,0,-.243,0,.087,.023,.093)
    dot(leg,gold,s*.081,-.24,.026,.019)
    dot(arm,dark,0,-.048,0,.114,.125,.121)
    dot(arm,cream,0,-.143,0,.093,.044,.091)
    dot(arm,skin,0,-.226,.006,.068,.115,.065)
    dot(arm,cream,0,-.292,.01,.081,.032,.081)
    dot(arm,skin,0,-.365,.018,.082,.091,.077)
  }
  const book=group(body,0,.694,.422)
  for(const s of sides){
    dot(book,0xbc4669,s*.112,0,0,.121,.15,.021,0,0,-s*.29,box)
    dot(book,cream,s*.112,.014,-.033,.114,.148,.021,0,0,-s*.29,box)
    dot(book,gold,s*.112,.018,.033,.069,.007,.006,0,0,-s*.29,box)
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.73})
  for(const [p,geos] of parts){
    const mesh=new T.Mesh(mergeGeometries(geos),mat)
    mesh.castShadow=true; p.add(mesh)
    geos.forEach(g=>g.dispose())
  }
  sphere.dispose(); box.dispose(); parts.clear()
  root.scale.setScalar(.947)
  function update(t,kind,walking){
    const step=sin(10*t), soft=sin(2.7*t), read=kind==='read'||kind==='search', happy=kind==='done',
      surprise=kind==='error', ask=kind==='wait', work=['write','run','reply'].includes(kind)
    const blink=(t%3.67)<.115||happy
    eyes.scale.y=blink?.094:surprise?1.14:1
    body.position.y=walking?.075*Math.abs(step):happy?.154*Math.abs(sin(t*6)):.014+.014*soft
    body.rotation.z=walking?.051*step:.017*soft
    head.rotation.x=(walking?-.07:read?.218:ask?-.37:work?.082:-.16)+.03*soft
    head.rotation.z=ask?.22:kind==='plan'?-.19:surprise?.083*sin(t*20):.032*sin(t*2)
    head.rotation.y=read?.12*sin(t*4):kind==='idle'?.23*sin(t*1.37):0
    tail.rotation.y=.31*sin(5*t)
    book.visible=read&&!walking; book.rotation.x=-.39
    for(let i=0;i<2;i++){
      const s=sides[i],arm=arms[i]
      legs[i].rotation.x=walking?s*.58*step:0
      locks[i].rotation.z=s*(.035+.067*(walking?step:soft))
      let lift=.22+.07*soft, spread=.19, forward=0
      if(walking)lift=-s*.62*step
      else if(read){lift=1.32;spread=0;forward=.04}
      else if(work){lift=1.18+s*.15*sin(t*16);spread=.02;forward=.17}
      else if(happy||surprise){spread=2.36+.24*sin(t*12);lift=.27}
      else if(ask&&i===1)spread=2.19+.34*sin(t*6)
      else if(kind==='plan'&&i===0){lift=1.9;spread=0;forward=.52}
      arm.rotation.set(-lift,-s*forward,s*spread,'YXZ')
    }
  }
  update(0,'idle',false)
  return {root,update}
}
