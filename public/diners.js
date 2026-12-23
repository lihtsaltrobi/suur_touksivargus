// B1387: other guests in the eateries: in Purksikunn, Burgerikunn, Kringel, the roadside café and every eatery from
// the map. They sit at the tables with something from the menu in front of them, take a bite or a sip now and then,
// and at a table of two or more they talk in turns, the speaker with a hand, the others nodding. The talk is a quiet
// murmur in Estonian or Russian (babble.js, the two nearest tables at most), and close by a line of it can be made
// out. Who sits where is in diners-rules.js; the rooms call us through their extras hooks.
import {T,group,pedestrian,cyl} from './art.js'
import {wardrobe} from './crowd.js'
import {looks,lies,serve} from './food-art.js'
import {meal,menuFor} from './eatery.js'
import {extras as placeExtras} from './places.js'
import {extras as shopExtras} from './shops.js'
import * as sound from './sound.js'
import {voice,say} from './babble.js'
import {phrase,random,pan,behind} from './tourists-rules.js'
import {pitch} from './chats-rules.js'
import {layouts,shopLayout,parties,turn,bite,overheard,span} from './diners-rules.js'
import {G,testApi,p,net,camera} from './game.js'

const white=0xf4f1ea,box=new T.Box3(),facing=new T.Vector3()
let shown=null
// Something from the menu on a plate in front of a guest, standing on the table top.
function plate(g,item,x,top,z){
  if(!item?.look||!looks[item.look])return
  cyl(g,white,x,top+.012,z,.3,.02,.3)
  const s=group(g,x,top,z);looks[item.look](s,1);s.scale.setScalar(.85);if(lies(item.look))s.rotation.x=Math.PI/2
  box.setFromObject(s);s.position.y+=top+.025-box.min.y
}
function seat(g,q,s,food,top){
  const profile=wardrobe(q.seed%9973),actor=pedestrian(g,q.seed%4,profile,true)
  actor.position.set(s.x,s.y,s.z);actor.rotation.y=s.a
  const fx=-Math.sin(s.a),fz=-Math.cos(s.a),item=food[q.seed%food.length]
  plate(g,item,s.x+fx*.5,top,s.z+fz*.5)
  // B1524: a share of it in the hand too, which goes to the mouth with each bite or sip (as snack.js holds food).
  if(item?.look!=='plate'&&looks[item?.look])serve(actor.userData.joints,item.look,.6,0,1.23)
  return {actor,seed:q.seed,woman:profile.model===1}
}
// Seated: thighs forward, shins down, hands by the plate; a bite lifts the right hand to the mouth.
function pose(table,t){
  const now=turn(table.seed,t,table.people.length)
  table.people.forEach((q,k)=>{
    const j=q.actor.userData.joints
    j.legs.forEach((l,i)=>{l.rotation.set(1.5,0,(i?1:-1)*.08);j.shins[i].rotation.set(-1.5,0,0)})
    const speaking=now.talking&&now.who===k,wave=Math.sin(t*3.1+k*1.7),b=speaking?0:bite(q.seed,t)
    j.arms[0].rotation.set(.38,0,-.1);j.forearms[0].rotation.set(.85,0,0)
    j.arms[1].rotation.set(.38+.72*b,0,.1-.12*b);j.forearms[1].rotation.set(.85+1.15*b,0,0)
    j.body.rotation.set(-.04,0,0)
    if(speaking){j.arms[1].rotation.x=.55+.15*wave;j.forearms[1].rotation.x=1.25+.3*wave;j.body.rotation.y=.06*wave}
    else if(now.talking&&now.nod)j.body.rotation.x=-.04+.05*Math.max(0,Math.sin(t*5+k))
  })
}

function murmur(room,t){
  const live=sound.audio()
  if(!live||p.room!==room.id){hush(room);return}
  if(room.bus?.ctx!==live.ctx){hush(room);room.bus={ctx:live.ctx,noise:noise(live.ctx),live:new Map()}}
  const {ctx}=room.bus,clock=ctx.currentTime,{x,z}=room.w.p
  camera.getWorldDirection(facing)
  const near=room.tables.filter(q=>q.people.length>1).map(q=>({q,d:Math.hypot(q.x-x,q.z-z)})).filter(o=>o.d<14).sort((a,b)=>a.d-b.d).slice(0,2)
  const keep=new Set(near.map(o=>o.q))
  for(const [q,slot] of [...room.bus.live])if(!keep.has(q))drop(room.bus,q,slot)
  for(const {q,d} of near){
    let slot=room.bus.live.get(q)
    if(!slot){
      const gain=ctx.createGain(),side=ctx.createStereoPanner();gain.gain.value=0;gain.connect(side);side.connect(live.master)
      slot={gain,side,said:-1,rnd:random(q.seed^Math.floor(Math.random()*1e6)),voices:q.people.slice(0,3).map((o,k)=>{const v=voice(ctx,gain,room.bus.noise);v.f0=pitch(o.seed,k,o.woman);return v})}
      room.bus.live.set(q,slot)
    }
    const sx=q.x-x,sz=q.z-z
    slot.gain.gain.setTargetAtTime(.55/(1+d/3)*behind(facing.x,facing.z,sx,sz),clock,.15);slot.side.pan.setTargetAtTime(pan(facing.x,facing.z,sx,sz)*.7,clock,.1)
    const now=turn(q.seed,t,q.people.length)
    if(now.k===slot.said||now.who<0||now.who>=slot.voices.length)continue
    slot.said=now.k
    const into=t-now.k*span,start=clock+Math.max(.02,.3-into),room2=3.6-Math.max(.3,into)
    if(room2<.4)continue
    // B1593: Estonian tables have no recorded talk yet; they keep quiet rather than babble a made-up Estonian.
    if(q.lang==='et')continue
    const v=slot.voices[now.who],said=phrase(q.lang,slot.rnd,v.f0)
    for(const s of said.syllables)if(s.at+s.d<room2)say(v,s,start+s.at,.8)
  }
}
const noise=ctx=>{const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function drop(bus,q,slot){
  slot.gain.gain.setTargetAtTime(0,bus.ctx.currentTime,.08)
  setTimeout(()=>{slot.voices.forEach(v=>v.stop());slot.gain.disconnect();slot.side.disconnect()},500)
  bus.live.delete(q)
}
function hush(room){if(room.bus){for(const [q,slot] of [...room.bus.live])drop(room.bus,q,slot);room.bus=null}}

// Fill the room w with the guests of eatery id at its layout; food is the menu as items with a look.
function guests(w,id,layout,food){
  if(!food.length)return null
  const t=net.now()/1000,g=group(w.root)
  const tables=parties(id,layout,t,G.minutes??720).map(q=>{
    const table=layout[q.table],people=[]
    // B1731: a room in its house takes them one at a time (interiors.js), any other at once.
    for(const o of q.people){const sit=()=>people.push(seat(g,o,table.seats[o.seat],food,table.top));if(w.later)w.later.push(sit);else sit()}
    return {x:table.x,z:table.z,seed:q.seed,lang:q.lang,people}
  })
  const room={id:p.room,w,tables,bus:null}
  shown=room
  return {
    tick(){
      const t=net.now()/1000
      for(const q of tables)pose(q,t)
      murmur(room,t)
      // A line can be made out from a step or two away from a table that is talking.
      const {x,z}=w.p
      const q=tables.find(q=>q.people.length>1&&turn(q.seed,t,q.people.length).talking&&Math.hypot(q.x-x,q.z-z)<2.6)
      return q?'Kõrvallauast: „'+overheard(q.seed,q.lang,t)+'“':''
    },
    exit(){hush(room);if(shown===room)shown=null}
  }
}
placeExtras.push((w,place)=>{
  if(place.kind!=='toitlustus')return null
  const menu=menuFor(place)
  return menu&&guests(w,'place-'+place.id,layouts.place,menu.map(meal).filter(i=>i?.look))
})
shopExtras.push((w,s)=>{
  const kind=shopLayout[s.id]
  return kind&&guests(w,'shop-'+s.id,layouts[kind],s.menu.filter(i=>i.look))
})
testApi({diners:{get tables(){return shown?shown.tables.map(q=>({x:q.x,z:q.z,lang:q.lang,people:q.people.map(o=>({x:o.actor.position.x,z:o.actor.position.z,a:o.actor.rotation.y}))})):null},
  get heard(){return shown?.bus?[...shown.bus.live.values()].map(s=>({level:s.gain.gain.value,pan:s.side.pan.value,voices:s.voices.length})):null}}})
