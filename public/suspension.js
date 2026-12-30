// B1329: the springs and the body of the player's vehicle (suspension-rules.js). Landings, kerbs and creaks are
// short sounds, the rattle a bed that only changes level; all go through one gain into the master, so mute and
// the closed audio context stop them, and nothing sounds for a passenger, on foot or after getting out.
import {sprung,heft,landing,kerb,rattle,lean,creaks,most,gap} from './suspension-rules.js'
import {dealer} from './variety-rules.js'
import {surfaces} from './road-surface.js'
import {looseAt,paving} from './surface.js'
import {holesUnder,stones} from './gravel-rules.js'
import {now as today} from './season.js'
import * as sound from './sound.js'
import {G,onFrame,testApi,p,w,seldom} from './game.js'

let bus=null,was=null,heard={thumps:0,knocks:0,creaks:0,stones:0,rattle:0}
const deal=dealer() // B1335: no two thumps, knocks or creaks alike
const live=[],last={thump:-9,knock:-9,creak:-9,stone:-9},under={}
function build({ctx,master}){
  const gain=ctx.createGain(),n=ctx.sampleRate*2,noise=ctx.createBuffer(1,n,ctx.sampleRate),d=noise.getChannelData(0)
  for(let i=0;i<n;i++)d[i]=Math.random()*2-1
  gain.connect(master)
  // The rattle: noise through a band-pass, chopped by random steps about 25 times a second.
  const src=ctx.createBufferSource(),band=ctx.createBiquadFilter(),level=ctx.createGain(),chop=ctx.createGain()
  const steps=ctx.createBuffer(1,n,ctx.sampleRate),s=steps.getChannelData(0),gate=ctx.createBufferSource()
  for(let i=0,on=0;i<n;i++){if(i%Math.floor(ctx.sampleRate/25)===0)on=Math.random()<.45?1:Math.random()*.3;s[i]=on}
  src.buffer=noise;src.loop=true;band.type='bandpass';band.frequency.value=2300;band.Q.value=1.4;level.gain.value=0;chop.gain.value=0
  gate.buffer=steps;gate.loop=true;gate.connect(chop.gain)
  src.connect(band);band.connect(chop);chop.connect(level);level.connect(gain);src.start();gate.start()
  return {ctx,master,gain,noise,level,src,gate}
}
function drop(){
  if(!bus)return
  const b=bus;bus=null
  b.level.gain.setTargetAtTime(0,b.ctx.currentTime,.05)
  setTimeout(()=>{try{b.src.stop();b.gate.stop()}catch{};b.gain.disconnect()},400)
}
// One short sound, if fewer than `most` are sounding and this kind has rested.
function play(kind,length,make){
  const t=bus.ctx.currentTime
  for(let i=live.length-1;i>=0;i--)if(live[i]<t)live.splice(i,1)
  if(live.length>=most&&kind!=='stone'||t-last[kind]<gap[kind])return false
  last[kind]=t;if(kind!=='stone')live.push(t+length)
  try{make(bus.ctx,t)}catch{}
  return true
}
const env=(g,t,peak,decay,attack=.004)=>{g.setValueAtTime(0,t);g.linearRampToValueAtTime(peak,t+attack);g.exponentialRampToValueAtTime(.0005,t+attack+decay)}
// A body falling on its springs: a low sine dropping in pitch under a dull noise thud; bottoming out clanks.
function thump(l){
  play('thump',.6,(ctx,t)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),n=ctx.createBufferSource(),low=ctx.createBiquadFilter(),ng=ctx.createGain()
    const v=deal('thump')
    o.frequency.setValueAtTime(l.hz*v.pitch,t);o.frequency.exponentialRampToValueAtTime(l.hz*.6*v.pitch,t+.3);env(g.gain,t,.5*l.level*v.level,.4)
    low.type='lowpass';low.frequency.value=320*v.bright;n.buffer=bus.noise;env(ng.gain,t,.35*l.level*v.level,.15)
    o.connect(g);g.connect(bus.gain);n.connect(low);low.connect(ng);ng.connect(bus.gain);o.start(t);o.stop(t+.5);n.start(t,Math.random(),.25)
    if(l.bottom){
      const c=ctx.createBufferSource(),band=ctx.createBiquadFilter(),cg=ctx.createGain()
      band.type='bandpass';band.frequency.value=1300;band.Q.value=4;c.buffer=bus.noise;env(cg.gain,t+.01,.25*l.level,.07)
      c.connect(band);band.connect(cg);cg.connect(bus.gain);c.start(t+.01,Math.random(),.12)
    }
  })&&heard.thumps++
}
// A tyre striking a kerb: a short knock and a click.
function knock(level){
  play('knock',.25,(ctx,t)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),n=ctx.createBufferSource(),band=ctx.createBiquadFilter(),ng=ctx.createGain()
    const v=deal('knock')
    o.frequency.setValueAtTime(115*v.pitch,t);o.frequency.exponentialRampToValueAtTime(70*v.pitch,t+.12);env(g.gain,t,.32*level*v.level,.13)
    band.type='bandpass';band.frequency.value=900*v.bright;band.Q.value=1.5;n.buffer=bus.noise;env(ng.gain,t,.18*level,.04,.002)
    o.connect(g);g.connect(bus.gain);n.connect(band);band.connect(ng);ng.connect(bus.gain);o.start(t);o.stop(t+.2);n.start(t,Math.random(),.08)
  })&&heard.knocks++
}
// The body creaking on its mounts: a slow buzz through a narrow band, swelling and fading.
function creak(heavy){
  play('creak',.8,(ctx,t)=>{
    const o=ctx.createOscillator(),band=ctx.createBiquadFilter(),g=ctx.createGain()
    const v=deal('creak')
    o.type='sawtooth';o.frequency.setValueAtTime((28+Math.random()*10)*v.pitch,t);o.frequency.linearRampToValueAtTime((42+Math.random()*12)*v.pitch,t+.6)
    band.type='bandpass';band.Q.value=7;band.frequency.setValueAtTime((820-260*heavy)*v.bright,t);band.frequency.linearRampToValueAtTime((680-220*heavy)*v.bright,t+.6)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12*v.level,t+.18);g.gain.linearRampToValueAtTime(0,t+.65)
    o.connect(band);band.connect(g);g.connect(bus.gain);o.start(t);o.stop(t+.7)
  })&&heard.creaks++
}
// B2265: a stone thrown up against the floor or the arch: a short hard tick, each its own pitch.
function stone(level){
  play('stone',.05,(ctx,t)=>{
    const n=ctx.createBufferSource(),band=ctx.createBiquadFilter(),g=ctx.createGain()
    band.type='bandpass';band.frequency.value=1500+Math.random()*3800;band.Q.value=5;n.buffer=bus.noise;env(g.gain,t,level*(.25+.75*Math.random()),.035,.001)
    n.connect(band);band.connect(g);g.connect(bus.gain);n.start(t,Math.random(),.06)
  })&&heard.stones++
}
onFrame(253,dt=>{
  const a=sound.audio(),driving=sprung(p.ride)&&!p.seat
  if(!a||!driving){drop();was=null;heard.rattle=0;return driving?undefined:seldom}
  if(bus?.ctx!==a.ctx){drop();bus=build(a)}
  const speed=p.speed||0,v=dt>0&&was?(p.y-was.y)/dt:0,heavy=heft(p.ride)
  const now={y:p.y,v,air:G.air||0,lean:lean(speed,p.yaw,p.ax)}
  if(was){
    // B1996: G.hit is that against the slope it comes down on (airborne.js).
    if(was.air>.08&&now.air===0){const l=landing(G.hit,heavy);if(l)thump(l)}
    // The frame after a landing still carries the fall in its vertical speed: no kerb there.
    else if(now.air===0&&was.air===0&&!was.landed){const k=kerb(v-was.v,p.y-was.y,speed);if(k)knock(k)}
    if(creaks(was.lean,now.lean))creak(heavy)
    now.landed=was.air>0&&now.air===0
  }
  was=now
  const road=w.game?null:paving(p.x,p.z),shake=(surfaces[road]||{shake:0}).shake
  if(road&&!G.air&&today.season!=='winter'&&looseAt(p.x,p.z,under).kind){
    if(Math.random()<stones(road,speed,under.track)*dt)stone(.2)
    const deep=holesUnder(road,p.x,p.z,p.a)
    if(deep>.02&&!was.hole&&Math.abs(speed)>2.5)knock(Math.min(1,deep*9)*Math.min(1,Math.abs(speed)/10))
    now.hole=deep>.01
  }
  heard.rattle=rattle(shake,speed,p.wear)
  bus.level.gain.setTargetAtTime(heard.rattle*.14,bus.ctx.currentTime,.15)
})
testApi({suspension:{get heard(){return {...heard,sounding:live.length,on:!!bus}}}})
