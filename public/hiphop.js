// B934: Elva hiphopifestival in the city: the stage plays for everyone near it, players in Elva or at
// a station hear about the show before it starts, and E in front of the stage joins the crowd.
import {w,p,net,plugins,onFrame,onPrompt,ask,testApi,distance} from './game.js'
import {toast} from './hud.js'
import {stops,nearby} from './rail.js'
import {audio} from './sound.js'
import {hush,makeNoise} from './music.js'
import {enter,exit} from './rooms.js'
import {live,animate,state} from './plugins/hiphop/index.js'
import {stage,marker,show,at,acts,stepSeconds,beat,calls,callText,crowdZone,showSeconds,nextShow} from './plugins/hiphop/rules.js'

live.leave=exit
const elva=stops.find(s=>s.name==='Elva')
const now=()=>net.now()/1000
const here=()=>w.game?.id==='hiphop'
// Metres from the crowd's middle: in the room the frame is the stage's own.
const far=()=>here()?Math.hypot(p.x-crowdZone.x,p.z-crowdZone.z):p.room==='city'?distance(stage.world(crowdZone.x,crowdZone.z)):1e9

// The beat on the shared audio context: it follows V through the master gain and hushes the N music.
const bus={ctx:null,out:null,noise:null,act:-1,step:-1,start:null,hushed:false}
function voice(ctx,e,t,s){
  const g=ctx.createGain(),nodes=[g];g.connect(bus.out)
  const fall=(peak,len)=>{g.gain.setValueAtTime(peak,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)}
  const noise=(f,type,len)=>{const src=ctx.createBufferSource(),flt=ctx.createBiquadFilter();src.buffer=bus.noise;flt.type=type;flt.frequency.value=f;src.connect(flt);flt.connect(g);nodes.push(src,flt);src.start(t,Math.random()*.5,len);return src}
  const osc=(type,n)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=440*2**((n-69)/12);nodes.push(o);return o}
  let src
  if(e.v==='kick'){src=ctx.createOscillator();nodes.push(src);src.frequency.setValueAtTime(130,t);src.frequency.exponentialRampToValueAtTime(42,t+.14);fall(e.g,.38);src.connect(g);src.start(t);src.stop(t+.4)}
  else if(e.v==='snare'){fall(e.g,.2);src=noise(1800,'bandpass',.22);const o=osc('triangle',50);o.connect(g);o.start(t);o.stop(t+.08)}
  else if(e.v==='hat'){fall(e.g,.05);src=noise(8500,'highpass',.06)}
  else{
    const flt=ctx.createBiquadFilter(),len=e.v==='bass'?s*3:.5;flt.type='lowpass';flt.frequency.value=e.v==='bass'?380:1600;flt.connect(g);nodes.push(flt)
    fall(e.g,len)
    const list=[].concat(e.n).map(n=>osc(e.v==='bass'?'sine':'triangle',n));list.forEach(o=>{o.connect(flt);o.start(t);o.stop(t+len+.05)});src=list[0]
  }
  src.onended=()=>nodes.forEach(n=>n.disconnect())
}
function quiet(){
  if(bus.hushed){bus.hushed=false;hush(false)}
  if(bus.out){const o=bus.out;try{o.gain.setTargetAtTime(0,bus.ctx.currentTime,.05)}catch{};setTimeout(()=>o.disconnect(),600);bus.out=null}
}
// Each frame schedules the sixteenths of the next 0.2 s at the time the server clock gives them.
function play(s,level){
  const a=audio()
  if(!a||!s?.live||level<=0)return quiet()
  const {ctx,master}=a
  if(bus.ctx!==ctx){bus.ctx=ctx;bus.noise=makeNoise(ctx);bus.out=null}
  if(!bus.out){bus.out=ctx.createGain();bus.out.gain.value=0;bus.out.connect(master)}
  if(!bus.hushed&&level>.5){bus.hushed=true;hush(true)}
  bus.out.gain.setTargetAtTime(.6*level,ctx.currentTime,.1)
  if(bus.start!==s.start||bus.act!==s.i){bus.start=s.start;bus.act=s.i;bus.step=Math.floor(s.into/stepSeconds(s.act))-1}
  const step=stepSeconds(s.act),t=now(),upto=Math.floor((s.into+.2)/step)
  for(let n=Math.max(bus.step+1,Math.floor(s.into/step));n<=upto;n++){
    const when=s.from+n*step-t;if(when<-.03)continue
    for(const e of beat(s.act,n))try{voice(ctx,e,ctx.currentTime+Math.max(0,when),step)}catch{}
  }
  bus.step=Math.max(bus.step,upto)
}
onFrame(335,()=>{
  const d=far(),s=show(now(),live.forced)
  if(d<250)animate(now())
  // Full in the crowd, fading out over 100 m around the square.
  play(s,here()?1:Math.max(0,Math.min(1,1-(d-15)/100)))
})

// Calls a few minutes before: for players in Elva, at any station or already at the stage.
let told=0
onFrame(336,()=>{
  const t=now(),start=nextShow(t),left=start-t,call=calls.find(c=>left<=c&&left>c-8)
  if(!call||told===start+':'+call)return
  const there=here()||p.room==='city'&&(distance(elva)<2500||!!nearby(p.x,p.z,40))
  if(!there)return
  told=start+':'+call;if(!w.game||here())toast(callText(call))
})
// The whole square in front of the stage joins the crowd while a show is on or about to start.
onPrompt(158,()=>{
  if(p.room!=='city'||p.ride||p.seat||p.carry||!show(now(),live.forced))return
  const game=plugins.find(g=>g.id==='hiphop'),d=distance(stage.world(crowdZone.x,crowdZone.z))
  return game&&d<crowdZone.r&&distance(marker)>=2.1&&ask('E','Liitu rahvaga · '+game.manifest.name,()=>enter(game))
})
testApi({hiphop:{stage,marker,acts,showSeconds,live,
  force:start=>{live.forced=start},
  get show(){return show(now(),live.forced)},
  get state(){return state()},
  get led(){return live.parts?.led.key||''},
  // Milliseconds to the next beat of the act on stage, for a test that taps in time.
  beatIn(){const s=show(now(),live.forced);if(!s?.live)return -1;const b=s.into*s.act.bpm/60;return (Math.ceil(b)-b)*60000/s.act.bpm},
  at}})
