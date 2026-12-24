// B1197 (rob M132): the city lives by the clock. One shared table of the parts of the day, and from it who is out on
// a street (commuters with bags in the morning rush, shoppers and parents with prams by day, school kids near the
// schools on weekday afternoons, joggers and dog walkers in the parks in the evening, revellers by the bars of the
// Old Town and Telliskivi late at night, street sweepers and delivery vans at dawn), which places are open (shops,
// cafés, bars and clubs by their kind's opening hours), which are lively, where café chairs stand out or stacked and
// where taxis wait. Everything comes from the city clock (minutes), the ISO weekday (1 Monday … 7 Sunday) and fixed
// hashes, so every player sees the same. The existing systems keep their own curves (throng-rules.js how many walk,
// jams-rules.js the traffic, night-rules.js the lamps, street-events-rules.js the events…); what is new reads this.
// Pure, for daypart.js, shoppers-rules.js, interiors.js, prompts.js and the tests.
import {inOldTown} from './oldtown-rules.js'
import {places as meetPlaces} from './events-rules.js'

const clamp=v=>v<0?0:v>1?1:v
export const hourOf=minutes=>((minutes/60)%24+24)%24
// A curve over the day: [hour, value] points, linear between them.
const curve=points=>h=>{
  for(let i=1;i<points.length;i++)if(h<=points[i][0]){const [a,u]=points[i-1],[b,v]=points[i];return u+(v-u)*(h-a)/(b-a)}
  return points[0][1]
}
export const weekendDay=day=>day===6||day===7
// A night belongs to the evening before it (as in piro-rules.js): 01:00 on Saturday is Friday night.
export const eveOf=(minutes,day)=>hourOf(minutes)<5?((day+5)%7)+1:day
// How much the bars fill on the night after each weekday's evening: Thursday some, Friday and Saturday full.
export const nights={1:.4,2:.4,3:.45,4:.7,5:1,6:1,7:.35}

const weekday={
  walkers:curve([[0,.18],[2,.07],[4.5,.06],[6,.25],[7,.6],[8,.95],[9.5,.7],[12,.85],[15,.85],[17.5,1],[19,.8],[21,.55],[23,.3],[24,.18]]),
  traffic:curve([[0,.15],[2,.06],[4.5,.07],[6,.35],[7.5,.9],[8.5,1],[10,.65],[15,.7],[17,1],[18.5,.75],[21,.4],[23,.22],[24,.15]]),
  shops:curve([[0,0],[6.5,0],[7,.15],[8,.35],[9,.5],[10,.95],[18.5,.95],[19,.6],[21,.45],[22,.12],[23,.05],[24,0]]),
  kids:curve([[0,0],[7.2,0],[7.7,.55],[8.3,.55],[8.7,0],[13.5,0],[14,.85],[16.5,.85],[17,.3],[18,0],[24,0]]),
  deliveries:curve([[0,0],[4.5,0],[5,.7],[5.5,1],[6.8,1],[7.5,.35],[9.5,.1],[10.5,0],[24,0]]),
  commute:curve([[0,0],[5,.05],[6,.35],[7,.85],[8,1],[9.5,.3],[12,.15],[15.5,.3],[17,1],[18.5,.4],[20,.1],[24,0]]),
  parks:curve([[0,0],[5.5,0],[6.5,.45],[8,.3],[9.5,.1],[16,.15],[18,.6],[19.5,1],[21.5,.6],[23,.1],[24,0]])
}
const weekend={
  walkers:curve([[0,.2],[3,.1],[5,.04],[8,.2],[10,.6],[12,.9],[16,1],[19,.85],[22,.55],[24,.2]]),
  traffic:curve([[0,.25],[3,.1],[6,.08],[9,.35],[12,.7],[17,.7],[20,.5],[23,.3],[24,.25]]),
  shops:curve([[0,0],[8,0],[9,.3],[10,.9],[17,.85],[18,.55],[21,.4],[22,.1],[24,0]]),
  kids:curve([[0,0],[10,0],[11,.25],[18,.25],[19,0],[24,0]]),
  deliveries:curve([[0,0],[5.5,0],[6.5,.5],[8,.5],[9,.1],[10,0],[24,0]]),
  commute:h=>.2*weekday.commute(h),
  parks:curve([[0,0],[7,0],[8,.4],[10,.6],[13,.5],[17,.7],[19.5,.9],[21.5,.5],[23,.1],[24,0]])
}
// The bars' night: on a big night (Friday, Saturday) it runs on till four.
const nightlife={
  usual:curve([[0,.8],[2,.45],[4,.1],[5,0],[17,0],[19,.15],[21,.45],[23,.8],[24,.8]]),
  big:curve([[0,1],[2,.9],[3.5,.55],[4.5,.15],[5.5,0],[17,0],[19,.25],[21,.6],[22.5,.95],[24,1]])
}
export const names=['night','dawn','morning-rush','day','evening-rush','evening','late']
// The name of the part of the day. Weekdays: late 23–02 (till 04 after a big evening), night till 05, dawn till
// 07, the morning rush till 9:30, day till 16, the evening rush till 18:30, evening till 23. At the weekend there
// is no rush: night till 06, dawn till 09, day till 18.
export function nameOf(minutes,day){
  const h=hourOf(minutes),eve=eveOf(minutes,day),big=nights[eve]>=1,free=weekendDay(day)
  if(h>=23||h<(big?4:2))return 'late'
  if(h<(free?6:5))return 'night'
  if(free)return h<9?'dawn':h<18?'day':'evening'
  return h<7?'dawn':h<9.5?'morning-rush':h<16?'day':h<18.5?'evening-rush':'evening'
}
// The part of the day: its name and how much of each kind of life there is now, each 0..1.
export function daypart(minutes,day=3,into={}){
  const h=hourOf(minutes),k=weekendDay(day)?weekend:weekday,eve=eveOf(minutes,day)
  const night=clamp((nights[eve]>=1?nightlife.big:nightlife.usual)(h)*nights[eve])
  into.name=nameOf(minutes,day)
  into.walkers=clamp(k.walkers(h)+.15*night)
  into.traffic=clamp(k.traffic(h)+.1*night)
  into.shops=clamp(k.shops(h)*(day===7?.75:1))
  into.nightlife=night
  into.kids=clamp(k.kids(h))
  into.deliveries=clamp(k.deliveries(h)*(day===7?.2:1))
  into.commute=clamp(k.commute(h))
  into.parks=clamp(k.parks(h))
  return into
}

// ---- Opening hours. [open, close] in hours of the day, close past 24 for after midnight, null closed all day;
// per kind of day: wk Monday to Thursday, fri (as wk unless given), sat, sun. The shops from the map (kind 'pood', shop: its kind,
// tools/pack-shops.mjs), the eateries by their type (places.json: kohvik, restoran, baar ja pubi, ööklubi…) and the
// other places by kind. Typical Tallinn hours; alcohol sells 10–22 by law.
const H=(wk,sat=wk,sun=sat,fri=wk)=>({wk,sat,sun,fri})
export const hoursByShop={
  kiosk:H([7,23],[8,23]),toit:H([8,22]),pagar:H([7,19],[8,18],[8,17]),alko:H([10,22]),lilled:H([9,20],[10,18]),
  raud:H([8,20],[9,19],[10,18]),ilu:H([9,20],[10,17],null),apteek:H([9,20],[10,18],[10,16]),keskus:H([10,21]),
  loom:H([10,19],[10,17],[11,16]),sport:H([10,20],[10,19],[11,17])
}
const shopDefault=H([10,19],[10,17],[11,16]) // clothes, shoes, books, furniture, electronics, second-hand
export const hoursByType={
  kohvik:H([8,20],[9,19],[10,18]),restoran:H([12,23],[12,24],[12,22],[12,24]),elamustoitlustus:H([12,23],[12,24],[12,22],[12,24]),
  'baar ja pubi':H([14,26],[13,28],[13,24],[14,28]),tänavatoit:H([10,22],[11,24],[11,21],[10,24]),'taluturg ja väiketootja':H([9,18],[9,17],[9,15]),
}
// The clubs open Wednesday to Saturday nights.
const club={wed:[23,28],thu:[23,28],fri:[23,29]}
export const hoursByKind={
  toitlustus:H([11,22]),majutus:H([0,24]),muuseum:H([10,18]),kultuurikeskus:H([9,21],[10,18],null),
  raamatukogu:H([10,19],[10,17],null),kino:H([11,24]),teater:H([11,23]),kontserdimaja:H([10,23]),pank:H([9,17],null,null),
  post:H([9,18],[10,15],null),kool:H([7.5,17],null,null),kirik:H([10,17]),tootukassa:H([0,24]),peidik:H([0,24]), // B1698: always, so that nobody misses a visit for the hour
  apteek:H([9,20],[10,18],[10,16])
}
const dayKind=day=>day===6?'sat':day===7?'sun':day===5?'fri':'wk'
const always=place=>/24\s?(h|\/7)|24-7|ööpäevaringne/i.test(place?.name||'')
// [open, close] of a place on a weekday, or null when it stays shut that day.
export function hoursOn(place,day){
  if(always(place))return [0,24]
  const club_=place?.kind==='ooklubi'||place?.type==='ööklubi'
  if(club_){if(day===3)return club.wed;if(day===4)return club.thu;if(day===5)return club.fri;if(day===6)return [23,29];return null}
  const table=place?.kind==='pood'?hoursByShop[place.shop]??shopDefault:hoursByType[place?.type]??hoursByKind[place?.kind]??shopDefault
  return table[dayKind(day)]
}
// Whether the place is open at minutes on a weekday: today's hours, or yesterday's that run on past midnight.
export function isOpen(place,minutes,day=3){
  const h=hourOf(minutes),today=hoursOn(place,day),before=hoursOn(place,((day+5)%7)+1)
  if(today&&h>=today[0]&&h<Math.min(24,today[1]))return true
  return !!(before&&before[1]>24&&h<before[1]-24)
}
const pair=n=>String(Math.floor(n%24)).padStart(2,'0')+(n%1?':'+String(Math.round(n%1*60)).padStart(2,'0'):'')
// The hours as a sign shows them, "10–19", or "suletud".
export const hoursText=(place,day)=>{const q=hoursOn(place,day);return q?(q[1]-q[0]>=24?'ööpäev läbi':pair(q[0])+'–'+pair(q[1])):'täna suletud'}

// ---- Which places are lively when.
export const isBar=place=>place?.type==='baar ja pubi'
export const isClub=place=>place?.kind==='ooklubi'||place?.type==='ööklubi'
export const isCafe=place=>place?.type==='kohvik'
const terrace=new Set(['kohvik','restoran','elamustoitlustus','baar ja pubi','tänavatoit'])
export const hasTerrace=place=>terrace.has(place?.type)
const meals=curve([[0,0],[7.5,0],[8.5,.35],[10,.25],[11.5,.5],[12.5,1],[14,.6],[17,.5],[19,1],[21,.7],[23,.3],[24,0]])
// How lively a place is now, 0..1: the bars and clubs by the night, the eateries by the meals, the cafés by day,
// the shops by the shopping hours; 0 when shut.
export function lively(place,minutes,day=3){
  if(!isOpen(place,minutes,day))return 0
  const d=daypart(minutes,day),h=hourOf(minutes)
  if(isClub(place))return Math.max(.3,d.nightlife)
  if(isBar(place))return clamp(Math.max(d.nightlife,h>=17&&h<20?.35:.15))
  if(isCafe(place))return clamp(.25+.6*meals(h))
  if(place?.kind==='toitlustus')return clamp(.15+.85*meals(h))
  return clamp(d.shops)
}
// Music heard at the door, 0..1: a club whenever it is open, a bar from the evening.
export function music(place,minutes,day=3){
  if(!isOpen(place,minutes,day))return 0
  if(isClub(place))return 1
  const h=hourOf(minutes)
  return isBar(place)&&(h>=19||h<5)?clamp(.4+.6*daypart(minutes,day).nightlife):0
}
// Café and terrace chairs: 'out' while the place is open by day (8–22), else 'stacked'; null for places without.
export function chairs(place,minutes,day=3){
  if(!hasTerrace(place))return null
  const h=hourOf(minutes)
  return isOpen(place,minutes,day)&&h>=8&&h<22?'out':'stacked'
}

// ---- Where. The parks (the Sündmused app's, B897), Telliskivi and the Old Town. Game metres.
const parkIds=new Set(['toompark','kadriorg','lauluvaljak','pirita','stroomi'])
export const parks=meetPlaces.filter(q=>parkIds.has(q.id)).map(q=>({x:q.x,z:q.z,r:q.id==='kadriorg'?520:q.id==='toompark'?260:320}))
export const telliskivi=meetPlaces.find(q=>q.id==='telliskivi')
// The night quarters: the Old Town and Telliskivi, where groups stand outside the bars and taxis wait.
export const quarter=(x,z)=>inOldTown(x,z)||!!telliskivi&&Math.hypot(x-telliskivi.x,z-telliskivi.z)<380
export const reach={shops:80,stop:60,school:260,bars:120,trees:40}
// What is round a walker's stretch, from the lists near it (each may be left out): places [{x,z,kind,type}], stops
// [[x,z]], schools [{x,z}] or [[kind,x,z]] details, trees: the number of trees within 40 m.
export function contextAt(x,z,{places=[],stops=[],schools=[],trees=0}={}){
  const near=(u,v,r)=>Math.abs(u-x)<r&&Math.abs(v-z)<r&&Math.hypot(u-x,v-z)<r
  const ctx={stop:false,shops:false,school:false,park:false,bars:false,quarter:quarter(x,z)}
  for(const q of places){
    if(!ctx.shops&&(q.kind==='pood'||q.kind==='apteek'||q.kind==='toitlustus')&&near(q.x,q.z,reach.shops))ctx.shops=true
    if(!ctx.bars&&(isBar(q)||isClub(q))&&near(q.x,q.z,reach.bars))ctx.bars=true
  }
  for(const s of stops)if(near(s[0],s[1],reach.stop)){ctx.stop=true;break}
  for(const s of schools){const u=s.x??s[1],v=s.z??s[2];if(near(u,v,reach.school)){ctx.school=true;break}}
  ctx.park=trees>=8||parks.some(q=>near(q.x,q.z,q.r))
  return ctx
}

// ---- Who. The roles of the street walkers, each with its props (daypart.js): a bag, shopping bags, a pram, a school
// backpack (and a child's height), a headband, a dog on a leash, a bottle, a vest and a broom; plain as before.
export const roles=['commuter','shopper','parent','kid','jogger','dogwalker','reveller','sweeper','plain']
// The share of each role among the walkers of a stretch with that context now. Normalised to 1.
export function roleMix(minutes,day=3,ctx={},into={}){
  const d=daypart(minutes,day,scratch),h=hourOf(minutes),free=weekendDay(day)
  into.commuter=d.commute*(ctx.stop?1.6:.9)
  into.shopper=d.shops*(ctx.shops?1.1:.35)
  into.parent=d.shops*(h>=9&&h<19?1:0)*(ctx.shops||ctx.park?.45:.15)*(free?1.4:1)
  into.kid=d.kids*(free?(ctx.park?.8:.15):ctx.school?2.4:0)
  into.jogger=d.parks*(ctx.park?.9:.2)
  into.dogwalker=d.parks*(ctx.park?.7:.35)+(h>=5.5&&h<8?.1:0)
  into.reveller=d.nightlife*(ctx.quarter?2.2:ctx.bars?.9:.04)
  into.sweeper=d.deliveries*(ctx.shops||ctx.quarter?.45:.2)
  into.plain=.35
  let sum=0
  for(const r of roles)sum+=into[r]
  for(const r of roles)into[r]/=sum
  return into
}
const scratch={},mix={}
// A number 0..1 from a string id and a number salt: the same on every client.
export function frac(id,salt=0){
  let h=0x811c9dc5^Math.imul(salt|0,0x9e3779b1)
  const s=String(id)
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}
  h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13
  return (h>>>0)/4294967296
}
// Roles are dealt per half hour of the city clock (some 56 real seconds), each walker with the same draw through a
// part of the day, so a walker keeps its role while the mix only drifts, and changes it at the same moment for all.
export const slotOf=minutes=>Math.floor(((minutes%1440)+1440)%1440/30)
const partIndex=(minutes,day)=>names.indexOf(nameOf(minutes,day))+7*(weekendDay(day)?1:0)
export function roleFor(id,minutes,day=3,ctx={}){
  const m=slotOf(minutes)*30+15,r=frac(id,partIndex(m,day)*131+day*7)
  roleMix(m,day,ctx,mix)
  let acc=0
  for(const role of roles){acc+=mix[role];if(r<acc)return role}
  return 'plain'
}

// ---- At the doors. Each door decides from a hash of where it is and the slot, so all see the same.
export const doorHash=(x,z)=>{let h=Math.imul(Math.round(x*2)|0,0x2f6b2d4b)^Math.imul(Math.round(z*2)|0,0x5bd1e995);h=Math.imul(h^h>>>15,0x85ebca6b);return (h^h>>>13)>>>0}
const unit=n=>(n>>>0)/4294967296
// A group outside a bar or club of the night quarters: how many stand there (0, or 3–5).
export function nightGroup(door,minutes,day=3){
  if(!quarter(door.x,door.z))return 0
  const place=door.places?.find(q=>isBar(q)||isClub(q))
  if(!place)return 0
  const l=lively(place,minutes,day),h=hourOf(minutes)
  if(l<.4||!(h>=21||h<5))return 0
  const k=doorHash(door.x,door.z)
  return unit(Math.imul(k^slotOf(minutes),0x9e3779b1))<.3+.5*l?3+k%3:0
}
// Taxis waiting by a bar or club of the night quarters, 22:00–04:00 while it is busy: 0, 1 or 2.
export function taxis(door,minutes,day=3){
  const h=hourOf(minutes)
  if(!(h>=22||h<4)||!quarter(door.x,door.z))return 0
  const place=door.places?.find(q=>isBar(q)||isClub(q))
  if(!place||lively(place,minutes,day)<.5)return 0
  const k=doorHash(door.x,door.z)
  return unit(Math.imul(k,0x2545f491))<.55?1+(k>>>5)%2:0
}
const supplied=new Set(['toit','pagar','kiosk','alko','lilled','apteek'])
// A delivery van unloading at a shop or eatery in the early morning: per half hour, more of them at the peak.
export function delivery(door,minutes,day=3){
  const place=door.places?.find(q=>q.kind==='pood'&&supplied.has(q.shop)||q.kind==='apteek'||q.type==='kohvik'||q.type==='restoran')
  if(!place)return false
  const d=daypart(minutes,day,scratch).deliveries
  return d>.3&&unit(Math.imul(doorHash(door.x,door.z)^slotOf(minutes)*0x632be5ab,0x9e3779b1))<.35*d
}
