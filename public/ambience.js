// B1331, B1332: the sounds of the place and the hour round the player (ambience-rules.js says what, ambience-voices.js
// makes them). The beds (hum, crickets, waves) run on and only change level; calls (birds, gulls, crows, an owl, a
// woodpecker, dogs) start now and then from some way off, four at a time at most and two of a kind; the Old Town's
// bells ring at the hours of service. All of it goes through one gain, so the sound switch (sound.audio() is null
// while muted, hidden or before the first gesture), the rooms and the games silence it, and from inside a closed
// vehicle it is dull.
import * as sound from './sound.js'
import {labelsAt} from './areas.js'
import {now as calendar} from './season.js'
import {today} from './weather.js'
import {shade,tone} from './cabin-rules.js'
import {pan,behind,random} from './tourists-rules.js'
import {hear,species,ringing,far,most,each} from './ambience-rules.js'
import {songs,gull,crow,owl,woodpecker,dog,peal,zvon,beds,noises} from './ambience-voices.js'
import {heard as through} from './hush.js'
import {G,onFrame,testApi,p,w,town,camera,inTime} from './game.js'
import {T} from './art.js'

const facing=new T.Vector3(),rnd=random(Math.floor(Math.random()*1e9))
let bus=null,last=0,clock=null,sensed=0
const state={minutes:720,season:'summer',rain:0,snow:false,labels:['','','',''],sea:Infinity,seaAt:0,trees:0}
// Where the player is, once a second: the district, the trees near by, and how far and which way the open water is.
function sense(){
  const tile=town.current?.(p.x,p.z)
  state.labels=tile?.areas?labelsAt(tile.areas,p.x,p.z):['','','','']
  let trees=0
  for(const d of tile?.details||[])if(d[0]==='tree'&&Math.abs(d[1]-p.x)<40&&Math.abs(d[2]-p.z)<40)trees++
  state.trees=trees
  let sea=Infinity,at=0
  for(const r of [25,60,110,170,250,330,420])for(let k=0;k<12&&sea===Infinity;k++){
    const a=k*Math.PI/6;if(town.water?.(p.x+Math.sin(a)*r,p.z+Math.cos(a)*r)){sea=r;at=a}
  }
  state.sea=sea;state.seaAt=at
}
function open(live){
  const {ctx}=live,gain=ctx.createGain(),glass=ctx.createBiquadFilter(),{white,brown}=noises(ctx)
  gain.gain.value=0;glass.type='lowpass';glass.frequency.value=16000;gain.connect(glass);glass.connect(live.master)
  gain.gain.setTargetAtTime(1,ctx.currentTime,.6)
  bus={ctx,gain,glass,white,brown,beds:beds(ctx,gain,white,brown),active:[]}
}
function close(){
  if(!bus)return
  const old=bus;bus=null
  old.gain.gain.setTargetAtTime(0,old.ctx.currentTime,.15)
  setTimeout(()=>{old.beds.stop();old.gain.disconnect();old.glass.disconnect()},900)
}
// One call from a direction a (radians, 0 = +z) at d metres, through its own pan and level; wall: what the houses in
// between leave of it (hush.js), for a call from a known place.
function call(kind,a,d,play,cap=each,wall=null){
  const t=bus.ctx.currentTime,live=bus.active.filter(o=>o.end>t)
  bus.active=live
  if(live.length>=most&&kind!=='bell'||live.filter(o=>o.kind===kind).length>=cap)return false
  const g=bus.ctx.createGain(),side=bus.ctx.createStereoPanner(),sx=Math.sin(a)*d,sz=Math.cos(a)*d
  camera.getWorldDirection(facing)
  g.gain.value=(kind==='bell'?far(d):1/(1+d/15))*(wall?.level??1)*behind(facing.x,facing.z,sx,sz);side.pan.value=pan(facing.x,facing.z,sx,sz)
  let air=null
  if(wall&&wall.hz<20000){air=bus.ctx.createBiquadFilter();air.type='lowpass';air.frequency.value=wall.hz;g.connect(air);air.connect(side)}else g.connect(side)
  side.connect(bus.gain)
  const end=play(g,t+.05)
  bus.active.push({kind,end,d})
  setTimeout(()=>{g.disconnect();side.disconnect();air?.disconnect()},(end-t+1)*1000)
  return true
}
// A call from a known place, by somebody else's making (birds.js): play(ctx, into, noise, start, random) gives its end.
export function callAt(x,z,play,kind='bird'){
  if(!bus||bus.ctx.state!=='running')return false
  const d=Math.hypot(x-p.x,z-p.z);return call(kind,Math.atan2(x-p.x,z-p.z),d,(g,t)=>play(bus.ctx,g,bus.white,t,rnd),2)
}
const around=()=>rnd()*Math.PI*2
function calls(dt,h){
  const ctx=bus.ctx,chance=r=>rnd()<1-Math.exp(-r*dt)
  if(chance(h.rates.song)){const kind=species(state.minutes,state.season,rnd);call('bird',around(),14+rnd()*40,(g,t)=>songs[kind](ctx,g,t,rnd))}
  if(chance(h.rates.sparrow))call('bird',around(),9+rnd()*24,(g,t)=>songs.sparrow(ctx,g,t,rnd))
  if(chance(h.rates.gull))call('gull',state.seaAt+(rnd()-.5)*1.4,state.sea+10+rnd()*60,(g,t)=>gull(ctx,g,t,rnd))
  if(chance(h.rates.crow))call('crow',around(),20+rnd()*50,(g,t)=>crow(ctx,g,t,rnd),1)
  if(chance(h.rates.woodpecker))call('woodpecker',around(),30+rnd()*60,(g,t)=>woodpecker(ctx,g,bus.white,t,rnd),1)
  if(chance(h.rates.owl))call('owl',around(),30+rnd()*50,(g,t)=>owl(ctx,g,t),1)
  if(chance(h.rates.dog))call('dog',around(),40+rnd()*80,(g,t)=>dog(ctx,g,bus.white,t,rnd),1)
}
function bells(){
  const m=G.minutes??720,before=clock;clock=m
  if(before==null)return
  for(const b of ringing(before,m,p.x,p.z)){
    const d=Math.hypot(b.x-p.x,b.z-p.z),a=Math.atan2(b.x-p.x,b.z-p.z)
    call('bell',a,d,(g,t)=>(b.style==='zvon'?zvon:peal)(bus.ctx,g,t,b.pitch),2,through('bell:'+b.name,b.x,b.z))
  }
}

onFrame(478,()=>{
  const step=Math.min(1,G.elapsed-last);if(step<.2)return inTime(.2-step)
  last=G.elapsed
  const live=sound.audio()
  if(!live||p.room!=='city'||w.game){close();clock=null;return}
  if(bus?.ctx!==live.ctx){close();open(live)}
  sensed-=step;if(sensed<=0){sensed=1;sense()}
  Object.assign(state,{minutes:G.minutes??720,season:calendar.season,rain:today.rain||0,snow:!!today.snow})
  const h=hear(state),t=bus.ctx.currentTime,cab=sound.heardFrom().amount
  bus.beds.hum.setTargetAtTime(h.beds.hum*.6,t,1.5);bus.beds.crickets.setTargetAtTime(h.beds.crickets*.05,t,1.5);bus.beds.waves.setTargetAtTime(h.beds.waves*.35,t,1.5)
  bus.glass.frequency.setTargetAtTime(tone(cab,16000,700),t,.2);bus.gain.gain.setTargetAtTime(shade(cab,1,.4),t,.2)
  calls(step,h)
  bells()
},{turn:true})
testApi({ambience:{state,get heard(){return bus?{hum:bus.beds.hum.value,crickets:bus.beds.crickets.value,waves:bus.beds.waves.value,gain:bus.gain.gain.value,glass:bus.glass.frequency.value,
  active:bus.active.filter(o=>o.end>bus.ctx.currentTime).map(o=>o.kind)}:null},hear:()=>hear(state)}})
