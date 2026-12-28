// B1524: the people who work in the rooms and the customers who come and go (staff-rules.js). The staff stands behind
// the counter or desk and passes the time (scanning, wiping, typing, polishing, stamping or looking round), says a line
// aloud now and then and talks on E: in the shops from the counter's menu, in the places of the map at the counter.
// Customers browse the shelves, queue at the till or sit with a cup or a bun. At Mine Hotell Snelli Maie, the tired
// receptionist, answers the player and the Finnish tourists in the lobby. Everyone is built when the room is entered
// and goes with its root on the way out; the figures share their baked shapes (pedestrian, single mesh).
import {headingTo} from './facing.js'
import {setHead} from './head-turn-rules.js'
import {group,box,cyl,sign,dispose,pedestrian} from './art.js'
import {serve} from './food-art.js'
import {wardrobe} from './crowd.js'
import {TOWEL} from './appearance.js'
import {hash} from './chats-rules.js'
import {bite} from './diners-rules.js'
import {extras as placeExtras,rooms} from './places.js'
import {extras as shopExtras,chats} from './shops.js'
import {roles,shopRoles,placeRole,placePlan,plans,shopSpots,clerkOf,customers,chatter,every,isSnelli,snelli,tourists,exchange,round,lobby,idOf,zoomer,deadpan,reaction} from './staff-rules.js'
import {typeOf,plan as shopPlan,sizes} from './shop-room-rules.js'
import {kind as office} from './tookassa-rules.js' // B1698: its counter has a menu of its own (tookassa.js)
import {releaseMouse} from './input.js'
import {G,testApi,onSetup,net,ui,w as game} from './game.js'

const white=0xf4f1ea,blue=0x1b4fa0
// The room's clerks, one each for most rooms; at Maakler Mõnus there are two (B2134). Who is meant is the nearest to the player.
const serving=[]
const shown=()=>{
  let best=null,bd=Infinity
  for(const r of serving){const q=r.staff.o.position,d=Math.hypot(q.x-game.p.x,q.z-game.p.z);if(d<bd){bd=d;best=r}}
  return best
}

// ---- Building.
function actor(g,look,profile,{x,z,a},sit=0){
  const o=pedestrian(g,look,profile,true)
  o.position.set(x,sit,z);o.rotation.y=a
  return o
}
// A coffee or a pasty in the right hand, at the palm, drawn as the player's own food (food-art.js, snack.js).
const hold=(o,cup)=>serve(o.userData.joints,cup?'cup':'pasty',.7,0,1.23)
// A shopping basket on the left arm.
function basket(o){
  const h=group(o.userData.joints.forearms[0],0,-.4,0)
  box(h,0xc8312a,0,-.08,0,.34,.16,.22);box(h,0x9a2620,0,.04,0,.02,.18,.02)
}
// A suitcase by a tourist's side with a Finnish flag sticker: white with a blue cross.
function suitcase(g,{x,z,a}){
  const s=group(g,x+Math.cos(a)*.48,0,z-Math.sin(a)*.48,a)
  box(s,0x2a4a7a,0,.36,0,.44,.62,.24);box(s,0x1c1f26,0,.72,0,.2,.06,.04);cyl(s,0x1c1f26,-.15,.04,0,.07,.06,.07);cyl(s,0x1c1f26,.15,.04,0,.07,.06,.07)
  box(s,white,0,.42,.125,.26,.17,.01);box(s,blue,0,.42,.13,.26,.045,.01);box(s,blue,-.04,.42,.13,.045,.17,.01)
}
// A screen on the counter for those who type.
function screen(g,{x,z,a},top){
  const fx=-Math.sin(a),fz=-Math.cos(a),s=group(g,x+fx*.62,top,z+fz*.62,a)
  box(s,0x23262d,0,.03,0,.26,.04,.18);box(s,0x23262d,0,.2,.04,.5,.32,.03);box(s,0x7fd8e8,0,.2,.024,.44,.26,.01)
}
const facing=headingTo
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

// ---- Posing, every frame, without new objects.
function idle(o,kind,t,s,tired){
  const j=o.userData.joints,b=j.body,l=j.arms[0],r=j.arms[1],fl=j.forearms[0],fr=j.forearms[1]
  if(kind==='scan'){
    const u=Math.sin(t*2.1+s)
    l.rotation.set(.55,0,-.1);fl.rotation.set(.55,0,0);r.rotation.set(.78+.14*u,0,.28*u);fr.rotation.set(.62,0,0);b.rotation.y=.12*u
  }else if(kind==='wipe'){
    const c=t*3.1+s
    l.rotation.set(.04,0,-.12);r.rotation.set(.82+.12*Math.sin(c),0,.2*Math.cos(c));fr.rotation.set(.48,0,0);b.rotation.set(-.08,.1*Math.cos(c),0)
  }else if(kind==='type'){
    for(let i=0;i<2;i++){j.arms[i].rotation.set(.52,0,(i?1:-1)*.06);j.forearms[i].rotation.set(.95+.07*Math.sin(t*14+i*2.3+s),0,0)}
    b.rotation.x=-.05-(tired?.08:0)
  }else if(kind==='polish'){
    for(let i=0;i<2;i++){j.arms[i].rotation.set(1.22+.14*Math.sin(t*5.5+i*1.6+s),0,(i?1:-1)*.1);j.forearms[i].rotation.set(.62,0,0)}
  }else if(kind==='stamp'){
    const c=(t+s)%1.9,up=c<.5?Math.sin(c/.5*Math.PI):0
    l.rotation.set(.5,0,-.08);fl.rotation.set(.7,0,0);r.rotation.set(.55+.55*up,0,.1);fr.rotation.set(.9-.4*up,0,0)
  }else{
    // Looking round: the hands together in front, the head and shoulders turning slowly.
    l.rotation.set(.3,0,.18);r.rotation.set(.3,0,-.18);fl.rotation.set(.7,0,.35);fr.rotation.set(.7,0,-.35)
    b.rotation.y=.42*Math.sin(t*.33+s)
  }
}
const seated=j=>{for(let i=0;i<2;i++){j.legs[i].rotation.set(1.5,0,(i?1:-1)*.08);j.shins[i].rotation.set(-1.5,0,0)}}
// Who stands: the breath and blink of the figure, then the hands at work, the shoulders turned to a player close by.
function work(m,t,me){
  const o=m.o
  o.userData.animate(t,false)
  idle(o,m.idle,t,m.s,m.tired)
  const j=o.userData.joints
  if(m.sigh>0){
    // A sigh: the shoulders up and back, the hands open, then a slump.
    const k=Math.sin(Math.min(1,m.sigh)*Math.PI)
    j.body.rotation.x=.1*k-.06;j.arms[0].rotation.set(.35,0,-.35*k);j.arms[1].rotation.set(.35,0,.35*k);j.forearms[0].rotation.set(.9,0,0);j.forearms[1].rotation.set(.9,0,0)
  }
  if(m.sit)seated(j)
  const d=Math.hypot(me.x-o.position.x,me.z-o.position.z)
  if(m.stare){stare(m,t,me);return}
  if(m.points&&t<m.points.until){point(m,j);return}
  face(j,d<3.4?Math.max(-.7,Math.min(.7,wrap(facing(o.position,me)-o.rotation.y))):null)
}
// The right arm held out towards a colleague, the head after it.
function point(m,j){
  const o=m.o,yaw=Math.max(-1,Math.min(1,wrap(facing(o.position,m.points)-o.rotation.y)))
  j.body.rotation.set(0,yaw*.6,0);if(j.head)setHead(j.head,yaw*.4,0)
  j.arms[1].rotation.set(1.45,0,.1);j.forearms[1].rotation.set(.08,0,0)
}
// B1109: towards the customer mostly with the head, the shoulders a little (null: nobody there, the pose keeps the shoulders).
function face(j,yaw){
  if(j.head)setHead(j.head,(yaw||0)*.65,0)
  if(yaw!=null)j.body.rotation.y=yaw*(j.head?.35:1)
}
// B1788: the blank stare: square on to the player, hands still, no blink; then the sigh, the phone or the shrug.
function stare(m,t,me){
  const o=m.o,j=o.userData.joints,s=m.stare,k=Math.max(0,Math.min(1,1-(s.until-t)/deadpan.stare))
  o.userData.eyes.lids.visible=false;if(j.head)setHead(j.head,0,0)
  j.body.rotation.set(0,Math.max(-1,Math.min(1,wrap(facing(o.position,me)-o.rotation.y))),0)
  for(let i=0;i<2;i++){j.arms[i].rotation.set(.08,0,(i?1:-1)*.1);j.forearms[i].rotation.set(.2,0,0)}
  const late=Math.max(0,(k-.55)/.45),u=Math.sin(late*Math.PI)
  if(s.r.kind==='sigh'){j.body.rotation.x=.1*u-.06*late}
  else if(s.r.kind==='shrug'){for(let i=0;i<2;i++){j.arms[i].rotation.set(.3*u,0,(i?1:-1)*(.1+.45*u));j.forearms[i].rotation.set(1.1*u,0,(i?-1:1)*.4*u)}}
  else if(s.r.kind==='phone'){j.arms[1].rotation.set(.75,0,.12);j.forearms[1].rotation.set(1.05,0,0);if(k>.5)j.body.rotation.y*=.3}
  if(m.phone)m.phone.visible=s.r.kind==='phone'
}
function browse(c,t){
  const o=c.o,j=o.userData.joints
  o.userData.animate(t,false)
  if(c.seat){
    // Seated as the guests of the eateries are: thighs forward, shins down, a sip or a bite now and then.
    seated(j)
    const b=bite(c.seed,t)
    j.arms[0].rotation.set(.38,0,-.1);j.forearms[0].rotation.set(.85,0,0)
    j.arms[1].rotation.set(.38+.72*b,0,.1-.12*b);j.forearms[1].rotation.set(.85+1.15*b,0,0)
    j.body.rotation.set(-.04,0,0)
    return
  }
  // Standing at a shelf or in the queue: reaching to the shelf now and then, the weight shifting.
  const cycle=7+c.seed%5,u=(t+c.seed%13)%cycle,reach=u<1.6?Math.sin(u/1.6*Math.PI):0
  if(c.basket){j.arms[0].rotation.set(.25,0,-.12);j.forearms[0].rotation.set(1.2,0,0)}
  if(c.shelf){j.arms[1].rotation.set(.3+1.05*reach,0,.08);j.forearms[1].rotation.set(.3+.3*reach,0,0)}
  j.body.rotation.y=.08*Math.sin(t*.4+c.seed)
}
function ask(c,t){
  // A tourist asks with a raised hand.
  const j=c.o.userData.joints
  j.arms[1].rotation.set(1.05+.12*Math.sin(t*5),0,.2);j.forearms[1].rotation.set(.9,0,0)
}

// ---- Talk.
// clerk: the one of the room's clerks who is asked (question.js, B1967): the bubble, the voice, the turn to the player are theirs.
function talk(clerk,title,hello,topics,bye='Aitäh, head aega!'){
  releaseMouse()
  const at=game.game
  const open=(text,left)=>ui.choose(title,text,[
    ...left.map(o=>[o.q,()=>{if(game.game!==at)return;if(o.toward&&clerk?.toward)clerk.points={...clerk.toward,until:net.now()/1000+4};open(o.a,left.filter(q=>q!==o))}]),
    ...clerk?.offers||[],[bye,()=>{}]],{who:clerk?.o})
  open(hello,topics)
}
export const clerk=()=>shown()?.staff.o||null
const pick=(list,t)=>list[Math.floor(t/60)%list.length]

// ---- A room's people; a minigame room gets this as w.hire and calls it in its enter, then the result's tick and exit
// (plugins/maakler, plugins/boutique). who: {id, role, staff {x,z,a}, look, profile, talk?, desk?, top (counter height), spots,
// seated (cup or bun), shelf (reach for the shelves), basket, towel, finns (Šnelli)}.
function hire(w,who){
  const g=group(w.root),role=roles[who.role],t0=net.now()/1000,seed=idOf(who.id),spots=who.spots||[]
  if(who.desk){const d=who.desk;w.wall(d.x,d.z,d.w,d.d,d.h,0x6b4a2c);box(g,0xc89a5a,d.x,d.h+.03,d.z,d.w+.1,.06,d.d+.1)}
  if(role.idle==='type'&&who.top)screen(g,who.staff,who.top)
  const fi=who.finns,name=fi?snelli.title:role.title
  const staff={o:actor(g,who.look,who.profile,who.staff,who.staff.sit??0),idle:role.idle,s:seed%7,tired:!!fi,sit:who.staff.sit!=null,sigh:0,bubble:null,key:0,offers:who.offers,toward:who.toward,points:null}
  // B1788: one in five has the stare; a phone in the hand, shown only while they look at it.
  const flat=!fi&&zoomer(who.id),lines=flat?deadpan.lines:role.lines
  let greeted=0
  if(flat){const h=group(staff.o.userData.joints.forearms[1],0,-.42,-.05);box(h,0x15171c,0,0,0,.07,.13,.012);box(h,0x6fa8dc,0,0,-.007,.06,.11,.002);h.visible=false;staff.phone=h}
  if(fi){
    // Maie's fourth coffee of the day stands by her keyboard.
    const {x,z}=who.staff;cyl(g,0xc8312a,x+.55,who.top+.06,z+.6,.12,.13,.12);cyl(g,0x3a2414,x+.55,who.top+.125,z+.6,.1,.01,.1)
  }
  const list=fi?Array.from({length:tourists(t0)},(_,k)=>({spot:k,seed:hash(idOf('snelli-finn'),Math.floor(t0/600)*7+k)%99991})):
    customers(who.id,t0,G.minutes??720,spots)
  const people=[]
  const add=q=>{
    const spot=(fi?lobby:spots)[q.spot],profile=wardrobe(q.seed),look=q.seed%4
    if(who.towel)Object.assign(profile,{kit:TOWEL,bag:0})
    const at=fi?{...spot,a:facing(spot,who.staff)}:spot
    const c={o:actor(g,look,profile,at,spot.sit??0),seed:q.seed,seat:spot.sit!=null,shelf:!!who.shelf,basket:!!who.basket&&spot.sit==null,bubble:null,key:0}
    if(c.seat&&who.seated)hold(c.o,q.seed%3!==0)
    if(c.basket)basket(c.o)
    if(fi)suitcase(g,at)
    people.push(c)
  }
  // B1731: a room in its house takes them one at a time (interiors.js), any other at once.
  for(const q of list)if(w.later)w.later.push(()=>add(q));else add(q)
  const room={id:w.p.room,role:who.role,name,people,staff,said:''},now={who:-1,line:-1,phase:''}
  const label='Räägi · '+(fi?snelli.name+' (administraator)':role.title.toLowerCase())
  const speak=()=>{
    if(fi)return talk(staff,snelli.title,pick(snelli.hello,net.now()/1000),snelli.topics,snelli.bye)
    if(!flat)return talk(staff,role.title,role.hello,role.topics)
    // B1788: first the stare, then the flat answer opens the talk (tick).
    if(!staff.stare)staff.stare={until:net.now()/1000+deadpan.stare,r:reaction(seed,greeted++)}
  }
  room.speak=speak;room.flat=flat
  serving.push(room)
  // One bubble at a time over each speaker; a new one only when the line (its key, 0 for none) changes.
  const say=(m,key,text,y=2.28)=>{
    if(m.key===key)return
    m.key=key
    if(m.bubble){dispose(m.bubble);m.bubble=null}
    if(text){const p=m.o.position;m.bubble=sign(g,text,p.x,y+(m.o.position.y||0),p.z,Math.min(5.2,.12*text.length+.7),.34,'#ffffff','#172537',true)}
    room.said=text
  }
  return {
    o:staff.o, // B2072: who else talks with this clerk (plugins/maakler)
    tick(){
      const t=net.now()/1000,me=w.p,near=Math.hypot(me.x-staff.o.position.x,me.z-staff.o.position.z)<9
      staff.sigh=0
      for(let i=0;i<people.length;i++)browse(people[i],t)
      const span=1+Math.floor(t/every)
      if(fi){
        const q=exchange(t,people.length,now),c=people[q.who],rk=1+Math.floor(t/round)
        if(q.phase==='ask'&&c){ask(c,t);say(c,rk,snelli.tourists[q.line][0]);say(staff,0,'')}
        else if(q.phase==='answer'&&c){say(c,0,'');staff.sigh=(t%round-4.8)/1.6;say(staff,-rk,snelli.tourists[q.line][1])}
        else{
          for(let i=0;i<people.length;i++)say(people[i],0,'')
          const k=near&&q.who<0?chatter(seed,t,snelli.lines):-1
          say(staff,k<0?0:span,k<0?'':snelli.lines[k])
        }
      }else if(staff.stare){
        say(staff,-1,'…')
        if(t>=staff.stare.until){const r=staff.stare.r;staff.stare=null;if(staff.phone)staff.phone.visible=false;say(staff,0,'');talk(staff,role.title,r.text,role.topics)}
      }else{
        const k=near?chatter(seed,t,lines):-1
        say(staff,k<0?0:span,k<0?'':lines[k])
      }
      work(staff,t,me)
      // E at the counter, where the room's own menu does not already offer the talk.
      const b=who.talk
      if(b&&me.x>b.x0&&me.x<b.x1&&me.z>b.z0&&me.z<b.z1)w.prompt('E',label,speak)
      return ''
    },
    exit(){const i=serving.indexOf(room);if(i>=0)serving.splice(i,1)}
  }
}

// The shops' rooms: the clerk behind the plain counter or the hand-made one of a house, talk from the menu.
shopExtras.push((w,s)=>{
  const c=clerkOf(s.id),spots=shopSpots[s.id]||[]
  return hire(w,{id:'shop-'+s.id,role:shopRoles[s.id]||'clerk',staff:c,look:c.look,profile:c.profile,top:1.1,spots,
    shelf:s.id!=='saun',basket:['kribu','kolde','rita'].includes(s.id),towel:!!s.sauna,seated:!s.sauna})
})
chats.push(s=>{
  const r=roles[shopRoles[s.id]||'clerk']
  // B1788: the clerk with the stare gives it from the menu too.
  return ['💬 Räägi · '+r.title.toLowerCase(),()=>{const c=shown();return c?.flat&&c.speak?c.speak():talk(c?.staff,s.name+' · '+r.title.toLowerCase(),r.hello,r.topics)}]
})
// The places from the map. An eatery's guests are the diners (diners.js); others get customers of their own.
placeExtras.push((w,place)=>{
  if(rooms[place.kind])return null // B1740: a hideout has nobody at a counter
  // B1442: a shop from the map has the floor plan of its kind and room size (shop-room-rules.js), the talk at the till.
  const plan=typeOf(place)?shopPlan(place.shop,w.dims||sizes[0]):plans[placePlan(place)],id='place-'+place.id,seed=idOf(id),fi=isSnelli(place)
  const profile=fi?{...wardrobe(1525),model:1,hair:6,hairColor:2,skin:0}:wardrobe(seed%9973)
  return hire(w,{id,role:placeRole(place),staff:plan.staff,look:fi?2:seed%4,profile,talk:place.kind===office?null:place.kind==='toitlustus'?{...plan.talk,z0:-2.4,z1:-1.4}:plan.talk,desk:plan.desk,
    top:plan.desk?plan.desk.h:placePlan(place)==='club'?1.2:1.1,spots:place.kind==='toitlustus'?[]:plan.spots,
    shelf:false,basket:place.kind==='pood',seated:true,finns:fi})
})
// The minigames reach it through the world object, so their modules stay loadable without a page (plugin-loader test).
onSetup(()=>{game.hire=hire})
testApi({staff:{get shown(){const c=shown();return c?{role:c.role,name:c.name,said:c.said,flat:!!c.flat,speak:c.speak,staring:!!c.staff.stare,
  staff:{x:c.staff.o.position.x,z:c.staff.o.position.z,said:c.staff.bubble?1:0},people:c.people.map(c=>({x:c.o.position.x,z:c.o.position.z,seat:c.seat,said:c.bubble?1:0}))}:null}}})
