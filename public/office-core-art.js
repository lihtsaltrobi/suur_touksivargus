// B1968: what the lift and the stairs of Toompuiestee 35 look like, in the office frame (x = u to the street, z = v along
// the front). outside() is part of the tile: the walls round them, seen from behind the house, and the lift's little
// house on the roof. inside() is made when somebody is near (office-core.js): the car with its panel, the sliding
// doors, the stairs, and what makes the lobby a lobby. Whatever stands still is merged; the leaves and the lamps are one
// draw each.
import {T,group,box,cyl,orb,sign,ink,white,yellow,batch,bakedGeometry,painted} from './art.js'
import {level,storey,under} from './office-rules.js'
import {car,well,core,liftDoor,stairDoor,head,side,panel,buttons,board,notices,storeys,heights} from './office-core-rules.js'

const plaster=0xf1ead9,wood=0xc08a5a,dark=0x2f4654,steel=0xb9c3c8,light=0xfff3cf,stone=0xcfc8bb
const quarter=Math.PI/2
// A box from edge to edge.
const slab=(g,color,u0,u1,y0,y1,v0,v1)=>box(g,color,(u0+u1)/2,(y0+y1)/2,(v0+v1)/2,u1-u0,y1-y0,v1-v0)
const L=liftDoor,S=stairDoor
// The back wall of the lobby and the office, from the ground to over the office, with the four openings.
export function backWall(g,color){
  const h=level+storey,piece=(v0,v1,y0,y1)=>slab(g,color,-7.2,-6.8,y0,y1,v0,v1)
  piece(-18,L.v-L.half,0,h);piece(L.v+L.half,S.v-S.half,0,h);piece(S.v+S.half,18,0,h)
  for(const d of [L,S]){piece(d.v-d.half,d.v+d.half,d.h,level);piece(d.v-d.half,d.v+d.half,level+d.h,h)}
}
export function outside(g,color,top){
  const over=top+head,part=(v0,v1,y)=>{slab(g,color,core.u0,car.u0-.02,0,y,v0,v1)}
  part(core.v0,3.1,over);part(3.1,core.v1,level+storey+.3)
  slab(g,color,core.u0,-7,0,over,core.v0,car.v0-.02)
  slab(g,color,core.u0,-7,0,over,car.v1+.02,well.v0-.02)
  slab(g,color,core.u0,-7,0,level+storey+.3,well.v1+.02,core.v1)
  slab(g,color,core.u0,-7,level+storey,level+storey+.3,well.v0-.1,core.v1)
  // On the roof: the front with its opening, the lid, a sign.
  slab(g,color,-7.2,-6.8,level+storey,top,car.v0-.1,car.v1+.1)
  for(const [a,b] of [[core.v0,L.v-L.half],[L.v+L.half,well.v0-.02]])slab(g,color,-7.2,-6.8,top,over,a,b)
  slab(g,color,-7.2,-6.8,top+L.h,over,L.v-L.half,L.v+L.half)
  slab(g,0x5d6467,core.u0-.15,-6.6,over,over+.15,core.v0-.15,well.v0+.13)
  sign(g,'LIFT',-6.78,top+2.57,L.v,.8,.3,'#14549b').rotation.y=quarter
}
const many=(g,geo,mat,n)=>{
  const m=new T.InstancedMesh(geo,mat,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=false
  for(let i=0;i<n;i++)m.setColorAt(i,new T.Color(0xffffff))
  g.add(m);return m
}
let unit=null,round=null
// The lamps are always on in here, by day and by night: what is merged gives back a share of its own colour.
const warm=new T.MeshStandardMaterial({flatShading:true,roughness:.92})
warm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.34,.32,.28);')}
warm.customProgramCacheKey=()=>'b1968'
const merged=g=>{batch(g);g.traverse(o=>{if(o.isInstancedMesh&&o.material.type==='MeshStandardMaterial')o.material=warm})}
const lampMat=new T.MeshBasicMaterial(),M=new T.Matrix4(),at=new T.Vector3(),turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),quarter),none=new T.Quaternion(),size=new T.Vector3(),tone=new T.Color()
const shown=['0','1','2','3','K']
// The floors' numbers as signs of which one is seen.
const digits=(g,x,y,z,a)=>shown.map(t=>{const s=sign(g,t,x,y,z,.3,.26,'#101418','#ffb347');s.rotation.y=a;s.visible=false;return s})
export function* inside(host,top,doorPane){
  const g=group(host),still=group(g),hs=heights(top);g.name='Lift ja trepp'
  // ---- At each floor: the frames of the two openings, the lift's sill, the signs.
  for(const [n,y] of hs.entries()){
    for(const d of n===2?[L]:[L,S]){
      const c=d===L?steel:wood
      for(const s of [-1,1])slab(still,c,-7.22,-6.72,y,y+d.h+.1,d.v+s*(d.half+.04)-.06,d.v+s*(d.half+.04)+.06)
      slab(still,c,-7.22,-6.72,y+d.h,y+d.h+.1,d.v-d.half-.1,d.v+d.half+.1)
    }
    slab(still,0x7c868b,car.u1-.02,-6.8,y-.03,y+.035,L.v-L.half,L.v+L.half)
    box(still,ink,side+.02,y+1.2,L.v+.93,.04,.34,.16) // the plate of the call button
    box(still,ink,side+.03,y+2.52,L.v,.05,.32,1.1)
    if(n<2){
      sign(still,'TREPP',side+.03,y+2.55,S.v,.9,.24,'#2f4654').rotation.y=quarter
      sign(still,(n?'3':'0')+'. korrus',side+.03,y+1.72,2.97,.56,.17,'#2f4654').rotation.y=quarter
    }
  }
  yield
  // ---- The lobby: panelling round the lift, the board, a runner from the street door, a mat, the lamps.
  const clad=(v0,v1,y0,y1)=>slab(still,wood,-6.8,side,y0,y1,v0,v1)
  clad(-2.2,L.v-L.half-.1,.08,2.95);clad(L.v+L.half+.1,S.v-S.half-.1,.08,2.95);clad(S.v+S.half+.1,5.3,.08,2.95)
  for(const d of [L,S])clad(d.v-d.half-.1,d.v+d.half+.1,d.h+.1,2.95)
  slab(still,0x6f4a30,-6.8,side+.03,2.95,3.04,-2.2,5.3)
  slab(still,dark,side,side+.05,1.02,2.62,-1.75,.05)
  sign(still,'TOOMPUIESTEE 35',side+.07,2.48,-.85,1.6,.2,'#2f4654','#ffd98a').rotation.y=quarter
  for(const [i,[n,text]] of board.entries()){
    const y=2.22-i*.25
    sign(still,n,side+.07,y,.0-.18,.2,.2,n==='1'||n==='2'?'#7c868b':'#ffd98a','#22333d').rotation.y=quarter
    sign(still,text,side+.07,y,-1.0,1.36,.2,'#22333d',n==='1'||n==='2'?'#aeb9be':'#ffffff').rotation.y=quarter
  }
  sign(still,notices[1],side+.03,1.3,2.97,.56,.15,'#fff8dc','#8a2d2d').rotation.set(0,quarter,.05)
  slab(still,0xd8cbb2,-6.75,6.6,.07,.082,-2.2,17.7);for(let i=0;i<9;i++)slab(still,0xc7b79a,-6.75,6.6,.082,.085,i*2.2-1.32,i*2.2-1.28);for(let i=0;i<6;i++)slab(still,0xc7b79a,i*2.2-5.52,i*2.2-5.48,.082,.085,-2.2,17.7)
  slab(still,0xf3ecdc,-6.8,6.65,3.9,3.94,-2.2,17.7)
  slab(still,0x9c4348,-6.2,4.2,.085,.1,.75,2.45);for(const v of [.82,2.38])slab(still,0xe0bd72,-6.2,4.2,.1,.104,v-.03,v+.03)
  slab(still,0x4a4f53,4.4,6.3,.08,.112,-1.5,1.5)
  sign(still,'TERE!',5.35,.118,0,1.7,.5,'#3b3f42','#c9c3b4').rotation.set(-quarter,0,quarter)
  for(const u of [-4,0,4])for(const v of [0,6]){cyl(still,ink,u,3.68,v,.06,.5,.06);orb(still,light,u,3.36,v,.5,.34,.5)}
  yield
  // ---- The stairs: six flights, their landings, the rail between them, the doors nobody opens.
  const steps=11,run=(well.hi-well.lo)/steps,rise=well.rise/steps
  slab(still,stone,well.u0,-6.8,-.02,.06,well.v0,well.v1)
  for(let k=0;k<6;k++){
    const y=k*well.rise,up=k%2===0,[a,b]=up?[well.mid+.05,well.u1+.05]:[well.u0,well.mid-.05]
    for(let i=0;i<steps;i++){const v=up?well.lo+i*run:well.hi-(i+1)*run,h=y+(i+1)*rise;slab(still,i%2?stone:0xc3bbad,a,b,h-.32,h,v,v+run)}
    const top=y+well.rise
    if(up)slab(still,stone,well.u0,well.u1+.05,top-.2,top,well.hi,well.v1);else slab(still,stone,well.u0,k===5?-6.8:well.u1+.05,top-.2,top,well.v0,well.lo)
    const s=up?1:-1,bar=box(still,wood,well.mid,y+1+1.0,(well.lo+well.hi)/2,.09,.07,3.62);bar.rotation.x=-s*Math.atan2(well.rise,well.hi-well.lo)
    for(let i=0;i<4;i++){const f=(i+.5)/4,v=up?well.lo+f*3:well.hi-f*3;box(still,ink,well.mid,y+f*well.rise+.5,v,.035,1,.035)}
    box(still,light,well.u0+.04,top+1.9,up?well.v1-.6:well.v0+.65,.05,.16,.8)
    if(late(k))yield
  }
  for(const v of [well.lo])for(let i=0;i<5;i++)box(still,ink,well.mid+.1+i*.28,level+.5,v,.035,1,.035)
  slab(still,wood,well.mid,well.u1,level+1,level+1.07,well.lo-.05,well.lo+.05)
  slab(still,plaster,well.u0,well.u1+.05,level+storey-.12,level+storey,well.v0,well.v1)
  for(const y of [4,8])slab(still,plaster,-7.25,-7.18,y-.3,y+3.6,well.v0,well.v1) // the wall where no floor is
  slab(still,dark,well.u0-.01,well.u0+.02,0,.12,well.v0,well.v1)
  const tall=level+storey-.1;slab(still,plaster,well.u0-.02,well.u0+.01,0,tall,well.v0,well.v1);slab(still,plaster,well.u0,well.u1,0,tall,well.v0-.03,well.v0+.01);slab(still,plaster,well.u0,well.u1,0,tall,well.v1-.01,well.v1+.03)
  slab(still,plaster,well.u1+.03,well.u1+.06,0,tall,S.v+S.half+.05,well.v1)
  for(const s of storeys)if(s.name){
    const u=well.u1
    slab(still,0x6d7d86,u-.09,u-.02,s.y,s.y+2.1,S.v-.5,S.v+.5);orb(still,yellow,u-.13,s.y+1.02,S.v-.36,.1,.1,.1)
    sign(still,s.name,u-.1,s.y+1.72,S.v,.86,.2,'#fff8dc','#33424b').rotation.y=-quarter
  }
  for(const [n,y] of [['0',0],['1',4],['2',8],['3',12]])sign(still,n,well.u0+.02,y+1.5,S.v,.5,.62,'#e9e2d3','#c98b4a').rotation.y=quarter
  yield
  merged(still)
  // ---- The car.
  const c=group(g),box0=group(c),{u0,u1,v0,v1,h}=car
  slab(box0,0x4b4f55,u0,u1,-.05,.03,v0,v1);slab(box0,0x6a4a34,u0+.12,u1-.05,.03,.045,v0+.12,v1-.12)
  slab(box0,plaster,u0,u1,h,h+.06,v0,v1);slab(box0,light,u0+.5,u1-.5,h-.03,h,v0+.5,v1-.5)
  slab(box0,wood,u0-.01,u0+.03,0,h,v0,v1);slab(box0,wood,u0,u1,0,h,v0-.02,v0+.03);slab(box0,wood,u0,u1,0,h,v1-.03,v1+.02)
  for(const [a,b] of [[v0,L.v-L.half],[L.v+L.half,v1]])slab(box0,steel,u1-.06,u1,0,h,a,b)
  slab(box0,steel,u1-.06,u1,L.h,h,v0,v1)
  for(const v of [v0+.09,v1-.09])slab(box0,steel,u0+.25,u1-.25,.98,1.03,v-.025,v+.025)
  slab(box0,0xb8d3dc,u0+.35,u1-.55,1.2,2.15,v0+.03,v0+.045);slab(box0,steel,u0+.3,u1-.5,1.15,2.2,v0+.02,v0+.035)
  // The panel: the plate, what each button is; the buttons themselves are lamps.
  box(box0,steel,panel.u-.01,panel.y,panel.v,.03,panel.h,panel.w);box(box0,dark,panel.u+.008,panel.y,panel.v,.01,panel.h-.08,panel.w-.08)
  for(const b of buttons)if(b.id!=='open'&&b.id!=='bell'){const s=sign(box0,b.text,panel.u+.02,panel.y+b.y,panel.v-b.v-.28,.34,.11,'#2f4654',b.said?'#8fa0a9':'#ffffff');s.rotation.y=quarter}
  else sign(box0,b.id==='open'?'LAHTI':'KELL',panel.u+.02,panel.y+b.y,panel.v-b.v-.28,.34,.11,'#2f4654').rotation.y=quarter
  sign(box0,'Kuni 6 inimest või üks klaver',panel.u+.02,panel.y-.57,panel.v,1.05,.105,'#2f4654','#ffd98a').rotation.y=quarter
  sign(box0,notices[0],-8.5,1.95,v1-.035,1.7,.26,'#fff8dc','#33424b').rotation.y=Math.PI
  sign(box0,notices[2],-8.5,1.58,v1-.035,1.5,.22,'#ffe9f2','#7a1f4d').rotation.set(0,Math.PI,.03)
  merged(box0)
  const inCar=digits(c,panel.u+.03,panel.y+.66,panel.v,quarter)
  yield
  // ---- What moves: eight leaves, the lamps, the number over the player's own door.
  unit??=(()=>{const o=new T.Group();box(o,white,0,0,0,1,1,1);return bakedGeometry([o])})()
  round??=new T.CylinderGeometry(.5,.5,1,18)
  const leaves=many(g,unit,painted,2*hs.length+2),lamps=many(g,round,lampMat,buttons.length+hs.length),over=group(g),outer=digits(over,side+.065,2.52,L.v,quarter)
  const faces=group(c);for(const b of buttons){const s=sign(faces,b.id==='open'?'‹›':b.id==='bell'?'♪':b.id,panel.u+.066,panel.y+b.y,panel.v-b.v,.13,.13,'#00000000','#1b2329');s.rotation.y=quarter}
  batch(faces)
  // ---- The street door: two panes that slide into the walls beside it.
  const street=[-1,1].map(s=>{
    const o=group(g,6.9,0,0),pane=new T.Mesh(new T.BoxGeometry(.04,2.95,1.72),doorPane);pane.position.set(0,1.62,s*.9);pane.castShadow=false;o.add(pane)
    const bars=group(o);for(const y of [.14,3.1])box(bars,ink,0,y,s*.9,.07,.09,1.8);for(const z of [.04,1.76])box(bars,ink,0,1.62,s*z,.07,3.04,.08);box(bars,steel,.05,1.25,s*.16,.05,.5,.04)
    batch(bars);return o
  })
  g.traverse(o=>{if(o.isMesh)o.castShadow=false})
  const leaf=(i,u,y,s,open)=>leaves.setMatrixAt(i,M.compose(at.set(u,y+L.h/2+.02,L.v+s*(L.half/2+open*(L.half-.03))),none,size.set(.05,L.h-.02,L.half-.012)))
  for(let i=0;i<2*hs.length+2;i++)leaves.setColorAt(i,tone.set(i%2?0xa9b7be:0xb7c4ca))
  let number='',near=-1
  return {g,still,c,street,
    // q: lift-rules pose; y: the car's floor; lit(n), looked: the button looked at; floor: the storey of the player.
    set(q,y,{lit,looked=null,floor=0,calm=false}){
      c.position.y=y
      hs.forEach((h,n)=>{const open=q.at===n?q.open:0;leaf(2*n,-7.02,h,-1,open);leaf(2*n+1,-7.02,h,1,open)})
      for(const [k,s] of [-1,1].entries())leaf(2*hs.length+k,car.u1+.05,y,s,q.open)
      leaves.instanceMatrix.needsUpdate=true
      buttons.forEach((b,i)=>{
        const on=b.to!==undefined&&lit(b.to),big=b===looked?.21:.17
        lamps.setMatrixAt(i,M.compose(at.set(panel.u+.03,y+panel.y+b.y,panel.v-b.v),turn,size.set(big,.05,big)))
        lamps.setColorAt(i,tone.set(on?0xffb52e:b===looked?0xffffff:b.said?0x7f8b91:b.bell?0xe0705c:0xdfe6e8))
      })
      hs.forEach((h,n)=>{const i=buttons.length+n;lamps.setMatrixAt(i,M.compose(at.set(side+.05,h+1.2,L.v+.93),turn,size.set(.11,.05,.11)));lamps.setColorAt(i,tone.set(lit(n)?0xffb52e:0xdfe6e8))})
      lamps.instanceMatrix.needsUpdate=lamps.instanceColor.needsUpdate=true
      // The floor it passes: the storeys are four metres apart, the roof is the last one.
      const now=y>top-2?'K':String(Math.min(3,Math.floor((y+.6)/4)))
      if(now!==number){number=now;for(const list of [inCar,outer])list.forEach((s,i)=>{s.visible=shown[i]===now})}
      if(floor!==near){near=floor;over.position.y=hs[floor]}
    }
  }
}
const late=k=>k%2===1
