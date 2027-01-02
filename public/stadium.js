// B1508: NOEP at Lilleküla stadium (stadium-rules.js; the stadium, stage and crowd in stadium-art.js). Every city
// evening the doors open at 19:00 and the band plays 20:00–24:00 by the shared clock, so everyone sees the same song
// and hears the same bar. The music plays through the stage bus (stage-audio.js: V mutes it, H sets the music volume,
// N hushes while it is loud): loud anywhere inside, loudest at the stage, fading over 260 m outside. A ticket (€25,
// from the purse) opens the gate in the east stand for the evening; the corner fences are low enough to hop over.
// The crowd gathers from the doors, jumps with its hands up in the chorus and holds its phones up at night; the lights
// sweep and change colour by song, the flames go up on the chorus. Local to each browser, like the other concerts.
import './stadium-art.js'
import {parts} from './stadium-art.js'
import {T} from './art.js'
import {G,w,p,net,stats,onFrame,onPrompt,onUi,testApi,ask,distance,afar} from './game.js'
import {toast,mapMarks} from './hud.js'
import {daylightAt} from './clock.js'
import {dance} from './plugins/bar/party.js'
import {stageBus} from './stage-audio.js'
import * as sound from './sound.js'
import {stadium,name,band,inside,evening,songAt,stepOf,beat,beats,lineOf,section,level,buy,through,status,price,
  gate,gateOut,middle,songs,nextShow,showSeconds} from './stadium-rules.js'

const live={forced:null,ticket:null,told:'',sneaked:'',welcomed:''}
const ms=()=>net.now()
const now=()=>live.forced===-1?null:evening(ms(),net.epoch,live.forced) // a test forces a start, or -1: no evening
// B1735: the map's label asks for the same time every frame, and the calendar is slow to ask.
let told=NaN,telling=''
const clock=s=>{if(s!==told){told=s;telling=new Date(s*1000).toLocaleTimeString('et-EE',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit'})}return telling}
const inCity=()=>p.room==='city'&&!w.game

// ---- The music: the song on stage, louder inside.
const bus=stageBus('noep',.6)
let heard=0
onFrame(339,()=>{
  const e=now(),s=songAt(e)
  heard=inCity()?level(p.x,p.z):0
  bus.play(s&&{key:e.start+':'+s.i,from:s.from,step:stepOf(s.song),events:n=>beat(s.song,n)},heard,ms()/1000)
})

// ---- The LED wall: the band and the song's words, the countdown before, the next evening after.
function paint(q,top,bottom,color,b){
  const pulse=Math.floor(b*2)%8,key=top+'|'+bottom+'|'+color+'|'+pulse
  if(q.wall.key===key)return
  q.wall.key=key
  const {c}=q.wall,x=c.getContext('2d'),W=c.width,H=c.height
  x.fillStyle='#07060c';x.fillRect(0,0,W,H)
  // Bars that move with the beat behind the letters.
  for(let i=0;i<32;i++){const h=b?H*(.15+.6*Math.abs(Math.sin(i*.7+pulse*.8))):H*.06;x.fillStyle=i%2?color+'55':color+'33';x.fillRect(i*W/32+2,H-h,W/32-4,h)}
  x.textAlign='center';x.textBaseline='middle'
  x.fillStyle=color;x.font='900 150px DM, Arial';x.fillText(top,W/2,150,W*.94)
  x.fillStyle='#ffffff';x.font='800 54px DM, Arial';x.fillText(bottom,W/2,310,W*.94)
  q.wall.map.needsUpdate=true
}
const pose=(j,y=0)=>{j.body.position.y=y;j.body.rotation.set(0,0,0);j.legs.forEach(l=>l.rotation.set(0,0,0));j.shins.forEach(s=>s.rotation.x=0);j.arms.forEach(a=>a.rotation.set(0,0,0));j.forearms?.forEach(f=>f.rotation.set(0,0,0))}
const m4=new T.Matrix4(),q4=new T.Quaternion(),v3=new T.Vector3(),s3=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0),tint=new T.Color()
// Every frame near the stadium: band, lights, flames, smoke, screens and the crowd.
function animate(q,e,s,t){
  const on=!!s,b=on?beats(s):0,sec=on?section(s.song,s.bar):null,big=sec?.name==='chorus',song=s?.song||songs[0]
  const night=1-daylightAt(G.minutes),pulse=1-(b%1)*.7
  // The band.
  const {singer,guitarist,bassist,drummer}=q.band
  for(const m of [singer,guitarist,bassist,drummer])m.f.visible=!!e
  if(on){
    dance(singer.j,big?1:3,b);singer.j.arms[0].rotation.set(1.9,0,.2);singer.j.forearms[0].rotation.x=1.2
    for(const m of [guitarist,bassist]){dance(m.j,2,b*.5);m.j.arms[1].rotation.set(1,0,-.2);m.j.arms[0].rotation.set(.8+.35*Math.abs(Math.sin(b*Math.PI*2)),0,.4)}
    pose(drummer.j,-.45);drummer.j.legs.forEach(l=>l.rotation.x=-1.4);drummer.j.shins.forEach(l=>l.rotation.x=1.4)
    drummer.j.arms.forEach((a,i)=>a.rotation.set(.9+.5*Math.abs(Math.sin((b+i*.5)*Math.PI)),0,(i?-1:1)*.3))
  }else if(e)for(const m of [singer,guitarist,bassist,drummer])pose(m.j)
  // The lights: brighter at night; colours by song.
  const color=on?song.light:0x333344
  q.strip.material.color.setHex(color).multiplyScalar(on?.4+.6*pulse:.5)
  q.heads.forEach((h,i)=>{
    h.cone.visible=on;if(!on)return
    h.rotation.x=-.55+.3*Math.sin(b*Math.PI/4+i);h.rotation.z=.5*Math.sin(b*Math.PI/8+i*1.3)
    h.cone.material.color.setHex(big&&i%2?0xffffff:i%3?color:0x8f7bff);h.cone.material.opacity=(.03+.1*night)*(big?1:.7)*(.6+.4*pulse)
  })
  q.sky.forEach((h,i)=>{
    h.cone.visible=on&&night>.25;if(!h.cone.visible)return
    h.rotation.x=.25*Math.sin(t*.4+i*1.7);h.rotation.z=.3*Math.cos(t*.33+i)
    h.cone.material.color.setHex(i%2?color:0xffffff);h.cone.material.opacity=.05*night
  })
  // Flame jets on the first beats of chorus bars, smoke when a song begins and ends.
  const fire=on&&big&&s.bar%2===0&&(b%4)<.6
  q.flames.count=fire?8:0
  if(fire)q.flames.userData.spots.forEach(([u,y,v],i)=>{const h=3+4*(1-(b%4)/.6);q.flames.setMatrixAt(i,m4.compose(v3.set(u,y,v),q4.identity(),s3.set(1,h,1)))});q.flames.instanceMatrix.needsUpdate=true
  const puff=on?s.into:99
  q.smoke.count=puff<6?6:0
  if(puff<6)q.smoke.userData.spots.forEach(([u,y,v],i)=>{const k=puff/6,r=1+5*k;q.smoke.setMatrixAt(i,m4.compose(v3.set(u,y+r*.6+i*.3,v-k*6),q4.identity(),s3.set(r,r*.7,r)))});q.smoke.instanceMatrix.needsUpdate=true
  q.smoke.material.opacity=.35*(1-Math.min(1,puff/6))
  // The screens.
  const ts=ms()/1000
  if(on)paint(q,band,lineOf(s)||'♪ '+song.title,song.color,b)
  else if(e)paint(q,band,'Algab '+Math.max(1,Math.ceil(-e.into/60))+' min pärast · '+clock(e.start),'#ff4fa0',0)
  else paint(q,band,'Iga linnaõhtu 20–24 · järgmine '+clock(nextShow(ms(),net.epoch)/1000),'#ff4fa0',0)
  // The crowd: none outside the evening, gathering through the doors hour, all there for the show.
  const c=q.crowd,share=!e?0:e.phase==='doors'?Math.max(.1,1+e.into/(showSeconds/4)):1,n=Math.floor(c.n*share)
  const arms=on&&big,phones=night>.45&&on&&!big
  // In a chorus everybody has both hands up: the cheering shape stands in for the plain one.
  c.head.count=n;c.body.count=arms?0:n;c.arms.count=arms?n:0;c.phone.count=phones?Math.floor(n*.3):0
  if(!n)return
  const P=c.points
  for(let i=0;i<n;i++){
    const seat=!!c.people[i].stand,ph=(i*.37)%1,j=on?(big?Math.abs(Math.sin((b+ph*.15)*Math.PI))*(seat?.15:.42):.05*Math.sin(b*Math.PI+i)):.02*Math.sin(t+i)
    q4.setFromAxisAngle(up,P[i*4+3]+(on&&!big?.12*Math.sin(b*Math.PI/2+i):0))
    m4.compose(v3.set(P[i*4],P[i*4+1]+Math.max(0,j),P[i*4+2]),q4,s3.set(1,1,1))
    c[arms?'arms':'body'].setMatrixAt(i,m4);c.head.setMatrixAt(i,m4)
    if(phones&&i<c.phone.count)c.phone.setMatrixAt(i,m4)
  }
  for(const k of ['body','head','arms','phone'])c[k].instanceMatrix.needsUpdate=true
  if(c.body.instanceColor&&q.shown!==n){q.shown=n;for(const k of ['body','head','arms'])c[k].instanceColor.needsUpdate=true}
}
onFrame(340,()=>{
  const q=parts.now
  if(!q||!q.g.parent)return
  const near=p.room==='city'&&distance(middle)<450
  if(!near){for(const h of q.heads)h.cone.visible=false;for(const h of q.sky)h.cone.visible=false;return afar(distance(middle),450)} // B2432: or they stood still over the town, by day too
  const e=now()
  animate(q,e,songAt(e),performance.now()/1000)
})

// ---- The gate: a turnstile that is shut unless you hold a ticket for tonight while the doors are open.
const turnstile={on:false}
onFrame(201,()=>{
  turnstile.on=false
  if(!inCity()||distance(gateOut)>40||through(now(),live.ticket))return afar(distance(gateOut),40)
  const q=stadium.world(gate.u-.6,gate.v),y=parts.now?.base??0
  turnstile.on=true
  G.walls.push({x:q.x,z:q.z,w:.4,d:gate.wide,h:y+gate.high,a:stadium.a,c:Math.cos(stadium.a),s:Math.sin(stadium.a),fence:'staadion'})
})
function ticket(){
  const e=now()
  if(!e)return toast(band+' mängib '+name+' iga linnaõhtu 20–24 · väravad avatakse 19:00 · järgmine '+clock(nextShow(ms(),net.epoch)/1000))
  const r=buy(stats.money,e.start,live.ticket)
  toast(r.text)
  if(!r.ok)return
  stats.money=r.money;live.ticket=e.start;sound.blip();net.update()
}
// After the street singer's tip (157), before the Elva crowd (158).
onPrompt(157.5,()=>{
  if(!inCity()||p.ride||p.seat||distance(gateOut)>4||inside(p.x,p.z))return
  const e=now()
  if(!e)return ask('E',name+' · '+band+' kell 20:00 · värav on kinni',ticket)
  if(through(e,live.ticket))return
  return ask('E','Osta pilet · '+band+' · €'+price,ticket)
})
// Inside: a welcome through the gate, a wink over the fence.
onFrame(341,()=>{
  if(!inCity()||!inside(p.x,p.z))return afar(distance(middle),300)
  const e=now();if(!e)return
  const key=String(e.start)
  if(through(e,live.ticket)){if(live.welcomed!==key){live.welcomed=key;toast('🎤 '+band+' · '+name+' · '+(e.phase==='live'?'mine rahva sekka!':'kontsert algab peagi'))}}
  else if(live.sneaked!==key){live.sneaked=key;toast('🎤 Jänes! Ronisid piletita sisse · turvamehed ei näinud · '+band+' '+(e.phase==='live'?'mängib':'algab peagi'))}
})

// ---- The map: 🎤 on the stadium with what is on.
const mark={x:middle.x,z:middle.z,color:0xff4fa0,icon:'🎤',label:band+' · '+name}
onUi(469,()=>{
  if(!mapMarks.includes(mark))mapMarks.push(mark)
  mark.label=status(now(),ms(),clock)+' · '+name
})

testApi({stadium:{stadium,middle,gateOut,
  force(start){live.forced=start},
  get evening(){return now()},
  get song(){const s=songAt(now());return s&&{i:s.i,title:s.song.title,bar:s.bar,line:lineOf(s)}},
  get level(){return heard},
  get gain(){return bus.gain},
  get ticket(){return live.ticket},
  set ticket(v){live.ticket=v},
  get turnstile(){return turnstile.on},
  get prompt(){return G.action?.label},
  get mark(){return {...mark}},
  buy:()=>ticket(),
  get built(){const q=parts.now;return q&&q.g.parent?{crowd:q.crowd.head.count,arms:q.crowd.arms.count,phones:q.crowd.phone.count,
    flames:q.flames.count,band:q.band.singer.f.visible,led:q.wall.key,beams:q.heads.filter(h=>h.cone.visible).length,sky:q.sky.filter(h=>h.cone.visible).length}:null}
}})
