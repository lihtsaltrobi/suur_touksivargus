// B2082: what one hears of the machines, each theme its own: an electric hum and beeps, tins and the harbour, the rails and the tram's bell, voices. Made of
// tones and noise, nothing is loaded. level: 1 at the machine, less from afar.
import {audio} from '../../../sound.js'
import {hiss} from '../rulett/sound.js'

function tone(a,f,g,d,{at=0,type='sine',to=f,rise=.004,low=0}={}){
  const {ctx,master}=a,t=ctx.currentTime+.002+at,o=ctx.createOscillator(),e=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+d)
  e.gain.setValueAtTime(.0002,t);e.gain.exponentialRampToValueAtTime(Math.max(.0003,g),t+rise);e.gain.exponentialRampToValueAtTime(.0002,t+d)
  if(low){const b=ctx.createBiquadFilter();b.type='lowpass';b.frequency.value=low;o.connect(b).connect(e)}else o.connect(e);e.connect(master);o.start(t);o.stop(t+d+.02)
}
function noise(a,f,g,d,{at=0,q=1.6,to=f}={}){
  const {ctx,master}=a,t=ctx.currentTime+.002+at,s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),e=ctx.createGain();s.buffer=hiss(ctx);b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to!==f)b.frequency.exponentialRampToValueAtTime(to,t+d)
  e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.0002,t+d);s.connect(b).connect(e).connect(master);s.start(t,Math.random());s.stop(t+d+.02)
}
// A sung note: a few saws a little apart behind two vowels' filters.
function voice(a,f,g,d,at=0){
  const {ctx,master}=a,t=ctx.currentTime+.002+at,e=ctx.createGain(),out=[600,1040].map((q,i)=>{const b=ctx.createBiquadFilter();b.type='bandpass';b.frequency.value=q*(1+f/2600);b.Q.value=4;const k=ctx.createGain();k.gain.value=i?.5:1;b.connect(k).connect(e);return b})
  e.gain.setValueAtTime(.0002,t);e.gain.exponentialRampToValueAtTime(g,t+.12);e.gain.setValueAtTime(g,t+d*.6);e.gain.exponentialRampToValueAtTime(.0002,t+d);e.connect(master)
  for(const k of [.994,1.007]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=f*k;for(const b of out)o.connect(b);o.start(t);o.stop(t+d+.05)}
}
const on=(level,f)=>{const a=audio();if(a&&level>.015)f(a,level)}
const CHORD=[523.3,392,329.6,196] // soprano, alto, tenor, bass
export const spin=(theme,level)=>on(level,(a,l)=>[()=>tone(a,95,.07*l,.9,{type:'sawtooth',to:230,rise:.2,low:700}),()=>noise(a,900,.1*l,.8,{to:1500}),()=>{for(let i=0;i<4;i++)noise(a,420,.22*l,.05,{at:i*.19+(i%2)*.06})},()=>noise(a,2600,.05*l,.7,{to:1200,q:.8})][theme]())
export const stop=(theme,i,level)=>on(level,(a,l)=>{noise(a,240,.5*l,.07);[()=>tone(a,440*(1+i*.12),.05*l,.09,{type:'square',low:1800}),()=>{tone(a,1900+i*170,.05*l,.12);tone(a,3100+i*200,.025*l,.09)},()=>tone(a,820,.06*l,.16,{type:'triangle'}),()=>tone(a,[392,493.9,587.3][i],.07*l,.3,{type:'triangle'})][theme]()})
// Something was won: longer the more it was (size 0…3).
export const win=(theme,size,level)=>on(level,(a,l)=>{
  const n=3+size*2;for(let i=0;i<n;i++){const at=i*.11
    if(theme===0)tone(a,[523,659,784,1047,784,1047,1319,1568,2093][i],.06*l,.16,{at,type:'square',low:2600})
    else if(theme===1){tone(a,[1175,1480,1760,2349,1760,2349,2960,3520,3520][i],.05*l,.3,{at});noise(a,4200,.04*l,.05,{at})}
    else if(theme===2){tone(a,i%2?1318:1568,.07*l,.4,{at:at*1.5});tone(a,(i%2?1318:1568)*2.4,.025*l,.25,{at:at*1.5})}
    else voice(a,[392,493.9,587.3,784,587.3,784,987.8,784,1174.7][i],.08*l,.42,at*1.5)}
})
// The bell of a big win, for the whole hall.
export const bell=level=>on(level,(a,l)=>{for(let i=0;i<14;i++)for(const [f,g] of [[2093,.05],[3140,.025],[4978,.012]])tone(a,f,g*l,.5,{at:i*.13})})
export const opens=(theme,level)=>on(level,(a,l)=>{for(let i=0;i<4;i++)tone(a,[392,523,659,784][i],.07*l,.35,{at:i*.13,type:'triangle'});if(theme===2)for(const at of [.55,.8])tone(a,1480,.08*l,.7,{at})})
// A step of the bonus round. good: it brought something; n: how many voices sing by now, or how far the tram is.
export const step=(theme,good,n,level)=>on(level,(a,l)=>[
  ()=>{tone(a,150,.06*l,.9,{type:'sawtooth',to:310,rise:.1,low:900});if(good)for(const i of [0,1])tone(a,784*(1+i*.5),.06*l,.14,{at:.62+i*.09,type:'square',low:2600});else{noise(a,160,.9*l,.16,{at:.55});tone(a,120,.14*l,.25,{at:.55,to:60})}},
  ()=>{noise(a,3200,.2*l,.16,{to:1600});tone(a,2300,.05*l,.2,{at:.1});if(good==='x'){tone(a,620,.09*l,.3,{at:.35,to:880,type:'triangle'});tone(a,880,.09*l,.35,{at:.62,to:560,type:'triangle'})}else tone(a,1175,.05*l,.3,{at:.4})},
  ()=>{for(let i=0;i<6;i++)noise(a,380,.24*l,.05,{at:i*.13+(i%2)*.04});if(good)for(const at of [.75,.95])tone(a,1480,.07*l,.6,{at});else tone(a,300,.07*l,.8,{at:.6,to:170,type:'triangle'})},
  ()=>{for(let i=0;i<n;i++)voice(a,CHORD[i],.09*l,1.5,.05*i)}
][theme]())
export const press=level=>on(level,(a,l)=>noise(a,1500,.3*l,.03))
// The wheel of fortune: a pin passes the leather tongue; it stands.
export const pin=(level,speed)=>on(level,(a,l)=>{const r=.95+Math.random()*.1;noise(a,1500*r,(.35+.4*speed)*l,.035);tone(a,900*r,.05*l,.05,{type:'triangle',to:600})})
export const lands=(size,level)=>on(level,(a,l)=>{for(let i=0;i<3+size*2;i++)tone(a,[523,659,784,1047,1319,1568,2093][i%7],.07*l,.4,{at:i*.12,type:'triangle'})})
