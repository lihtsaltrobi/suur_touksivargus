// B1324: what passes the player is heard: the engine and tyres of the three nearest vehicles within 70 m, higher while
// they come closer and lower once they are past (the Doppler effect, passing-rules.js). Three voices are made once
// and handed from vehicle to vehicle, so nothing piles up; a handed-over voice fades out and in again. The talk
// follows the sound switch (sound.audio() is null while muted, hidden or before the first gesture), stops in the
// rooms and in a game, and is dull from inside a closed ride. The player's own ride is sound.js's.
import * as sound from './sound.js'
import {drivenNear} from './lamps.js'
import {shade,tone} from './cabin-rules.js'
import {pan,behind} from './tourists-rules.js'
import {shake} from './rumble-rules.js'
import {doppler,follow,nearest,voice,muffle,far} from './passing-rules.js'
import {heard as through} from './hush.js'
import {onFrame,testApi,p,w,net,camera,inTime} from './game.js'
import {T} from './art.js'

const tracks=new Map(),facing=new T.Vector3()
let me,bus=null,seen=0
const now=()=>net.now()/1000

function open(live){
  const {ctx,master}=live,noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  bus={ctx,voices:[0,1,2].map(()=>{
    // B1611: a plays the engine cycle of the vehicle's type, b one more layer (a diesel's knock, an electric whine).
    const a=ctx.createOscillator(),b=ctx.createOscillator(),ga=ctx.createGain(),gb=ctx.createGain(),body=ctx.createBiquadFilter(),engine=ctx.createGain()
    const hiss=ctx.createBufferSource(),road=ctx.createBiquadFilter(),tyres=ctx.createGain(),gain=ctx.createGain(),air=ctx.createBiquadFilter(),side=ctx.createStereoPanner()
    body.type='lowpass';body.Q.value=1.4;road.type='bandpass';road.Q.value=.9;air.type='lowpass';air.frequency.value=5200 // B1586: rounder, less hiss
    engine.gain.value=tyres.gain.value=gain.gain.value=gb.gain.value=0
    a.connect(ga);b.connect(gb);ga.connect(body);gb.connect(body);body.connect(engine);engine.connect(gain)
    hiss.buffer=noise;hiss.loop=true;hiss.connect(road);road.connect(tyres);tyres.connect(gain)
    gain.connect(air);air.connect(side);side.connect(master)
    a.start();b.start();hiss.start(0,Math.random()*2)
    return {a,b,ga,gb,body,engine,road,tyres,gain,air,side,id:null,dop:1,type:'',extra:'',stop(){try{a.stop();b.stop();hiss.stop()}catch{}for(const n of [a,b,ga,gb,body,engine,hiss,road,tyres,gain,air,side])n.disconnect()}}
  })}
}
function close(){
  if(!bus)return
  const old=bus;bus=null
  for(const v of old.voices)v.gain.gain.setTargetAtTime(0,old.ctx.currentTime,.06)
  setTimeout(()=>old.voices.forEach(v=>v.stop()),500)
}

// B1982: some twenty times a second: it sent the sound card's thread thirty changes in every picture, each eased over more than that.
onFrame(477,()=>{listen();return inTime(.04)})
const d0=q=>Math.hypot(q.x-p.x,q.z-p.z)
// B2141: how much the heaviest thing going by shakes the ground here, 0 to 1: for the controller (rumble-play.js).
export const ground={shake:0}
function listen(){
  const t=now(),live=sound.audio(),city=p.room==='city'&&!w.game
  me=follow(me,p.x,p.z,t)
  // Speeds are kept for everything within 120 m, so a car is already known when it comes within hearing.
  const list=[]
  if(city)for(const q of drivenNear()){
    if(q.me||!q.pos)continue
    const x=q.pos.x,z=q.pos.z
    if(Math.abs(x-p.x)>120||Math.abs(z-p.z)>120)continue
    const s=follow(tracks.get(q.id),x,z,t);s.seen=t;tracks.set(q.id,s)
    list.push({id:q.id,x,z,vx:s.vx,vz:s.vz,s:s.s,type:q.type,kind:q.kind,player:q.player})
  }
  ground.shake=list.reduce((n,q)=>Math.max(n,d0(q)<6&&Math.hypot(q.vx-me.vx,q.vz-me.vz)<1.5?0:shake(q.type,q.kind,q.s,d0(q))),0) // B2141
  if(t-seen>2){seen=t;for(const [id,s] of tracks)if(t-s.seen>2)tracks.delete(id)}
  if(!live||!city){close();return}
  if(bus?.ctx!==live.ctx){close();open(live)}
  // The ride the player sits in as a passenger, or a bus or tram they move with, is not passing them.
  const skip=(q,d)=>q.id===p.seat?.with||d<6&&Math.hypot(q.vx-me.vx,q.vz-me.vz)<1.5&&Math.hypot(me.vx,me.vz)>3
  const near=nearest(list,p.x,p.z,skip),clock=live.ctx.currentTime,cab=sound.heardFrom().amount
  const keep=new Set(near.map(o=>o.q.id))
  for(const v of bus.voices)if(v.id!==null&&!keep.has(v.id)){v.id=null;v.gain.gain.setTargetAtTime(0,clock,.08)}
  camera.getWorldDirection(facing)
  for(const {q,d} of near){
    let v=bus.voices.find(v=>v.id===q.id),fresh=false
    if(!v){v=bus.voices.find(v=>v.id===null&&v.gain.gain.value<.002)||bus.voices.find(v=>v.id===null);if(!v)continue;v.id=q.id;fresh=true}
    const out=voice(q.type,q.kind,q.s,d),dop=doppler(q.x,q.z,q.vx,q.vz,p.x,p.z,me.vx,me.vz)
    const sx=q.x-p.x,sz=q.z-p.z,{engine,tyres}=out
    v.dop=dop
    const {extra}=engine
    // The waves change only when the voice goes to a vehicle of another type, never every frame.
    if(engine.type&&(v.type!==engine.type||v.extra!==extra.wave)){
      v.type=engine.type;v.extra=extra.wave
      v.a.setPeriodicWave(sound.periodic(engine.type,'tone',bus.ctx))
      if(extra.wave)v.b.setPeriodicWave(sound.periodic(engine.type,extra.wave==='knock'?'knock':'tone',bus.ctx))
    }
    if(fresh){
      v.a.frequency.setValueAtTime(Math.max(1,engine.cycle*dop),clock);v.b.frequency.setValueAtTime(Math.max(1,extra.hz*dop),clock)
      v.road.frequency.setValueAtTime(tyres.hz*dop,clock);v.gain.gain.setValueAtTime(0,clock)
    }
    v.a.frequency.setTargetAtTime(Math.max(1,engine.cycle*dop),clock,.05);v.b.frequency.setTargetAtTime(Math.max(1,extra.hz*dop),clock,.05)
    v.ga.gain.setTargetAtTime(engine.tone,clock,.08);v.gb.gain.setTargetAtTime(extra.level,clock,.08)
    v.body.frequency.setTargetAtTime(engine.cutoff*dop,clock,.08);v.road.frequency.setTargetAtTime(tyres.hz*dop,clock,.05)
    v.engine.gain.setTargetAtTime(engine.level,clock,.08);v.tyres.gain.setTargetAtTime(tyres.level,clock,.08)
    // B1322: a house in between takes the highs and some of the loudness.
    const wall=through('pass:'+q.id,q.x,q.z)
    v.gain.gain.setTargetAtTime(shade(cab,1,.45)*wall.level*behind(facing.x,facing.z,sx,sz),clock,fresh?.12:.08)
    v.air.frequency.setTargetAtTime(Math.min(muffle(d,false),tone(cab,12000,900),wall.hz),clock,.1);v.side.pan.setTargetAtTime(pan(facing.x,facing.z,sx,sz),clock,.05)
  }
}
testApi({passing:{far,get tracked(){return tracks.size},get me(){return me},
  get heard(){return bus?bus.voices.map(v=>({id:v.id,type:v.type,extra:v.extra,dop:v.dop,hz:v.a.frequency.value,road:v.road.frequency.value,level:v.gain.gain.value,engine:v.engine.gain.value,tyres:v.tyres.gain.value,muffle:v.air.frequency.value})):null}}})
