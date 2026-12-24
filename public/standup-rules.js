// B1908 (Andres #22816): the morning standup in front of Toompuiestee 35. Every city day from 9.30 to 10.00 (56 real
// seconds) eight made-up workers stand in a ring with their coffee; they come out of the door a little before and walk
// back in at ten. Who stands where and says what at a moment follows from the shared clock and the players' own
// standups that the server has taken in (server/standup.mjs), so everybody near sees and hears the same. Pure, for
// standup.js, the server and the tests; the words are in standup-lines.js.
import {dayMs,cityEpoch} from './clock.js'
import {spot} from './venues.js'
import {headingOf} from './facing.js'
import {mornings,weather,closing,cut,people,own,thanks,mute} from './standup-lines.js'

// ---- The clock. The city day d and the seconds since its 9.30, real ones.
export const opens=9.5*60,closes=10*60
export const length=(closes-opens)/1440*dayMs/1000 // 56.25
export function moment(now,epoch=cityEpoch){
  const ms=Math.max(0,now-epoch)+dayMs/2,day=Math.floor(ms/dayMs) // the epoch is a noon
  return {day,t:(ms-day*dayMs)/1000-opens/1440*dayMs/1000}
}

// ---- The places, in the office frame (office-rules.js: u to the street, v along the front): on the paving south of the
// door, between the planter, the tree and the bicycle, so that the door (v 0), the pavement (u > 14.5) and the pair
// that talks by the street stay free. Eleven places on the ring; the three to the street are the players'.
export const ring={u:10.75,v:-4.1,r:1.9,n:11},door={u:6.8,v:0},step={u:8.6,v:-.5},from={u:16.4,v:3}
const guestSeats=[0,1,10],order=['T','K','P','L','V','A','J','H'] // round the ring from the door's side
const seat=k=>{const a=k/ring.n*2*Math.PI;return {u:ring.u+ring.r*Math.cos(a),v:ring.v+ring.r*Math.sin(a)}}
export const crew=order.map((who,i)=>({who,i,...people[who],seat:seat(i+2)}))
export const guestPlaces=guestSeats.map(seat),guestSpots=guestPlaces.map(q=>spot([q.u,q.v]))
// The place of a player who is at q ({x,z}): the nearest one that is free, so that nobody walks through another.
export const seatFor=(q,taken=[])=>guestSpots.map((g,i)=>({i,d:Math.hypot(g.x-q.x,g.z-q.z)})).filter(g=>!taken.includes(g.i)).sort((a,b)=>a.d-b.d)[0]?.i??0
export const centre=spot([ring.u,ring.v])
export const reach=ring.r+1.9 // of the middle: near enough to step in
export const most=guestSeats.length

// ---- What is said. A line lasts as long as its clip takes, about; a player's own words are only read.
export const slot=text=>text===mute?2:Math.max(1.6,.09*text.length+.78),pairSlot=3.4 // the shortest of the two in between, so that the ones about the weather fit
export const readSlot=text=>.05*text.length+1.1
export const early=.6,late=length-3 // the first line; Tiiu's last words
const fits=(id,part)=>typeof id==='string'&&Object.hasOwn(own,id)&&!!own[id][part]
export const validSay=s=>Array.isArray(s)&&s.length===3&&fits(s[0],'y')&&fits(s[1],'t')&&fits(s[2],'o')
export const wordsOf=s=>[own[s[0]].y,own[s[1]].t,own[s[2]].o]
export const turnLength=s=>wordsOf(s).reduce((n,x)=>n+readSlot(x),0)
// The day's lines: {who (a letter, or 'g0'… for the guest of that number), text, at, long, unit, kind}. guests: [{k,at,say}]
// in the order they came: k the units said or begun before theirs. A unit is one line, or the two in between.
export function plan(day,guests=[]){
  const n=((day%mornings.length)+mornings.length)%mornings.length,{lines,between}=mornings[n],out=[]
  let cur=early,units=0,g=0,over=false
  const put=(who,text,long,more)=>{out.push({who,text,at:cur,long,unit:units,...more});cur+=long}
  const visit=()=>{
    for(;g<guests.length&&guests[g].k<=units;g++){
      const q=guests[g];cur=Math.max(cur,q.at)
      for(const x of wordsOf(q.say))put('g'+g,x,readSlot(x),{guest:g})
      const back=own[q.say[0]].react,end=thanks[(day+g)%thanks.length]
      put(...back,slot(back[1]),{guest:g,to:g});put(...end,slot(end[1]),{guest:g,to:g})
    }
  }
  for(let i=0;i<lines.length;){
    visit()
    const two=between?.i===i?2:1,longs=lines.slice(i,i+two).map(l=>two>1?Math.max(pairSlot,slot(l[1])):slot(l[1]))
    if(guests.length&&cur+longs.reduce((a,b)=>a+b)>late){over=true;break}
    for(let k=0;k<two;k++)put(...lines[i+k],longs[k],two>1?{kind:between.kind,pair:k}:null)
    i+=two;units++
  }
  const said=units
  units=Infinity;visit();cur=Math.max(cur,late)
  const list=over?cut:closing,last=list[day%list.length],closeAt=cur
  put(...last,Math.max(slot(last[1]),length-cur),{last:true})
  return {day,n,lines:out,units:said,closeAt,end:cur}
}
// The line in between as the sky has it: the scripted one when dry, else one about the rain or the snow, as long.
export function told(l,day,sky){
  const list=l.kind&&sky&&weather[sky]
  if(!list)return l
  const [who,text]=list[day%list.length][l.pair]
  return {...l,who,text,kind:sky}
}
export const skyOf=m=>m.snowfall>.12?'snow':m.rain>.12?'rain':null
export const lineAt=(p,t)=>p.lines.findLast(l=>t>=l.at&&t<l.at+l.long)||null
// Where a standup that comes in at t goes: {k, at}, or why not.
export function place(day,guests,t){
  if(!(t>=-setting)||t>=length)return {error:'Koosolek on läbi. Homme jälle!'}
  if(guests.length>=most)return {error:'Täna on kõik kohad ringis võetud'}
  const p=plan(day,guests)
  if(t>=p.closeAt)return {error:'Koosolek on läbi. Homme jälle!'}
  const begun=new Set(p.lines.filter(l=>l.guest===undefined&&!l.last&&l.at<=t).map(l=>l.unit)).size
  const k=begun>=p.units?Infinity:Math.max(1,begun),mine={k:Number.isFinite(k)?k:99,at:Math.max(0,t)}
  const last=plan(day,[...guests,{...mine,say:['walk','walk','walk']}]).lines.find(l=>l.guest===guests.length)
  return last.at>length?{error:'Täna enam ei jõua. Homme jälle!'}:mine
}

// ---- Who is where. Out of the door one after another, those with the farthest places first; Hilja comes running over
// the street just before her own words; at the end back in, one after another.
const speed=1.35,runs=3.4,far=(a,b)=>Math.hypot(a.u-b.u,a.v-b.v)
export const setting=13.5 // seconds before 9.30 the first is at the door
const way=c=>far(door,step)+far(step,c.seat)
const lateOnes=new Map()
// When Hilja starts to run: from the morning as written, so that a player's turn never moves her back.
export function lateAt(day){
  const n=day%mornings.length
  if(!lateOnes.has(n))lateOnes.set(n,plan(n).lines.find(l=>l.who==='H').at-far(from,crew.at(-1).seat)/runs-.4)
  return lateOnes.get(n)
}
const along=(a,b,m)=>{const d=far(a,b)||1,f=Math.min(1,m/d);return {u:a.u+(b.u-a.u)*f,v:a.v+(b.v-a.v)*f}}
const yaw=(a,b)=>{const p=spot([a.u,a.v]),q=spot([b.u,b.v]);return headingOf(q.x-p.x,q.z-p.z)}
const sorted=crew.filter(c=>c.who!=='H').sort((a,b)=>way(b)-way(a)).map(c=>c.i)
export const leaveAt=(c,end)=>end+.4+(c.who==='H'?sorted.length:sorted.length-1-sorted.indexOf(c.i))*.75
export const over=p=>p.end+.4+sorted.length*.75+8
export function stand(c,t,p){
  const gone=leaveAt(c,p.end)
  const at=(q,a,more)=>{const {x,z}=spot([q.u,q.v]);return {x,z,a,...more}}
  if(t>=gone){
    const m=(t-gone)*speed,first=far(c.seat,step)
    if(m>=way(c))return null
    return m<first?at(along(c.seat,step,m),yaw(c.seat,step),{walks:true}):at(along(step,door,m-first),yaw(step,door),{walks:true})
  }
  if(c.who==='H'){
    const m=(t-lateAt(p.day))*runs
    if(m<0)return null
    if(m<far(from,c.seat))return at(along(from,c.seat,m),yaw(from,c.seat),{walks:true,runs:true})
  }else{
    const m=(t+setting-sorted.indexOf(c.i)*1.05)*speed,first=far(door,step)
    if(m<0)return null
    if(m<first)return at(along(door,step,m),yaw(door,step),{walks:true})
    if(m<way(c))return at(along(step,c.seat,m-first),yaw(step,c.seat),{walks:true})
  }
  return at(c.seat,yaw(c.seat,ring),{walks:false})
}
// What a listener does with the time: sips, moves from foot to foot, and looks at the watch once somebody has talked
// for `patience` seconds. {sip, watch, sway}: 0..1.
export const patience=6.2
const wave=(t,every,at,long)=>{const u=((t-at)%every+every)%every;return u<long?Math.sin(u/long*Math.PI):0}
export function idle(i,t,talking=0){
  const bored=talking>patience,every=bored?5.5:13
  return {sip:wave(t,every,i*1.83,1.9),watch:bored?wave(t,5.5,i*1.31+2.6,1.8):0,sway:(bored?1:.45)*Math.sin(t*(bored?2.1:.8)+i*1.9)}
}
// How long the one who speaks at t has had the word: seconds.
export function talkingFor(p,t){
  let i=p.lines.findLastIndex(l=>t>=l.at&&t<l.at+l.long)
  if(i<0)return 0
  const who=p.lines[i].who
  while(i>0&&p.lines[i-1].who===who)i--
  return t-p.lines[i].at
}
export const oneLeg=7 // the morning (its number) when all stand on one leg

// ---- The dog that comes by: from the south along the front, into the ring, sits, and off to the north.
export const dogWay=[{u:10.4,v:-15},{u:10.6,v:-6.6},{u:10.7,v:-4},{u:12.6,v:-1.4},{u:12.2,v:9}]
export function dogAt(p,t){
  const l=p.lines.find(l=>l.kind==='dog')
  if(!l)return null
  const pace=3.1,come=far(dogWay[0],dogWay[1])+far(dogWay[1],dogWay[2]),begin=l.at+.6-come/pace,sit=p.lines.find(q=>q.kind==='dog'&&q.pair===1)
  const go=sit.at+sit.long
  let m=t<go?Math.min(come,(t-begin)*pace):come+(t-go)*pace
  if(m<0)return null
  const sits=m===come
  for(let i=1;i<dogWay.length;i++){
    const d=far(dogWay[i-1],dogWay[i])
    if(m<=d||sits&&i===2){const q=along(dogWay[i-1],dogWay[i],m),{x,z}=spot([q.u,q.v]);return {x,z,a:yaw(dogWay[i-1],dogWay[i]),sits,m:t<go?Math.min(come,(t-begin)*pace):come+(t-go)*pace}}
    m-=d
  }
  return null
}

// ---- A player's choices: from what they did lately (standup-own.js: the kinds, the latest first), then something that
// fits anybody, another each day. Three for each part.
export const always=['walk','nod','mail']
export function choices(done,day){
  const known=[...new Set(done)].filter(k=>Object.hasOwn(own,k)&&!always.includes(k)),turn=k=>always[(day+k)%always.length]
  const part=(key,shift)=>{
    const list=known.length>2?[known[shift%known.length],known[(shift+1)%known.length]]:known.slice(0,2)
    for(let i=0;list.length<3;i++)list.push(turn(shift+i))
    return list.map(id=>({id,text:own[id][key]}))
  }
  return [part('y',0),part('t',1),part('o',2)]
}
export const questions=['Mida sa eile tegid?','Mida sa täna teed?','Mis sind takistab?']

// ---- The job: a word with the boss.
export const pay=5
export const remarks=['Ülemus: „Hommikul oli ringis üks tühi koht. See oli sinu kujuga.“','Ülemus: „Eile ootasime sind püstijala-koosolekule. Seisime ikka.“',
  'Ülemus: „Kell pool kümme, maja ees. Kohv on tasuta.“']
