// B934/B893: live music on the server clock for stages and street singers (Elva, the Rapla club,
// the roaming singer). Each frame schedules the sixteenths of the next 0.2 s at the time the server
// clock gives them, so every player hears the same bar. It plays through the master gain (V mutes it),
// scales by the music volume (the settings) and hushes the N music while it is loud.
import {outside} from './sound.js'
import {hush,makeNoise,musicVolume} from './music.js'

const mtof=n=>440*2**((n-69)/12)
const loud=new Set()
export const quietBus=(id,on)=>{const had=loud.size;on?loud.add(id):loud.delete(id);if(!had!==!loud.size)hush(loud.size>0)}

// One voice: a few nodes that stop themselves and disconnect when done.
function voice(ctx,out,noiseBuf,e,t,s){
  const g=ctx.createGain(),nodes=[g],srcs=[];g.connect(out)
  const fall=(peak,len)=>{g.gain.setValueAtTime(peak,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)}
  // Attack, hold, release: sung and whistled notes swell in instead of striking.
  const swell=(peak,a,len)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setValueAtTime(peak,t+Math.max(a,len*.8));g.gain.exponentialRampToValueAtTime(.0001,t+len+.15)}
  const noise=(f,type,len)=>{const src=ctx.createBufferSource(),flt=ctx.createBiquadFilter();src.buffer=noiseBuf;flt.type=type;flt.frequency.value=f;src.connect(flt);flt.connect(g);nodes.push(src,flt);srcs.push(src);src.start(t,Math.random()*.5,len)}
  const osc=(type,n,to,at=t,end=t+1,detune=0)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=mtof(n);o.detune.value=detune;o.connect(to);o.start(at);o.stop(end);nodes.push(o);srcs.push(o);return o}
  const filter=(type,f,q=1,to=g)=>{const x=ctx.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;x.connect(to);nodes.push(x);return x}
  // A slow wobble on the pitch, for a singing voice or a whistle.
  const vibrato=(o,end,cents)=>{const l=ctx.createOscillator(),d=ctx.createGain();l.frequency.value=5.2;d.gain.value=cents;l.connect(d);d.connect(o.detune);l.start(t);l.stop(end);nodes.push(l,d);srcs.push(l)}
  const notes=[].concat(e.n)
  if(e.v==='kick'){const o=ctx.createOscillator();nodes.push(o);srcs.push(o);o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);fall(e.g,.38);o.connect(g);o.start(t);o.stop(t+.4)}
  else if(e.v==='snare'){fall(e.g,.2);noise(1800,'bandpass',.22);osc('triangle',50,g,t,t+.08)}
  else if(e.v==='hat')fall(e.g,.05),noise(8500,'highpass',.06)
  else if(e.v==='pluck'){
    // A guitar string: a bright saw closing fast, strummed from the low string up.
    const len=Math.max(.5,(e.d||8)*s),f=filter('lowpass',2600,.7)
    f.frequency.setValueAtTime(2600,t);f.frequency.exponentialRampToValueAtTime(420,t+.3)
    fall(e.g,len);notes.forEach((n,i)=>osc('sawtooth',n,f,t+i*(e.strum||0),t+len+.05))
  }
  else if(e.v==='voice'){
    // A sung "aa": a vibrato saw through two vowel formants.
    const len=(e.d||4)*s,end=t+len+.2,mix=filter('lowpass',3200),a=filter('bandpass',760,5,mix),b=filter('bandpass',1180,7,mix)
    swell(e.g,.06,len);notes.forEach(n=>{const o=osc('sawtooth',n,a,t,end);o.connect(b);vibrato(o,end,14)})
  }
  else if(e.v==='whistle'){const len=(e.d||4)*s,end=t+len+.2;swell(e.g,.04,len);notes.forEach(n=>vibrato(osc('sine',n,g,t,end),end,10))}
  else if(e.v==='pad'){const len=(e.d||16)*s,f=filter('lowpass',900);swell(e.g,.45,len);notes.forEach((n,i)=>osc('sawtooth',n,f,t,t+len+.2,i%2?7:-7))}
  else{
    // keys and bass, the Elva stab and sub.
    const len=e.v==='bass'?s*(e.d||3):.5,f=filter('lowpass',e.v==='bass'?380:1600)
    fall(e.g,len);notes.forEach(n=>osc(e.v==='bass'?'sine':'triangle',n,f,t,t+len+.05))
  }
  let left=srcs.length
  for(const src of srcs)src.onended=()=>{if(--left===0)nodes.forEach(n=>n.disconnect())}
}

// A bus for one stage. play(song,level,now) with song {key,from,step,events(n)} or null; gain is its loudness.
// audio: the way out: the street, or (B2114) sound.js audio for what plays in the vehicle itself.
export function stageBus(id,peak=.6,audio=outside){
  const bus={ctx:null,out:null,noise:null,key:null,step:-1,level:0}
  function quiet(){
    quietBus(id,false);bus.level=0
    if(bus.out){const o=bus.out;try{o.gain.setTargetAtTime(0,bus.ctx.currentTime,.05)}catch{};setTimeout(()=>o.disconnect(),600);bus.out=null}
  }
  function play(song,level,now){
    const a=audio(),gain=level*musicVolume()
    if(!a||!song||gain<=0)return quiet()
    const {ctx,master}=a
    if(bus.ctx!==ctx){bus.ctx=ctx;bus.noise=makeNoise(ctx);bus.out=null}
    if(!bus.out){bus.out=ctx.createGain();bus.out.gain.value=0;bus.out.connect(master)}
    quietBus(id,level>.5)
    bus.level=peak*gain
    bus.out.gain.setTargetAtTime(bus.level,ctx.currentTime,.1)
    const step=song.step,into=now-song.from,upto=Math.floor((into+.2)/step)
    if(bus.key!==song.key){bus.key=song.key;bus.step=Math.floor(into/step)-1}
    for(let n=Math.max(bus.step+1,Math.floor(into/step));n<=upto;n++){
      const when=song.from+n*step-now;if(when<-.03||n<0)continue
      for(const e of song.events(n))try{voice(ctx,bus.out,bus.noise,e,ctx.currentTime+Math.max(0,when),step)}catch{}
    }
    bus.step=Math.max(bus.step,upto)
  }
  return {play,quiet,get gain(){return bus.out?bus.level:0}}
}
