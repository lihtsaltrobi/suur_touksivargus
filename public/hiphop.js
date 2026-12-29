// B934: Elva hiphopifestival in the city: the stage plays for everyone near it, players in Elva or at
// a station hear about the show before it starts, and E in front of the stage joins the crowd.
import {w,p,net,plugins,onSetup,onFrame,onPrompt,ask,testApi,distance,seldom} from './game.js'
import {toast} from './hud.js'
import {stops,nearby} from './rail.js'
import {stageBus} from './stage-audio.js'
import {enter,exit} from './rooms.js'
import {stage,marker,show,at,acts,stepSeconds,beat,calls,callText,calledAfar,crowdZone,showSeconds,nextShow} from './plugins/hiphop/rules.js'

let festival
onSetup(()=>{
  festival=plugins.find(g=>g.id==='hiphop'&&g.fest)
  if(festival)festival.fest.leave=exit
})
const elva=stops.find(s=>s.name==='Elva')
const now=()=>net.now()/1000
const here=()=>w.game?.id==='hiphop'
// Metres from the crowd's middle: in the room the frame is the stage's own.
const far=()=>here()?Math.hypot(p.x-crowdZone.x,p.z-crowdZone.z):p.room==='city'?distance(stage.world(crowdZone.x,crowdZone.z)):1e9

// The beat on the shared stage bus (stage-audio.js): V, the music volume and N hushing.
const bus=stageBus('hiphop')
onFrame(335,()=>{
  if(!festival)return seldom
  const {fest,animate}=festival
  const d=far(),s=show(now(),fest.forced)
  if(d<250)animate(now())
  // Full in the crowd, fading out over 100 m around the square.
  bus.play(s?.live&&{key:s.start+':'+s.i,from:s.from,step:stepSeconds(s.act),events:n=>beat(s.act,n)},here()?1:Math.max(0,Math.min(1,1-(d-15)/100)),now())
})

// Calls a few minutes before: for players in Elva, at any station or already at the stage.
let told=0
onFrame(336,()=>{
  if(!festival)return seldom
  const t=now(),start=nextShow(t),left=start-t,call=calls.find(c=>left<=c&&left>c-8)
  if(!call||told===start+':'+call)return seldom // a call has eight seconds to be given in
  const there=here()||p.room==='city'&&(distance(elva)<2500||calledAfar(start)&&!!nearby(p.x,p.z,40))
  if(!there)return
  told=start+':'+call;if(!w.game||here())toast(callText(call))
})
// The whole square in front of the stage joins the crowd while a show is on or about to start.
onPrompt(158,()=>{
  if(!festival||p.room!=='city'||p.ride||p.seat||p.carry||!show(now(),festival.fest.forced))return
  const d=distance(stage.world(crowdZone.x,crowdZone.z))
  if(d<crowdZone.r)net.watch(festival.id)
  return d<crowdZone.r&&distance(marker)>=2.1&&ask('E','Liitu rahvaga · '+festival.manifest.name,()=>enter(festival))
})
testApi({hiphop:{stage,marker,acts,showSeconds,
  get live(){return festival?.fest},
  force:start=>{festival.fest.forced=start},
  get show(){return show(now(),festival.fest.forced)},
  get state(){return festival.state()},
  get led(){return festival.fest.parts?.led.key||''},
  get gain(){return bus.gain},
  // Milliseconds to the next beat of the act on stage, for a test that taps in time.
  beatIn(){const s=show(now(),festival.fest.forced);if(!s?.live)return -1;const b=s.into*s.act.bpm/60;return (Math.ceil(b)-b)*60000/s.act.bpm},
  at}})
