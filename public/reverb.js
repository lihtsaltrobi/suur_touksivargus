// B1323: the echo of the place (reverb-rules.js). The game's whole mix is sent after the master gain into a
// convolver with the tail of the space and a delay for the first wall's answer; both come back to the speakers
// beside the dry sound. A tail is noise made once per kind of space and audio context. In the city the houses
// round the player set the levels every half second; the convolver changes, with a crossfade, only when the
// player goes into another kind of space (a narrower street, a passage, a room). Giving a convolver its tail takes 5 to
// 9 ms, so the city's few are made once, one at a time, and kept (B1731).
import {spaces,roomSpace,speechShare,slapStep,rays,reach,hit,street,under,glassed,impulse} from './reverb-rules.js'
import {inside} from './hush-rules.js'
import {enclosure} from './propagation-rules.js'
import * as sound from './sound.js'
import {onFrame,testApi,p,w,town,seldom,inTime,G} from './game.js'

let bus=null,state=null,since=-1,room=''
const tails=new WeakMap()
function tail(ctx,key,seconds,hz){
  let kept=tails.get(ctx);if(!kept)tails.set(ctx,kept=new Map())
  if(!kept.has(key))kept.set(key,impulse(ctx,seconds,hz))
  return kept.get(key)
}
// The city's kinds of space: the lengths of the streets' tails.
// B1982: a passage rings 1.2 s and just as dull as a middling street's 1.1 s, so it uses that convolver: 20 MB less.
const streets={s:.6,m:1.1,l:1.7},city=Object.entries(streets).map(([size,s])=>['street-'+size,s,5000])
function build(live){
  const {ctx,master,speech}=live,send=ctx.createGain(),air=ctx.createBiquadFilter(),out=ctx.createGain()
  // feed: what the convolvers hear, the mix and a share of the speech (talk), which goes past the wall's answer (B1776).
  const feed=ctx.createGain(),talk=ctx.createGain()
  const slap=ctx.createDelay(.25),back=ctx.createGain(),answer=ctx.createGain()
  air.type='lowpass';air.frequency.value=5000;out.gain.value=0;back.gain.value=0;answer.gain.value=0
  talk.gain.value=0;master.connect(send);send.connect(air);air.connect(feed);speech.connect(talk);talk.connect(feed);air.connect(slap);slap.connect(back);back.connect(slap);slap.connect(answer);answer.connect(out);out.connect(ctx.destination)
  return {ctx,master,speech,send,talk,feed,wall:0,air,out,slap,back,answer,conv:null,key:'',kept:new Map()}
}
function drop(){
  if(!bus)return
  const b=bus;bus=null
  b.out.gain.setTargetAtTime(0,b.ctx.currentTime,.05)
  setTimeout(()=>{try{b.master.disconnect(b.send);b.speech.disconnect(b.talk)}catch{};b.out.disconnect();b.conv?.node.disconnect();for(const c of b.kept.values())c.node.disconnect()},400)
}
// A silent convolver with the tail of a kind of space.
function convolver(key,seconds,hz){
  const {ctx}=bus,node=ctx.createConvolver(),gain=ctx.createGain()
  node.normalize=false;node.buffer=tail(ctx,key,seconds,hz);gain.gain.value=0
  node.connect(gain);gain.connect(bus.out)
  return {node,gain,off:0}
}
const keep=(key,seconds,hz)=>bus.kept.set(key,convolver(key,seconds,hz))
// The convolver for the kind of space `key`, crossfaded from the one before.
function use(key,seconds,hz){
  if(bus.key===key)return
  const {ctx,feed,kept}=bus,t=ctx.currentTime,old=bus.conv
  if(old){
    old.gain.gain.setTargetAtTime(0,t,.15)
    // A kept one only stops being fed: it rings out unheard and costs nothing once it is silent.
    old.off=setTimeout(()=>{feed.disconnect(old.node);if(![...kept.values()].includes(old)){old.node.disconnect();old.gain.disconnect()}},1200)
  }
  bus.key=key;bus.conv=null
  if(!seconds)return
  if(!kept.has(key)&&city.some(c=>c[0]===key))keep(key,seconds,hz)
  const conv=kept.get(key)||convolver(key,seconds,hz)
  clearTimeout(conv.off);feed.connect(conv.node);conv.gain.gain.setTargetAtTime(1,t,.15)
  bus.conv=conv
}
function nearby(){
  const houses=[],ways=[]
  for(const t of town.tiles?.values?.()||[]){
    if(Math.abs(t.x-p.x)>230||Math.abs(t.z-p.z)>230)continue
    for(const s of t.solids||[])if(s.line&&s.maxX>p.x-reach&&s.minX<p.x+reach&&s.maxZ>p.z-reach&&s.minZ<p.z+reach)houses.push(s)
    for(const x of t.ways||[])if(x.passage)ways.push(x)
    for(const l of t.under?.over.values()||[])ways.push(...l.map(g=>({...g,passage:true}))) // B1751
  }
  return {houses,ways}
}
// What the player's place sounds like now: {kind, key, wet, tail, slap, hz}.
export function sense(){
  if(p.room!=='city')return {kind:p.room,key:'room:'+p.room,...roomSpace(p.room)}
  const {houses,ways}=nearby()
  if(under(p.x,p.z,ways)||houses.some(h=>inside(h.line,p.x,p.z))){
    const s=spaces.passage;return {kind:'passage',key:'passage',...s}
  }
  const ear=(p.y||0)+1.6,hits=[]
  for(let i=0;i<rays;i++){const a=i*2*Math.PI/rays,h=hit(houses,p.x,p.z,Math.sin(a),Math.cos(a));hits.push(h&&{d:h.d,high:h.top-ear})}
  const s=street(hits),size=s.tail<.8?'s':s.tail<1.3?'m':'l'
  return {kind:'street',key:'street-'+size,...s,tail:streets[size],hits,closed:enclosure(hits)} // B1201: closed, for the check
}
onFrame(479,()=>{
  const live=sound.audio()
  if(!live){drop();state=null;return seldom}
  if(bus&&bus.ctx!==live.ctx)drop()
  if(!bus)bus=build(live),since=-1
  if(G.elapsed-since<.5&&room===p.room)return inTime(.5+since-G.elapsed)
  since=G.elapsed;room=p.room
  const s=glassed(sense(),p.room==='city'&&sound.heardFrom().amount)
  state=s
  // In the open there is too little echo to be worth a convolver.
  const middling=s.key==='passage'
  use(s.wet>=.03?middling?'street-m':s.key:'',middling?streets.m:s.tail,s.hz)
  // The others ahead of time, one each half second: the first ones come under the loading screen.
  const ahead=city.find(c=>!bus.kept.has(c[0]));if(ahead)keep(...ahead)
  const t=bus.ctx.currentTime
  bus.out.gain.setTargetAtTime(s.wet,t,.25);bus.air.frequency.setTargetAtTime(s.hz,t,.25)
  bus.talk.gain.setTargetAtTime(speechShare(s.kind),t,.25)
  // A new delay is set while the answer is silent.
  const wall=slapStep(bus.wall,s.slap),moved=wall!==bus.wall&&wall>0,on=t+(moved?.3:0);bus.wall=wall
  if(moved){bus.answer.gain.setTargetAtTime(0,t,.05);bus.back.gain.setTargetAtTime(0,t,.05);bus.slap.delayTime.setValueAtTime(wall,t+.29)}
  bus.answer.gain.setTargetAtTime(wall?s.echo:0,on,.1);bus.back.gain.setTargetAtTime(wall?.3:0,on,.1)
},{turn:true})
testApi({reverb:{get state(){return state&&{kind:state.kind,key:state.key,wet:state.wet,tail:state.tail,slap:state.slap,echo:state.echo,closed:state.closed??null}},get level(){return bus?.out.gain.value??null},get key(){return bus?.key??null},sense}})
