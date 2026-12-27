// Kõrvemaa. The same seeded glade borders both the outward and return trips. B962: mixed spruce, pine and
// birch forest with undergrowth, a stone-ringed fire with seats and a kettle, tents, and a boardwalk on the trail;
// all of it batched into a few instanced meshes and set on the streamed ground.
import {T,box,cyl,group,orb,spire,batch,sign,ink,white} from './art.js'
import {coach} from './buses.js'
import {post,slab,setExtras} from './props-rules.js'
import {seat,setBenches} from './bench-rules.js'
import * as K from './kutse-rules.js'
import {known} from './light-list.js'

const bark=0x664335,cedar=0xab6d3e,amber=0xff9926
const local=q=>[q.x-K.camp.x,q.z-K.camp.z]
const [cx,cz]=local(K.checkpoint),len=Math.hypot(cx,cz)
const [bx,bz]=local(K.campStop)
const sides=[-1,1]
const bend=t=>Math.sin(t*.082)*2.1
const trail=(t,d=0)=>[(cx*t+cz*(d+bend(t)))/len,(cz*t-cx*(d+bend(t)))/len]

const along=(x,z)=>{const t=(cx*x+cz*z)/len;return [t,(cz*x-cx*z)/len-bend(t)]} // [metres out, metres off the trail]
const yaw=(x,z)=>Math.atan2(-z,x) // group yaw that points local +x along (x,z)
const lerp=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),Math.max(0,Math.min(1,f)))
const noise=(x,z)=>Math.sin(x*.31+Math.sin(z*.17)*2)*Math.cos(z*.27-x*.11)
const bog=(t,d)=>t>13&&t<48&&Math.abs(d)<7.5 // the wet stretch the boardwalk crosses

// Forest floor colour, shared by the ground disc and the trail edges so they meet without a seam.
function floorColor(x,z,snow){
  const r=Math.hypot(x,z),n=noise(x,z),[t,d]=along(x,z)
  if(snow){
    const c=lerp(0xe9eff4,0xd2dde8,.5+.5*n)
    return r<4.6?c.lerp(new T.Color(0xb3a894),Math.min(1,(4.6-r)/1.6)):c
  }
  let c=lerp(0x5d7d34,0x76703f,.35+.4*noise(x*1.7,z*1.7)) // moss and needle litter under the trees
  c.lerp(new T.Color(n>0?0x7f9b43:0x6d8a3a),Math.max(0,Math.min(1,(17-r)/4))) // grassy clearing
  if(bog(t,d))c.lerp(new T.Color(n>0?0x51602c:0x6a6a35),Math.min(1,(7.5-Math.abs(d))/3,(t-13)/3,(48-t)/3))
  if(r<5)c.lerp(new T.Color(0x8d6b47),Math.min(1,(5-r)/1.4)) // trampled earth around the fire
  return c
}

// A thing lying on the ground from end to end (logs, boardwalk stringers): local +x runs along it.
function lay(parent,y,x,z,a,L,lift){
  const dx=Math.cos(a)*L/2,dz=-Math.sin(a)*L/2,h0=y(x-dx,z-dz),h1=y(x+dx,z+dz)
  const g=group(parent,x,(h0+h1)/2+lift,z)
  g.rotation.set(0,a,Math.atan2(h1-h0,L))
  return g
}

function spruceTree(g,snow,random){
  const tiers=4+Math.floor(random()*2),dark=random()<.5
  cyl(g,0x4a3328,0,1.4,0,.36,3.6,.36)
  for(let j=0;j<tiers;j++){
    const f=1-j/tiers,w=1.2+4.2*f,h=2.6+.4*f,y=1.9+j*1.55
    spire(g,(j+dark)%2?0x1d4d3c:0x24604a,0,y,0,w,h,w).rotation.y=j*.7
    if(snow)spire(g,0xeef4f7,0,y+.48,0,w*.78,h*.62,w*.78).rotation.y=j*.7
  }
  spire(g,0x2b6b4f,0,1.9+tiers*1.55,0,1.1,1.8,1.1)
}
function pineTree(g,snow,random){
  const h=8.5+random()*2.5
  cyl(g,0x7a4a30,0,h*.38-.3,0,.4,h*.76,.4)
  cyl(g,0xb86a3c,0,h*.8,0,.26,h*.34,.26) // the orange upper bark of a pine
  for(let k=0;k<4;k++){
    const a=k*1.9+random(),u=Math.cos(a)*.95,v=Math.sin(a)*.95,y=h-.2+(k%2)*.9
    cyl(g,0x6b4630,u*.45,y-.5,v*.45,.13,1.4,.13).rotation.set(v*.9,0,-u*.9)
    orb(g,k%2?0x2f5c3f:0x3a6a42,u,y,v,2.6,1.25,2.4)
    if(snow)orb(g,0xeef3f6,u,y+.45,v,2.1,.55,1.9)
  }
  orb(g,0x34653f,0,h+1.1,0,2.2,1.2,2.2)
  if(snow)orb(g,0xeef3f6,0,h+1.55,0,1.8,.5,1.8)
}
function birchTree(g,snow,random){
  const h=6.5+random()*2
  cyl(g,0xf0ebe0,0,h/2-.3,0,.3,h+.6,.3)
  for(let k=0;k<7;k++)box(g,0x2c2a2a,0,.5+k*h/8+random()*.4,0,.31,.07+random()*.07,.16).rotation.y=k*2.1
  for(let k=0;k<5;k++){ // a few branches, the bare winter crown
    const a=k*1.3+random(),u=Math.cos(a),v=Math.sin(a)
    cyl(g,snow?0x5a4a42:0x8a8078,u*.6,h-.6+k*.35,v*.6,.09,1.7,.09).rotation.set(v*.7,0,-u*.7)
  }
  if(snow)return
  for(let k=0;k<9;k++){ // a loose oval crown of small clumps
    const a=k*2.4+random()*.4,r=k<8?.9+(k%2)*.4:0,u=Math.cos(a)*r,v=Math.sin(a)*r
    orb(g,[0x8fb34a,0xa3c257,0x7ba443][k%3],u,h-1+k*.42,v,1.6,1.4,1.5)
  }
}

function woods(base,y,random,solids,snow){
  const used=[]
  // Trees: spruce, pine and birch at every size, the young ones under the old. The compass line stays clear.
  for(let i=0;i<2000;i++){
    const a=random()*6.28,r=13.5+random()*60
    const [x,z]=i<900?[Math.cos(a)*r,Math.sin(a)*r]:trail(12+random()*185,(random()-.5)*90)
    const [t,d]=along(x,z),dl=(cz*x-cx*z)/len,s=.5+random()*.85
    if(Math.hypot(x,z)<13.5||Math.hypot(x-cx,z-cz)<6||t>-4&&t<len&&(Math.abs(dl)<4.4||Math.abs(d)<3.6)||
       Math.abs(x-bx+3)<3.5&&Math.abs(z-bz+7)<8.5||Math.hypot(x+10,z+12)<4.5||
       K.sticks.some(q=>Math.hypot(x-(q.x-K.camp.x),z-(q.z-K.camp.z))<3)||
       used.some(([u,v,w])=>(u-x)**2+(v-z)**2<(2.2+w*1.6)**2))continue
    used.push([x,z,s])
    const g=group(base,x,y(x,z),z,a)
    g.scale.setScalar(s)
    solids.push(post(K.camp.x+x,K.camp.z+z,.25*s,999))
    const kind=bog(t,d)?.6+random()*.4:random()
    ;(kind<.48?spruceTree:kind<.72?pineTree:birchTree)(g,snow,random)
  }
  // Undergrowth: ferns and blueberry, moss, stumps, rocks and fallen logs. None of it blocks the way.
  for(let i=0;i<1500;i++){
    const a=random()*6.28,r=9+random()*62
    const [x,z]=i<1000?[Math.cos(a)*r,Math.sin(a)*r]:trail(10+random()*120,(random()-.5)*40)
    const [t,d]=along(x,z),R=Math.hypot(x,z)
    if(t>-2&&t<len&&Math.abs(d)<1.9||Math.abs(x-bx+3)<2.5&&Math.abs(z-bz+7)<7.5||Math.hypot(x+10,z+12)<3.4||
       R<11.5||R<16&&random()<.6||K.sticks.some(q=>Math.hypot(x-(q.x-K.camp.x),z-(q.z-K.camp.z))<1.6))continue
    const g=group(base,x,y(x,z),z,a),k=random(),sz=.7+random()*.6
    if(bog(t,d)){ // sedge tufts and cotton grass on the wet stretch
      for(let j=0;j<7;j++)spire(g,snow?0xc4ae78:j%2?0x9aa94c:0x7f9440,Math.cos(j*.9)*.15,.15,Math.sin(j*.9)*.15,.09,(snow?.32:.5)*sz,.09).rotation.set(Math.sin(j*.9)*.45,0,-Math.cos(j*.9)*.45)
      if(!snow&&random()<.5)for(let j=0;j<3;j++){cyl(g,0x8c9a4c,j*.2-.2,.35,.15,.025,.7,.025);orb(g,white,j*.2-.2,.72,.15,.14,.16,.14)}
    }else if(k<.3&&snow){ // a young juniper in its snow cap
      spire(g,0x2d5440,0,.55*sz,0,.8*sz,1.3*sz,.8*sz);spire(g,0xeef4f7,0,.85*sz,0,.55*sz,.6*sz,.55*sz)
    }else if(k<.3){ // fern: fronds fanned out from the middle
      for(let j=0;j<7;j++){
        const b=j*.9,f=spire(g,j%2?0x6f9c3c:0x5b8a33,Math.cos(b)*.45*sz,.32*sz,Math.sin(b)*.45*sz,.42*sz,1.3*sz,.14*sz)
        f.rotation.set(Math.sin(b)*1.05,0,-Math.cos(b)*1.05)
      }
    }else if(k<.55){ // blueberry and heather
      for(let j=0;j<3;j++)orb(g,snow?0xe8eef2:j%2?0x3f6b33:0x4e7a37,j*.45-.45,.2,(j%2)*.35,.9*sz,.55*sz,.8*sz)
      if(!snow&&random()<.4)for(let j=0;j<4;j++)orb(g,0x2b3a8a,j*.22-.35,.42,.2+(j%2)*.1,.09,.09,.09)
    }else if(k<.72){ // moss cushion or snow drift: a low flat cap, sunk so slopes never show its rim
      orb(g,snow?0xf1f5f8:random()<.5?0x6f9a35:0x86a83e,0,-.05,0,1.6*sz,.3,1.3*sz)
    }else if(k<.84){ // rock with moss or snow on top
      orb(g,random()<.5?0x8a8c86:0x767a74,0,.12,0,1.1*sz,.75*sz,.9*sz).rotation.set(random(),random(),0)
      orb(g,snow?0xf0f4f7:0x6c9636,0,.3*sz+.12,0,.8*sz,.22,.65*sz)
    }else if(k<.92){ // stump with its pale cut
      cyl(g,0x5c3d2b,0,.12,0,.55*sz,.75,.55*sz)
      cyl(g,snow?0xf0f4f7:0xd9b47c,0,.5,0,.48*sz,.03,.48*sz)
      if(!snow&&random()<.5)for(const s of sides)orb(g,0xc63a2a,s*.5,.12,.3,.22,.12,.22)
    }else{ // fallen log along the slope, sunk a little, with moss or snow on top
      const L=4+random()*4,l=lay(base,y,x,z,a,L,.18*sz)
      g.removeFromParent()
      cyl(l,0x6a4934,0,0,0,.5*sz,L,.5*sz).rotation.z=Math.PI/2
      cyl(l,0xb88e5e,L/2,0,0,.42*sz,.04,.42*sz).rotation.z=Math.PI/2
      orb(l,snow?0xf0f4f7:0x6f9a35,random()-.5,.22*sz,0,L*.6,.2,.38*sz)
    }
  }
}

// Vertex-coloured forest floor and trail follow the streamed height field.
function ground(root,y,random,snow){
  const positions=[],colors=[],indices=[]
  function strip(n,m,sample){
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [x,z,lift,color]=sample(i,j/m),k=positions.length/3
      positions.push(x,y(x,z)+lift,z)
      colors.push(...new T.Color(color).multiplyScalar(.93+.12*random()).toArray())
      if(i&&j)indices.push(k-m-2,k-1,k,k-m-2,k,k-m-1)
    }
  }
  strip(62,96,(i,t)=>{
    const a=t*Math.PI*2,r=i*(1+.04*Math.sin(a*7)+.05*Math.cos(a*4)),x=r*Math.cos(a),z=r*Math.sin(a)
    return [x,z,.07-Math.max(0,i-58)*.12,floorColor(x,z,snow)]
  })
  // The path starts at the edge of the clearing; its edges take the floor colour so it blends in.
  strip(170,6,(t,f)=>{
    const [x,z]=trail(t+9,(f-.5)*(2.3+random()*.5)),edge=f===0||f===1
    const mid=snow?lerp(0xc9c3b6,0xb2ab9c,random()):lerp(0x7d5c3a,0x6e5236,random())
    return [x,z,.1,edge||t<1?floorColor(x,z,snow):mid]
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true,roughness:1}))
  mesh.receiveShadow=true;mesh.userData.own=mesh.userData.tileGeometry=true;root.add(mesh)
}

// Weathered planks on two stringers across the wet stretch, every segment following the ground.
function boardwalk(base,y,random){
  const from=14,to=47,step=2.4
  for(let t=from;t<to;t+=step){
    const [x0,z0]=trail(t),[x1,z1]=trail(t+step),a=yaw(x1-x0,z1-z0)
    const seg=lay(base,y,(x0+x1)/2,(z0+z1)/2,a,step+.05,.2)
    for(const s of sides){
      box(seg,0x5a4636,0,-.06,s*.6,step+.05,.12,.14)
      box(seg,0x4a3a2e,-step/2,-.25,s*.6,.16,.5,.16)
    }
    for(let k=0;k<5;k++)box(seg,[0x9a8164,0x8c7358,0xa48b6b][Math.floor(random()*3)],-step/2+.24+k*.48,.03,0,.42,.07,1.6+random()*.12).rotation.y=(random()-.5)*.06
  }
}

function bench(base,y,x,z,a,kind){
  const g=group(base,x,y(x,z),z,a)
  if(kind){ // a split log on two short stumps
    for(const s of sides)cyl(g,0x5c3d2b,s*.75,.18,0,.36,.42,.36)
    box(g,0x9c7650,0,.43,0,2.2,.1,.46)
    cyl(g,0x6a4934,0,.33,0,.44,2.2,.44).rotation.z=Math.PI/2
  }else{ // a whole log seat, its cut ends pale
    cyl(g,0x6a4934,0,.3,0,.6,2.6,.6).rotation.z=Math.PI/2
    for(const s of sides)cyl(g,0xd9b47c,s*1.31,.3,0,.52,.03,.52).rotation.z=Math.PI/2
    for(const s of sides)box(g,0x4a3328,s*.8,.08,0,.14,.16,.7)
  }
}
function coneTent(base,y,x,z,a,color){ // a round forest tent on poles that stick out at the top
  const g=group(base,x,y(x,z),z,a)
  spire(g,color,0,1.45,0,3.4,3.2,3.4)
  spire(g,0x2f6038,0,2.35,0,1.55,1.45,1.55)
  for(let k=0;k<4;k++){const b=k*1.57+.4;cyl(g,0x5c3d2b,Math.cos(b)*.12,3.2,Math.sin(b)*.12,.06,1,.06).rotation.set(Math.sin(b)*.35,0,-Math.cos(b)*.35)}
  box(g,0x26332f,1.06,.55,0,.5,1.1,.8).rotation.z=.47 // the door
  for(let k=0;k<6;k++){const b=k*1.05;cyl(g,0x4a3328,Math.cos(b)*1.75,.06,Math.sin(b)*1.75,.06,.3,.06)}
}
function aTent(base,y,x,z,a){
  const g=group(base,x,y(x,z),z,a)
  for(const s of sides)box(g,0xcdbb8e,s*.8,.95,0,.08,2.2,3.2).rotation.z=s*.72
  for(let i=0;i<8;i++)box(g,0xb9a67a,0,.15+i*.24,1.6,1.9-i*.24,.24,.05)
  box(g,0x3b3a33,0,.5,1.62,.5,.8,.04)
  cyl(g,0x5c3d2b,0,1.75,0,.08,3.5,.08).rotation.x=Math.PI/2
  for(const v of sides)cyl(g,0x5c3d2b,0,.9,v*1.7,.08,1.8,.08)
}
function woodpile(base,y,x,z,a){
  const g=group(base,x,y(x,z),z,a)
  for(let r=0;r<3;r++)for(let k=0;k<4-r;k++){
    const l=cyl(g,k%2?0x7a5236:0x8a5e3c,(k-(3-r)/2)*.36,.2+r*.32,0,.34,1.3,.34);l.rotation.x=Math.PI/2
    cyl(g,0xd9b47c,(k-(3-r)/2)*.36,.2+r*.32,.66,.3,.02,.3).rotation.x=Math.PI/2
  }
  cyl(g,0x5c3d2b,1.5,.3,.2,.6,.6,.6)
  box(g,0x6a4934,1.55,.85,.2,.07,.7,.07).rotation.z=.3
  box(g,0x9aa3a8,1.45,1.15,.2,.08,.12,.3).rotation.z=.3
}

function board(g,text,w,h,bg='#154d43',fg='#ffefc2'){
  box(g,bark,0,h/2,0,.17,h,.17)
  box(g,cedar,0,h,0,w+.18,.62,.18)
  for(const s of sides)sign(g,text,0,h,.1*s,w,.48,bg,fg).rotation.y=s<0?Math.PI:0
}

function hearth(g,base){
  cyl(base,0x3d3431,0,.04,0,2.3,.12,2.3) // ash bed
  for(let i=0;i<14;i++){
    const a=i/14*6.28,k=i%3
    orb(base,[0x8d8983,0x77746f,0xa29d94][k],Math.cos(a)*1.25,.14,Math.sin(a)*1.25,.62-k*.06,.42+k*.05,.5).rotation.y=-a
  }
  for(let i=0;i<5;i++){ // charred logs leaning into the middle
    const a=i*1.26,l=group(base,Math.cos(a)*.42,.22,Math.sin(a)*.42,-a)
    cyl(l,i%2?0x3a2a22:0x4a3328,0,0,0,.2,1.15,.2).rotation.set(0,0,Math.PI/2-.35)
  }
  // Tripod with the kettle over the fire.
  for(let i=0;i<3;i++){
    const a=i*2.09+.4,u=Math.cos(a),v=Math.sin(a) // legs lean in to meet above the kettle
    cyl(base,0x5c3d2b,u*.52,1.12,v*.52,.07,2.5,.07).rotation.set(-v*.43,0,u*.43)
  }
  cyl(base,0x2a2c2e,0,1.95,0,.02,.6,.02)
  cyl(base,0x2a2c2e,0,1.48,0,.42,.36,.42)
  const flames=group(g,0,.12,0)
  for(let j=0;j<7;j++){
    const a=j*.9,f=spire(flames,j%2?0xff5a1a:0xff8a24,Math.cos(a)*.32,.4,Math.sin(a)*.32,.4,.75+(j%3)*.15,.4)
    f.rotation.set(Math.sin(a)*.25,0,-Math.cos(a)*.25)
  }
  spire(flames,0xff9a2a,0,.6,0,.62,1.2,.62)
  spire(flames,0xffd94a,0,.55,0,.36,.95,.36)
  for(let j=0;j<5;j++)orb(flames,0xff7a20,Math.cos(j*1.3)*.6,.06,Math.sin(j*1.3)*.6,.16,.08,.16)
  batch(flames)
  const glow=known(new T.PointLight(0xff9a38,13,7))
  glow.position.y=1.3;flames.add(glow)
  return flames
}

function lantern(g,x,y,z){
  const l=group(g,x,y,z)
  cyl(l,0xffcf5a,0,0,0,.235,.312,.235)
  for(const s of sides){
    cyl(l,ink,0,s*.175,0,.3,.065,.3)
    box(l,ink,s*.132,0,0,.018,.411,.026)
  }
  spire(l,ink,0,.248,0,.328,.13,.328)
  cyl(l,ink,0,.377,0,.025,.18,.025)
}
function fieldKitchen(base,y,solids){
  const x=1,z=-7.65,a=-.14,h=y(x,z),g=group(base,x,h,z,a)
  // Two slopes of the flysheet, supported above the table and bench.
  for(const d of sides){
    box(g,d===1?0x597459:0x465f44,d*1.36,2.966,0,2.854,.073,4.14).rotation.z=-d*.277
    for(const s of sides){
      cyl(g,bark,d*2.612,.951,s*1.915,.125,3.346,.125)
      box(g,cedar,d*2.612,2.53,s*1.915,.15,.227,.162)
      box(g,bark,d*1.029,.401,s*.344,.105,.847,.105)
    }
    lantern(g,2.262*d,2.221,1.836)
    box(g,ink,2.266*d,2.66,1.85,.813,.07,.07)
    const cup=group(g,.755*d,.855,.26)
    cyl(cup,0xa53827,0,.113,0,.183,.22,.183)
    cyl(cup,0x542a24,0,.226,0,.157,.01,.157)
    box(cup,0xa53827,.108,.103,0,.087,.102,.049)
    box(g,d===1?0x79613b:0x765030,1.484*d,.285,-1.23,.687,.57,.642)
    for(const f of sides)box(g,ink,1.484*d+f*.23,.293,-1.23,.065,.601,.681)
  }
  for(let i=0;i<5;i++)box(g,cedar,0,.809,(i-2)*.211,2.815,.099,.201)
  cyl(g,ink,.367,1.172,-.205,.206,.641,.206)
  cyl(g,white,.367,1.465,-.205,.214,.102,.214)
  cyl(g,white,-.202,.902,.066,.619,.061,.619)
  for(let j=0;j<3;j++)orb(g,0xd78f34,-.24+.096*j,.976,.061,.17,.138,.341)
  solids.push(slab(K.camp.x+x,K.camp.z+z,2.8,1.08,h+.86,a))
}
function canvasTent(g){
  box(g,0x283839,0,.14,0,3.8,.12,4.6)
  for(const s of sides){
    box(g,0x426053,s*.97,1.3,0,.1,3,4.74).rotation.z=s*.7
    for(const z of [-2.32,0,2.32])box(g,white,s*.99,1.34,z,.15,3.15,.09).rotation.z=s*.7
    for(const z of sides){
      box(g,bark,s*2.85,.27,z*2,.1,.48,.1)
      box(g,white,s*2.24,.7,z*2,.03,1.56,.03).rotation.z=s*.89
    }
    for(let i=0;i<14;i++){
      const width=(14-i)*.134
      if(s<0)box(g,0x7d8e5c,0,.27+i*.16,s*2.25,width*2,.17,.07)
      if(s>0)for(const d of sides)box(g,0x819567,d*width*.75,.27+i*.16,2.31,width*.52,.17,.06)
    }
  }
  cyl(g,cedar,0,2.47,0,.13,5.25,.13).rotation.x=Math.PI/2
  box(g,0x337365,.3,.28,1.05,1.1,.18,2.2)
  orb(g,white,.3,.5,.5,.97,.32,.6)
  for(let i=0;i<5;i++)box(g,i%2?0xa7502c:amber,.3,.381,1.03+i*.217,1.142,.052,.218)
  lantern(g,0,1.981,2.313)
  // The tent light follows the mission's tent visibility.
  const light=known(new T.PointLight(0xffb345,4.5,3.9))
  light.position.set(0,1.35,1.42);g.add(light)
  batch(g)
}

export function buildCamp(root,parts,height,snow){
  let seed=944
  const random=()=>(seed=seed*16807%2147483647)/2147483647
  const g=group(root,K.camp.x,0,K.camp.z),base=group(g),solids=[]
  g.name=K.camp.name
  const y=(x,z)=>height(K.camp.x+x,K.camp.z+z)
  function at(parent,q,a=0){
    const [x,z]=local(q)
    return group(parent,x,y(x,z),z,a)
  }
  ground(g,y,random,snow)
  woods(base,y,random,solids,snow)
  parts.fire=hearth(at(g,K.fire),at(base,K.fire))
  // Seats around the fire (the trail side stays open), more tents, firewood and the boardwalk in.
  const seats=[]
  ;[[25,1],[95,0],[205,1],[275,0]].forEach(([deg,kind])=>{
    const a=deg*Math.PI/180,x=Math.cos(a)*3.3,z=Math.sin(a)*3.3
    bench(base,y,x,z,yaw(-z,x),kind)
    // Whoever sits here looks into the fire.
    seats.push(seat(K.camp.x+x,K.camp.z+z,Math.atan2(x,z),0,0,y(x,z)+(kind?.49:.6),kind?2.2:2.6,0,{r:1.1,view:'lõkke ääres'}))
  })
  setBenches('kutse',seats)
  coneTent(base,y,-3,11.5,yaw(3,-11.5),0x3f7a4a)
  aTent(base,y,11.5,3,Math.atan2(-11.5,-3))
  for(const [x,z,w,d] of [[-3,11.5,3.2,3.2],[11.5,3,2.2,3.6]])solids.push(slab(K.camp.x+x,K.camp.z+z,w,d,y(x,z)+2))
  fieldKitchen(base,y,solids)
  woodpile(base,y,-5.2,-2.6,.9)
  const pack=group(base,-4.18,y(-4.18,-.54),-.54,1.398)
  box(pack,0x4d5539,0,.49,0,.69,.906,.401)
  box(pack,0x697555,0,.368,.22,.543,.501,.143)
  cyl(pack,0x56545a,0,1.024,0,.287,.884,.287).rotation.z=Math.PI/2
  for(const d of sides)box(pack,ink,d*.19,.797,.16,.069,.747,.112)
  // Tufts and a few flowers on the clearing, kept off the fire, the seats and the paths.
  for(let i=0;i<160;i++){
    const a=random()*6.28,r=5.5+random()*8.5,x=Math.cos(a)*r,z=Math.sin(a)*r,[t,d]=along(x,z)
    if(t>0&&Math.abs(d)<2||[[-3,11.5],[11.5,3],[8,-5],[8,-.8],[4,8],[-4.4,-7.5],[1,-7.65],[-5.2,-2.6],[bx-3,bz-7]].some(([u,v])=>Math.hypot(x-u,z-v)<3.2))continue
    const f=group(base,x,y(x,z),z,a)
    for(let j=0;j<4;j++)spire(f,snow?0xc4ae78:j%2?0x8fae4a:0x76983f,Math.cos(j*1.6)*.1,.12,Math.sin(j*1.6)*.1,.08,snow?.25:.38,.08).rotation.set(Math.sin(j*1.6)*.4,0,-Math.cos(j*1.6)*.4)
    if(!snow&&random()<.35)orb(f,random()<.5?0xffe14a:0xf4f1ea,.12,.36,0,.13,.06,.13)
  }
  boardwalk(base,y,random)
  const pad=at(base,K.tent,-.8)
  for(let i=-5;i<=5;i++)box(pad,cedar,i*.37,.09,0,.35,.08,4.8)
  for(const s of sides)for(const z of sides)cyl(pad,white,1.95*s,.3,z*2.4,.11,.5,.11)
  parts.tent=at(g,K.tent,-.8);canvasTent(parts.tent)
  board(group(base,8,y(8,-.8),-.8,-1.32),'TELK',1.25,1.45)
  const spring=at(base,K.spring,.3)
  cyl(spring,0x218b98,0,.1,0,3.5,.1,3.5)
  cyl(spring,0x4abebc,0,.16,0,2.6,.04,2.6)
  for(let j=0;j<16;j++){
    const a=j*.393,h=.28+random()*.7
    orb(spring,j%2?0x839394:0x516865,Math.cos(a)*1.72,.21,Math.sin(a)*1.72,.91,h,.86)
  }
  for(const s of sides)box(spring,bark,.43*s,.66,-1.45,.17,1.2,.17)
  box(spring,cedar,0,1.3,-1.45,1.18,.18,.28)
  cyl(spring,ink,0,1.1,-1,.21,1).rotation.x=Math.PI/2
  cyl(spring,0x89e6eb,0,.65,-.53,.14,.94,.14)
  board(group(spring,-1.75,0,-1.25),'ALLIKAS',1.85,1.9)
  box(spring,0x4c6034,2.4,.45,0,1.03,.8,.86)
  for(const dx of [-.38,.38])box(spring,cedar,2.4+dx,.45,0,.11,.87,.91)
  parts.crate=group(at(g,K.spring,.3),2.4,1.08,0)
  box(parts.crate,amber,0,0,0,.84,.42,.55);box(parts.crate,white,0,0,0,.11,.44,.57)
  board(at(base,K.post,-1.85),'KOMPASS  '+K.leg.bearing+'°',2.45,2)
  const finish=at(base,K.checkpoint,2.25)
  board(finish,'KP  01',2.25,2.6,'#a33919','#ffffff')
  for(const s of sides){
    cyl(finish,bark,s*1.6,1.67,0,.12,3.34,.12)
    box(finish,white,s*1.6,2.24,0,.5,1.84,.5)
    for(const v of [1.6,2.8])box(finish,0xff6216,s*1.6,v,0,.53,.6,.53)
  }
  const bus=coach(g,1,'62','PATAREI',true,true)
  bus.position.set(bx-3,y(bx-3,bz-7),bz-7)
  solids.push(slab(K.campStop.x-3,K.campStop.z-7,2.55,12,bus.position.y+3))
  board(group(base,bx-.55,y(bx-.55,bz-2),bz-2,1.8),'62   TAGASI LINNA',2.9,2.65)
  const gate=group(base,-4.4,y(-4.4,-7.5),-7.5,-.4)
  board(gate,'KÕRVEMAA',3.65,2.55)
  sign(gate,'M E T S A L A A G E R',0,2.05,.11,3.4,.45,'#f2c35d','#183832')
  for(const s of sides)box(gate,bark,1.58*s,1.45,0,.17,2.9,.18)
  for(const s of sides){
    box(gate,cedar,s*1.017,3.113,0,2.182,.135,.814).rotation.z=-s*.251
    lantern(gate,1.933*s,2.36,0)
  }
  batch(base)
  setExtras('kutse',solids)
  parts.sticks=K.sticks.map(q=>{
    const stick=at(g,q,random()*3)
    for(let i=-1;i<=1;i++)cyl(stick,bark,i*.16,.23,0,.16,1.45,.16).rotation.x=Math.PI/2
    for(const s of sides)box(stick,amber,0,.22,s*.4,.54,.24,.1)
    batch(stick)
    sign(stick,'OKSAD',0,1.11,0,1.42,.42,'#ffb637','#372112',true)
    return stick
  })
  return g
}
