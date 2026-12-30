// B2104: what the zoo's animals say, from tones and noise as beast-voices.js makes them: no recordings. every: seconds between two calls of
// one enclosure; far: metres to hear it. The quiet ones are not here.
import {tone,tap} from './ambience-voices.js'
import {callAt} from './ambience.js'
import {p} from './game.js'

function through(ctx,out,hz,q,type='bandpass'){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(out);return f}
const roar=(c,o,n,t,r,lo,hi,d,hz)=>{const f=through(c,o,hz,.8);tone(c,f,t,d*.4,lo,hi,.95,'sawtooth',.12);tone(c,f,t+d*.35,d*.65,hi,lo*.8,.9,'sawtooth',.05);tap(c,f,n,t,d,hz*1.2,.7,.7);return t+d}
export const voices={
  lovi:{every:26,far:420,loud:2.6,play:(c,o,n,t,r)=>{let at=roar(c,o,n,t,r,85,150,1.5,430)+.25;for(let i=0;i<4;i++)at=roar(c,o,n,at,r,95-i*6,130-i*9,.5,380)+.28;return at}},
  tiiger:{every:19,far:160,loud:2,play:(c,o,n,t,r)=>{const f=through(c,o,520,1.1);let at=t;for(let i=0;i<4;i++){tap(c,f,n,at,.11,620,1.4,.9);tone(c,f,at,.1,120,95,.5,'sawtooth');at+=.17}return at}},
  jaakaru:{every:17,far:160,loud:2.4,play:(c,o,n,t,r)=>roar(c,o,n,t,r,70,98,1.1,330)},
  elevant:{every:24,far:420,loud:2,play:(c,o,n,t,r)=>{const f=through(c,o,1250,.9);tone(c,f,t,.25,320,620,.9,'sawtooth',.03);tone(c,f,t+.2,.75,620,700,.95,'sawtooth',.03);tone(c,f,t+.9,.35,700,380,.7,'sawtooth',.03);return t+1.3}},
  ninasarvik:{every:16,far:110,loud:3,play:(c,o,n,t,r)=>{let at=t;for(let i=0;i<3;i++){tap(c,o,n,at,.28,520,.9,.9);at+=.42}return at}},
  kaamel:{every:18,far:170,loud:2,play:(c,o,n,t,r)=>{const f=through(c,o,560,1.2);tone(c,f,t,.5,140,210,.9,'sawtooth',.08);tone(c,f,t+.45,.9,210,120,.9,'sawtooth',.05);tap(c,f,n,t+.4,.8,520,1,.35);return t+1.4}},
  tur:{every:13,far:130,loud:2,play:(c,o,n,t,r)=>{const f=through(c,o,1100,1.3);let at=t;for(let i=0;i<9;i++){tone(c,f,at,.06,430+i%2*50,400,.8,'sawtooth',.008);at+=.062}return at}},
  pesukaru:{every:10,far:60,loud:2,play:(c,o,n,t,r)=>{const f=through(c,o,1500,1.6);let at=t;for(let i=0;i<7;i++){tone(c,f,at,.07,700+r()*250,560,.7,'sawtooth',.01);at+=.1}return at}},
  paabulind:{every:21,far:320,loud:1.4,play:(c,o,n,t,r)=>{const f=through(c,o,1500,1.2);let at=t;for(let i=0,m=2+Math.floor(r()*3);i<m;i++){tone(c,f,at,.16,620,980,.8,'sawtooth',.03);tone(c,f,at+.14,.36,980,600,.8,'sawtooth',.02);at+=.72}return at}}
}
// A call from x, z: carried as far as the kind is loud (nature-watch.js does it so for the wild ones).
export function call(kind,x,z){
  const v=voices[kind],d=Math.hypot(x-p.x,z-p.z);if(!v||d>v.far)return false
  callAt(x,z,(ctx,out,noise,t,r)=>{const g=ctx.createGain();g.gain.value=v.loud*(1-d/v.far)*(1+d/15)/(1+d/(v.far*.35));g.connect(out);const end=v.play(ctx,g,noise,t,r);setTimeout(()=>g.disconnect(),(end-ctx.currentTime+1)*1000);return end},'watched')
  return true
}
