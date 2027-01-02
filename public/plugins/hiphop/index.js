import {T,box,cyl,orb,group,sign,batch,pedestrian,ink} from '../../art.js'
import {solid} from '../../city.js'
import {moving} from '../../freeze.js'
import {along} from '../../venues.js'
import {wardrobe} from '../../crowd.js'
import {dance} from '../bar/party.js'
import {hinge} from '../../hinge.js'
import {stage,marker,deck,crowdZone,away,acts,show,beatOf,line,tap,fresh,hype,verdict,resultText,nextShow,clock,most,streak} from './rules.js'
// B934: Elva hiphopifestival. An outdoor stage on the Elva station square; every quarter of an
// hour (B968) three invented acts play for everyone at once. E at the marker, or anywhere in front of the stage while a
// show is on (hiphop.js), joins the crowd: bounce on the beat, F on the beat raises the shared hype.
export const manifest={named:true,name:'Elva hiphopifestival',at:along(marker.x,marker.z),icon:'♬',color:0xffb020,peaceful:true,city:'Elva'}
// What the city tile and the room share: the drawn stage, a test start and the crowd's hype for the screen. Not called live: that name is a
// function of a room which stands at its real place (live-room.js).
export const fest={parts:null,forced:null,hype:null,result:null,leave:null}
let w,ground,cur,mine,points,last,ended,said,saidAt,sent,saved,built,lastHype,lastCrowd

// Unlit meshes with their own geometry, so dispose() frees them with the tile or the room.
function glow(g,c,x,y,z,sx,sy,sz){
  const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshBasicMaterial({color:c,fog:false}))
  m.userData.own=true;m.position.set(x,y,z);g.add(m);return m
}
function screen(g){
  const c=document.createElement('canvas');c.width=640;c.height=270
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(7.6,3.2),new T.MeshBasicMaterial({map,fog:false}))
  m.userData.own=true;m.position.set(0,3.75,-2.28);g.add(m)
  return {c,map,key:''}
}
// The stage in its own frame: deck, truss, roof, the LED wall, speaker stacks, lights, acts and fans.
function build(root){
  const g=group(root),still=group(g),steel=0x8a8f99
  g.name='elva-hiphop-stage'
  box(still,0x26262c,0,deck.high/2,0,deck.wide,deck.high,deck.deep)
  box(still,0x3a3a44,0,deck.high+.02,0,deck.wide-.2,.04,deck.deep-.2)
  for(let i=0;i<3;i++)box(still,0x33333b,deck.wide/2+.45,.2+i*.4,1.6-i*.45,.9,.4+i*.4,.45)
  for(const x of [-5.1,5.1])for(const z of [-2.2,2.2])box(still,steel,x,3.6,z,.25,7.2,.25)
  for(const z of [-2.2,2.2])box(still,steel,0,7.1,z,10.5,.3,.3)
  for(const x of [-5.1,5.1])box(still,steel,x,7.1,0,.3,.3,4.6)
  box(still,0x18181d,0,7.4,0,11,.2,5.4)
  box(still,0x0c0c10,0,3.75,-2.38,8,3.6,.12)
  for(const x of [-6.7,6.7]){
    box(still,0x111116,x,1.3,1.1,1.6,2.6,1.4)
    for(const y of [.7,1.9])cyl(still,0x3a3a46,x,y,1.81,.9,.05,.9).rotation.x=Math.PI/2
  }
  box(still,0x111116,0,deck.high+.45,-1.3,2.4,.9,.8)
  for(const d of [-1,1])cyl(still,0x2b2b33,d*.6,deck.high+.92,-1.3,.55,.04,.55)
  for(const s of [-1,1]){
    const x=s*5.1
    box(still,steel,x-s*.51,3.55,2.2,.09,7.1,.12)
    for(let i=0;i<8;i++)box(still,steel,x-s*.26,1.54+i*.69,2.2,.085,.873,.085).rotation.z=i%2?.63:-.63
    for(const y of [.7,1.9]){
      cyl(still,ink,s*6.7,y,1.856,.703,.048,.703).rotation.x=Math.PI/2
      cyl(still,0x697184,s*6.7,y,1.89,.307,.06,.307).rotation.x=Math.PI/2
    }
    for(let i=0;i<4;i++)box(still,0xffc333,x-s*.46,1.682+i*.109,2.297,.113,.055,.022)
    for(let i=0;i<3;i++)box(still,0xffc333,s*(.63+i*.138),deck.high-.55,deck.deep/2+.019,.072,.314,.03).rotation.z=-.42
    for(const v of [-1,1]){
      const lamp=group(still,s*(2.35+v*1.13),5.87,2.2)
      box(lamp,ink,0,.423,0,.078,.764,.089)
      cyl(lamp,0x20232b,0,0,0,.537,.48,.537).rotation.x=-.48
      cyl(lamp,0xffdf8f,0,-.213,.111,.434,.049,.434).rotation.x=-.48
    }
  }
  batch(still)
  sign(g,'ELVA HIPHOPIFESTIVAL',0,6.55,2.37,7.6,.75,'#111117','#ffd23f')
  const strip=glow(g,0xffb020,0,deck.high-.1,deck.deep/2+.02,deck.wide,.08,.04)
  const led=screen(g)
  // Four moving lights hang from the front truss.
  const beams=[-3.6,-1.2,1.2,3.6].map(x=>{
    const pivot=group(g,x,6.9,2.2)
    const cone=new T.Mesh(new T.ConeGeometry(1.1,6,18,1,true).translate(0,-3,0),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}))
    cone.userData.own=true;pivot.add(cone);pivot.cone=cone;return pivot
  })
  // Each act's crew with microphones, a DJ behind the decks and fans in front.
  const crews=acts.map((a,k)=>Array.from({length:a.crew},(_,i)=>{
    const seed=17+k*9+i*4,f=group(g,a.crew>1?(i?1.5:-1.5):0,deck.high,.9,Math.PI),actor=pedestrian(f,seed%4,wardrobe(seed))
    const j=actor.userData.joints;cyl(j.body,ink,.16,1.46,.3,.07,.22,.07);orb(j.body,0x555560,.16,1.6,.3,.11,.11,.11)
    f.visible=false;return j
  }))
  const dj=group(g,0,deck.high,-1.9,Math.PI),djActor=pedestrian(dj,3,wardrobe(41));orb(djActor.userData.joints.head||djActor.userData.joints.body,0x111111,0,1.78,0,.5,.18,.3)
  const fans=[[-4,6],[-2.2,7.5],[-.4,6.2],[1.6,7],[3.6,6.1],[5,8.4],[-5.2,9.2],[2.6,9.6]].map(([x,z],i)=>{
    const f=group(g,x,0,z,Math.atan2(x,z)*.3);return {j:pedestrian(f,(i*3)%4,wardrobe(60+i*7)).userData.joints,seed:i}
  })
  return {g,led,strip,beams,crews,dj:djActor.userData.joints,fans}
}
export function scenery(t){
  ground=t.height(stage.x,stage.z)
  fest.parts=build(moving(group(t.g,stage.x,ground,stage.z,stage.a))) // B1703: the crew dances and the lights turn (freeze.js)
  t.keep.push([stage.x,stage.z,9],[marker.x,marker.z,9])
  t.solids.push(solid(stage.x,stage.z,deck.wide,deck.deep,ground+deck.high,stage.a))
  for(const d of [-1,1]){const q=stage.world(d*6.7,1.1);t.solids.push(solid(q.x,q.z,1.6,1.4,ground+2.6,stage.a))}
}

// The LED wall: who is on and the line they rap, the countdown, or the next show's time.
function paint(led,top,bottom,color,meter){
  const key=top+'|'+bottom+'|'+color+'|'+meter
  if(led.key===key)return
  led.key=key
  const {c}=led,x=c.getContext('2d')
  x.fillStyle='#07070b';x.fillRect(0,0,c.width,c.height)
  x.fillStyle='rgba(255,255,255,.05)';for(let i=0;i<c.width;i+=8)for(let k=0;k<c.height;k+=8)x.fillRect(i,k,4,4)
  x.textAlign='center';x.textBaseline='middle'
  x.fillStyle=color;x.font='900 64px DM, Arial';x.fillText(top,c.width/2,78,c.width*.92)
  x.fillStyle='#ffffff';x.font='700 34px DM, Arial';x.fillText(bottom,c.width/2,158,c.width*.92)
  if(meter!=null){
    x.fillStyle='#22222a';x.fillRect(60,212,520,30)
    x.fillStyle=color;x.fillRect(60,212,520*meter/100,30)
    x.fillStyle='#ffffff';x.font='800 24px DM, Arial';x.fillText('HYPE '+meter+' %',c.width/2,228)
  }
  led.map.needsUpdate=true
}
const still=j=>{j.body.position.set(0,0,0);j.body.rotation.set(0,0,0);j.legs.forEach(l=>l.rotation.set(0,0,0));j.shins.forEach(s=>s.rotation.x=0);j.arms.forEach(a=>a.rotation.set(0,0,0))}
// Called every frame near the stage, in the city and in the room: everyone sees the same act.
export function animate(now){
  const q=fest.parts
  if(!q||!q.g.parent)return
  const s=show(now,fest.forced),on=!!s?.live,b=on?beatOf(s):0,pulse=1-(b%1)*.7
  q.crews.forEach((crew,k)=>crew.forEach((j,i)=>{
    const seen=on&&k===s.i;j.body.parent.parent.visible=seen
    if(!seen)return
    dance(j,1+(i+Math.floor(b/16))%2,b+i*.5)
    j.arms[0].rotation.set(2.2,0,.25);j.forearms[0].rotation.x=1.3
  }))
  if(on){dance(q.dj,0,b);q.dj.body.rotation.x=.15*Math.abs(Math.sin(b*Math.PI));hinge(q.dj.body);q.dj.arms.forEach(a=>a.rotation.x=1.2)}else still(q.dj)
  q.fans.forEach(f=>on?dance(f.j,1+(f.seed+Math.floor(b/8))%3,b+f.seed*.13):still(f.j))
  const color=s?s.act.light:0x444455
  q.strip.material.color.setHex(color).multiplyScalar(on?.4+.6*pulse:.4)
  q.beams.forEach((p,i)=>{
    p.visible=on
    if(!on)return
    p.rotation.x=-.35+.3*Math.sin(b*Math.PI/4+i);p.rotation.z=.45*Math.sin(b*Math.PI/8+i*1.7)
    p.cone.material.color.setHex(i%2?color:0xffffff);p.cone.material.opacity=.06+.08*pulse
  })
  const r=fest.result
  if(r&&now<r.until)paint(q.led,'HYPE '+r.h+' %',verdict(r.h)+' · rahvast '+r.crowd,'#ffd23f',null)
  else if(!s)paint(q.led,'ELVA HIPHOPIFESTIVAL','Järgmine show '+clock(nextShow(now)),'#ffd23f',null)
  else if(!on)paint(q.led,s.act.name,'Algab '+Math.ceil(-s.t)+' s pärast',s.act.color,fest.hype)
  else paint(q.led,s.act.name,line(s),s.act.color,fest.hype)
}

// The room keeps the stage's frame and lines the real square up around it, like Viis miinust.
export function enter(world){
  w=world;lastHype=lastCrowd=null;cur=null;mine=fresh();points={};last={};ended=true;said='';saidAt=sent=0;built=false
  const at=stage.local(w.back.x,w.back.z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  // Facing the stage: a camera turned by a looks along (−sin a, −cos a).
  const x=clamp(at.x,-9,9),z=clamp(at.z,deck.deep/2+1,crowdZone.z+8)
  w.warp(x,z,Math.atan2(x,z))
  if(ground==null||!fest.parts?.g.parent){saved=fest.parts;built=true;fest.parts=build(w.root)}
  else{const o=stage.local(0,0);w.outside.visible=true;w.outside.rotation.y=-stage.a;w.outside.position.set(o.x,-ground,o.z);w.outside.updateMatrix()} // B1703: the city root is frozen
  w.solids.push(solid(0,0,deck.wide,deck.deep,deck.high+2),solid(-6.7,1.1,1.6,1.4,2.6),solid(6.7,1.1,1.6,1.4,2.6))
}
const crowd=()=>w.members.length
const total=()=>w.members.reduce((n,m)=>n+(m===w.net.id?mine.points:points[m]||0),0)
export const state=()=>w&&{hype:hype(total(),crowd()),points:mine.points,crowd:crowd(),start:cur}
function hit(){
  const s=show(w.now()/1000,fest.forced)
  if(!s?.live)return w.toast('Oota showd · F käed üles taktis')
  last[w.net.id]=w.now()/1000
  saidAt=w.now()
  const was=mine.points,ok=tap(mine,s.into,s.act.bpm)
  said=ok?'TAKTIS!'+(mine.row>1?' · '+mine.row+' järjest'+(mine.row>=streak?' · topelt':''):''):'mööda · hype langeb'
  // Every good beat is told; misses at most twice a second, the last of them with the repeat in tick().
  if(ok||mine.points!==was&&w.now()-sent>500){sent=w.now();w.emit({hype:mine.points,start:s.start})}
}
export function key(code){if(code==='KeyF')hit()}
export function receive(e,by){
  if(by===w.net.id||!Number.isFinite(e.hype)||e.start!==cur)return
  points[by]=Math.max(0,Math.min(most,Math.floor(e.hype)));last[by]=w.now()/1000
}
// Everyone in the crowd bounces on the same beat; a good F puts both hands up for a moment.
export function pose(body,id,q){
  const j=body.userData.joints,s=show(w.now()/1000,fest.forced)
  if(!s?.live||q.moving){j.legs.forEach(l=>{l.rotation.y=0});body.rotation.z=0;return}
  dance(j,1,beatOf(s))
  if(w.now()/1000-(last[id]||-9)<.35)j.arms.forEach((a,i)=>a.rotation.set(2.9,0,(i?-1:1)*.3))
}
// hiphop.js hands in rooms.js exit: the plugin itself stays importable without the DOM for the tests.
function leave(){if(w)fest.leave?.()}
export function tick(){
  const now=w.now()/1000,s=show(now,fest.forced)
  if(s&&s.start!==cur){cur=s.start;mine=fresh();points={};ended=false;fest.result=null}
  const h=hype(total(),crowd())
  fest.hype=s?h:null
  // The end: everyone in the crowd sees the same result, from the same counts.
  if(!s&&!ended&&cur!=null){ended=true;fest.result={h:lastHype??h,crowd:lastCrowd??crowd(),until:now+30};w.toast(resultText(fest.result.h,fest.result.crowd))}
  if(s?.live){lastHype=h;lastCrowd=crowd()}
  // Newcomers learn the others' counts from a repeat every few seconds.
  if(s?.live&&(mine.points||mine.miss)&&w.now()-sent>(mine.row?4000:1500)){sent=w.now();w.emit({hype:mine.points,start:cur})}
  if(Math.hypot(w.p.x-crowdZone.x,w.p.z-crowdZone.z)>away)return leave(),''
  w.prompt('E','Lahku rahva seast',leave)
  const r=fest.result
  if(!s)return r&&now<r.until?resultText(r.h,r.crowd):'Oota järgmist esinemist '+clock(nextShow(now))+' · E lahku'
  if(!s.live)return 'Tõsta käed taktis üles · '+s.act.name+' algab '+Math.ceil(-s.t)+' s pärast · F taktis · E lahku'
  return 'Tõsta käed taktis üles · '+line(s)+' · hoog '+h+'%'+(said&&w.now()-saidAt<900?' · '+said:'')+' · F taktis · E lahku'
}
// Leaving puts the player where they stand in the real square, not back where they joined.
export function exit(){
  const q=stage.world(w.p.x,w.p.z)
  w.back={x:q.x,y:(ground??w.back.y)+.1,z:q.z,a:w.p.a+stage.a}
  w.outside.rotation.y=0;w.outside.position.set(0,0,0);w.outside.updateMatrix()
  if(built)fest.parts=saved
  fest.hype=null;w=null
}
