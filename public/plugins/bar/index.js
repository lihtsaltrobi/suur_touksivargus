import {T,box,cyl,orb,group,sign,pedestrian,batch,ink} from '../../art.js'
import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {wardrobe} from '../../crowd.js'
import {audio} from '../../sound.js'
import {plate,dish} from '../../dish.js'
import {hush,makeNoise,musicVolume} from '../../music.js'
import {door,normal,marker,bpm,beatAt,price,drinks,wobble,moves,dance,beat} from './party.js'
// Triinu baar (B846): a fictional bar on Rüütli tn in Tartu where the party never stops.
export const manifest={name:'Triinu baar',at:along(marker.x,marker.z),icon:'♫',color:0xff4fd8,peaceful:true,city:'Tartu'}
const neonPink=0xff4fd8,neonCyan=0x3ff6ff,palette=[0xff2fb4,0x2fd9ff,0xffe23f,0x7a3dff,0x37ff8b,0xff6a2f]
let w,want,last,pending,wobbleAt,tiles,ball,specks,beams,crowd,staff,timer,girls
// Unlit meshes with their own geometry, so dispose() frees them with the room or the tile.
function glow(g,c,x,y,z,sx,sy,sz,opacity=1){
  const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshBasicMaterial({color:c,transparent:opacity<1,opacity,fog:false}))
  m.userData.own=true;m.position.set(x,y,z);g.add(m);return m
}
function neonSign(g,label,x,y,z,width,height,fg){
  const s=sign(g,label,x,y,z,width,height,'#14061f',fg)
  s.material.fog=false
  // A halo behind the lettering pulses slowly, with the odd flicker of an old tube.
  const halo=new T.Mesh(new T.PlaneGeometry(width*1.25,height*1.7),new T.MeshBasicMaterial({color:fg,transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
  halo.userData.own=true;halo.position.set(x,y,z-.03);g.add(halo)
  halo.onBeforeRender=()=>{const t=performance.now()/1000;halo.material.opacity=Math.sin(t*23)>.97?.05:.2+.08*Math.sin(t*2.4)}
  for(const d of [-1,1]){glow(g,fg,x,y+d*(height/2+.05),z+.02,width+.1,.05,.05);glow(g,fg,x+d*(width/2+.05),y,z+.02,.05,height+.1,.05)}
  return s
}
// The street front: a dark door with a neon frame and the sign above it, on the mapped facade.
export function scenery(t){
  const g=group(t.g,door.x,t.height(door.x,door.z),door.z,door.a)
  box(g,0x1b1024,0,1.2,.05,1.6,2.4,.1)
  box(g,0x2c1a38,0,1.3,.02,2.4,2.7,.06)
  glow(g,neonCyan,0,2.48,.13,1.7,.05,.05);for(const d of [-1,1])glow(g,neonCyan,d*.83,1.24,.13,.05,2.48,.05)
  orb(g,0xd8b04a,.55,1.15,.13,.07,.07,.07)
  neonSign(g,'Triinu baar',0,4.05,.18,3.6,.78,'#ff4fd8')
  neonSign(g,'24/7 PIDU',0,2.95,.18,1.5,.32,'#3ff6ff')
  t.keep.push([door.x+normal.x*1.2,door.z+normal.z*1.2,3])
}

// The room: 18 × 20 m, the street door behind the player at +z, the DJ at the far end.
function block(g,x,z,width,depth,h,c,y=0){box(g,c,x,y+h/2,z,width,h,depth);w.solids.push(solid(x,z,width,depth,y+h))}
function room(){
  const g=group(w.root),wall=0x2a1838,trim=0x47285c
  box(g,0x1a1222,0,-.12,0,18,.24,20)
  block(g,0,-10.25,18.5,.5,4.8,wall);block(g,0,10.25,18.5,.5,4.8,wall)
  for(const s of [-1,1])block(g,s*9.25,0,.5,21,4.8,wall)
  box(g,0x150c1c,0,4.85,0,19,.2,21)
  for(let z=-8;z<=8;z+=4)box(g,trim,0,4.7,z,18,.12,.3)
  // The street door on the inside, closed: X takes everyone back out.
  box(g,0x120a18,0,1.2,9.97,1.6,2.4,.08)
  // Bar counter along the west wall, stools in front, bottles on the back shelves.
  block(g,-6.6,1,1,9,1.08,0x5a2d22)
  box(g,0xc9a46a,-6.55,1.12,1,1.25,.08,9.3)
  for(let z=-3;z<=5;z+=1.6){
    cyl(g,0x8a8f99,-5.5,.36,z,.08,.72,.08)
    cyl(g,ink,-5.5,.042,z,.45,.074,.45)
    cyl(g,0xd4a15b,-5.5,.704,z,.433,.048,.433)
    cyl(g,0xb1263f,-5.5,.776,z,.451,.114,.451)
    box(g,0x884735,-6.074,.551,z,.065,.997,.105)
  }
  cyl(g,0xd4a15b,-5.94,.317,1,.053,8.91,.053).rotation.x=Math.PI/2
  for(const z of [-2,1,4])box(g,0xd4a15b,-6.01,.317,z,.198,.053,.053)
  for(const y of [1.3,1.9,2.5])box(g,0x6d4a35,-8.8,y,1,.4,.05,8)
  for(let i=0;i<36;i++){
    const y=[1.3,1.9,2.5][i%3]+.025,z=-2.6+((i*7)%36)*.213
    const c=[0x2f8f4e,0xd9a43c,0x8ec9e8,0xb8383f][i%4],h=.203+i%5*.024
    cyl(g,c,-8.75,y+h/2,z,.113,h,.113)
    cyl(g,c,-8.75,y+h+.038,z,.054,.096,.054)
    cyl(g,0xffcf82,-8.75,y+h+.089,z,.061,.029,.061)
    box(g,0xffedcd,-8.694,y+.112,z,.012,.09,.078)
  }
  for(const z of [-1.4,1.8,3.8]){
    box(g,ink,-6.4,1.171,z,.45,.023,.34)
    for(const d of [-1,1]){
      cyl(g,0xe9a235,-6.4+d*.104,1.292,z,.138,.222,.138)
      cyl(g,0xffeed9,-6.4+d*.104,1.416,z,.143,.047,.143)
    }
  }
  // Side tables by the east wall.
  for(const z of [3,6.5])cyl(g,ink,7.6,.55,z,.12,1.1,.12),cyl(g,0x3a2a4a,7.6,1.12,z,.8,.06,.8)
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
  tiles=[]
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    const m=glow(w.root,palette[0],-1.5+i*1.4,.012,-5.8+j*1.4,1.34,.02,1.34);m.i=i;m.j=j;tiles.push(m)
  }
  // The mirror ball, light specks it throws around the room, and four swinging beams.
  const mirror=new T.Mesh(new T.SphereGeometry(.55,14,10),new T.MeshStandardMaterial({color:0xe9eef5,metalness:.9,roughness:.25,flatShading:true,emissive:0x333344}))
  mirror.userData.own=true;mirror.position.set(2,3.9,-3);w.root.add(mirror);ball=mirror
  glow(w.root,0x888888,2,4.55,-3,.02,.9,.02)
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
  orb(staff.dj.joints.body,0x111111,0,1.78,0,.5,.18,.3)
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
  if(move)dance(j,move,beatAt(w.now()/1000))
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
  for(const m of tiles){
    const c=palette[(m.i*2+m.j*3+step)%palette.length]
    m.material.color.setHex(c).multiplyScalar((m.i+m.j+step)%3?pulse*.55:pulse)
  }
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
  dance(dj,0,b);dj.body.rotation.x=.12*Math.abs(Math.sin(b*Math.PI));dj.arms[0].rotation.x=1.2;dj.arms[1].rotation.x=b%8<1?2.8:1.1
  dance(bt,0,b);bt.arms[0].rotation.x=1.3+.15*Math.sin(t*6);bt.arms[1].rotation.x=1.3+.15*Math.cos(t*6)
  girls?.tick()
  const {x,z}=w.p
  if(x<-4.2&&x>-6.3&&z>-3.6&&z<-.8)w.prompt('E',dish.name+' · €'+dish.price,()=>w.eat?.())
  else if(x<-4.2&&x>-6.3&&z>-3.6&&z<5.6)w.prompt('E','Jook · €'+price,buy)
  return (want?'Tantsid · '+moves[want]+' · G lõpeta':'G tantsi · 1–3 liigutused')+' · baarist E jook või seapraad · X välja'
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
