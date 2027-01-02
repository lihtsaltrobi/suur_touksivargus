// B1508: what Lilleküla stadium builds into its tile (stadium-rules.js): four stands with seat rows, roofs over the
// long ones and the gate's tunnel through the east one; low fences in the corners; the stage at the south end with
// its LED wall and side screens, towers, the light truss, speaker hangs, moving heads and sky beams; flame jets and
// smoke; the band of four (person-art.js pieces); two stewards at the gate; and the crowd as instanced figures.
// stadium.js moves what moves. The stands replace the generic house the grandstand was drawn as (city.js).
import {headingOf} from './facing.js'
import {T,group,box,cyl,orb,sign,batching,walkerSteps,ink} from './art.js'
import {late} from './build-steps.js'
import {floors,grounds,solid} from './city.js'
import {wardrobe} from './crowd.js'
import {moving} from './freeze.js'
import {folk} from './folk.js'
import {stadium,middle,inside,stands,gate,fences,fenceHigh,deck,screen,truss,crowd,rakeAt,standPoint,songs,band,name} from './stadium-rules.js'

// What stadium.js animates, while the tile that holds it is built.
export const parts={now:null}
export let built=0 // how many times a tile built it (tests)
const own=(m,parent)=>{m.userData.own=true;parent.add(m);return m}
const concrete=0xb9b6ae,dark=0x3b3d42,steel=0x7d828c,black=0x141418

// Trees, benches and parked scooters keep off the stadium.
grounds.push((x,z)=>x>-179&&x<17&&z>1803&&z<2113&&inside(x,z))

// Flat shapes from quads in the stadium frame ([u,y,v] corners), one colour, both sides lit.
function quads(g,color,list){
  const pos=[]
  for(const [a,b,c,d] of list)pos.push(...a,...b,...c,...a,...c,...d)
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals()
  const m=own(new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.9,side:T.DoubleSide,flatShading:true})),g)
  m.castShadow=m.receiveShadow=true;return m
}
// One stand: the raked seats, the front wall, the back wall to the roof, the ends; rows of steps; the roof.
// skip: a stretch of s (0..1) where the seats start higher (the gate's tunnel under them), from r0.
function stand(g,still,st,skip){
  const P=(r,s,y)=>{const q=standPoint(st,r,s);return [q.u,y??q.y,q.v]}
  const top=st.roof||st.back+2.5,low=-2,seat=[],front=[],back=[],ends=[]
  const runs=skip?[[0,skip.s0,0],[skip.s0,skip.s1,skip.r0],[skip.s1,1,0]]:[[0,1,0]]
  for(const [s0,s1,r0] of runs){
    seat.push([P(r0,s0),P(r0,s1),P(1,s1),P(1,s0)])
    if(!r0)front.push([P(0,s0,low),P(0,s1,low),P(0,s1),P(0,s0)])
    else{
      // The tunnel: its walls and ceiling under the seats, open to the pitch and to the car park.
      const h=gate.high
      ends.push([P(0,s0,low),P(r0,s0,low),P(r0,s0),P(0,s0,st.front)],[P(0,s1,low),P(r0,s1,low),P(r0,s1),P(0,s1,st.front)])
      quads(g,dark,[[P(r0,s0,h),P(1,s0,h),P(1,s1,h),P(r0,s1,h)]])
      for(const s of [s0,s1])quads(g,dark,[[P(r0,s,low),P(1,s,low),P(1,s,h),P(r0,s,h)]])
      back.push([P(1,s0,h),P(1,s1,h),P(1,s1,top),P(1,s0,top)])
      continue
    }
    back.push([P(1,s0,low),P(1,s1,low),P(1,s1,top),P(1,s0,top)])
  }
  for(const s of [0,1])ends.push([P(0,s,low),P(1,s,low),P(1,s,top),P(0,s,st.front)])
  quads(g,st.seats,seat);quads(g,concrete,front);quads(g,0xd9d6cf,back);quads(g,concrete,ends)
  // Steps: a pale line every two metres of rise, along the stand.
  const n=Math.floor((st.back-st.front)/2)
  for(let i=1;i<n;i++){
    const r=i/n,a=P(r,0),b=P(r,1),len=Math.hypot(b[0]-a[0],b[2]-a[2])
    box(still,0xcfd3da,(a[0]+b[0])/2,a[1]+.06,(a[2]+b[2])/2,st.across?len:.35,.12,st.across?.35:len)
  }
  // Concrete ribs up the outer wall every 8 m, a blue band along it, and the roof at the back.
  const ribs=Math.round(Math.abs(st.v1-st.v0)/8),rib=Math.sign(st.u1-st.u0)*.3
  for(let i=0;i<=ribs;i++){const q=P(1,i/ribs,0);box(still,0xc9c6be,q[0]+(st.across?0:rib),top/2-1,q[2]+(st.across?rib:0),.6,top+2,.6)}
  const ob=P(1,0,9),oe=P(1,1,9),olen=Math.hypot(oe[0]-ob[0],oe[2]-ob[2]),out=Math.sign(st.u1-st.u0)*.35
  box(still,0x1e4b8f,(ob[0]+oe[0])/2+(st.across?0:out),9,(ob[2]+oe[2])/2+(st.across?out:0),st.across?olen:.2,1.4,st.across?.2:olen)
  if(st.roof){
    const rb=P(1,.5,st.roof),rf=P(.25,.5,st.roof),depth=Math.abs(st.u1-st.u0)*.78,len=Math.abs(st.v1-st.v0)+2
    box(still,0x5c6168,(rb[0]+rf[0])/2,st.roof+.25,(rb[2]+rf[2])/2,st.across?len:depth,.5,st.across?depth:len)
    box(still,0xeef0f2,rf[0],st.roof-.2,rf[2],st.across?len:.4,1,st.across?.4:len)
  }
}
// The stand's solid: flat on top at its back height, its rake as the roof one can stand on.
function standSolid(t,base,st,v0,v1){
  const [a,b]=st.across?[(v0+v1)/2,(st.u0+st.u1)/2]:[(st.u0+st.u1)/2,(v0+v1)/2],q=stadium.world(a,b)
  const wide=Math.abs(st.u1-st.u0),long=Math.abs(v1-v0),s=solid(q.x,q.z,st.across?long:wide,st.across?wide:long,base+(st.roof?st.back:st.back+2.5),stadium.a)
  s.roofAt=(x,z)=>{const l=stadium.local(x,z),h=rakeAt(st,l.x,l.z);return base+(h??st.back)}
  t.solids.push(s)
}
function glow(g,color,x,y,z,w,h,d){
  return own(new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color,fog:false,toneMapped:false})),g).translateX(x).translateY(y).translateZ(z)
}
function beamCone(radius,length){
  const cone=new T.Mesh(new T.ConeGeometry(radius,length,16,1,true).translate(0,-length/2,0),
    new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false}))
  cone.visible=false // B2432: lit by stadium.js alone, when somebody is near and there is a concert
  return cone
}
// A guitar on a player's body (as the street singer's in concerts-play.js), coloured.
function guitar(j,color,bass){
  const g=group(j.body,0,1.02,-.22,0)
  box(g,color,.05,0,0,bass?.46:.42,.52,.12);cyl(g,ink,.05,.02,-.07,.12,.02,.12).rotation.x=Math.PI/2
  box(g,0x3a2a1a,-.4,.2,0,bass?.75:.58,.06,.05).rotation.z=.35
}
// One of the crowd: legs (darker), body and arms in one shape, tinted per person by the shirt colour. cheer: both
// hands in the air (shown in a chorus instead of the plain one).
function figureShape(cheer){
  const pos=[],nor=[],col=[]
  const add=(w,h,d,x,y,z,shade,tilt=0)=>{
    const b=new T.BoxGeometry(w,h,d);if(tilt)b.rotateZ(tilt);b.translate(x,y,z)
    const g=b.toNonIndexed();pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array)
    for(let i=0;i<g.attributes.position.count;i++)col.push(shade,shade,shade)
  }
  for(const s of [-1,1])add(.17,.82,.2,s*.11,.41,0,.28)
  add(.44,.6,.25,0,1.12,0,1)
  for(const s of [-1,1])cheer?add(.1,.6,.1,s*.27,1.62,0,.95,-s*.25):add(.1,.58,.11,s*.28,1.1,0,.95)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  return geo
}
// The LED wall's canvas, painted by stadium.js.
function led(){
  const c=document.createElement('canvas');c.width=1024;c.height=420
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return {c,map,key:''}
}

// Trees keep off the pitch and the stands on every tile the stadium touches.
const keeps=[[-45,46],[-15,46],[15,46],[45,46],[75,32],[-68,20]].map(([v,r])=>{const q=stadium.world(0,v);return [q.x,q.z,r]})
floors.push(t=>{for(const k of keeps)if(Math.abs(k[0]-t.x)<150+k[2]&&Math.abs(k[1]-t.z)<150+k[2])t.keep.push(k)})
// B1982: in steps. The stands, the stage, the band and the crowd at once held a console 40 ms as one came near.
floors.push(function*(t){
  if(Math.round(middle.x/300)*300!==t.x||Math.round(middle.z/300)*300!==t.z)return
  built++
  const base=t.height(middle.x,middle.z),g=group(t.g,stadium.x,base,stadium.z,stadium.a),still=group(g)
  g.name='lillekyla-staadion'
  // ---- The stands and their solids; the east one split at the gate.
  for(const st of stands){
    if(late())yield
    const skip=st.id==='east'?{s0:(gate.v-gate.wide/2-st.v0)/(st.v1-st.v0),s1:(gate.v+gate.wide/2-st.v0)/(st.v1-st.v0),r0:(gate.high+.4-st.front)/(st.back-st.front)}:null
    stand(g,still,st,skip)
    if(skip){standSolid(t,base,st,st.v0,gate.v-gate.wide/2);standSolid(t,base,st,gate.v+gate.wide/2,st.v1)}
    else standSolid(t,base,st,st.v0,st.v1)
  }
  if(late())yield
  // The gate's name over the tunnel and the poster beside it.
  sign(g,name.toUpperCase(),gate.u+.5,gate.high+1.6,gate.v,11,1.3,'#1e4b8f','#ffffff').rotation.y=Math.PI/2
  sign(g,band+' · iga õhtu 20–24 · pilet €25 väravas',gate.u+.5,1.9,gate.v-6,6,1.1,'#111117','#ff4fa0').rotation.y=Math.PI/2
  // ---- Corner fences: posts and two rails, low enough to pull oneself over.
  for(const [[u0,v0],[u1,v1]] of fences){
    if(late())yield
    const len=Math.hypot(u1-u0,v1-v0),a=Math.atan2(u1-u0,v1-v0),n=Math.ceil(len/2.5)
    for(let i=0;i<=n;i++)cyl(still,steel,u0+(u1-u0)*i/n,fenceHigh/2,v0+(v1-v0)*i/n,.07,fenceHigh,.07)
    for(const y of [.3,fenceHigh-.08])box(still,steel,(u0+u1)/2,y,(v0+v1)/2,.05,.06,len).rotation.y=a
    const mesh=box(still,0x8a9099,(u0+u1)/2,fenceHigh/2,(v0+v1)/2,.03,fenceHigh-.2,len);mesh.rotation.y=a
    const q=stadium.world((u0+u1)/2,(v0+v1)/2);t.solids.push({...solid(q.x,q.z,.3,len,base+fenceHigh,stadium.a+a),fence:'staadion'})
  }
  if(late())yield
  // ---- The stage: the deck, steps, the drum riser, towers, the roof, the LED wall's frame and the speaker hangs.
  const {u0,u1,v0,v1,high}=deck,du=(u0+u1)/2,dv=(v0+v1)/2
  box(still,black,du,high/2,dv,u1-u0,high,v1-v0)
  box(still,0x2a2a33,du,high+.02,dv,u1-u0-.4,.04,v1-v0-.4)
  box(still,black,0,high+.5,dv+3.5,6,1,4)
  for(const u of [u0-1,u1+1])for(const v of [v0,v1])box(still,steel,u,truss.top/2,v,.6,truss.top,.6)
  for(const v of [v0,v1])box(still,steel,du,truss.top,v,u1-u0+3,.7,.7)
  for(const u of [u0-1,u1+1])box(still,steel,u,truss.top,dv,.7,.7,v1-v0)
  box(still,black,du,truss.top+.6,dv,u1-u0+5,.5,v1-v0+3)
  box(still,black,0,screen.y,screen.v+.25,screen.w+1,screen.h+1,.3)
  for(const s of [-1,1]){
    box(still,black,s*(screen.w/2+4.5),screen.y+1,screen.v-1,8.6,5.8,.3)
    box(still,black,s*(u1+3.2),truss.y-5,v0+1,1.3,8,1.3)
  }
  box(still,black,0,screen.y,v1+2,40,16,2)
  if(late())yield
  yield* batching(still)
  if(late())yield
  t.solids.push(solid(stadium.world(du,dv).x,stadium.world(du,dv).z,u1-u0,v1-v0,base+high,stadium.a))
  // The screens: the wall behind the band and one either side, all showing the same picture.
  const wall=led(),mat=()=>new T.MeshBasicMaterial({map:wall.map,fog:false,toneMapped:false})
  const main=own(new T.Mesh(new T.PlaneGeometry(screen.w,screen.h),mat()),g);main.position.set(0,screen.y,screen.v);main.rotation.y=Math.PI
  for(const s of [-1,1]){
    const side=own(new T.Mesh(new T.PlaneGeometry(8,8*420/1024),mat()),g);side.position.set(s*(screen.w/2+4.5),screen.y+1,screen.v-1.2);side.rotation.y=Math.PI
    side.userData.sharedMap=true
  }
  const strip=glow(g,0xff4fa0,du,high-.15,v0-.03,u1-u0,.12,.06)
  if(late())yield
  // ---- Lights: moving heads under the front truss, four sky beams from the towers.
  const heads=Array.from({length:10},(_,i)=>{
    const pivot=moving(group(g,u0+1+(u1-u0-2)*i/9,truss.y,v0));box(pivot,black,0,.25,0,.5,.5,.5)
    const cone=own(beamCone(2.2,34),pivot);pivot.cone=cone;return pivot
  })
  const sky=[[u0-1,v0],[u1+1,v0],[u0-1,v1],[u1+1,v1]].map(([u,v],i)=>{
    const pivot=moving(group(g,u,truss.top+.8,v)),cone=own(beamCone(1.6,140),pivot)
    cone.rotation.x=Math.PI;pivot.cone=cone;return pivot
  })
  if(late())yield
  // ---- Flame jets along the front of the deck and smoke from its corners (instanced, scaled by stadium.js).
  const flames=own(new T.InstancedMesh(new T.ConeGeometry(.55,1,10).translate(0,.5,0),
    new T.MeshBasicMaterial({color:0xffa53a,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}),8),g)
  flames.userData.spots=Array.from({length:8},(_,i)=>[u0+1.5+(u1-u0-3)*i/7,high,v0+.6])
  const smoke=own(new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xd8d8e0,transparent:true,opacity:.35,depthWrite:false,roughness:1}),6),g)
  smoke.userData.spots=[[u0+2,high,v0+2],[u1-2,high,v0+2],[u0+5,high,v0+5],[u1-5,high,v0+5],[-3,high,v0+3],[3,high,v0+3]]
  for(const m of [flames,smoke]){m.count=0;m.frustumCulled=false}
  // ---- The band: voice at the front, guitar and bass either side, drums on the riser. Nobody in particular.
  // B1703: the band dances and the lights turn inside the frozen tile (freeze.js), so they keep their own matrices.
  const player=function*(u,v,y,seed,look){if(late())yield;const f=moving(group(g,u,y,v,0));const o=yield* walkerSteps(f,look,wardrobe(seed));folk(f,{name:'Bändi liige',model:o,lines:['Laula kaasa!']});return {f,j:o.userData.joints}} // B1920: folk
  const singer=yield* player(0,v0+3,high,2208,0),guitarist=yield* player(-6,v0+4.5,high,3311,2),bassist=yield* player(6,v0+4.5,high,4417,1),drummer=yield* player(0,dv+3,high+1,5519,3)
  cyl(g,ink,0,high+.75,v0+2.5,.04,1.5,.04);orb(g,0x333344,0,high+1.52,v0+2.5,.1,.13,.1)
  guitar(guitarist.j,0xc8202a);guitar(bassist.j,0x1b1b1f,true)
  const kit=group(g,0,high+1,dv+2.1)
  const drum=cyl(kit,0xd0d0d8,0,.35,0,.6,.5,.6);drum.rotation.x=Math.PI/2
  cyl(kit,0xd0d0d8,-.6,.7,.2,.38,.2,.38);cyl(kit,0xd0d0d8,.6,.65,.3,.45,.4,.45);cyl(kit,0xc9a64a,-.9,1.2,.3,.5,.02,.5);cyl(kit,0xc9a64a,.9,1.25,.1,.55,.02,.55)
  // ---- Two stewards in high-visibility vests at the gate, outside.
  for(const s of [-1,1]){
    if(late())yield
    const f=moving(group(g,gate.u+2.2,0,gate.v+s*(gate.wide/2+.6),-Math.PI/2)),o=yield* walkerSteps(f,s>0?1:0,wardrobe(808+s)),j=o.userData.joints
    folk(f,{name:'Korraldaja',model:o,lines:['Pilet palun ette!','Väravad avame õhtul.']}) // B1920
    box(j.body,0xd8ff3a,0,1.15,0,.5,.5,.3)
  }
  // ---- The crowd: bodies in their shirts, heads, arms up (shown in a chorus) and phones (at night).
  if(late())yield
  const people=crowd(),n=people.length;if(late())yield
  const body=figureShape(false),cheer=figureShape(true),head=new T.BoxGeometry(.24,.27,.24).translate(0,1.47,0)
  const phone=new T.PlaneGeometry(.09,.16).translate(.2,2.02,-.06)
  const look=(vertexColors=false)=>new T.MeshStandardMaterial({color:0xffffff,roughness:.9,flatShading:true,vertexColors})
  const mesh=(geo,mat)=>{const m=own(new T.InstancedMesh(geo,mat,n),g);m.frustumCulled=false;m.count=0;return m}
  const crowdParts={body:mesh(body,look(true)),head:mesh(head,look()),arms:mesh(cheer,look(true)),phone:mesh(phone,new T.MeshBasicMaterial({color:0xdde8ff,fog:false,toneMapped:false,side:T.DoubleSide}))}
  const shirts=[0xff4fa0,0x2a2a33,0xf2f2ee,0x3fd0ff,0x1e4b8f,0xffd23f,0x7a1f2b,0x3d7a3d,0x8a8f99,0xff7a2a],skins=[0xf1c7a5,0xe0ac85,0xc68863,0x8d5a3c]
  const c=new T.Color(),points=new Float32Array(n*4)
  for(let i=0;i<n;i++){
    if(late())yield
    const q=people[i],w=stadium.world(q.u,q.v)
    points[i*4]=q.u;points[i*4+1]=q.stand?q.y:t.height(w.x,w.z)-base;points[i*4+2]=q.v
    // Faces the stage from the pitch, the pitch from a stand.
    points[i*4+3]=q.stand?(q.stand==='west'?-Math.PI/2:q.stand==='east'?Math.PI/2:Math.PI):headingOf(-q.u*.3,52-q.v)
    crowdParts.body.setColorAt(i,c.setHex(shirts[(q.seed*7+3)%shirts.length]))
    crowdParts.arms.setColorAt(i,c.setHex(shirts[(q.seed*7+3)%shirts.length]))
    crowdParts.head.setColorAt(i,c.setHex(skins[(q.seed*5)%skins.length]))
  }
  parts.now={g,base,wall,main,strip,heads,sky,flames,smoke,band:{singer,guitarist,bassist,drummer},crowd:{...crowdParts,people,points,n},shown:-1}
})
