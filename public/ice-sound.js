// B2379: what ice says: the long falling groan that runs off under it, the sharp cracks, and the crash when a plate goes down. Made here, no
// files; from a place, so that one hears where it is (sound.js: dull from inside a shut car, as everything outside).
import * as sound from './sound.js'
import {distance} from './game.js'

const hiss=ctx=>{const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
let noise=null
function start(at,far){
  const a=sound.outside();if(!a)return null
  const d=at?distance(at):0;if(d>far)return null
  const {ctx,master}=a,out=ctx.createGain();out.gain.value=(1-d/far)**1.6;out.connect(master);noise??=hiss(ctx)
  return {ctx,out,t:ctx.currentTime+d/900} // through the ice it comes sooner than through the air
}
const env=(g,t,top,up,down)=>{g.setValueAtTime(.0001,t);g.exponentialRampToValueAtTime(top,t+up);g.exponentialRampToValueAtTime(.0001,t+up+down)}
function tone(o,from,to,t,long,top,type='sine'){
  const s=o.ctx.createOscillator(),g=o.ctx.createGain();s.type=type;s.frequency.setValueAtTime(from,t);s.frequency.exponentialRampToValueAtTime(to,t+long)
  env(g.gain,t,top,.03,long);s.connect(g);g.connect(o.out);s.start(t);s.stop(t+long+.1)
}
function burst(o,t,long,hz,q,top,type='bandpass'){
  const s=o.ctx.createBufferSource(),f=o.ctx.createBiquadFilter(),g=o.ctx.createGain();s.buffer=noise;f.type=type;f.frequency.value=hz;f.Q.value=q
  env(g.gain,t,top,.004,long);s.connect(f);f.connect(g);g.connect(o.out);s.start(t,Math.random()*.5,long+.05)
}
// A groan: a low growl with the high ring that runs away through the sheet. how: 0 far and harmless, 1 under somebody.
export function groan(at,how=1){
  const o=start(at,520);if(!o)return
  const k=.25+.75*how,t=o.t,r=Math.random()
  tone(o,92+20*r,38,t,1.7,.34*k,'sawtooth');tone(o,61,44,t+.1,2,.4*k);tone(o,1500-400*r,140,t,.55,.13*k);tone(o,1100,90,t+.35+.3*r,.7,.09*k)
  burst(o,t,1.4,170,1.4,.3*k)
}
export function crackle(at,step=1){
  const o=start(at,640);if(!o)return
  const n=3+step*4;let t=o.t
  for(let i=0;i<n;i++){burst(o,t,.05+.07*Math.random(),900+2600*Math.random(),1.2,.34+.12*step);tone(o,2100-900*Math.random(),160,t,.16,.1);t+=.03+Math.random()*.16/step}
  if(step>1){burst(o,o.t,.5,240,.8,.7);tone(o,120,34,o.t,.9,.5,'triangle')}
}
export function plunge(at){
  const o=start(at,760);if(!o)return
  burst(o,o.t,.35,420,.7,1);tone(o,150,28,o.t,.8,.8,'triangle');burst(o,o.t+.12,1.5,760,.5,.55,'lowpass')
  for(let i=0;i<7;i++)burst(o,o.t+.1+Math.random()*.9,.06,1400+2200*Math.random(),1.5,.3)
  sound.splash?.(1,distance(at))
}
