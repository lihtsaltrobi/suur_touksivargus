// Kõrvemaa. The same seeded glade borders both the outward and return trips.
import {T,box,cyl,group,orb,spire,batch,sign,ink,white} from './art.js'
import {coach} from './buses.js'
import {post,slab,setExtras} from './props-rules.js'
import * as K from './kutse-rules.js'

const bark=0x664335,cedar=0xab6d3e,spruce=0x174d45,amber=0xff9926
const local=q=>[q.x-K.camp.x,q.z-K.camp.z]
const [cx,cz]=local(K.checkpoint),len=Math.hypot(cx,cz)
const [bx,bz]=local(K.campStop)
const sides=[-1,1]
const bend=t=>Math.sin(t*.082)*2.1
const trail=(t,d=0)=>[(cx*t+cz*(d+bend(t)))/len,(cz*t-cx*(d+bend(t)))/len]

function woods(base,y,random,solids,snow){
  const used=[]
  // Cut a corridor along the compass bearing. Keep the sticks in small gaps.
  for(let i=0;i<1150;i++){
    const a=random()*6.28,r=16+random()*58
    const [x,z]=i<460?[Math.cos(a)*r,Math.sin(a)*r]:trail(15+random()*185,(random()-.5)*95)
    const t=(cx*x+cz*z)/len,d=(cz*x-cx*z)/len
    if(Math.hypot(x,z)<16||Math.hypot(x-cx,z-cz)<6||t>0&&t<len&&Math.abs(d)<4.4||
       Math.abs(x-bx+3)<3&&Math.abs(z-bz+7)<8||
       K.sticks.some(q=>Math.hypot(x-(q.x-K.camp.x),z-(q.z-K.camp.z))<3)||
       used.some(([u,v])=>(u-x)**2+(v-z)**2<18))continue
    used.push([x,z])
    const g=group(base,x,y(x,z),z,a),s=.68+random()*.72,kind=random()
    g.scale.setScalar(s)
    solids.push(post(K.camp.x+x,K.camp.z+z,.25*s,999))
    if(kind<.53){
      cyl(g,bark,0,1.9,0,.42,4.4,.42)
      for(let j=0;j<3;j++){
        const w=4.8-j*1.12,h=5-j*.6
        spire(g,[0x133e39,0x1b5844,0x287458][j],0,4.3+j*2.15,0,w,h,w)
        if(snow)spire(g,0xe1eef0,0,4.93+j*2.15,0,w*.84,h*.84,w*.84)
      }
    }else{
      const birch=kind>.81,h=birch?6:9
      cyl(g,birch?0xeedec1:0x995332,0,h/2-.2,0,.32,h+.65,.32)
      if(birch)for(let k=0;k<5;k++)box(g,ink,0,k+.6,0,.34,.12,.17).rotation.y=k*2
      for(let j=0;j<3;j++){
        const u=Math.cos(j*2.4),v=Math.sin(j*2.4)
        orb(g,birch?0x96ad43:j?0x346541:0x214930,u,h+j,v,3.8,birch?4:2.9,3.7)
        if(snow)orb(g,0xd4e5e6,u,h+j+(birch?1.45:1.04),v,3.45,1.1,3.4)
      }
    }
    if(random()<.54){
      const size=random()
      orb(g,snow?0xc2d5de:0x637b36,1,.25,0,2.4+size,1.4+size,2.2)
      orb(g,0x718078,-1,.17,1,1.45,1.1,1.6)
      for(let j=0;j<4;j++)spire(g,0x5d924b,1+j*.29,.44,1,.36,.91,.38).rotation.z=random()-.5
    }
    if(Math.abs(d)>9&&Math.hypot(x,z)>25&&random()<.22)
      orb(g,snow?0xe2e8ee:0x4b6a36,0,-.8,0,11,3+random()*3,10)
  }
}

// Vertex-coloured dirt, moss and snow follow the streamed height field.
function ground(root,y,random,snow){
  const positions=[],colors=[],indices=[]
  function strip(n,m,sample){
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [x,z,lift,color]=sample(i,j/m),k=positions.length/3
      positions.push(x,y(x,z)+lift,z)
      colors.push(...new T.Color(color).multiplyScalar(.88+.21*random()).toArray())
      if(i&&j)indices.push(k-m-2,k-1,k,k-m-2,k,k-m-1)
    }
  }
  const soil=snow?0xa69c86:0xc29260
  strip(33,72,(i,t)=>{
    const a=t*Math.PI*2,r=i*(1+.07*Math.sin(a*7)+.09*Math.cos(a*4))
    return [r*Math.cos(a),r*Math.sin(a),.055-Math.max(0,i-29)*.1,
      i<5?soil:snow?0xd4e4eb:i<16?0x92a751:0x718b46]
  })
  strip(173,6,(t,f)=>[...trail(t,(f-.5)*(3.1+random()*.65)),.095,f===0||f===1?snow?0xe3ede9:0x88713d:soil])
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true}))
  mesh.receiveShadow=true;mesh.userData.own=mesh.userData.tileGeometry=true;root.add(mesh)
}

function board(g,text,w,h,bg='#154d43',fg='#ffefc2'){
  box(g,bark,0,h/2,0,.17,h,.17)
  box(g,cedar,0,h,0,w+.18,.62,.18)
  for(const s of sides)sign(g,text,0,h,.1*s,w,.48,bg,fg).rotation.y=s<0?Math.PI:0
}

function hearth(g,base){
  cyl(base,0x493432,0,.09,0,2,.07,2)
  for(let i=0;i<13;i++){
    const a=i/13*6.28
    orb(base,i%2?0x7d7772:0x999288,Math.cos(a),.2,Math.sin(a),.53,.39,.55)
  }
  for(const s of sides){
    const l=group(base,s*2.9,.45,0)
    cyl(l,bark,0,0,0,.51,2.65,.51).rotation.x=Math.PI/2
    for(const z of sides)cyl(l,0xe8b475,0,0,z*1.33,.4,.02,.4).rotation.x=Math.PI/2
    for(const z of sides)cyl(l,cedar,0,-.24,z*.93,.25,.32,.25)
    for(let i=0;i<2;i++)cyl(base,bark,0,.22+i*.18,s*(.22-i*.1),.18,1.35,.18).rotation.set(0,i*1.5,Math.PI/2,'YXZ')
  }
  const flames=group(g,0,.27,0)
  for(let j=0;j<9;j++){
    const f=spire(flames,j%2?0xff6419:0xffc635,Math.cos(j*2.4)*.36,.45,Math.sin(j*2.4)*.36,.54,.8+j*.08,.54)
    f.rotation.z=Math.sin(j)*.34
  }
  spire(flames,0xff7322,0,.85,0,.9,1.8,.9)
  batch(flames)
  const glow=new T.PointLight(0xff9a38,13,7)
  glow.position.y=1.3;flames.add(glow)
  return flames
}

function canvasTent(g){
  box(g,0x283839,0,.14,0,3.8,.12,4.6)
  for(const s of sides){
    box(g,0xd97525,s*.97,1.3,0,.1,3,4.74).rotation.z=s*.7
    for(const z of [-2.32,0,2.32])box(g,white,s*.99,1.34,z,.15,3.15,.09).rotation.z=s*.7
    for(const z of sides){
      box(g,bark,s*2.85,.27,z*2,.1,.48,.1)
      box(g,white,s*2.24,.7,z*2,.03,1.56,.03).rotation.z=s*.89
    }
    for(let i=0;i<14;i++){
      const width=(14-i)*.134
      box(g,s>0?0x2a3432:0xb34a25,0,.27+i*.16,s*2.25,width*2,.17,.07)
      if(s>0)for(const d of sides)box(g,amber,d*width*.75,.27+i*.16,2.31,width*.52,.17,.06)
    }
  }
  cyl(g,cedar,0,2.47,0,.13,5.25,.13).rotation.x=Math.PI/2
  box(g,0x337365,.3,.28,1.05,1.1,.18,2.2)
  orb(g,white,.3,.5,.5,.97,.32,.6)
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
  const pad=at(base,K.tent,-.8)
  for(let i=-5;i<=5;i++)box(pad,cedar,i*.37,.09,0,.35,.08,4.8)
  for(const s of sides)for(const z of sides)cyl(pad,white,1.95*s,.3,z*2.4,.11,.5,.11)
  parts.tent=at(g,K.tent,-.8);canvasTent(parts.tent)
  board(group(base,6,y(6,-2),-2,-.77),'TELK',1.25,1.45)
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
  const gate=group(base,-2,y(-2,-6),-6,-.6)
  board(gate,'KÕRVEMAA',3.65,2.55)
  sign(gate,'M E T S A L A A G E R',0,2.05,.11,3.4,.45,'#f2c35d','#183832')
  for(const s of sides)box(gate,bark,1.58*s,1.45,0,.17,2.9,.18)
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