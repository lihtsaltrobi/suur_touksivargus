// B1334: people who stand on the pavements in pairs and talk, now one, now the other, with their hands. Spots, turns
// and pitch are in chats-rules.js, the voice is the tourists' (babble.js). Pairs are built near the player and heard
// close by, at most three at once; the talk follows the sound switch (sound.audio() is null while muted), stops in
// the rooms and sounds dull from inside a closed vehicle.
import {T,group,pedestrian,dispose} from './art.js'
import {stand} from './bystanders.js' // B1528
import {wardrobe} from './crowd.js'
import {poseNpc} from './npc-motion.js'
import {edges} from './road-joins.js'
import * as sound from './sound.js'
import {voice,say} from './babble.js'
import {phrase,random,pan,behind} from './tourists-rules.js'
import {spots,members,talker,pitch,level,dull,closed,near,gone,most,heard,voices,span,from,to} from './chats-rules.js'
import {heard as through} from './hush.js'
import {talk as script,clip,gap,rest,pick,speaker} from './office-talk-rules.js'
import {onFrame,testApi,p,net,town,outside,floor,camera} from './game.js'

const found=new WeakMap(),built=new Map(),now=()=>net.now()/1000,facing=new T.Vector3()
let bus=null
const key=s=>s.seed+':'+s.x.toFixed(1)
// The spots of the tiles about the player, found again whenever a tile's streets change (they arrive after the tile).
function around(){
  const out=[]
  for(const t of town.tiles?.values?.()||[]){
    if(!t.ways?.length||Math.abs(t.x-p.x)>300||Math.abs(t.z-p.z)>300)continue
    let f=found.get(t)
    if(!f||f.ways!==t.ways||f.n!==t.ways.length||f.joined!==!!t.ways[0].joins)found.set(t,f={ways:t.ways,n:t.ways.length,joined:!!t.ways[0].joins,list:spots(t,edges)})
    for(const s of f.list){const d=Math.hypot(s.x-p.x,s.z-p.z);if(d<near)out.push({s,d})}
  }
  return out.sort((a,b)=>a.d-b.d).slice(0,most).map(o=>o.s)
}
function build(s){
  const g=group(outside),people=members(s).map((m,k)=>{
    const seed=s.seed%9973*2+k,profile=wardrobe(seed),actor=stand(pedestrian(g,seed%4,profile,true))
    actor.position.set(m.x,floor(m.x,m.z),m.z);actor.rotation.y=m.a
    return {actor,woman:profile.model===1}
  })
  built.set(key(s),{s,g,people})
}
// Standing, the one who speaks moves a hand or both; the listener now and then nods.
function pose(pair,t){
  const turn=talker(pair.s.seed,t),said=pair.speak&&performance.now()/1000<pair.speak.end?pair.speak.who:-1
  pair.people.forEach(({actor},k)=>{
    if(actor.userData.unseen)return
    const j=actor.userData.joints;poseNpc(j,0,0,t)
    const speaking=pair.speak?said===k:turn.talking&&turn.who===k,wave=Math.sin((t+k)*3.1+pair.s.seed%7)
    if(speaking){
      const both=(pair.s.seed>>k)&1
      j.arms[1].rotation.x=-.38-.12*wave;j.forearms[1].rotation.x=1.05+.25*wave
      if(both){j.arms[0].rotation.x=-.3+.1*wave;j.forearms[0].rotation.x=.9-.2*wave}
      j.body.rotation.y=.05*wave
    }else if(turn.nod)j.body.rotation.x=.06*Math.max(0,Math.sin(t*5))
  })
}

function open(live){
  const {ctx,master}=live,noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  bus={ctx,noise,live:new Map()}
}
function hush(id,slot){
  if(!bus)return
  const {ctx}=bus;slot.gain.gain.setTargetAtTime(0,ctx.currentTime,.08)
  setTimeout(()=>{slot.voices.forEach(v=>v.stop());slot.gain.disconnect();slot.air.disconnect();slot.side.disconnect()},500)
  bus.live.delete(id)
}
// B1517: the pair in front of the office speaks the Chatterbox talk (office-talk-rules.js) instead of babble.
const office={bufs:null,ctx:null,next:0,line:0,failed:false}
function load(ctx){
  if(office.ctx===ctx)return
  office.ctx=ctx;office.bufs=null;office.failed=false
  Promise.all(script.map((_,i)=>fetch(clip(i)).then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&ctx.decodeAudioData(b)).catch(()=>null)))
    .then(bufs=>{if(office.ctx!==ctx)return;if(bufs.every(Boolean))office.bufs=bufs;else office.failed=true})
}
function speak(q,slot,clock){
  load(clock.ctx)
  // Silent while the clips load, so the babble never comes first; babble only if they cannot be had.
  if(!office.bufs)return !office.failed
  if(office.next>clock.at+rest+gap)office.next=0
  if(clock.at<office.next)return true
  const i=office.line%script.length,buf=office.bufs[i],src=clock.ctx.createBufferSource(),at=clock.at+.05
  src.buffer=buf;src.connect(slot.gain);src.start(at)
  slot.voices.push({stop(){try{src.stop()}catch{}}})
  q.speak={who:speaker(q.people,script[i][0]),end:performance.now()/1000+.05+buf.duration}
  office.next=at+buf.duration+(i===script.length-1?rest:gap);office.line=i+1
  return true
}
function close(){if(bus){for(const [id,slot] of [...bus.live])hush(id,slot);bus=null}}
function slotFor(pair){
  const {ctx,noise}=bus,master=sound.audio().master
  const gain=ctx.createGain(),air=ctx.createBiquadFilter(),side=ctx.createStereoPanner()
  gain.gain.value=0;air.type='lowpass';air.frequency.value=4000;gain.connect(air);air.connect(side);side.connect(master)
  const v=pair.people.map((q,k)=>{const x=voice(ctx,gain,noise);x.f0=pitch(pair.s.seed,k,q.woman);return x})
  return {gain,air,side,voices:v,said:-1,rnd:random(pair.s.seed^Math.floor(Math.random()*1e6))}
}
function talk(t){
  const live=sound.audio()
  if(!live||p.room!=='city'){close();return}
  if(bus?.ctx!==live.ctx){close();open(live)}
  const clock=live.ctx.currentTime,glass=closed(p.ride)
  // The nearest pairs within hearing, at most `voices` of them.
  const nearest=[...built.values()].map(q=>({q,d:Math.hypot(q.s.x-p.x,q.s.z-p.z)})).filter(o=>o.d<heard).sort((a,b)=>a.d-b.d).slice(0,voices)
  const keep=new Set(nearest.map(o=>key(o.q.s)))
  for(const [id,slot] of [...bus.live])if(!keep.has(id))hush(id,slot)
  camera.getWorldDirection(facing)
  const told=pick([...built.values()].map(q=>({x:q.s.x,z:q.s.z,q})))?.q
  for(const q of built.values())if(q!==told)q.speak=null
  for(const {q,d} of nearest){
    const id=key(q.s)
    if(!bus.live.has(id))bus.live.set(id,slotFor(q))
    const slot=bus.live.get(id),sx=q.s.x-p.x,sz=q.s.z-p.z
    // B1322: a house in between takes the highs and some of the loudness.
    const wall=through('chat:'+id,q.s.x,q.s.z)
    slot.gain.gain.setTargetAtTime(level(d,glass)*wall.level*behind(facing.x,facing.z,sx,sz),clock,.15)
    slot.air.frequency.setTargetAtTime(Math.min(dull(d,glass),wall.hz),clock,.15);slot.side.pan.setTargetAtTime(pan(facing.x,facing.z,sx,sz),clock,.08)
    if(q===told&&speak(q,slot,{ctx:live.ctx,at:clock}))continue
    // Book this span's words once, cut to the time the speaker has, in step with the gestures.
    const turn=talker(q.s.seed,t)
    if(turn.n===slot.said)continue
    slot.said=turn.n
    const into=t-turn.n*span,start=clock+Math.max(.02,from-into),room=to-Math.max(from,into)
    if(room<.4)continue
    const v=slot.voices[turn.who],said=phrase(q.s.lang,slot.rnd,v.f0)
    for(const s of said.syllables)if(s.at+s.d<room)say(v,s,start+s.at)
    // Now and then the other answers with a short hum near the end.
    if(turn.nod){const o=slot.voices[1-turn.who];say(o,{d:.22,f0:[o.f0,o.f0*.95,o.f0*.9],v:[320,1100],v2:[320,1100],c:'n',level:.5},start+room+.05)}
  }
}

onFrame(343,()=>{
  const t=now(),city=p.room==='city'
  if(city){
    const want=around(),keep=new Set(want.map(key))
    for(const s of want)if(!built.has(key(s)))build(s)
    // Past the eighth nearest a pair goes too, but only once it is far enough not to be seen vanishing.
    for(const [id,pair] of [...built])if(!keep.has(id)&&built.size>most&&Math.hypot(pair.s.x-p.x,pair.s.z-p.z)>60){dispose(pair.g);built.delete(id)}
  }
  for(const [id,pair] of [...built])if(!city||Math.hypot(pair.s.x-p.x,pair.s.z-p.z)>gone){dispose(pair.g);built.delete(id)}
  for(const pair of built.values())pose(pair,t)
  talk(t)
})
testApi({chats:{get pairs(){return [...built.values()].map(q=>({x:q.s.x,z:q.s.z,dx:q.s.dx,dz:q.s.dz,road:q.s.road,lang:q.s.lang,talker:talker(q.s.seed,now()),
    people:q.people.map(({actor})=>({x:actor.position.x,z:actor.position.z,a:actor.rotation.y}))}))},
  get office(){return {line:office.line,ready:!!office.bufs}},
  get heard(){return bus?[...bus.live.entries()].map(([id,s])=>({id,level:s.gain.gain.value,muffle:s.air.frequency.value,pan:s.side.pan.value})):null}}})
