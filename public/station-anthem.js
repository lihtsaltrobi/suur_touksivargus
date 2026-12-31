// B1011: the errand for the two men on the platforms of Balti jaam and their song. Rules: station-anthem-rules.js; the
// men themselves are drawn by balta.js, which asks sung() how far they are.
import {about} from './goal-rules.js'
import {quits} from './pad-extras.js'
import {speakerSpots} from './balta.js'
import {shops} from './shop-rules.js'
import {notes} from './flag-rules.js'
import {price,name,wants,warning,singing,ready,loudness,voices,heardAt,objective,breath,audible} from './station-anthem-rules.js'
import {choir} from './station-anthem-state.js'
import {play} from './tunes.js'
import {musicVolume} from './music.js'
import {heard as through} from './hush.js'
import {distanceText} from './distance-rules.js'
import {give} from './snack.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {onFrame,onKey,onPrompt,onEvent,testApi,ask,deed,G,p,w,stats,net,distance,seldom} from './game.js'

const [one,two]=speakerSpots(0,40,-60,0).map(s=>s.at)
export const men={x:(one[0]+two[0])/2,z:(one[1]+two[1])/2}
const alma=shops.find(s=>s.id==='alma'),door={x:alma.x,z:alma.z}
let step='',goal=null,next=0,bus=null,paid=false
choir.now=()=>net.now()
const age=()=>choir.at==null?-1:(net.now()-choir.at)/1000
function lead(to){
  if(w.destination===goal)w.destination=null
  goal=to&&{...to}
  if(goal)w.destination=goal
}
function drop(msg){step='';lead(null);if(msg)toast(msg)}
function sing(at){choir.at=at;next=0}
const street=()=>!w.game&&p.room==='city'&&!p.ride&&!p.seat&&!p.carry&&!(p.dead>0)
// Before the train ticket (130), which is sold all along the platform, the door of the shop (165) and the men's own words.
onPrompt(129,()=>{
  if(!street())return false
  if(step==='buy'&&distance(door)<5)return ask('E','Osta pakk suitsu · €'+price,()=>{
    if(stats.money<price)return toast('Suitsupaki jaoks on vaja €'+price)
    stats.money-=price;step='bring';lead(men);sound.ping();toast(warning)
  })
  if(distance(men)>2.2||!ready(age())||choir.down?.())return false
  if(step==='bring')return ask('E','Anna meestele suitsud',()=>{
    drop();const at=net.now();sing(at);net.emit({anthem:at});deed('errand')
    toast(name+': „Ну, спасибо, друг!“ Mehed tõmbavad kopsud õhku täis …')
    paid=true
  })
  return !step&&ask('E',name+' · suitsumure',()=>{step='buy';lead(door);sound.blip();toast(name+': „'+wants+'“ Alma äri on siinsamas Vana-Kalamaja alguses · X loobub')})
})
onFrame(304,()=>{
  if(!step)return seldom
  if(!w.game&&!G.objective)G.goal('anthem',objective(step,distanceText(distance(step==='buy'?door:men))))
})
onFrame(342,()=>{
  if(step&&(p.dead>0||distance(men)>1500))drop('Suitsupakk jäi viimata')
  if(!step&&choir.at==null&&!bus)return seldom
  const t=age()
  if(choir.at!=null&&!singing(t)){
    choir.at=null
    if(paid){paid=false;if(distance(men)<12&&!p.ride){give('raim:kali');toast(name+' kallistavad sind ja annavad kalja kaasa')}}
  }
  const live=choir.at!=null&&p.room==='city'&&sound.outside(),d=distance(men),level=live&&d<audible?loudness(d)*musicVolume():0
  if(!level){if(bus){const {gain,ctx}=bus;gain.gain.setTargetAtTime(0,ctx.currentTime,.08);setTimeout(()=>gain.disconnect(),600);bus=null}}
  if(level){
    if(bus?.ctx!==live.ctx){const ctx=live.ctx,gain=ctx.createGain(),air=ctx.createBiquadFilter();air.type='lowpass';gain.gain.value=0;gain.connect(air);air.connect(live.master);bus={ctx,gain,air}}
    const wall=through('jaamamehed',men.x,men.z)
    bus.gain.gain.setTargetAtTime(level*wall.level,bus.ctx.currentTime,.1);bus.air.frequency.setTargetAtTime(wall.hz,bus.ctx.currentTime,.1)
  }
  // Notes that pass unheard are passed over, so that who walks up joins in the middle.
  if(choir.at!=null)for(;next<notes.length&&notes[next].at+breath<t+.25;next++){
    const n=notes[next],when=n.at+breath-t
    if(bus&&when>-.06)for(const v of voices(n))play(bus,bus.gain,'choir',v.n,Math.max(0,when)+v.late,n.length,v.level)
  }
})
quits(()=>step&&street()?'Jaama laulumehed':'')
onKey(50.6,e=>{if(e.code==='KeyX'&&step&&street()){drop('Mehed jäävad suitsuta');return true}})
onEvent(196,e=>{const at=heardAt(e,net.now());if(at!=null&&ready(age()))sing(at)})
about('anthem',{to:()=>goal,quit:()=>drop('Mehed jäävad suitsuta')})
testApi({stationAnthem:{men,door,get step(){return step},get age(){return age()},get level(){return bus?.gain.gain.value??0},sing:()=>sing(net.now())}})
