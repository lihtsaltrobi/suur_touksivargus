// B2184: what one hears of a game of billiards, all by the strength of the hit: ball on ball, cushion, pocket, cue. Short tones and noise, nothing is loaded.
import {audio} from '../sound.js'
import {hiss} from '../plugins/kasiino/rulett/sound.js'

let at=0,busy=0 // when the last ones sounded: a break is many hits at once
// kind 'ball' | 'rail' | 'pocket' | 'cue'; v metres a second; near 0–1.
export function hit(kind,v,near){
  const a=audio(),loud=Math.min(1,.06+Math.pow(v/5,.75))*near;if(!a||loud<.012)return
  const {ctx,master}=a,t=ctx.currentTime+.002;if(t-at>.03){at=t;busy=0}if(++busy>7)return
  const r=.97+Math.random()*.06
  const tone=(f,g,d,type='sine',to=.9)=>{const o=ctx.createOscillator(),e=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f*r,t);o.frequency.exponentialRampToValueAtTime(f*r*to,t+d);e.gain.setValueAtTime(g*loud,t);e.gain.exponentialRampToValueAtTime(.0002,t+d);o.connect(e);e.connect(master);o.start(t);o.stop(t+d+.02);o.onended=()=>e.disconnect()}
  const knock=(f,g,d,q=1.6,wait=0)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),e=ctx.createGain(),w=t+wait;s.buffer=hiss(ctx);b.type='bandpass';b.frequency.value=f*r;b.Q.value=q;e.gain.setValueAtTime(g*loud,w);e.gain.exponentialRampToValueAtTime(.0002,w+d);s.connect(b);b.connect(e);e.connect(master);s.start(w,Math.random());s.stop(w+d+.02);s.onended=()=>e.disconnect()}
  if(kind==='ball'){tone(2350,.2,.05);tone(3900,.12,.03);tone(1180,.07,.045,'triangle');knock(4200,.5,.014)}
  else if(kind==='rail'){tone(150,.34,.11,'sine',.6);knock(420,.7,.07)}
  else if(kind==='pocket'){tone(210,.22,.12,'triangle',.6);knock(700,.8,.06);knock(300,.5,.32,1,.09);tone(320,.1,.07,'triangle')}
  else{tone(820,.2,.04,'triangle',.7);tone(1650,.1,.025);knock(1500,.7,.022)}
}
// One's turn has come.
export function bell(){
  const a=audio();if(!a)return
  const {ctx,master}=a,t=ctx.currentTime;for(const [f,w] of [[660,0],[990,.11]]){const o=ctx.createOscillator(),e=ctx.createGain();o.type='sine';o.frequency.value=f;e.gain.setValueAtTime(0,t+w);e.gain.linearRampToValueAtTime(.05,t+w+.01);e.gain.exponentialRampToValueAtTime(.0002,t+w+.35);o.connect(e);e.connect(master);o.start(t+w);o.stop(t+w+.4);o.onended=()=>e.disconnect()}
}
