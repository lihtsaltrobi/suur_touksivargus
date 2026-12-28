import {way} from '../../room-door.js'
import {T,box,cyl,orb,group,sign,pedestrian,batch,ink,vehicle} from '../../art.js'
import {solid} from '../../city.js'
import {express} from '../../face-art.js'
import {along} from '../../venues.js'
import {wardrobe} from '../../crowd.js'
import {audio} from '../../sound.js'
import {plate,dish} from '../../dish.js'
import {hush,makeNoise,musicVolume} from '../../music.js'
import {door,normal,marker,yard,bpm,beatAt,price,drinks,wobble,moves,dance,beat} from './party.js'
import {hinge} from '../../hinge.js'
import {place as piece,glossy} from '../../furniture-model.js'
import {counter} from '../../furniture-set.js'
// Triinu baar (B846): a roadside bar in Rimmi küla, Antsla vald (B1601), where the party never stops.
export const manifest={name:'Triinu baar',at:along(marker.x,marker.z),icon:'♫',color:0xff4fd8,peaceful:true,city:'Rimmi'}
const neonPink=0xff4fd8,neonCyan=0x3ff6ff,palette=[0xff2fb4,0x2fd9ff,0xffe23f,0x7a3dff,0x37ff8b,0xff6a2f]
const tint=new T.Color()
let w,want,last,pending,wobbleAt,tiles,ball,specks,beams,crowd,staff,timer,girls
// Unlit meshes with their own geometry, so dispose() frees them with the room or the tile.
function glow(g,c,x,y,z,sx,sy,sz,opacity=1){
  const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshBasicMaterial({color:c,transparent:opacity<1,opacity,fog:false}))
  m.userData.own=true;m.userData.tube=opacity===1;m.position.set(x,y,z);g.add(m);return m
}
// B1837: the neon tubes of a place in one draw, each with its own colour: four round every sign, eighteen in the room.
export function join(g){
  const list=[],inv=new T.Matrix4();g.updateWorldMatrix(true,true);inv.copy(g.matrixWorld).invert()
  g.traverse(o=>{if(o.userData.tube)list.push(o)})
  if(list.length<2)return
  const all=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),list.length),m=new T.Matrix4()
  all.userData.own=true;all.name='Neoon'
  list.forEach((o,i)=>{
    const {width,height,depth}=o.geometry.parameters
    all.setMatrixAt(i,m.makeScale(width,height,depth).premultiply(o.matrixWorld).premultiply(inv));all.setColorAt(i,o.material.color)
    o.removeFromParent();o.geometry.dispose();o.material.dispose()
  })
  g.add(all);return all
}
// Answers the whole sign, so that its halo and tubes turn along with it.
function neonSign(root,label,x,y,z,width,height,fg){
  const g=group(root,x,y,z),s=sign(g,label,0,0,0,width,height,'#14061f',fg,false,{own:true}) // its own material, out of the fog (B1706)
  s.material.fog=false
  // A halo behind the lettering pulses slowly, with the odd flicker of an old tube.
  const halo=new T.Mesh(new T.PlaneGeometry(width*1.25,height*1.7),new T.MeshBasicMaterial({color:fg,transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
  halo.userData.own=true;halo.position.set(0,0,-.03);g.add(halo)
  halo.onBeforeRender=()=>{const t=performance.now()/1000;halo.material.opacity=Math.sin(t*23)>.97?.05:.2+.08*Math.sin(t*2.4)}
  for(const d of [-1,1]){glow(g,fg,0,d*(height/2+.05),.02,width+.1,.05,.05);glow(g,fg,d*(width/2+.05),0,.02,.05,height+.1,.05)}
  return g
}
// A small timber house with a gable roof: walls, a diamond box whose top half is the gable (squashed to the pitch)
// and two roof slabs. The house's +z is its front.
function house(g,w,d,h,pitch,wall,roof){
  box(g,0x6b6258,0,-.2,0,w+.2,.5,d+.2)
  box(g,wall,0,h/2,0,w,h,d)
  const s=w/Math.SQRT2,gable=group(g,0,h,0);gable.scale.y=pitch
  box(gable,wall,0,0,0,s,s,d-.02).rotation.z=Math.PI/4
  const a=Math.atan(pitch),rise=w/2*pitch,run=Math.hypot(w/2,rise)+.35
  for(const k of [-1,1])box(g,roof,k*w/4,h+rise/2+.08,0,run,.12,d+.5).rotation.z=-k*a
}
const solidAt=(t,o,w,d,top)=>t.solids.push(solid(o.x,o.z,w,d,top,o.a||0))
// B1601: the yard of the real place. The bar is the mapped stone house; the living quarters are its north wing.
export function scenery(t){
  // The bar door on the east facade: a dark door with a neon frame and the sign above it.
  const g=group(t.g,door.x,t.height(door.x,door.z),door.z,door.a)
  box(g,0x1b1024,0,1.2,.05,1.6,2.4,.1)
  box(g,0x2c1a38,0,1.3,.02,2.4,2.7,.06)
  glow(g,neonCyan,0,2.48,.13,1.7,.05,.05);for(const d of [-1,1])glow(g,neonCyan,d*.83,1.24,.13,.05,2.48,.05)
  orb(g,0xd8b04a,.55,1.15,.13,.07,.07,.07)
  neonSign(g,'Triinu baar',0,4.05,.18,3.6,.78,'#ff4fd8')
  neonSign(g,'24/7 PIDU',0,2.95,.18,1.5,.32,'#3ff6ff');join(g)
  t.keep.push([door.x+normal.x*1.2,door.z+normal.z*1.2,3])
  // The living quarters' door: a step, a little porch roof on two posts and a letterbox.
  const {home,pole,parking,car,workshop,cabins}=yard
  const h=group(t.g,home.x,t.height(home.x,home.z),home.z,home.a)
  box(h,0x4a3426,0,1.05,.04,1,2.1,.08);box(h,0x8d8a84,0,.1,.6,1.8,.2,1.2)
  box(h,0x5b2c22,0,2.55,.75,2.2,.1,1.7).rotation.x=.12
  for(const d of [-1,1])box(h,0xeae2d0,d*.95,1.25,1.4,.1,2.5,.1)
  box(h,0x2f6b3a,1.5,1.05,.15,.36,.3,.2);box(h,0x2f6b3a,-1.3,.9,.12,.7,.25,.2)
  t.keep.push([home.x+1.2*Math.sin(home.a),home.z+1.2*Math.cos(home.a),2.5])
  // The gravel car park by the lane, laid in pieces that follow the ground, with log stops and an old car.
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
    const w=parking.w/2,d=parking.d/3,x=parking.x-parking.w/2+w*(i+.5),z=parking.z-parking.d/2+d*(j+.5)
    box(t.g,0xa29a8a,x,t.height(x,z)+.02,z,w+.05,.1,d+.05)
  }
  for(const dz of [-3.6,-1,1.6]){const x=parking.x-parking.w/2+.5,z=parking.z+dz;cyl(t.g,0x7a5a3a,x,t.height(x,z)+.12,z,.24,2,.24).rotation.x=Math.PI/2}
  const c=group(t.g,car.x,t.height(car.x,car.z),car.z,car.a);vehicle(c,'Car',0x8a1f2b)
  solidAt(t,car,1.9,4.4,t.height(car.x,car.z)+1.4)
  t.keep.push([parking.x,parking.z,7])
  // The roadside sign on two posts, lit on both faces along the lane.
  const p=group(t.g,pole.x,t.height(pole.x,pole.z),pole.z,pole.a)
  for(const d of [-1,1]){cyl(p,0x3b3b44,d*1.7,2.6,0,.16,5.2,.16);t.solids.push(solid(pole.x+d*1.7*Math.cos(pole.a),pole.z-d*1.7*Math.sin(pole.a),.4,.4,t.height(pole.x,pole.z)+5.2,pole.a))}
  box(p,0x14061f,0,4.5,0,3.9,1.5,.12)
  for(const a of [0,Math.PI]){const f=group(p,0,0,0,a);neonSign(f,'Triinu baar',0,4.75,.1,3.3,.66,'#ff4fd8');neonSign(f,'24/7 PIDU · BAAR',0,4.05,.1,2.4,.3,'#3ff6ff')}
  join(p)
  t.keep.push([pole.x,pole.z,3])
  // The workshop: a corrugated shed with a wide garage door to the south and a small window.
  const y=t.height(workshop.x,workshop.z),k=group(t.g,workshop.x,y,workshop.z,workshop.a)
  house(k,workshop.w,workshop.d,workshop.h,.45,0x8f9496,0x5c6366)
  box(k,0x4d5560,0,1.35,workshop.d/2+.03,3.2,2.7,.06);for(let i=1;i<6;i++)box(k,0x3a414a,0,i*.45,workshop.d/2+.07,3.2,.04,.02)
  box(k,0x9fc6d8,-workshop.w/2-.03,1.8,1.5,.04,.8,1.4)
  sign(k,'TÖÖKODA',0,3.1,workshop.d/2+.05,2.2,.42,'#20262e','#f0d27a')
  solidAt(t,workshop,workshop.w,workshop.d,y+workshop.h+workshop.w/2*.45)
  t.keep.push([workshop.x,workshop.z,7],[workshop.x,workshop.z+workshop.d/2+3,4])
  // Four camping cabins in a loose row south of the house, their doors to the lane side.
  cabins.forEach((q,i)=>{
    const y=t.height(q.x,q.z),b=group(t.g,q.x,y,q.z,q.a)
    house(b,q.w,q.d,q.h,.85,[0x8a5a34,0x9b6a3c,0x7c5230,0x93633a][i],0x3d4a34)
    box(b,0x4a3426,.5,.95,q.d/2+.03,.7,1.9,.06);box(b,0xcfe3ea,-.6,1.35,q.d/2+.03,.6,.6,.04)
    box(b,0x6d5034,0,.12,q.d/2+.6,q.w,.12,1.1)
    sign(b,'Kämping '+(i+1),0,q.h+.55,q.d/2+.05,1.1,.26,'#3b2a1c','#f3e6c4')
    solidAt(t,q,q.w,q.d,y+q.h+q.w/2*.85)
    t.keep.push([q.x,q.z,3.4])
  })
}

// The room: 18 × 20 m, the street door behind the player at +z, the DJ at the far end.
function block(g,x,z,width,depth,h,c,y=0){if(c!==null)box(g,c,x,y+h/2,z,width,h,depth);w.solids.push(solid(x,z,width,depth,y+h))}
function room(){
  const g=group(w.root),wall=0x2a1838,trim=0x47285c
  glossy(box(g,0x1a1222,0,-.12,0,18,.24,20),'tile')
  block(g,0,-10.25,18.5,.5,4.8,wall);block(g,0,10.25,18.5,.5,4.8,wall)
  for(const s of [-1,1])block(g,s*9.25,0,.5,21,4.8,wall)
  box(g,0x150c1c,0,4.85,0,19,.2,21)
  for(let z=-8;z<=8;z+=4)box(g,trim,0,4.7,z,18,.12,.3)
  // The street door on the inside.
  way(w,0,10,Math.PI,{half:.8,high:2.4,frame:0x47285c,leaf:0x24122e,glass:0xff4fd8,bg:'#14061f',fg:'#3ff6ff'})
  // Bar counter along the west wall, stools in front, bottles on the back shelves.
  block(g,-6.6,1,1,9,1.08,null)
  counter(g,-6.56,1,9.2,1.16,1.16,{a:Math.PI/2,body:0x5a2d22,top:0xc9a46a,trim:0xd4a15b,n:8})
  for(let z=-3;z<=5;z+=1.6)piece(g,'barstool',{x:-5.5,z,colours:{seat:0xb1263f,trim:0xd4a15b,metal:0x8a8f99}})
  glossy(cyl(g,0xd4a15b,-5.93,.317,1,.053,8.91,.053),'chrome').rotation.x=Math.PI/2
  for(const y of [1.3,1.9,2.5])for(let i=0;i<8;i++)piece(g,'board',{x:-8.8,y:y+.025,z:-2.5+i,a:Math.PI/2,scale:[1,1.3,.8],colours:{board:0x6d4a35,rail:0xa9704a}})
  for(let i=0;i<36;i++)piece(g,'bottle',{x:-8.74,y:[1.3,1.9,2.5][i%3]+.025,z:-2.6+((i*7)%36)*.213,a:Math.PI/2,scale:[1.2,.95+i%5*.07,1.2],colours:{glass:[0x2f8f4e,0xd9a43c,0x8ec9e8,0xb8383f][i%4]}})
  for(const z of [-1.4,1.8,3.8])piece(g,'beers',{x:-6.4,y:1.158,z,a:z})
  // Side tables by the east wall.
  for(const z of [3,6.5])piece(g,'cafe',{x:7.6,z,scale:[1.02,1.53,1.02],colours:{top:0x5a4270,edge:0x3a2a4a}})
  // DJ booth on a low stage, speaker stacks either side.
  block(g,2,-8.6,7,2.6,.3,0x231630)
  block(g,2,-7.75,3.4,.7,1.1,0x101018,.3)
  for(const d of [-1,1]){
    cyl(g,0x2b2b33,2+d*.85,1.43,-7.75,.6,.04,.6)
    cyl(g,neonPink,2+d*.85,1.459,-7.75,.242,.023,.242)
    for(let i=0;i<6;i++)box(g,i%2?neonPink:0x50e0ec,2+d*(.22+i*.199),1.016,-7.391,.095,.15+(i*3%5)*.084,.033)
    for(const y of [.9,2.1]){
      block(g,2+d*3.8,-9.2,1.2,1,1.15,0x0d0d12,y-.6)
      cyl(g,0x3a3a46,2+d*3.8,y,-8.68,.7,.04,.7).rotation.x=Math.PI/2
      cyl(g,ink,2+d*3.8,y,-8.647,.555,.05,.555).rotation.x=Math.PI/2
      cyl(g,0x766583,2+d*3.8,y,-8.618,.26,.042,.26).rotation.x=Math.PI/2
    }
  }
  glow(g,neonPink,2,1.42,-7.38,3.4,.05,.05)
  // The static plate has individual herbs. Include them in the room batch.
  plate(g,.42,-6.45,1.16,-2.4,1.2)
  batch(g)
  neonSign(w.root,'Triinu baar',2,3.6,-9.95,5,1,'#ff4fd8')
  neonSign(w.root,'24/7 PIDU',2,2.75,-9.95,2.2,.42,'#3ff6ff')
  neonSign(w.root,'BAAR',-8.95,3.2,1,2.4,.6,'#ffe23f').rotation.y=Math.PI/2
  // B848: the south end of the counter serves the legendary dish, one plate on show.
  neonSign(w.root,'SEAPRAAD €'+dish.price,-8.95,3.2,-2.4,2.2,.42,'#ffa64a').rotation.y=Math.PI/2
  // Dance floor tiles light up in turn with the beat.
  // B1837: one draw for the thirty, each with its own colour.
  tiles=new T.InstancedMesh(new T.BoxGeometry(1.34,.02,1.34),new T.MeshBasicMaterial({fog:false}),30);tiles.userData.own=true
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)tiles.setMatrixAt(i*5+j,new T.Matrix4().makeTranslation(-1.5+i*1.4,.012,-5.8+j*1.4))
  w.root.add(tiles)
  // The mirror ball, light specks it throws around the room, and four swinging beams.
  const mirror=new T.Mesh(new T.SphereGeometry(.55,26,16),new T.MeshStandardMaterial({color:0xffffff,metalness:.95,roughness:.22,flatShading:true,emissive:0x3a3a4c}))
  mirror.userData.own=true;mirror.position.set(2,3.9,-3);w.root.add(mirror);ball=mirror
  glow(w.root,0x888888,2,4.55,-3,.02,.9,.02);join(w.root)
  const pts=[];for(let i=0;i<90;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,r=4+Math.random()*4.5,s=Math.sqrt(1-u*u);pts.push(Math.cos(a)*s*r,-Math.abs(u)*3.2,Math.sin(a)*s*r)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  specks=new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:.09,transparent:true,opacity:.85,fog:false}))
  specks.userData.own=true;specks.position.copy(mirror.position);w.root.add(specks)
  beams=[-3,-1,1,3].map((x,i)=>{
    const pivot=group(w.root,2+x,4.7,i%2?-1:-5)
    const cone=new T.Mesh(new T.ConeGeometry(.9,4.6,20,1,true).translate(0,-2.3,0),new T.MeshBasicMaterial({color:palette[i],transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}))
    cone.userData.own=true;pivot.add(cone);pivot.cone=cone;return pivot
  })
}
// Staff and a crowd of regulars, dressed by the same wardrobe as the street walkers.
function person(x,z,a,seed){
  const g=group(w.root,x,0,z,a),actor=pedestrian(g,seed%4,wardrobe(seed))
  return {g,actor,joints:actor.userData.joints,move:1+seed%3,phase:(seed*.37)%1,seed}
}
function people(){
  staff={bar:person(-7.9,1,-Math.PI/2,5),dj:person(2,-8.9,Math.PI,8)}
  staff.dj.g.position.y=.3
  orb(staff.dj.joints.head||staff.dj.joints.body,0x111111,0,1.78,0,.5,.18,.3)
  crowd=[]
  const spots=[[-1,-6],[.6,-6.4],[3,-6.2],[5,-5.8],[-1.2,-3.6],[5.6,-3.2],[-.4,-1.4],[1.2,-.8],[4.2,-1],[6.2,-1.6],[3.4,-4],[.4,-4.4]]
  spots.forEach(([x,z],i)=>crowd.push(person(x,z,Math.atan2(x-2,z+3)+((i*1.3)%1-.5),11+i*7)))
}

// Party music on the shared audio context: it follows V and stays silent until the first gesture.
const music={at:0,bar:0,step:0,out:null,owner:null,noise:null}
function envelope(param,t,peak,decay){param.setValueAtTime(peak,t);param.exponentialRampToValueAtTime(.0001,t+decay)}
function voice(ctx,e,t,s){
  const g=ctx.createGain(),nodes=[g];g.connect(music.out)
  const osc=(type,n,detune=0)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=440*2**((n-69)/12);o.detune.value=detune;nodes.push(o);return o}
  const noise=(f,type,len)=>{const src=ctx.createBufferSource(),flt=ctx.createBiquadFilter();src.buffer=music.noise;flt.type=type;flt.frequency.value=f;src.connect(flt);flt.connect(g);nodes.push(src,flt);src.start(t,Math.random()*.5,len);return src}
  let src
  if(e.v==='kick'){
    src=ctx.createOscillator();nodes.push(src);src.frequency.setValueAtTime(150,t);src.frequency.exponentialRampToValueAtTime(45,t+.12)
    envelope(g.gain,t,e.g,.3);src.connect(g);src.start(t);src.stop(t+.32)
  }else if(e.v==='hat'){const len=e.open?.18:.045;envelope(g.gain,t,e.g,len);src=noise(8000,'highpass',len+.02)}
  else if(e.v==='clap'){envelope(g.gain,t,e.g,.16);src=noise(1500,'bandpass',.2)}
  else{
    const flt=ctx.createBiquadFilter(),len=e.v==='bass'?s*1.7:e.v==='stab'?.2:.22
    flt.type='lowpass';flt.frequency.value=e.v==='bass'?520:e.v==='stab'?2200:3000;flt.connect(g);nodes.push(flt)
    envelope(g.gain,t,e.g,len)
    const list=[].concat(e.n).map((n,i)=>osc(e.v==='bass'?'sawtooth':e.v==='stab'?'square':'triangle',n,i%2?6:-6))
    list.forEach(o=>{o.connect(flt);o.start(t);o.stop(t+len+.05)});src=list[0]
  }
  src.onended=()=>nodes.forEach(n=>n.disconnect())
}
function play(){
  const a=audio()
  if(!a){music.at=0;return}
  const {ctx,master}=a,s=15/bpm,now=ctx.currentTime
  if(music.owner!==ctx){music.owner=ctx;music.noise=makeNoise(ctx);music.out=ctx.createGain();music.out.gain.value=.55;music.out.connect(master);music.at=0}
  music.out.gain.value=.55*musicVolume()
  if(music.at<now-.3)music.at=now+.05
  while(music.at<now+.15){
    for(const e of beat(music.bar,music.step))try{voice(ctx,e,music.at,s)}catch{}
    music.at+=s
    if(++music.step===16){music.step=0;music.bar++}
  }
}

export function enter(world){
  w=world;want=0;last=1;pending=false;wobbleAt=-1e9
  w.warp(0,8.2,0)
  room();people()
  // B1576: the girls by the side tables (club-girls.js), reached through the world object like w.hire.
  girls=w.clubGirls?.(w,'bar','bar')
  hush(true);music.bar=music.step=0;music.at=0;timer=setInterval(play,25)
}
const danceOf=id=>id===w.net.id?want:moves[w.state['dance:'+id]]?w.state['dance:'+id]:0
// The engine calls this for every character in the room after its walk cycle.
export function pose(body,id,q,t){
  const j=body.userData.joints,move=!q.moving&&danceOf(id)
  if(move){dance(j,move,beatAt(w.now()/1000));express(body,'happy')}
  else{j.legs.forEach(l=>{l.rotation.y=0});body.rotation.z=0}
}
export function key(k){
  if(k==='KeyG')want=want?0:last
  const n=/^Digit[1-3]$/.test(k)&&+k[5]
  if(n){want=last=n;w.toast('Tantsuliigutus · '+moves[n])}
}
function buy(){
  if(w.stats.money<price)return w.toast('Jook maksab €'+price)
  w.stats.money-=price;wobbleAt=performance.now()
  const drink=drinks[Math.floor(Math.random()*drinks.length)]
  w.toast(drink+' · €'+price+' · terviseks!');w.emit({drink})
}
export function receive(e,by){if(typeof e.drink==='string'&&drinks.includes(e.drink))w.toast(w.name(by)+' võttis '+e.drink)}
export function tick(){
  const t=w.now()/1000,b=beatAt(t),step=Math.floor(b),pulse=1-(b%1)*.6
  if(want&&w.p.moving)want=0
  const key='dance:'+w.net.id
  if(!pending&&(w.state[key]||0)!==want){pending=true;w.change({[key]:want},()=>{pending=false},()=>{pending=false})}
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)
    tiles.setColorAt(i*5+j,tint.setHex(palette[(i*2+j*3+step)%palette.length]).multiplyScalar((i+j+step)%3?pulse*.55:pulse))
  tiles.instanceColor.needsUpdate=true
  ball.rotation.y=t*.8;specks.rotation.y=t*.8
  beams.forEach((p,i)=>{
    p.rotation.x=.55*Math.sin(t*1.1+i*1.7);p.rotation.z=.55*Math.cos(t*.9+i*2.3)
    p.cone.material.color.setHex(palette[(i+Math.floor(b/4))%palette.length])
  })
  for(const c of crowd){
    const move=1+(c.seed+Math.floor((b+c.phase*4)/16))%3
    dance(c.joints,move,b+c.phase)
  }
  // The DJ nods on the beat with a hand on the deck; the bartender polishes a glass.
  const dj=staff.dj.joints,bt=staff.bar.joints
  dance(dj,0,b);dj.body.rotation.x=.12*Math.abs(Math.sin(b*Math.PI));hinge(dj.body);dj.arms[0].rotation.x=1.2;dj.arms[1].rotation.x=b%8<1?2.8:1.1
  dance(bt,0,b);bt.arms[0].rotation.x=1.3+.15*Math.sin(t*6);bt.arms[1].rotation.x=1.3+.15*Math.cos(t*6)
  girls?.tick()
  const {x,z}=w.p
  if(x<-4.2&&x>-6.3&&z>-3.6&&z<-.8)w.prompt('E',dish.name+' · €'+dish.price,()=>w.eat?.())
  else if(x<-4.2&&x>-6.3&&z>-3.6&&z<5.6)w.prompt('E','Jook · €'+price,buy)
  return (want?'Tantsid · '+moves[want]+' · G lõpeta':'G tantsi · 1–3 liigutused')+' · baarist E jook või seapraad · uks viib välja · X lahku'
}
// After a drink the camera sways gently for a few seconds.
export function view(camera){
  const {roll,drift}=wobble((performance.now()-wobbleAt)/1000)
  if(roll||drift){camera.rotation.z+=roll;camera.translateX(drift)}
  return false
}
export function exit(){
  clearInterval(timer);timer=0;hush(false);girls?.exit();girls=null
  if(music.out){const o=music.out;o.gain.setTargetAtTime(0,music.owner.currentTime,.05);setTimeout(()=>o.disconnect(),600);music.owner=music.out=null}
  if(want&&w)w.change({['dance:'+w.net.id]:0})
  w=tiles=ball=specks=beams=crowd=staff=null
}
