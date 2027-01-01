// B1470: tourist groups on Raekoja plats and their talk. The rules are in tourists-rules.js, the voice in babble.js.
// The groups are built when a player comes within 160 m of the square, and heard within 70 m.
// The talk follows the game's sound switch (sound.audio() is null while muted) and is quiet in the rooms.
import {apart} from './turn-rules.js'
import {headingOf} from './facing.js'
import {T,group,cyl,walkerSteps,dispose} from './art.js'
import {flag} from './cloth-flags.js' // B2386
import {begin} from './build-steps.js'
import {stand} from './bystanders.js' // B1528
import {folk} from './folk.js'
import {wardrobe} from './crowd.js'
import {stepNpc,poseDue} from './npc-motion.js'
import * as sound from './sound.js'
import {voice,say} from './babble.js'
import {groups,groupAt,memberAt,phrase,random,turn,loudness,muffle,pan,behind,far,loop} from './tourists-rules.js'
import {heard as through} from './hush.js'
import {onFrame,testApi,p,net,outside,distance,floor,camera,afar} from './game.js'

const centre={x:623,z:121}
let crowd=null,bus=null,posed=null
const now=()=>net.now()/1000,look=new T.Vector3()

// B1982: all two dozen at once were one picture of 70 to 160 ms on a console: a step of one figure a picture, out of the scene
// till all are there. They begin 160 m off and take some three seconds.
let making=null // {g,steps}
function* build(g){
  const actors=[]
  for(const q of groups)for(let k=0;k<q.size;k++){const seed=q.seed*31+k,profile=wardrobe(seed);actors.push(yield* walkerSteps(g,seed%4,k?profile:{...profile,bag:3},true));yield}
  let n=0
  const people=groups.map(q=>Array.from({length:q.size},(_,k)=>{
    const actor=stand(actors[n++])
    // The guide holds the group's flag up on a pole.
    if(!k){const pole=group(actor,.34,0,-.08);cyl(pole,0x2d2f36,0,1.35,0,.035,2.3,.035);flag({on:actor,from:pole,at:[0,2.48,0],size:[.38,.26],mast:.018,look:q.flag,moves:true,high:2.5})}
    actor.visible=false
    return folk(actor,{name:'Turist',lines:['Sorry, no Estonian!','Such a beautiful old town!','Excuse me, where is the KGB museum?']}) // B1920
  }))
  outside.add(g);crowd={g,people};posed=new Map()
}
function further(){
  if(!making){const g=new T.Group();making={g,steps:build(g)}}
  begin();if(making.steps.next().done)making=null
}
const leave=()=>{if(making)dispose(making.g);making=null}
function move(t){
  crowd.people.forEach((list,i)=>list.forEach((actor,k)=>{
    const q=memberAt(i,k,t),key=i*100+k
    actor.position.set(q.x,floor(q.x,q.z),q.z);actor.rotation.y=headingOf(q.dx,q.dz);actor.visible=true
    if(poseDue(t,posed.get(key),key,q.x,q.z,p.x,p.z)){posed.set(key,t);stepNpc(actor,t,key*.7)}
  }))
}

function open(live){
  const {ctx,master}=live,noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  bus={ctx,groups:groups.map((q,i)=>{
    const gain=ctx.createGain(),air=ctx.createBiquadFilter(),side=ctx.createStereoPanner()
    gain.gain.value=0;air.type='lowpass';air.frequency.value=4000;gain.connect(air);air.connect(side);side.connect(master)
    // The guide and two of the group talk; their pitch follows who they are.
    const rnd=random(q.seed*977+Math.floor(Math.random()*1e6))
    const voices=[0,1,2].map(k=>{const v=voice(ctx,gain,noise),woman=wardrobe(q.seed*31+k).model===1;v.f0=(woman?195:108)+rnd()*30;v.guide=k===0;return v})
    return {gain,air,side,voices,rnd,lang:q.lang}
  })}
}
function close(){
  if(!bus)return
  const old=bus;bus=null
  for(const G of old.groups)G.gain.gain.setTargetAtTime(0,old.ctx.currentTime,.08)
  setTimeout(()=>{for(const G of old.groups){G.voices.forEach(v=>v.stop());G.gain.disconnect();G.air.disconnect();G.side.disconnect()}},600)
}
function talk(t,metres){
  const live=sound.outside()
  if(!live||p.room!=='city'||metres>far+30){close();return}
  if(bus?.ctx!==live.ctx){close();open(live)}
  const clock=live.ctx.currentTime
  camera.getWorldDirection(look)
  bus.groups.forEach((G,i)=>{
    const lead=memberAt(i,0,t),sx=lead.x-p.x,sz=lead.z-p.z,d=Math.hypot(sx,sz)
    // B1322: a house in between takes the highs and some of the loudness.
    const wall=through('tourists:'+i,lead.x,lead.z),level=loudness(d)*wall.level*behind(look.x,look.z,sx,sz)
    G.gain.gain.setTargetAtTime(level,clock,.15);G.air.frequency.setTargetAtTime(Math.min(muffle(d),wall.hz),clock,.15);G.side.pan.setTargetAtTime(pan(look.x,look.z,sx,sz),clock,.08)
    if(level<=0)return
    const walking=groupAt(i,t).walk>.5
    for(const v of G.voices){
      if(v.free>clock+.3)continue
      if(G.rnd()<turn(v.guide,walking)){
        const said=phrase(G.lang,G.rnd,v.f0),start=Math.max(clock+.05,v.free)
        for(const s of said.syllables)say(v,s,start+s.at)
        v.free=start+said.length+.25+G.rnd()*.7
      }else v.free=Math.max(clock,v.free)+.4+G.rnd()*1.2
    }
  })
}

onFrame(342,()=>{
  const metres=distance(centre),t=now(),city=p.room==='city'
  if(city&&metres<(making?190:160)&&!crowd)further()
  else if(making)leave()
  if(crowd&&(!city||metres>190)){dispose(crowd.g);crowd=null}
  if(crowd)move(t)
  talk(t,city?metres:Infinity)
  return afar(metres,190)
},{turn:()=>!making&&(!crowd||distance(centre)>75)} /* B1982: none of them is near then */)
testApi({tourists:{groups,loop,get built(){return !!crowd},get people(){return crowd?crowd.people.map(list=>list.map(a=>({x:a.position.x,z:a.position.z,visible:a.visible}))):[]},
  get heard(){return bus?bus.groups.map(G=>({level:G.gain.gain.value,pan:G.side.pan.value,muffle:G.air.frequency.value})):null},at:(i,t=now())=>groupAt(i,t)}})
