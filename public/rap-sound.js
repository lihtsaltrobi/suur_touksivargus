// B1654: what is heard of the rap battle (rap-rules.js). The beat, a pattern of its own for each battle, is played by the
// shared stage bus (stage-audio.js), so everybody hears the same bar; V mutes it and the music volume sets it. Over it a
// wordless voice (babble.js, as that of the talking pairs) says each line syllable by syllable: its vowels are the
// line's own and they fall where rap-rules.js flow() puts them, the rhyme on the fourth beat. The words are read in the bubble.
// The crowd's cry after a turn is hiss and a few voices on an "oo". Everything is booked a quarter of a second ahead.
import {outside as audio} from './sound.js'
import {makeNoise} from './music.js'
import {voice,say} from './babble.js'
import {flow,syllables,step,bar} from './rap-rules.js'
import {people} from './rap-lines.js'

// Four beats: kick, snare and hats in sixteenths, the bass a bar (four bars round), a few notes on top.
const beats=[
  {kick:'x.....x...x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.xx',roots:[33,33,36,31],keys:[0,3,7],at:[0,6]},
  {kick:'x..x......x..x..',snare:'....x.......x..x',hat:'x.x.x.x.x.x.x.x.',roots:[38,38,34,36],keys:[0,3,10],at:[2,10]},
  {kick:'x.......x.x.....',snare:'....x.......x...',hat:'x.xxx.x.x.xxx.x.',roots:[31,34,36,34],keys:[0,7,12],at:[0,3,8]},
  {kick:'x.x.......x...x.',snare:'....x..x....x...',hat:'x.x.x.x.x.x.x.x.',roots:[36,36,32,34],keys:[0,4,7],at:[4,12]}
]
// The notes of sixteenth n of the show in battle b; quiet: the host talks, so only the drums' soft half.
export function beat(b,n,quiet=false){
  const q=beats[b%beats.length],k=n%16,m=Math.floor(n/16),root=q.roots[m%4],out=[]
  if(q.kick[k]==='x')out.push({v:'kick',g:quiet?.45:.85},{v:'bass',n:root,g:quiet?.14:.3,d:3})
  if(q.snare[k]==='x')out.push({v:'snare',g:quiet?.16:.36})
  if(q.hat[k]==='x')out.push({v:'hat',g:quiet?.03:k%4?.05:.085})
  if(!quiet&&q.at.includes(k))out.push({v:'keys',n:q.keys.map(c=>root+24+c),g:.055})
  return out
}
const vowels={a:[700,1250],e:[480,1850],i:[290,2250],o:[450,850],u:[320,750],'õ':[460,1400],'ä':[650,1650],'ö':[450,1550],'ü':[290,1700]}
const opens={s:'s','š':'sh',z:'s','ž':'sh',p:'p',t:'p',k:'p',b:'p',d:'p',g:'p',n:'n',m:'n',r:'r'}
// A line as syllables for babble.js say(), at seconds from its start. In a verse they go by the beat, else as one talks.
export function spoken(l,f0){
  const verse=l.rhyme!==undefined&&l.kind!=='answer',list=syllables(l.text),f=l.rhyme!==undefined&&flow(l.text,l.rhyme),out=[]
  let at=.05
  list.forEach((q,i)=>{
    const s=f?f.steps[i]*step:at,next=f?(f.steps[i+1]??f.steps[i]+4)*step:at+(q.long?.2:.15),d=Math.min(f?.34:.24,Math.max(.09,(next-s)*.92))
    const end=i===list.length-1,up=q.strong?1.12:1,drop=end?(l.pair===0?1.06:.8):1
    out.push({at:s,d,f0:[f0*up,f0*up*(end?.98:1.02),f0*up*drop],v:vowels[q.v[0]],v2:vowels[q.v[1]||q.v[0]],c:opens[q.c]||'',level:(q.strong?1:.7)*(verse?1:.8)})
    at=next+(i%7===6?.12:0)
  })
  return out
}
let live=null
function open(ctx,master){
  const gain=ctx.createGain(),air=ctx.createBiquadFilter(),noise=makeNoise(ctx)
  gain.gain.value=0;air.type='lowpass';air.frequency.value=9000;gain.connect(air);air.connect(master)
  live={ctx,gain,air,noise,voices:{},booked:null,cried:-1}
}
export function quiet(){
  if(!live)return
  const {ctx,gain,air,voices}=live;live=null
  try{gain.gain.setTargetAtTime(0,ctx.currentTime,.05)}catch{}
  setTimeout(()=>{for(const v of Object.values(voices))v.stop();gain.disconnect();air.disconnect()},400)
}
// One frame: lines as told, t the show's seconds, level 0..1 by distance, hz what a wall lets through.
export function speakOn(lines,t,level,hz){
  const a=audio()
  if(!a||level<=.004)return quiet()
  if(live?.ctx!==a.ctx){live=null;open(a.ctx,a.master)}
  const now=a.ctx.currentTime,to=t+.25
  live.gain.gain.setTargetAtTime(level,now,.1);live.air.frequency.setTargetAtTime(hz,now,.1)
  const from=live.booked!==null&&live.booked<=to&&to-live.booked<1?live.booked:t
  live.booked=to
  for(const l of lines){
    if(l.at>to+bar||l.at+l.long<from-bar||l.clip)continue
    if(l.kind==='shout'){if(l.at>=from&&l.at<to)cry(now+l.at-t);continue}
    if(l.text==='…')continue
    const who=people[l.who]||{f0:150},v=live.voices[l.who]??=voice(live.ctx,live.gain,live.noise)
    l.said??=spoken(l,who.f0)
    for(const s of l.said){const at=l.at+s.at;if(at>=from&&at<to)say(v,s,now+Math.max(.005,at-t),.5)}
  }
}
// "Ooo!": a swell of hiss through the vowel's two resonances and three voices sliding down.
function cry(at){
  const {ctx,gain,noise}=live,g=ctx.createGain(),nodes=[g],end=at+1.5
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.5,at+.25);g.gain.exponentialRampToValueAtTime(.001,end);g.connect(gain)
  const f1=ctx.createBiquadFilter(),f2=ctx.createBiquadFilter();f1.type=f2.type='bandpass';f1.frequency.value=450;f2.frequency.value=880;f1.Q.value=3;f2.Q.value=5;f1.connect(g);f2.connect(g);nodes.push(f1,f2)
  const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;src.connect(f1);src.connect(f2);src.start(at);src.stop(end);nodes.push(src)
  for(const f of [118,147,205,262]){
    const o=ctx.createOscillator(),q=ctx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*1.12,at);o.frequency.linearRampToValueAtTime(f*.88,end);q.gain.value=.16
    o.connect(q);q.connect(f1);q.connect(f2);o.start(at);o.stop(end);nodes.push(o,q)
  }
  src.onended=()=>nodes.forEach(n=>n.disconnect())
}
export const soundState=()=>live&&{level:live.gain.gain.value,voices:Object.keys(live.voices)}
