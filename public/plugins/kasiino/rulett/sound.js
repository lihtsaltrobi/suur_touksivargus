// B2080: what one hears of the wheel: the ball that runs round on wood, slower and deeper as it slows, the tick on a brass stop, the clatter over the
// pockets, the soft knock when it lies. Made of noise and short tones, nothing is loaded.
import {audio} from '../../../sound.js'

let noise=null
export function hiss(ctx){
  if(noise?.sampleRate===ctx.sampleRate)return noise
  const n=ctx.sampleRate*2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);let l=0
  for(let i=0;i<n;i++){l=l*.72+(Math.random()*2-1)*.28;d[i]=l*2.2}
  return noise=b
}
// One table's voice. roll(level, speed) in every picture, hit(kind, level) when the ball touches something.
export function voice(){
  let v=null
  const stop=()=>{if(!v)return;const o=v;v=null;try{o.g.gain.setTargetAtTime(0,o.ctx.currentTime,.05);o.src.stop(o.ctx.currentTime+.4);o.src.onended=()=>o.g.disconnect()}catch{}}
  return {
    roll(level,speed){
      const a=audio();if(!a||level<.004||speed<=0)return stop()
      const {ctx,master}=a;if(v&&v.ctx!==ctx)v=null
      if(!v){
        const src=ctx.createBufferSource(),low=ctx.createBiquadFilter(),top=ctx.createBiquadFilter(),mix=ctx.createGain(),g=ctx.createGain(),wob=ctx.createOscillator(),deep=ctx.createGain()
        src.buffer=hiss(ctx);src.loop=true;low.type=top.type='bandpass';low.Q.value=3.2;top.Q.value=5;g.gain.value=0;wob.type='sine';deep.gain.value=.3;mix.gain.value=.8
        src.connect(low);src.connect(top);low.connect(mix);top.connect(mix);wob.connect(deep);deep.connect(mix.gain);mix.connect(g);g.connect(master);src.start();wob.start();src.addEventListener('ended',()=>wob.stop())
        v={ctx,src,low,top,g,wob}
      }
      const t=ctx.currentTime,set=(p,x)=>p.setTargetAtTime(x,t,.05)
      set(v.low.frequency,240+420*speed);set(v.top.frequency,900+1700*speed);set(v.wob.frequency,Math.max(.4,1.5*speed));set(v.g.gain,level*(.12+.34*speed));set(v.src.playbackRate,.6+.6*speed)
    },
    hit(kind,level){
      const a=audio();if(!a||level<.004)return
      const {ctx,master}=a,t=ctx.currentTime+.002
      const tone=(f,g,d,type='triangle')=>{const o=ctx.createOscillator(),e=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.82,t+d);e.gain.setValueAtTime(g*level,t);e.gain.exponentialRampToValueAtTime(.0002,t+d);o.connect(e).connect(master);o.start(t);o.stop(t+d+.02)}
      const knock=(f,g,d)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),e=ctx.createGain();s.buffer=hiss(ctx);b.type='bandpass';b.frequency.value=f;b.Q.value=2;e.gain.setValueAtTime(g*level,t);e.gain.exponentialRampToValueAtTime(.0002,t+d);s.connect(b).connect(e).connect(master);s.start(t,Math.random());s.stop(t+d+.02)}
      const r=.94+Math.random()*.12
      if(kind==='stop'){tone(3100*r,.1,.09);tone(5200*r,.05,.05);knock(2600,.4,.04)}
      else if(kind==='hop'){tone(1500*r,.13,.045);tone(2350*r,.07,.03);knock(1900*r,.7,.035)}
      else if(kind==='rest'){tone(620,.14,.07);knock(700,.6,.06)}
      else if(kind==='throw')knock(1200,.35,.12)
    },
    stop
  }
}
// The last seconds for a bet; the bell when they are over.
export function chime(last){
  const a=audio();if(!a)return
  const {ctx,master}=a,t=ctx.currentTime
  for(const [f,g,d] of last?[[1318,.07,1.1],[2637,.03,.7],[1976,.025,.5]]:[[880,.03,.08]]){const o=ctx.createOscillator(),e=ctx.createGain();o.type='sine';o.frequency.value=f;e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.0002,t+d);o.connect(e).connect(master);o.start(t);o.stop(t+d+.02)}
}
