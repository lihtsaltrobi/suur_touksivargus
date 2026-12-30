// B2081: a card that slides over the cloth. Made of noise, as the roulette's ball (rulett/sound.js).
import {audio} from '../../../sound.js'
import {hiss} from '../rulett/sound.js'

export function slide(level){
  const a=audio();if(!a||level<.01)return
  const {ctx,master}=a,t=ctx.currentTime+.002,s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain()
  s.buffer=hiss(ctx);b.type='bandpass';b.Q.value=.9;b.frequency.setValueAtTime(2100,t);b.frequency.exponentialRampToValueAtTime(4300,t+.13)
  g.gain.setValueAtTime(.0002,t);g.gain.exponentialRampToValueAtTime(.16*level,t+.05);g.gain.exponentialRampToValueAtTime(.0002,t+.17)
  s.connect(b).connect(g).connect(master);s.start(t,Math.random());s.stop(t+.2)
}
