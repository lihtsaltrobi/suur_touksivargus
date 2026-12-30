// B2249: the long stories and the longer jobs that are paid like one: where the way leads, how long it takes and what it pays. The
// server (server/tales.mjs) keeps who is on which and pays once for each finished run; the page (tales.js) says the same numbers.
// Pure. Metres and seconds.
//   minutes  the shortest an honest run takes, walked and driven at an ordinary pace without the talk or a wrong turn: dev/tale-times.mjs works it out and
//            tests/tales.test.mjs holds the number to it, so a changed way changes the pay
//   afar     it lies a long way out of the city: the first time the way there counts as `road` minutes more
//   inside   euros its own small jobs pay on the way (they stay as they are), least: [first, again] it never pays less than
//   once     there is no second time
//   start    where it is begun (none: anywhere), legs: where one has been, in this order; the points of one leg in any order.
//   fast     metres a second nobody goes faster there than (45 by car on a road)
//            room: a room instead of the city; most: only so many of a leg's points; secs: work there that nobody does quicker
import {spot} from './venues.js'
import {colleague,brew} from './cider-rules.js'
import {minute} from './garden-rules.js'
import * as K from './kutse-rules.js'
import * as H from './horse-thief-rules.js'
import * as V from './vargamae-place.js'
import {by,sights} from './vabaohu-place.js'
import * as Z from './zurr-place.js'
import {stand} from './zurr-rules.js'
import {byId as island} from './island-work-rules.js'

// A player reads, looks for the way and gets lost: the first time counts double, a repeat 1.3 times the shortest.
export const rule={minute:10,road:10,slow:{first:2,again:1.3},again:.5,most:3,day:20*3600e3,step:5}
const at=(q,r,o)=>({points:[{x:q.x,z:q.z}],r,...o}),office=spot([colleague.u,colleague.v])
const kusti=by('kolga',-6,7),jaan={x:-5113.5,z:594},miina=by('sassi',3,9.5)
const isle=id=>({start:at(island[id].at,30),legs:island[id].points.map(q=>at(q,q.r+15))})
export const tales={
  vargamae:{title:'Vargamäe',minutes:3.5,afar:true,inside:30,least:[5,5],start:at(V.quarrel.andres,130),legs:[at(V.at(V.ditch,100),95,{secs:60}),at(V.court,14)]},
  udunefoto:{title:'Udune foto',minutes:15.5,afar:true,least:[0,0],start:at(Z.stop,40),
    legs:[at(Z.photo,16),at(Z.ring,22,{secs:12}),at(Z.silo,30,{secs:4}),at(Z.table,40),at(Z.cellar,45),at(Z.yard,50),at(Z.ship,40,{secs:stand.need/stand.rate})]},
  hobusevaras:{title:'Hobusevaras',minutes:3,afar:true,least:[30,30],start:at(H.client,16),legs:[at(H.stall,34,{secs:2}),at(H.client,16)]},
  kutse:{title:'Ootamatu kutse',minutes:2.5,afar:true,least:[35,35],legs:[{points:K.sticks,r:10},at(K.fire,10),at(K.tent,10),at(K.spring,11),at(K.post,10),at(K.checkpoint,12)]},
  cider:{title:'Omatehtud siider',minutes:6.5,least:[45,45],start:at(office,14),legs:[{room:'home',secs:brew*minute/1000},at(office,14)]},
  vabaohu:{title:'Kusti kirves',fast:20,minutes:6,least:[8,8],start:at(kusti,20),legs:[at(jaan,14),at(miina,14),at(kusti,20)]},
  muuseum:{title:'Vabaõhumuuseumi ring',fast:20,minutes:19.5,once:true,least:[20,0],legs:[{points:sights,r:20}]},
  kihnu:{title:'Memme sõit',minutes:12.5,least:[18,18],...isle('kihnu')},
  vormsi:{title:'Vormsi postiring',minutes:7.5,least:[12,12],...isle('vormsi')}
}
export const taleOf=id=>Object.hasOwn(tales,id)?tales[id]:null
const round=n=>Math.max(0,Math.round(n/rule.step)*rule.step)
// Euros at the end of a run: the first time and again.
export const firstPay=t=>Math.max(t.least[0],round((t.minutes*rule.slow.first+(t.afar?rule.road:0))*rule.minute-(t.inside||0)))
export const againPay=t=>t.once?0:Math.max(t.least[1],round(t.minutes*rule.slow.again*rule.minute*rule.again-(t.inside||0)))
// What the next run pays: had the first time already?, and how many repeats were paid in the last day.
export const payFor=(t,{first,today})=>!first?firstPay(t):today<rule.most?againPay(t):0
export const most=Math.max(...Object.values(tales).map(firstPay))

// ---- The shortest time there is, in seconds: straight from place to place faster than anything goes there, and the work.
const SPEED=45,ON_FOOT=70,FOOT=12
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function shortest(t){
  let was=t.start?.points||null,all=0
  for(const l of t.legs){
    all+=l.secs||0
    if(!l.points){was=null;continue}
    const go=d=>d>0?d/(d<ON_FOOT?FOOT:t.fast||SPEED):0
    if(was)all+=go(Math.min(...was.flatMap(a=>l.points.map(b=>gap(a,b))))-l.r)
    // Several places in any order: no way round is shorter than the shortest net that ties them together.
    const near=l.points.slice(1).map(q=>({q,d:gap(q,l.points[0])}))
    while(near.length){near.sort((a,b)=>b.d-a.d);const {q,d}=near.pop();all+=go(d-2*l.r);for(const o of near)o.d=Math.min(o.d,gap(o.q,q))}
    was=l.points
  }
  return Math.floor(all)
}
// ---- Where one is on the way. run: {leg, got: [points of this leg]}. Marks what is reached from q {x,z,room}; true when it was new.
export const inRoom=(q,room)=>q.room===room||String(q.room).startsWith(room+':')
const reached=(l,q)=>l.room?(inRoom(q,l.room)?[0]:[]):q.room==='city'?l.points.flatMap((o,i)=>gap(o,q)<=l.r?[i]:[]):[]
// Of a long round a few may be missed on the way.
const need=l=>l.points?l.points.length-Math.floor(l.points.length/10):1
export function pass(t,run,q){
  let news=false
  while(run.leg<t.legs.length){
    const l=t.legs[run.leg],fresh=reached(l,q).filter(i=>!run.got.includes(i))
    if(!fresh.length)break
    run.got.push(...fresh);news=true
    if(run.got.length<need(l))break
    run.leg++;run.got=[]
  }
  return news
}
// After a lost connection the server may have missed one leg: who stands at the next one has been there.
export function skip(t,run,q){
  const next=t.legs[run.leg+1];if(!next||!reached(next,q).length)return false
  run.leg++;run.got=[];return pass(t,run,q)
}
export const passed=(t,run)=>run.leg>=t.legs.length
export const atStart=(t,q)=>!t.start||q.room==='city'&&t.start.points.some(o=>gap(o,q)<=t.start.r)

// ---- The words, the same on the map, in the phone and at the end.
export function payText(t){
  const a=firstPay(t),b=againPay(t)
  return t.once?'€'+a+', üks kord':a===b?'€'+a+', kuni '+rule.most+' korda päevas':'esimesel korral €'+a+', edaspidi €'+b
}
// had: what the player has behind them. At the end `next` is asked after this run is in the book.
export function nextText(t,had){
  if(t.once)return ''
  const left=rule.most-had.today
  return left>0?'järgmine kord €'+againPay(t)+' · täna veel '+left+(left===1?' kord':' korda'):'täna rohkem raha ei saa · homme jälle €'+againPay(t)
}
