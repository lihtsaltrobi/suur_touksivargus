// B1334: people who stand on the pavements in pairs and talk, now one, now the other, with their hands. Spots, turns
// and pitch are in chats-rules.js, the voice is the tourists' (babble.js). Pairs are built near the player and heard
// close by, at most three at once; the talk follows the sound switch (sound.audio() is null while muted), stops in
// the rooms and sounds dull from inside a closed vehicle.
// B1936: an Estonian pair tells one talk at a time, chosen as it begins (chats-talk.js choose: what the player has not
// heard, for this place, hour and moment); every line also stands over its speaker as text, so a line without a clip,
// or a game with the sound off, still has its joke.
import {apart} from './turn-rules.js'
import {T,group,walkerSteps,dispose} from './art.js'
import {begin as stepped} from './build-steps.js'
import {stand} from './bystanders.js' // B1528
import {wardrobe} from './crowd.js'
import {poseNpc,stepNpc} from './npc-motion.js'
import {locals} from './local-npcs.js' // B1583
import {edges} from './road-joins.js'
import * as sound from './sound.js'
import {shade,tone} from './cabin-rules.js'
import {voice,say} from './babble.js'
import {phrase,random,pan,behind} from './tourists-rules.js'
import {spots,members,talker,pitch,level,dull,near,gone,most,heard,voices,span,from,to,hash,flee,back,cries,out as outNow,meeting,parting} from './chats-rules.js'
import {at as hour} from './throng.js' // B1475
import {say as words,line} from './valka-rules.js'
import {heard as through} from './hush.js'
import {upstairs,front} from './office-rules.js'
import {spot} from './venues.js'
import {project} from './projection.js'
const office=spot([front.u,front.v])
const indoors=()=>upstairs(p.y)&&Math.hypot(p.x-office.x,p.z-office.z)<80
import {gap,rest,pick,speaker} from './office-talk-rules.js'
import {choose,memory,memoryKey,byId,pairOf,placesAt,skiesOf,eventsAt,fresh,reading} from './chats-talk.js' // B1936
import {bubble,clearBubbles,placeBubbles} from './chats-bubble.js' // B1936
import {newsTalk,followed} from './news-talk.js' // B1834
import {recorded} from './voice.js'
import {labelsAt} from './areas.js'
import {tagsOf} from './ads-rules.js'
import {inOldTown} from './oldtown-rules.js'
import {motorcadeCars} from './motorcade.js'
import {chatLines,dress,inParnu,zones} from './parnu-rules.js' // B1594
import {now as today} from './season.js'
import {live as weather,chatStays,offView} from './weather-npc-rules.js' // B1198
import {fall as goDown,awayFrom} from './falls.js' // B1810
import {feel,express,say as mouth,hush as shut} from './face-art.js' // B1293
import {onFrame,testApi,p,w,G,net,town,outside,floor,camera} from './game.js'
import {walkerWays} from './walker-ways-rules.js'
import {pose as habitPose} from './walker-habits-rules.js' // B1178: the one left behind looks at the phone

const found=new WeakMap(),built=new Map(),now=()=>net.now()/1000,facing=new T.Vector3(),lettered=22
let bus=null
const key=s=>s.seed+':'+s.x.toFixed(1)
// B1198: pairs the rain sent home; they come back only where the camera does not look.
const rained=new Set()
// The spots of the tiles about the player, found again whenever a tile's streets change (they arrive after the tile).
function around(){
  const out=[]
  for(const t of town.tiles?.values?.()||[]){
    if(!t.ways?.length||Math.abs(t.x-p.x)>300||Math.abs(t.z-p.z)>300)continue
    let f=found.get(t)
    if(!f||f.ways!==t.ways||f.n!==t.ways.length||f.joined!==!!t.ways[0].joins)found.set(t,f={ways:t.ways,n:t.ways.length,joined:!!t.ways[0].joins,list:spots(t,edges,today.season,walkerWays(t))})
    for(const s of f.list){
      const d=Math.hypot(s.x-p.x,s.z-p.z)
      if(d>=near||!outNow(s,hour))continue
      // B1198: in rain most pairs break up sooner and go, in snowfall some (weather-npc-rules.js chatStays).
      if(!chatStays(s.seed,weather.mood)){rained.add(key(s));continue}
      if(rained.has(key(s))&&!offView(weather.view,s.x,s.z))continue
      rained.delete(key(s));out.push({s,d})
    }
  }
  return out.sort((a,b)=>a.d-b.d).slice(0,most).map(o=>o.s)
}
// B1731: a person a frame at most, B1982: in steps of a millisecond; the pair shows and is counted once both stand there.
let making=null
function* build(s){
  const g=group(outside),people=[];g.visible=false
  for(const [k,m] of members(s).entries()){
    // B1594: a Finnish pair in a cap or bobble hat.
    const seed=s.seed%9973*2+k,profile=s.lang==='fi'?dress(wardrobe(seed),'pair:'+seed,today.season):wardrobe(seed),actor=stand(yield* walkerSteps(g,seed%4,profile,true))
    actor.position.set(m.x,floor(m.x,m.z),m.z);actor.rotation.y=m.a
    people.push({actor,woman:profile.model===1,at:m});yield
  }
  g.visible=true
  const pair={s,g,people}
  // B1583: shots, blows, cars and blasts hit them like the passers-by (local-npcs.js).
  people.forEach((q,k)=>{q.local={actor:q.actor,name:'Jutustaja',hit:(kind,from)=>struck(pair,k,from,kind)};locals.add(q.local)})
  built.set(key(s),pair)
}
function drop(id,pair){clearBubbles(pair);for(const q of pair.people)locals.delete(q.local);dispose(pair.g);built.delete(id)}
// B1583: the one hit goes down (falls.js, B1810), away from the hit, like the Christmas shoppers (xmas-panic.js); the talk
// stops at once and the other runs off along the pavement crying out (chats-rules.js flee).
function struck(pair,k,from,how){
  const q=pair.people[k]
  if(q.local.down)return
  q.local.down=true
  goDown(q.actor,q.actor,{how,way:awayFrom(from,q.actor.position)})
  sound.thud(3)
  if(pair.hit){if(pair.hit.run?.k===k)pair.hit.run=null;return}
  const other=pair.people[1-k]
  pair.hit={at:now(),from:from?{x:from.x,z:from.z}:null,run:other.local.down||!other.actor.visible?null:{k:1-k,start:{x:other.actor.position.x,z:other.actor.position.z}}}
  pair.speak=pair.chat=null;clearBubbles(pair);silence(pair)
  shut(q.actor);if(pair.hit.run)feel(other.actor,'fear',5)
  if(pair.hit.run)bubble(other.actor,cries[hash(pair.s.seed,Math.floor(now()))%cries.length],2.4,pair,true)
}
// The one who got away runs for a few seconds and is gone; the pair is back once the player cannot see the spot.
function after(id,pair,t){
  const h=pair.hit
  if(h.run){
    const q=pair.people[h.run.k],o=flee(h.run.start||q.at,pair.s,h.from,t-h.at)
    if(o.gone){q.actor.visible=false;q.local.down=true;h.run=null}
    else{q.actor.position.set(o.x,floor(o.x,o.z),o.z);q.actor.rotation.y=o.a;stepNpc(q.actor,t)}
  }
  const sx=pair.s.x-p.x,sz=pair.s.z-p.z,d=Math.hypot(sx,sz)
  camera.getWorldDirection(facing)
  if(back(t-h.at,d,d>0?(facing.x*sx+facing.z*sz)/d:1))drop(id,pair)
}
// Standing, the one who speaks moves a hand or both; the listener now and then nods.
function pose(pair,t){
  const turn=talker(pair.s.seed,t),said=pair.speak&&performance.now()/1000<pair.speak.end?pair.speak.who:-1,life=pair.life
  pair.people.forEach(({actor},k)=>{
    if(actor.userData.unseen||!actor.visible)return
    // B1178: walking in or out, alone with the phone, or waving with a greeting or a goodbye.
    const me=life?.people[k]
    if(me?.walking){stepNpc(actor,t);return}
    const j=actor.userData.joints;poseNpc(j,0,0,t)
    if(me?.alone){habitPose('phone',j,t);return}
    if(life&&!life.together){if(life.say?.by===k){express(actor,'happy');j.arms[1].rotation.x=2.5;j.arms[1].rotation.z=-.25+.25*Math.sin(t*9);j.forearms[1].rotation.x=.3}return}
    const speaking=pair.speak?said===k:turn.talking&&turn.who===k,wave=Math.sin((t+k)*3.1+pair.s.seed%7)
    if(speaking){
      mouth(actor,.15)
      const both=(pair.s.seed>>k)&1
      j.arms[1].rotation.x=-.38-.12*wave;j.forearms[1].rotation.x=1.05+.25*wave
      if(both){j.arms[0].rotation.x=-.3+.1*wave;j.forearms[0].rotation.x=.9-.2*wave}
      j.body.rotation.y=.05*wave
    }else if(turn.nod)j.body.rotation.x=.06*Math.max(0,Math.sin(t*5))
  })
}

// B1178: where the meeting puts each of the two (chats-rules.js meeting) and the greeting or goodbye in a bubble when
// the player is near. Out of sight a person cannot be hit (local-npcs.js standing()).
function meet(pair,t,city){
  const life=pair.life=meeting(pair.s.seed,t),{dx,dz}=pair.s
  // A new meeting starts a new talk, never in the middle of one.
  if(pair.met!==life.c){pair.met=life.c;pair.chat=null;pair.quiet=0}
  pair.people.forEach((q,k)=>{
    const me=life.people[k],side=k?1:-1,x=q.at.x+side*me.out*dx,z=q.at.z+side*me.out*dz
    q.actor.visible=me.shown
    if(!me.shown)return
    q.actor.position.set(x,floor(x,z),z);q.actor.rotation.y=me.face==='in'?q.at.a:q.at.a+Math.PI
  })
  const s=life.say
  if(s&&city&&pair.told!==s.key&&Math.hypot(pair.s.x-p.x,pair.s.z-p.z)<lettered){
    const actor=pair.people[s.by].actor
    if(actor.visible&&!actor.userData.unseen&&bubble(actor,parting(pair.s.lang,s.kind,pair.s.seed,life.c),1.8,pair,true))pair.told=s.key
  }
}
// B1519: a pair over from Valka says its Latvian lines in bubbles too, one each turn, when the player is near.
// B1594: so does a pair of Finnish tourists in Pärnu, in Finnish.
function chatter(pair,t){
  const turn=talker(pair.s.seed,t)
  if(!turn.talking||pair.said===turn.n||Math.hypot(pair.s.x-p.x,pair.s.z-p.z)>lettered)return
  const who=pair.people[turn.who].actor
  if(!who.userData.unseen&&bubble(who,line(pair.s.lang==='fi'?chatLines(today.season):words.lv.chat,hash(pair.s.seed,turn.n)),3.2,pair))pair.said=turn.n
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
// B1517: the pairs speak real Estonian talks voiced by Chatterbox instead of babble. B1593: a line without a clip yet is
// never the made-up babble; B1936: it is its text over the speaker for as long as it takes to read, and only the clips
// the server has are asked for (voice.js recorded).
const clips=new Map() // name -> {ctx, buf|null, failed}
function clipFor(ctx,name){
  let c=clips.get(name)
  if(c&&c.ctx===ctx){clips.delete(name);clips.set(name,c);return c} // B1982: the last heard are at the end
  c={ctx,buf:null,failed:false};clips.set(name,c)
  if(clips.size>16)clips.delete(clips.keys().next().value)
  fetch('voice/'+name+'.ogg').then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&ctx.decodeAudioData(b)).then(buf=>{if(buf)c.buf=buf;else c.failed=true}).catch(()=>{c.failed=true})
  return c
}
// B1936: what the player has heard, over a reload too; and what happened near by lately (chats-talk.js eventsAt).
const store=globalThis.localStorage,heardTalks=memory(read()),seen=[]
function read(){try{return store?.getItem(memoryKey)||''}catch{return ''}}
function remember(t){followed(t);if(t.news)return;heardTalks.add(t.id);try{store?.setItem(memoryKey,heardTalks.text)}catch{}}
function happened(kind,x,z,at){
  const e=seen.find(q=>q.kind===kind)
  if(e)Object.assign(e,{x,z,at});else seen.push({kind,x,z,at})
}
// Five times a second: a chase, shots and the motorcade while they are about. A crash is read when a talk is chosen.
function watch(now){
  if(w.wanted>0)happened('chase',p.x,p.z,now)
  if(G.lastShot>=0&&G.elapsed-G.lastShot<1)happened('shot',p.x,p.z,now)
  const car=motorcadeCars()[0]
  if(car)happened('motorcade',car.o.position.x,car.o.position.z,now)
}
const stats={chosen:0,ms:0,longest:0,log:[]}
// The talk this pair begins now. office: it stands in front of the Industry62 office.
function begin(pair,office,now){
  const from=performance.now(),{x,z,seed}=pair.s
  const tile=town.current?.(x,z)
  pair.tags??=tile?.areas?tagsOf(labelsAt(tile.areas,x,z)):null
  for(const k in net.state)if(k.startsWith('crash:')&&net.state[k]){const o=net.state[k],age=(net.now()-o.at)/1000;if(age<fresh)happened('crash',o.x,o.z,now-Math.max(0,age))}
  const at={places:placesAt(pair.tags||[],{old:inOldTown(x,z),beach:!!zones(x,z)?.beach||beaches.some(b=>Math.hypot(b[0]-x,b[1]-z)<b[2]),parnu:inParnu(x,z),office}),
    minutes:hour.minutes,season:today.season,sky:skiesOf(weather.mood),events:eventsAt(seen,x,z,now)}
  // The pairs round about: what they tell now or told last.
  const near=[...built.values()].filter(q=>q!==pair&&q.last).map(q=>q.last)
  if(pair.last)near.push(pair.last)
  const kind=pairOf(pair.people),roll=k=>hash(seed^Math.floor(now),stats.chosen+k)/4294967296
  // B1834: now and then what is new in the world, but never instead of what has just happened round the corner.
  const t=!at.events.size&&newsTalk(kind,{season:at.season,near,roll:roll(7919),other:roll(104729)})||choose(kind,at,heardTalks,near,roll(0))
  const ms=performance.now()-from;stats.chosen++;stats.ms+=ms;stats.longest=Math.max(stats.longest,ms)
  return t
}
const starts=32 // m: a talk begins only for a player this near, so none is told to nobody
// One pair's talk goes on. slot: its place in the sound, or null while the sound is off.
function converse(pair,slot,live,d,office){
  const now=performance.now()/1000
  if(pair.chat&&now-pair.chat.seen>8)pair.chat=null // the player was away: something new
  if(!pair.chat){
    if(now<(pair.quiet||0)||d>starts)return
    const t=begin(pair,office,now)
    if(!t){pair.quiet=now+20;return}
    pair.chat={t,line:0,next:now+.2,since:now,seen:now};pair.last=t
  }
  const c=pair.chat,t=c.t;c.seen=now
  const ready=live&&t.clips.map(name=>recorded.has(name)?clipFor(live.ctx,name):null)
  if(now<c.next)return
  // The clips of a talk load before its first line, for two seconds at most.
  if(!c.line&&ready&&now-c.since<2&&ready.some(q=>q&&!q.buf&&!q.failed))return
  if(c.line>=t.lines.length){pair.chat=null;pair.quiet=now+rest;return}
  const [g,text]=t.lines[c.line],buf=ready&&ready[c.line]?.buf,who=speaker(pair.people,g)
  let long=reading(text)
  if(buf){
    const src=live.ctx.createBufferSource();src.buffer=buf;src.connect(slot.gain);src.start(live.ctx.currentTime+.03)
    const one={stop(){try{src.stop()}catch{}}};slot.voices.push(one);src.onended=()=>{const i=slot.voices.indexOf(one);if(i>=0)slot.voices.splice(i,1)};long=buf.duration
  }
  if(d<lettered){
    bubble(pair.people[who].actor,text,long+.35,pair)
    // Near enough to follow: from its second line on the talk is one the player has heard.
    if(c.line===1||t.lines.length<2){remember(t);stats.log.push({id:t.id,about:t.about,x:Math.round(pair.s.x),z:Math.round(pair.s.z),at:now,voiced:!!buf});if(stats.log.length>60)stats.log.shift()}
  }
  pair.speak={who,end:now+long}
  c.line++;c.next=now+long+(c.line<t.lines.length?gap*.7:0)
}
// B1583: a pair that was hit goes silent at once: the playing clip and the babble stop where they are.
function silence(pair){
  const id=key(pair.s),slot=bus?.live.get(id)
  if(!slot)return
  const at=bus.ctx.currentTime
  slot.gain.gain.cancelScheduledValues(at);slot.gain.gain.setValueAtTime(0,at)
  slot.voices.forEach(v=>v.stop());slot.voices=[]
  hush(id,slot)
}
function close(){if(bus){for(const [id,slot] of [...bus.live])hush(id,slot);bus=null}}
function slotFor(pair){
  const {ctx,noise}=bus,{speech}=sound.audio()
  const gain=ctx.createGain(),air=ctx.createBiquadFilter(),side=ctx.createStereoPanner()
  gain.gain.value=0;air.type='lowpass';air.frequency.value=4000;gain.connect(air);air.connect(side);side.connect(speech)
  const v=pair.people.map((q,k)=>{const x=voice(ctx,gain,noise);x.f0=pitch(pair.s.seed,k,q.woman);return x})
  return {gain,air,side,voices:v,said:-1,rnd:random(pair.s.seed^Math.floor(Math.random()*1e6))}
}
const beaches=[[24.8316,59.4700,650],[24.6830,59.4440,600],[24.5700,59.4480,500]].map(([lon,lat,r])=>[...project([lon,lat]),r]) // Pirita, Stroomi, Kakumäe
function talk(t){
  const live=sound.audio()
  // Andres #21262: up in the Industry62 office the street talk is not heard through the glass.
  if(p.room!=='city'||w.game||indoors()){close();clearBubbles();return}
  if(!live)close()
  else if(bus?.ctx!==live.ctx){close();open(live)}
  const clock=live?.ctx.currentTime,cab=live?sound.heardFrom().amount:0
  // The nearest pairs within hearing, at most `voices` of them.
  const nearest=[...built.values()].map(q=>({q,d:Math.hypot(q.s.x-p.x,q.s.z-p.z)})).filter(o=>o.d<heard&&!o.q.hit&&o.q.life?.together!==false).sort((a,b)=>a.d-b.d).slice(0,voices)
  const keep=new Set(nearest.map(o=>key(o.q.s)))
  if(bus)for(const [id,slot] of [...bus.live])if(!keep.has(id))hush(id,slot)
  camera.getWorldDirection(facing)
  const told=pick([...built.values()].map(q=>({x:q.s.x,z:q.s.z,q})))?.q
  for(const {q,d} of nearest){
    const id=key(q.s)
    if(!live){if(q.s.lang==='et')converse(q,null,null,d,q===told);continue}
    if(!bus.live.has(id))bus.live.set(id,slotFor(q))
    const slot=bus.live.get(id),sx=q.s.x-p.x,sz=q.s.z-p.z
    // B1322: a house in between takes the highs and some of the loudness.
    const wall=through('chat:'+id,q.s.x,q.s.z)
    slot.gain.gain.setTargetAtTime(level(d,false)*shade(cab,1,.35)*wall.level*behind(facing.x,facing.z,sx,sz),clock,.15)
    slot.air.frequency.setTargetAtTime(Math.min(dull(d,false),tone(cab,9000,1100),wall.hz),clock,.15);slot.side.pan.setTargetAtTime(pan(facing.x,facing.z,sx,sz),clock,.08)
    if(q.s.lang==='et'){converse(q,slot,live,d,q===told);continue}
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

let heardAt=0
let lookAt=0 // B1837: who should stand where is asked five times a second; one being made goes on every frame
// Where the two are and how they stand. B1982: near the player in every picture, all the rest of it in every second where the
// computer is slow (game.js onFrame).
function act(id,pair,t,city){if(pair.hit)after(id,pair,t);else{meet(pair,t,city);pose(pair,t)}}
onFrame(343,()=>{
  const t=now(),city=p.room==='city',ms=performance.now()
  if(making)stepped()
  if(city&&making?.next().done)making=null
  if(city&&ms>=lookAt){
    lookAt=ms+200;watch(ms/1000)
    const want=around(),keep=new Set(want.map(key))
    // One begun is always finished, even if it is no longer wanted: then it goes below like any other.
    const s=!making&&want.find(s=>!built.has(key(s)))
    if(s)making=build(s)
    // Past the eighth nearest a pair goes too, but only once it is far enough not to be seen vanishing.
    for(const [id,pair] of [...built])if(!keep.has(id)&&built.size>most&&Math.hypot(pair.s.x-p.x,pair.s.z-p.z)>60)drop(id,pair)
    // B1198: a pair the weather ends goes once nobody looks.
    else if(!keep.has(id)&&!pair.hit&&!chatStays(pair.s.seed,weather.mood)&&offView(weather.view,pair.s.x,pair.s.z))drop(id,pair)
  }
  for(const [id,pair] of [...built])if(!city||Math.hypot(pair.s.x-p.x,pair.s.z-p.z)>gone)drop(id,pair)
  for(const [id,pair] of [...built]){act(id,pair,t,city);if(!pair.hit&&(pair.s.lang==='lv'||pair.s.lang==='fi')&&city&&pair.life.together)chatter(pair,t)}
  // B1982: who is heard, and how loud, some fifteen times a second: each change is eased over more than that.
  if(!city||ms>=heardAt||ms<heardAt-1e3){heardAt=ms+60;talk(t)}
  placeBubbles(lettered)
},{turn:true,between(){
  if(built.size)for(const [id,pair] of [...built])if(!apart([pair],p.x,p.z))act(id,pair,now(),p.room==='city')
  placeBubbles(lettered)
}})
testApi({chats:{get pairs(){return [...built.values()].map(q=>({x:q.s.x,z:q.s.z,dx:q.s.dx,dz:q.s.dz,road:q.s.road,lang:q.s.lang,talker:talker(q.s.seed,now()),
    people:q.people.map(({actor,local})=>({x:actor.position.x,z:actor.position.z,a:actor.rotation.y,down:!!local.down,seen:actor.visible})),hit:!!q.hit}))},
  hit:(i=0,k=0,kind='shot')=>{const q=[...built.values()][i];q?.people[k].local.hit(kind,p);return !!q}, // B1583
  get talks(){return [...built.values()].map(q=>q.chat?{id:q.chat.t.id,about:q.chat.t.about,when:q.chat.t.when,line:q.chat.line,lang:q.s.lang}:null)},
  stats,memory:heardTalks,seen,byId, // B1936
  get meetings(){return [...built.values()].map(q=>q.life&&{seed:q.s.seed,x:q.s.x,z:q.s.z,phase:q.life.phase,early:q.life.early,together:q.life.together,shown:q.people.map(o=>o.actor.visible),told:q.told||null})}, // B1178
  get heard(){return bus?[...bus.live.entries()].map(([id,s])=>({id,level:s.gain.gain.value,muffle:s.air.frequency.value,pan:s.side.pan.value})):null}}})
