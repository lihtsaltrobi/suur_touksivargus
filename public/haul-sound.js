// B2113: two sounds of a long haul: a cow in the trailer (two voices of a saw through a soft filter) and the pip of a lorry that backs.
import {audio} from './sound.js'
import {G} from './game.js'

let last=-9
export function moo(strength=1){
  if(G.elapsed-last<2.2)return;last=G.elapsed;const a=audio();if(!a)return
  const {ctx,master}=a,now=ctx.currentTime,f=ctx.createBiquadFilter(),g=ctx.createGain()
  f.type='lowpass';f.frequency.value=620;f.Q.value=3
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.05*Math.min(1.6,.7+strength*.1),now+.18);g.gain.linearRampToValueAtTime(0,now+1.15);f.connect(g).connect(master)
  const base=112+Math.random()*26
  for(const k of [1,1.007]){
    const s=ctx.createOscillator(),b=base*k;s.type='sawtooth'
    s.frequency.setValueAtTime(b*.86,now);s.frequency.linearRampToValueAtTime(b*1.18,now+.35);s.frequency.linearRampToValueAtTime(b*.8,now+1.15)
    s.connect(f);s.start(now);s.stop(now+1.2)
  }
}
export function pip(){
  const a=audio();if(!a)return
  const {ctx,master}=a,now=ctx.currentTime,s=ctx.createOscillator(),g=ctx.createGain()
  s.type='square';s.frequency.value=1080;g.gain.setValueAtTime(.012,now);g.gain.setValueAtTime(0,now+.14);s.connect(g).connect(master);s.start(now);s.stop(now+.16)
}
