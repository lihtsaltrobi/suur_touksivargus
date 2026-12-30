// Background music generated with Web Audio: chill house, hard rock and a classical piece, all original patterns.
// Pure rules (style cycling, note maths, pattern lookup) come first so they can be tested without a browser.
import {setting} from './settings-list.js' // B2040
import {audio} from './sound.js'
import {styleFor,layersFor,heard,change} from './mood-rules.js'

// B1336: 'auto' plays one of the three by the situation (mood.js gives the tension, mood-rules.js the choice).
export const styles=['off','house','rock','classical','auto']
export const labels={off:'Väljas',house:'Chill house',rock:'Hard rock',classical:'Klassika',auto:'Olukorra järgi'}
export const bpm={house:120,rock:140,classical:84}
// Bus gains that bring the three styles to about the same loudness.
const level={house:1,rock:.42,classical:2.2}
export const nextStyle=s=>styles[(styles.indexOf(s)+1)%styles.length]
export const known=s=>styles.includes(s)?s:'off'
// MIDI note 69 is A4 at 440 Hz.
export const freq=m=>440*2**((m-69)/12)
// One step is a sixteenth note.
export const stepSeconds=style=>bpm[style]?15/bpm[style]:0
export const stepAt=(pattern,step)=>pattern[((step%pattern.length)+pattern.length)%pattern.length]
export const hits=(pattern,step)=>stepAt(pattern,step)==='x'
// Soft clipping for the rock guitar: odd, monotone and bounded by ±1.
export function drive(k,n=1024){
  const c=new Float32Array(n)
  for(let i=0;i<n;i++){const x=i*2/(n-1)-1;c[i]=(1+k)*x/(1+k*Math.abs(x))}
  return c
}

// Chill house in A minor: Am7 Fmaj7 Dm7 Em7, two cycles of four bars, the second with plucks and 16th hats.
const house={
  chords:[[57,60,64,67],[53,57,60,64],[53,57,60,62],[52,55,59,62]],
  roots:[45,41,38,40],
  kick:'x...x...x...x...',open:'..x...x...x...x.',closed:'.x.x.x.x.x.x.x.x',clap:'....x.......x...',
  bass:'..x...x...x...x.',pluck:[0,3,6,10,12],order:[3,1,2,0,2]
}
function houseAt(bar,step){
  const out=[],i=bar%4,late=bar%8>=4,chord=house.chords[i],root=house.roots[i]
  if(hits(house.kick,step)&&!(bar%8===7&&step===12))out.push({v:'kick',g:.9})
  if(hits(house.open,step))out.push({v:'hat',d:2,g:.25})
  if(late&&hits(house.closed,step))out.push({v:'hat',d:.5,g:.1})
  if(hits(house.clap,step))out.push({v:'clap',g:.3})
  if(hits(house.bass,step))out.push({v:'bass',n:root+(late&&step===14?12:0),d:2,g:.5})
  if(step===0)out.push({v:'pad',n:chord,d:16,g:.12})
  const k=house.pluck.indexOf(step)
  if(late&&k>=0)out.push({v:'pluck',n:chord[(house.order[k]+bar)%chord.length]+12,d:2,g:.14})
  return out
}

// Hard rock in E minor. Lower case is a palm-muted chug, upper case a ringing power chord, '.' holds.
const notes={e:40,g:43,a:45,b:47,c:48,d:50}
const rock={
  riffs:['eeeeG.A.','eeeeC.B.','eeeeG.A.','D.C.A.B.','eeeeG.A.','eeeeC.B.','eeeeG.A.','C.D.E...'],
  kick:'x......xx.x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'
}
function rockAt(bar,step){
  const out=[],riff=rock.riffs[bar%8],last=bar%8===7
  if(hits(rock.kick,step))out.push({v:'kick',g:1})
  if(hits(rock.snare,step)||last&&step>=13)out.push({v:'snare',g:last&&step>12?.3+.08*(step-12):.55})
  if(hits(rock.hat,step))out.push({v:'hat',d:step%4?.5:1,g:step%4?.1:.16})
  if(bar%8===0&&step===0)out.push({v:'hat',d:8,g:.22})
  if(step%2)return out
  const token=riff[step/2]
  if(token==='.')return out
  let hold=1
  while(step/2+hold<8&&riff[step/2+hold]==='.')hold++
  const root=notes[token.toLowerCase()],muted=token===token.toLowerCase()
  out.push({v:'guitar',n:[root,root+7,root+12],d:muted?1:hold*2,g:muted?.3:.42})
  out.push({v:'bass',n:root-12,d:muted?1.5:hold*2,g:.5,wave:'sawtooth'})
  return out
}

// Classical in C major: C Am F G Em Am Dm G with an Alberti left hand and a tune of its own.
const classical={
  chords:[[48,52,55],[48,52,57],[48,53,57],[47,50,55],[47,52,55],[48,52,57],[50,53,57],[47,53,55]],
  roots:[36,45,41,43,40,45,38,43],
  alberti:[0,2,1,2],
  tune:[
    [[0,76,6],[6,74,2],[8,72,4],[12,74,4]],
    [[0,76,8],[8,72,4],[12,69,4]],
    [[0,72,4],[4,74,4],[8,77,6],[14,76,2]],
    [[0,74,12],[12,71,4]],
    [[0,71,4],[4,72,4],[8,76,8]],
    [[0,72,6],[6,71,2],[8,69,8]],
    [[0,69,4],[4,72,4],[8,77,4],[12,76,4]],
    [[0,74,4],[4,71,4],[8,67,8]]
  ]
}
// Pass 0 plays plainly, pass 1 runs the left hand in sixteenths with the tune an octave up, pass 2 rests the tune.
function classicalAt(bar,step){
  const out=[],i=bar%8,pass=Math.floor(bar/8)%3,chord=classical.chords[i]
  if(step===0)out.push({v:'string',n:classical.roots[i],d:16,g:.16})
  if(pass===2&&step===0)out.push({v:'string',n:chord.map(m=>m+12),d:16,g:.05})
  if(pass===1)out.push({v:'piano',n:chord[[0,1,2,1][step%4]],d:2,g:.12})
  else if(step%2===0)out.push({v:'piano',n:chord[stepAt(classical.alberti,step/2)],d:3,g:.13})
  if(pass<2)for(const [at,m,d] of classical.tune[i])if(at===step)out.push({v:'piano',n:m+(pass?12:0),d,g:pass?.17:.22})
  return out
}
const players={house:houseAt,rock:rockAt,classical:classicalAt}
// Everything that starts on one sixteenth of one bar.
export const events=(style,bar,step)=>players[style]?players[style](bar,step):[]

// Synthesis. Every voice is a few nodes that stop themselves and disconnect when finished.
const counts={live:0,started:0}
function finish(src,...nodes){
  counts.live++;counts.started++
  src.onended=()=>{counts.live--;for(const n of [src,...nodes])n.disconnect()}
}
function envelope(param,t,peak,attack,hold,release){
  param.setValueAtTime(0,t);param.linearRampToValueAtTime(peak,t+attack)
  if(hold>attack)param.setValueAtTime(peak,t+hold)
  param.exponentialRampToValueAtTime(.0001,t+hold+release)
}
function tone(o,wave,midi,t,end,dest,detune=0){
  const osc=o.ctx.createOscillator()
  osc.type=wave;osc.frequency.value=freq(midi);osc.detune.value=detune
  osc.connect(dest);osc.start(t);osc.stop(end)
  return osc
}
function noise(o,t,length,dest){
  const src=o.ctx.createBufferSource()
  src.buffer=o.noise;src.connect(dest);src.start(t,Math.random()*.5,length)
  return src
}
const voices={
  kick(o,e,t){
    const g=o.ctx.createGain(),osc=o.ctx.createOscillator()
    osc.frequency.setValueAtTime(150,t);osc.frequency.exponentialRampToValueAtTime(42,t+.13)
    envelope(g.gain,t,e.g,.003,.02,.28);osc.connect(g);g.connect(o.bus);osc.start(t);osc.stop(t+.32)
    finish(osc,g)
  },
  hat(o,e,t){
    const g=o.ctx.createGain(),f=o.ctx.createBiquadFilter(),len=.03+e.d*.05
    f.type='highpass';f.frequency.value=7000
    envelope(g.gain,t,e.g,.002,.005,len);f.connect(g);g.connect(o.bus)
    finish(noise(o,t,len+.02,f),f,g)
  },
  clap(o,e,t){
    const g=o.ctx.createGain(),f=o.ctx.createBiquadFilter()
    f.type='bandpass';f.frequency.value=1400;f.Q.value=.8
    envelope(g.gain,t,e.g,.004,.01,.16);f.connect(g);g.connect(o.bus)
    finish(noise(o,t,.2,f),f,g)
  },
  snare(o,e,t){
    const g=o.ctx.createGain(),f=o.ctx.createBiquadFilter()
    f.type='highpass';f.frequency.value=900
    envelope(g.gain,t,e.g,.002,.01,.18);f.connect(g);g.connect(o.bus)
    finish(noise(o,t,.22,f),f,g)
    const b=o.ctx.createGain()
    envelope(b.gain,t,e.g*.6,.002,.005,.08);b.connect(o.bus)
    finish(tone(o,'triangle',54,t,t+.1,b),b)
  },
  bass(o,e,t,s){
    const g=o.ctx.createGain(),f=o.ctx.createBiquadFilter(),len=e.d*s
    f.type='lowpass';f.frequency.value=e.wave?700:420
    envelope(g.gain,t,e.g,.01,len*.6,len*.4+.05);f.connect(g);g.connect(o.bus)
    finish(tone(o,e.wave||'triangle',e.n,t,t+len+.1,f),f,g)
  },
  pad(o,e,t,s){
    const g=o.ctx.createGain(),f=o.ctx.createBiquadFilter(),len=e.d*s
    f.type='lowpass';f.frequency.value=950;f.connect(g);g.connect(o.bus)
    envelope(g.gain,t,e.g,.5,len-.4,.6)
    e.n.forEach((m,i)=>{const osc=tone(o,'sawtooth',m,t,t+len+.3,f,i%2?7:-7);i?finish(osc):finish(osc,f,g)})
  },
  pluck(o,e,t){
    const g=o.ctx.createGain()
    envelope(g.gain,t,e.g,.005,.01,.35);g.connect(o.bus)
    finish(tone(o,'triangle',e.n,t,t+.4,g),g)
  },
  guitar(o,e,t,s){
    const g=o.ctx.createGain(),len=e.d*s
    envelope(g.gain,t,e.g,.004,len*.7,len*.3+.04);g.connect(o.drive)
    e.n.forEach((m,i)=>{const osc=tone(o,'sawtooth',m,t,t+len+.06,g,i?0:-6);i?finish(osc):finish(osc,g)})
  },
  piano(o,e,t,s){
    const g=o.ctx.createGain(),len=Math.max(.35,e.d*s*1.3)
    envelope(g.gain,t,e.g,.004,.02,len);g.connect(o.bus)
    const a=tone(o,'triangle',e.n,t,t+len+.05,g),b=tone(o,'sine',e.n+12,t,t+len*.5,g)
    finish(a,g);finish(b)
  },
  string(o,e,t,s){
    const g=o.ctx.createGain(),f=o.ctx.createBiquadFilter(),len=e.d*s
    f.type='lowpass';f.frequency.value=1100;f.connect(g);g.connect(o.bus)
    envelope(g.gain,t,e.g,.35,len-.2,.5)
    const list=[].concat(e.n)
    list.forEach((m,i)=>{const osc=tone(o,'sawtooth',m,t,t+len+.35,f,i%2?5:-5);i?finish(osc):finish(osc,f,g)})
  }
}
// A bus per style start: a gain into out, and for rock a distortion and a low-pass in front of it.
function makeBus(ctx,out,style,noiseBuffer){
  const bus=ctx.createGain(),o={ctx,bus,drive:bus,noise:noiseBuffer}
  bus.gain.value=level[style];bus.connect(out)
  if(style==='rock'){
    const shaper=ctx.createWaveShaper(),f=ctx.createBiquadFilter(),pre=ctx.createGain()
    shaper.curve=drive(30);shaper.oversample='2x';f.type='lowpass';f.frequency.value=3200;pre.gain.value=1.4
    pre.connect(shaper);shaper.connect(f);f.connect(bus);o.drive=pre;o.extra=[pre,shaper,f]
  }
  return o
}
export function makeNoise(ctx){
  const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  return b
}
function play(o,style,bar,step,t,layers=3){
  const s=stepSeconds(style)
  for(const e of events(style,bar,step))if(layers>=3||heard(e.v,layers))try{voices[e.v](o,e,t,s)}catch{}
}
// Render seconds of a style into any context (an OfflineAudioContext for listening tests).
export function render(ctx,style,seconds,out=ctx.destination){
  const o=makeBus(ctx,out,style,makeNoise(ctx)),s=stepSeconds(style)
  for(let n=0;n*s<seconds;n++)play(o,style,Math.floor(n/16),n%16,n*s+.05)
}

export {makeBus,play as playStep} // B2077: a record player at home (plugins/home/sounds.js)

// Live player: a 25 ms timer schedules every sixteenth that starts in the next 0.1 s of audio time.
const browser=typeof window!=='undefined'
const state={style:'off',bar:0,step:0,at:0,tick:0,skipped:0,volume:100,feel:0,playing:'',layers:3,bars:0,turns:0}
try{state.style=browser?known(localStorage.getItem('music')):'off'}catch{}
// B893: the music volume (the settings), 0–100 %, for the N music and every stage and street singer.
export const knownVolume=v=>Number.isFinite(+v)&&v!==null&&v!==''?Math.max(0,Math.min(100,Math.round(+v))):100
try{if(browser)state.volume=knownVolume(localStorage.getItem('musicVolume'))}catch{}
export const musicVolume=()=>state.volume/100
export function setVolume(v){
  state.volume=knownVolume(v)
  try{if(browser)localStorage.setItem('musicVolume',state.volume)}catch{}
  if(gain&&owner)gain.gain.setTargetAtTime(.35*musicVolume(),owner.currentTime,.05)
}
let gain=null,current=null,timer=0,button=null,noiseBuffer=null,owner=null,hushed=false
export const status=()=>({style:state.style,live:counts.live,started:counts.started,bar:state.bar,skipped:state.skipped,
  playing:current?.style||'',layers:state.style==='auto'?state.layers:3,feel:state.feel,turns:state.turns})
// B1336: how tense the game is now, 0–1 (mood.js sets it once a frame).
export function feel(t){if(Number.isFinite(t))state.feel=Math.max(0,Math.min(1,t))}
// A bus fades out from when (by default now): quickly when the style is changed by hand, over a second or so
// when the situation changes it at a bar line, so the long notes of the old style die away under the new one.
function retire(when,tau=.08){
  if(!current)return
  const o=current,t=Math.max(o.ctx.currentTime,when||0)
  current=null
  o.bus.gain.setTargetAtTime(0,t,tau)
  setTimeout(()=>{o.bus.disconnect();for(const n of o.extra||[])n.disconnect()},4000)
}
function tick(){
  const a=audio()
  if(!a||state.style==='off'||hushed)return
  const {ctx,master}=a
  if(owner!==ctx){owner=ctx;gain=ctx.createGain();gain.gain.value=.35*musicVolume();gain.connect(master);noiseBuffer=makeNoise(ctx);current=null}
  const now=ctx.currentTime
  if(!current){
    const style=state.style==='auto'?styleFor(state.feel):state.style
    current=makeBus(ctx,gain,style,noiseBuffer);current.style=style;state.bar=state.step=state.bars=0;state.at=now+.06
    state.layers=layersFor(state.feel,style)
  }
  // Look 0.1 s ahead, further when a busy main thread delays the timer. After a suspend, skip the backlog.
  const wall=performance.now(),ahead=Math.min(.6,Math.max(.1,(wall-state.tick)/1000*2.5))
  state.tick=wall
  if(state.at<now-.3){state.at=now+.02;state.skipped++}
  else if(state.at<now)state.at=now
  while(state.at<now+ahead){
    play(current,current.style,state.bar,state.step,state.at,state.style==='auto'?state.layers:3)
    state.at+=stepSeconds(current.style)
    if(++state.step===16){state.step=0;state.bar++;if(state.style==='auto')turn(ctx)}
  }
}
// B1336: at each bar line of 'auto', the layers follow the tension, and the style changes when it may.
function turn(ctx){
  state.bars++
  const next=change(current.style,styleFor(state.feel),state.bars)
  if(next!==current.style){
    retire(state.at,.35)
    current=makeBus(ctx,gain,next,noiseBuffer);current.style=next
    state.bar=state.bars=0;state.turns++
  }
  state.layers=layersFor(state.feel,current.style)
}
function show(){
  if(!button)return
  button.querySelector('span').textContent=labels[state.style]
  button.title=`Music: ${labels[state.style]} · N`
  button.setAttribute('aria-pressed',String(state.style!=='off'))
}
export function choose(style){
  state.style=known(style)
  try{if(browser)localStorage.setItem('music',state.style)}catch{}
  retire()
  if(browser){
    clearInterval(timer);timer=0
    if(state.style!=='off')timer=setInterval(tick,25)
  }
  show()
}
// A room with its own music (Triinu baar) hushes the chosen style without changing it.
export function hush(on){hushed=!!on;if(hushed)retire()}
export const cycle=()=>choose(nextStyle(state.style))
setting({id:'musicVolume',tab:'heli',order:30,name:'Muusika helitugevus',help:'Taustamuusika, lavad, tänavamuusikud ja lugu katustel.',range:[0,100,5],now:()=>state.volume,pick:setVolume,reset:()=>setVolume(100)})
setting({id:'music',tab:'heli',order:40,name:'Taustamuusika',help:'Olukorra järgi: rahulikul ajal vaiksem, tagaajamisel kiirem. Sama teeb klahv N.',
  items:styles.map(s=>[s,s==='off'?'Väljas':labels[s]]),now:()=>state.style,pick:choose,reset:()=>choose('off')})
// The HUD music button shows the style and cycles it on click.
export function bind(el){
  button=el;show()
  el.onclick=()=>{cycle();el.blur()}
}
if(browser&&state.style!=='off')timer=setInterval(tick,25)
