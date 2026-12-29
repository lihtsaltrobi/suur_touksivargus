// B1475: how many people are out on a street, by the place, the hour, the weekday, the season and the weather.
// The centre (Kesklinn), the Old Town, the shopping centres, the markets, the squares, the stations and the stops are
// busier, a street with cafés, restaurants and museums a little; at night the city empties except the Old Town, whose
// bars keep it full till late; the weekday rush adds a little, most at the stops and stations; rain and snow keep some
// indoors. Elsewhere by day it stays as it was: one walker a stretch of street. Pure, for road-art.js (how many a
// stretch starts with), throng.js (which of them are out now, within the quality tier's cap), chats-rules.js,
// unseen.js and the tests.
import {inOldTown} from './oldtown-rules.js'
import {places as named} from './hitch-rules.js'
import {stops as stations} from './rail-stops.js'
import {project} from './projection.js'
import {SPECS,range,simpler,standInShare} from './lod-rules.js'

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// A curve over the day: [hour, value] points, linear between them, round the clock.
const curve=points=>minutes=>{
  const h=((minutes/60)%24+24)%24
  for(let i=1;i<points.length;i++)if(h<=points[i][0]){const p=points[i-1],q=points[i],a=p[0],u=p[1];return u+(q[1]-u)*(h-a)/(q[0]-a)}
  return points[0][1]
}
// How busy each kind of place is over the day, 1 its busy daytime. `day` is every street: empty in the small hours,
// full from late morning to the evening. The Old Town keeps its evening till past midnight (bars, restaurants), the
// shopping centres follow their opening hours (10–21), the markets the morning, the stops the commute and `evening`
// the cafés, restaurants and clubs.
export const hours={
  day:curve([[0,.3],[5,.22],[7,.6],[8,.9],[10,.85],[12,1],[15,.95],[17,1],[18.5,.95],[20,.75],[22,.5],[24,.3]]),
  old:curve([[0,.8],[2,.55],[4,.2],[7,.3],[10,.75],[13,1],[18,1],[21,1.05],[23,1],[24,.8]]),
  mall:curve([[0,.08],[8,.15],[9.5,.5],[10,.85],[12,1],[17,1.1],[19,1],[20.5,.75],[21.5,.25],[23,.1],[24,.08]]),
  market:curve([[0,.05],[7,.3],[8,.8],[10,1],[15,1],[18,.7],[20,.3],[22,.15],[24,.05]]),
  commute:curve([[0,.15],[5,.2],[6.5,.7],[8,1.2],[9.5,.7],[12,.8],[16,.9],[17.5,1.2],[19,.8],[22,.4],[24,.15]]),
  evening:curve([[0,.6],[3,.2],[6,.1],[11,.6],[13,.9],[17,.9],[20,1.1],[23,.9],[24,.6]])
}
// On a weekday the rush hours fill the streets a little more (about 8:00 and 17:30); at the weekend people sleep in,
// commute less and go to the shopping centres and markets more.
export const rush=curve([[0,0],[7,0],[8,.15],[9.5,0],[16,0],[17.5,.15],[19,0],[24,0]])
const weekend={day:h=>h<11?.75:1,commute:()=>.65,mall:()=>1.15,market:()=>1.1,old:()=>1.05,evening:()=>1.1}
export const weekendDay=day=>day===6||day===7

// ---- Where. The busy places of the map: the hitchhiker's real destinations (hitch-rules.js) that are shopping
// centres, squares and stations, the other big shopping centres and markets, and every railway station (rail-stops.js; not the halts, B2160).
// Game metres. extra: the walkers a stretch gains within r m of it, fading out over `fade` m more; hours: its curve.
export const kinds={
  mall:{extra:1,r:160,fade:140,hours:'mall'},
  market:{extra:.9,r:130,fade:110,hours:'market'},
  square:{extra:.9,r:110,fade:110,hours:'day'},
  station:{extra:.7,r:140,fade:110,hours:'commute'}
}
const roles={'Viru Keskus':'mall',Stockmann:'mall','Rotermanni kvartal':'mall','T1 Mall of Tallinn':'mall','Ülemiste keskus':'mall',
  Bussijaam:'station','Raekoja plats':'square','Vabaduse väljak':'square','Telliskivi Loomelinnak':'market'}
const more=[
  ['Solaris','mall',24.7517,59.4329],['Kaubamaja','mall',24.7558,59.4331],['Kristiine keskus','mall',24.7228,59.4271],
  ['Rocca al Mare','mall',24.6517,59.4256],['Lasnamäe Centrum','mall',24.8443,59.4399],['Järve keskus','mall',24.7378,59.3987],
  ['Mustamäe keskus','mall',24.6826,59.4048],['Sikupilli keskus','mall',24.8037,59.4300],['Balti jaama turg','market',24.7356,59.4396],
  ['Lõunakeskus','mall',26.6840,58.3560],['Tasku','mall',26.7273,58.3781],['Tartu Raekoja plats','square',26.7228,58.3803]
]
export const centres=[
  ...named.filter(q=>roles[q.name]).map(q=>({name:q.name,kind:roles[q.name],x:q.x,z:q.z})),
  ...more.map(([name,kind,lon,lat])=>{const [x,z]=project([lon,lat]);return {name,kind,x,z}}),
  ...stations.filter(s=>!s.halt).map(s=>({name:s.label,kind:'station',x:s.x,z:s.z}))
]
// Tallinn's centre: full between Viru väljak, Vabaduse väljak and the Old Town, gone some 1.8 km out (Kesklinn's edge).
export const core={x:900,z:250,r:650,fade:1150,extra:.8}
// A street's own life: each café, restaurant, club, museum, theatre or hotel (the tile's places, server places.json)
// within `near` m adds `each`, together at most `most`; a bus or tram stop within `stop` m adds `wait` (the commute).
export const street={near:80,each:.07,most:.6,stop:30,wait:.3}
// The Old Town's own extra, a quarter more in summer (the tourists).
export const oldTown={extra:1.4,summer:1.25}
export const top=3 // at most three times the old walkers of a stretch
const lively=new Set(['toitlustus','ooklubi'])

// What makes x,z busy: {hours kind: the extra walkers a stretch at that kind's full hour}. ctx: what the tile knows
// nearby, {places: [{x,z,kind}], stops: [[x,z,…]], labels: areas.js labelsAt}; each may be left out.
export function spot(x,z,ctx={}){
  const out={}
  const add=(k,v)=>{if(v>0)out[k]=(out[k]||0)+v}
  if(inOldTown(x,z))add('old',oldTown.extra)
  else{
    let c=core.extra*clamp(1-(Math.hypot(x-core.x,z-core.z)-core.r)/core.fade)
    if(ctx.labels?.[2]==='Kesklinna linnaosa')c=Math.max(c,.3)
    add('day',c)
  }
  for(const q of centres){
    const k=kinds[q.kind],dx=Math.abs(x-q.x),dz=Math.abs(z-q.z),reach=k.r+k.fade
    if(dx>reach||dz>reach)continue
    add(k.hours,k.extra*clamp(1-(Math.hypot(dx,dz)-k.r)/k.fade))
  }
  let life=0,night=0
  for(const q of ctx.places||[]){
    if(Math.abs(q.x-x)>street.near||Math.abs(q.z-z)>street.near||Math.hypot(q.x-x,q.z-z)>street.near)continue
    if(lively.has(q.kind))night+=street.each;else life+=street.each
  }
  night=Math.min(street.most,night);life=Math.min(street.most-night,life)
  add('evening',night);add('day',life)
  if((ctx.stops||[]).some(([u,v])=>Math.abs(u-x)<street.stop&&Math.abs(v-z)<street.stop&&Math.hypot(u-x,v-z)<street.stop))add('commute',street.wait)
  return out
}
// Walkers on a stretch with that spot() now, in units of the old one walker a stretch. at: {minutes (city clock),
// season, rain 0..1, snow (falling), day (ISO weekday, 1 Monday … 7 Sunday)}.
export const density=(s,at={})=>crowd(s,hoursAt(at,s))
// B1982: in two, the time apart from the spot. of: only the curves this spot needs.
function hoursAt(at,of=hours){
  const m=at.minutes??720,free=weekendDay(at.day),by={}
  const hour=name=>hours[name](m)*(free?weekend[name](m/60):1)
  for(const name in of)by[name]=hour(name)+(name==='commute'&&!free?rush(m)*2:0)
  return {by,all:hour('day')+(free?0:rush(m)),old:at.season==='summer'?oldTown.summer:1,
    season:{winter:.95,summer:1.05,autumn:.97}[at.season]??1,weather:(1-.35*clamp(at.rain||0))*(at.snow?.85:1)}
}
function crowd(s,{by,all,old,season,weather}){
  let n=all
  for(const name in s)n+=s[name]*(name==='old'?old:1)*by[name]
  return Math.min(top,n*season*weather)
}
// density() at x,z itself.
export const throng=(x,z,at,ctx)=>density(spot(x,z,ctx),at)
// The most a spot ever holds in a season: its busiest half hour of a weekday or a weekend day, dry. Kept by the
// spot's numbers rounded, as a tile's stretches ask for it often.
const peaks=new Map()
// The hours of those days: what each curve gives at every half hour, for the first who asks in a season (B1982: a new spot walked the
// six curves 96 times, and an ordinary tile has some ten of them).
const days=new Map()
function halfHours(season){
  let list=days.get(season)
  if(list)return list
  list=[]
  for(const day of [3,6])for(let m=0;m<1440;m+=30)list.push(hoursAt({minutes:m,season,day}))
  days.set(season,list);return list
}
export function peak(s,season){
  const key=season+Object.entries(s||{}).map(([k,v])=>k+Math.round(v*50)).join()
  let most=peaks.get(key)
  if(most!==undefined)return most
  most=0
  for(const h of halfHours(season))most=Math.max(most,crowd(s,h))
  if(peaks.size>4000)peaks.clear()
  peaks.set(key,most)
  return most
}

// ---- Who. Each walker of a stretch gets a need: k and a fraction from its seed (k = 0 the stretch's old walker, 1
// and 2 the new ones). A walker is out while its need is below the density there now. A stretch starts with its old
// walker and, where its peak is `busier` (not just a plain street in the rush hour), every new one that peak can
// ever ask for.
export const busier=1.25
const unit=n=>{let h=Math.imul((n|0)^0x2545f491,0x9e3779b1);h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13;return (h>>>0)/4294967296}
export const need=(seed,k)=>k+unit(seed*7+k)
export function walkersFor(seed,most){
  const out=[need(seed,0)]
  if(most<busier)return out
  for(let k=1;k<top;k++){const n=need(seed,k);if(n<most)out.push(n)}
  return out
}

// ---- How many at most. The quality tier (quality-rules.js steps: 0 the full picture … 4 a slow graphics card) caps
// the walkers out at once on the nine tiles round the player: the lowest tier about as many as before (some 100), the
// full picture nearly three times that. A tile starts at most `extra` new walkers past its old traffic (road-art.js).
const tier=(list,level)=>list[Math.max(0,Math.min(list.length-1,level|0))]
export const caps=[280,230,180,140,100]
export const cap=level=>tier(caps,level)
export const extras=[24,20,16,12,8]
export const extraFor=level=>tier(extras,level)
// The share of their need walkers may have to be out, so that no more than `most` are: 1 while the cap is not
// reached, else the ratio of the first walker left out. ratios: need / density now, for every walker.
export function gate(ratios,most){
  let n=0
  for(const r of ratios)if(r<1)n++
  if(n<=most)return 1
  return ratios.filter(r=>r<1).sort((a,b)=>a-b)[Math.max(0,most)]
}
// Far walkers are drawn simply (unseen.js): one shape for all of them in their own colours, no limbs to pose, from
// `far` m from the camera, a little nearer on the slower tiers; B1640: further on a big picture, where a walker is
// still over some 30 pixels tall (lod-rules.js). At least `slack` m either way so nobody flickers at the edge.
export const far=SPECS.walker.floor,slack=3
export const farFor=(level,height,fov)=>range('walker',level,height,fov)
export const simple=(d,was,level,height,fov)=>simpler(d,was,farFor(level,height,fov),SPECS.walker.slack,slack)
// B1647: the plain figure's share of the walker's pixels d m off (0 the walker alone, 1 the figure alone), in steps
// (fade-art.js). B1838: by time, as the cars' (far-cars-rules.js share), so nobody who stands still stays half drawn.
export const share=(s,d,now,fresh,level,height,fov)=>standInShare(s,simple(d,!fresh&&!!s.on,level,height,fov),now,fresh)
