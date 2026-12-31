// B2114: the small sounds of a lorry's cab, made in the page like the others (haul-sound.js): the sigh of the brakes' air, the tick of the
// indicators, switches, the gear lever, an engine that chokes, and the hum of the retarder, which lasts for as long as it holds.
import {audio} from './sound.js'
import {makeNoise} from './music.js'

let noise=null,of=null
const wind=ctx=>{if(of!==ctx){of=ctx;noise=makeNoise(ctx)}return noise}
function puff(seconds,level,from,to,type='bandpass',q=.8){
  const a=audio();if(!a)return
  const {ctx,master}=a,now=ctx.currentTime,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  s.buffer=wind(ctx);s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,now);f.frequency.exponentialRampToValueAtTime(to,now+seconds)
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(level,now+.02);g.gain.exponentialRampToValueAtTime(.0005,now+seconds)
  s.connect(f).connect(g).connect(master);s.start(now);s.stop(now+seconds+.05);s.onended=()=>{for(const n of [s,f,g])n.disconnect()}
}
function knock(hz,seconds,level,type='triangle'){
  const a=audio();if(!a)return
  const {ctx,master}=a,now=ctx.currentTime,s=ctx.createOscillator(),g=ctx.createGain()
  s.type=type;s.frequency.setValueAtTime(hz,now);s.frequency.exponentialRampToValueAtTime(hz*.6,now+seconds);g.gain.setValueAtTime(level,now);g.gain.exponentialRampToValueAtTime(.0004,now+seconds)
  s.connect(g).connect(master);s.start(now);s.stop(now+seconds+.02);s.onended=()=>{s.disconnect();g.disconnect()}
}
export function hiss(strength=1){puff(.75,.07*strength,5200,2400,'highpass');puff(.18,.05*strength,900,500)}
export const winkTick=on=>knock(on?1750:1320,.028,.03,'square')
export const clack=()=>knock(620,.045,.035)
export function clunk(){knock(150,.12,.09);puff(.12,.03,1500,700)}
export function choke(){for(let i=0;i<4;i++)setTimeout(()=>knock(74-i*7,.16,.14-.02*i,'sawtooth'),i*130);setTimeout(()=>hiss(.4),560)}
// The retarder's hum: step 0..3, k how fast the lorry goes 0..1.
let hum=null
export function retarderHum(step,k){
  const level=step?.012*step*Math.min(1,k*3):0
  if(!hum){
    if(!level)return
    const a=audio();if(!a)return
    const {ctx,master}=a,s=ctx.createOscillator(),t=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.type='sawtooth';t.type='sine';f.type='lowpass';f.frequency.value=420;g.gain.value=0
    s.connect(f);t.connect(f);f.connect(g).connect(master);s.start();t.start();hum={ctx,s,t,f,g}
  }
  const now=hum.ctx.currentTime,hz=62+130*k;hum.s.frequency.setTargetAtTime(hz,now,.1);hum.t.frequency.setTargetAtTime(hz*2.01,now,.1);hum.g.gain.setTargetAtTime(level,now,.12)
  if(!level){const h=hum;hum=null;setTimeout(()=>{h.s.stop();h.t.stop();for(const n of [h.s,h.t,h.f,h.g])n.disconnect()},700)}
}
