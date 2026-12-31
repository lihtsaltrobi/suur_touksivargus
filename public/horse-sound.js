// B1800: the horse's sounds and those of the herds, made of a few oscillators: hooves on grass or asphalt, a snort, a neigh, a moo, a baa,
// a creaking gate. Distance d (metres) makes them quieter; nothing is heard past `reach`.
import {audio,outside} from './sound.js'
export const reach=60
const level=d=>Math.max(0,1-d/reach)**2
let hiss=null
function noise(ctx){
  if(hiss?.sampleRate===ctx.sampleRate)return hiss
  hiss=ctx.createBuffer(1,ctx.sampleRate*.4,ctx.sampleRate);const a=hiss.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  return hiss
}
function puff(q,t,long,freq,sharp,loud,type='bandpass'){
  const s=q.ctx.createBufferSource(),f=q.ctx.createBiquadFilter(),g=q.ctx.createGain()
  s.buffer=noise(q.ctx);f.type=type;f.frequency.value=freq;f.Q.value=sharp;g.gain.setValueAtTime(loud,t);g.gain.exponentialRampToValueAtTime(.0008,t+long)
  s.connect(f).connect(g).connect(q.master);s.start(t,Math.random()*.1);s.stop(t+long)
}
// steps: [seconds, hertz]; a voice of one oscillator through a filter.
function voice(q,type,steps,loud,freq,wobble=0){
  const t=q.ctx.currentTime,o=q.ctx.createOscillator(),f=q.ctx.createBiquadFilter(),g=q.ctx.createGain(),end=t+steps.at(-1)[0]
  o.type=type;f.type='bandpass';f.frequency.value=freq;f.Q.value=1.1
  steps.forEach(([at,hz],i)=>i?o.frequency.linearRampToValueAtTime(hz,t+at):o.frequency.setValueAtTime(hz,t))
  if(wobble){const w=q.ctx.createOscillator(),d=q.ctx.createGain();w.frequency.value=wobble;d.gain.value=steps[0][1]*.12;w.connect(d).connect(o.frequency);w.start(t);w.stop(end)}
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(loud,t+.08);g.gain.setValueAtTime(loud,end-.15);g.gain.exponentialRampToValueAtTime(.0008,end)
  o.connect(f).connect(g).connect(q.master);o.start(t);o.stop(end)
}
const heard=(d,f,own=false)=>{const k=own?1:level(d);if(k<.004)return;const q=own?audio():outside();if(q)try{f(q,k,q.ctx.currentTime)}catch{}}
// A hoof coming down: a dull thump on grass, a clear clop on asphalt.
export const hoof=(hard,d=0,own=false)=>heard(d,(q,k,t)=>hard?(puff(q,t,.06,1500+Math.random()*300,5,.42*k),puff(q,t,.05,700,3,.25*k)):puff(q,t,.09,130+Math.random()*30,1.2,.5*k,'lowpass'),own)
export const snort=(d=0,own)=>heard(d,(q,k,t)=>{puff(q,t,.35,900,.8,.16*k);puff(q,t+.12,.3,600,.8,.12*k)},own)
export const neigh=(d=0,own)=>heard(d,(q,k)=>voice(q,'sawtooth',[[0,620],[.2,1050],[.55,880],[.9,620],[1.25,430]],.13*k,1300,11),own)
export const moo=d=>heard(d,(q,k)=>voice(q,'sawtooth',[[0,120],[.35,168],[1.1,160],[1.5,105]],.22*k,420))
// B2206: a cow that was pushed over says so, long and falling; how she breathes in her sleep; and how she comes down.
export const offended=d=>heard(d,(q,k)=>voice(q,'sawtooth',[[0,130],[.25,215],[.7,190],[1.2,150],[2,84]],.26*k,480,5))
export const snore=d=>heard(d,(q,k,t)=>{voice(q,'sawtooth',[[0,46],[.7,58],[1.1,50]],.10*k,190,21);puff(q,t+1.35,.9,420,.7,.07*k)})
export const thump=d=>heard(d,(q,k,t)=>{puff(q,t,.35,90,1.1,.9*k,'lowpass');puff(q,t+.03,.25,240,.8,.3*k)})
export const baa=d=>heard(d,(q,k)=>voice(q,'sawtooth',[[0,390],[.15,430],[.6,400],[.75,350]],.10*k,1100,9))
export const creak=d=>heard(d,(q,k)=>voice(q,'square',[[0,240],[.4,330],[.55,290],[1,410]],.07*k,1700,23))
export const calls={lehm:moo,lammas:baa,hobune:neigh}
