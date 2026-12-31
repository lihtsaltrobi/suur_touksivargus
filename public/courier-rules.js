// B1945: the courier job (J). Pure rules for the page (jobs.js, courier-way.js) and the server (server/courier.mjs), which
// decides the time, the pay, the parcel's state and what happens on the way. Money is whole euros, distances are metres.
import {fit} from './goal-rules.js'
import {stops} from './rail-stops.js'
import {payFor,effect} from './work-rules.js'
import {caps} from './earn-rules.js'

const office={x:6/Math.SQRT2,z:14/Math.SQRT2,label:'Industry62'}
const [tallinn,tartu]=stops
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// The three orders in turn. pay: what a trip brings that is just in time, before the bag. rail: between two towns by the
// station's train; walk: where the walk to the customer begins then.
export const routes=[
  {from:office,to:tallinn,parcel:'Kohvitellimus',pay:45},
  {from:tallinn,to:tartu,parcel:'Kiirpost',pay:85,rail:true,walk:tartu},
  {from:tartu,to:office,parcel:'Tagastuspakk',pay:110,rail:true,walk:tallinn}
]
export const routeFor=n=>routes[n%routes.length]
// Which order comes next. One whose pick-up is in another town than the player starts over from the office.
export const far=2000
export const nextFor=(n,q)=>gap(routeFor(n).from,q)<=far?n%routes.length:0

// ---- Time. A brisk mix: slower than a sprint (8 m/s) or a scooter, faster than walking (4.7 m/s) all the way.
export const pace=6.3
export const slack=3,train=35 // seconds: the handing over; the ticket and the ride on the station's fast travel
export const timeFor=(metres,rail=false)=>Math.round(slack+metres/pace+(rail?train:0))
export const topSpeed=30 // m/s: nobody covers the way sooner than this
export const soonest=(metres,rail=false)=>metres/topSpeed+(rail?2:0)

// ---- Pay. It starts with the whole bonus and every second takes the same part of it off, down to the plain pay when the
// time is up; the seconds the bag adds are only time.
export const bonus=.3,least=.3
export const most=caps.parcel.each
export function offer(route,metres,tier=0){
  const seconds=timeFor(metres,route.rail)
  return {pay:payFor('courier',route.pay,tier),bonus:Math.round(route.pay*bonus),seconds,extra:effect('courier',tier).extra,add:0,state:100}
}
export const saved=(r,left)=>Math.max(0,Math.min(r.seconds,Math.floor(left)-r.extra))
// What handing over with `left` seconds to go brings: never less than `least` of the pay, however the parcel looks.
export const worth=(r,left)=>Math.min(most,Math.round((r.pay+r.bonus*saved(r,left)/r.seconds)*(least+(1-least)*r.state/100))+r.add)

// ---- The parcel. What hurts it: a fragile one everything but rain, any parcel a dog, a paper bag the rain.
export const fragileShare=1/3
export const harm={fall:30,high:40,hit:15,crash:25,jump:12,swim:45,dog:15}
export const rainRate=4,soaked=40 // a paper bag in the rain without an umbrella: points a second, down to this
export const hurtBy=(r,cause)=>cause==='dog'||cause==='rain'&&r.event==='rain'||!!r.fragile&&Object.hasOwn(harm,cause)
export function damage(r,cause,points=harm[cause]){
  if(!hurtBy(r,cause))return 0
  const low=cause==='rain'?Math.min(soaked,r.state):0,was=r.state
  r.state=Math.max(low,Math.round((r.state-points)*10)/10)
  return was-r.state
}
// 0 whole, 1 dented, 2 in pieces.
export const stage=state=>state>=85?0:state>=45?1:2
export const ouch={
  fall:'Kukkusid otse pakile. Seest kostab klõbinat.',high:'Kõrge hüpe! Pakk maandus enne sind.',hit:'Said pihta ja pakk ka. Krõks!',
  crash:'Põmm! Pakk proovis turvapatja asendada.',jump:'Hopsti! Pakis kolksatas midagi.',swim:'Pakk ujub nagu kivi. Karp on läbimärg.',
  dog:'Koer sai paki nurgast suutäie.',rain:'Paberkott hakkab lagunema. Ava vihmavari!'
}
const words=[
  ['Terve nagu purikas! Aitäh!','Isegi teip on sirge. Super!','Sa oled parem kui eelmine kuller. Tema sõi poole ära.'],
  ['Nurk on mõlkis, aga mis sirge on igav.','Natuke loksub. Ütleme, et disain.','See mõlk oli vist juba poes…'],
  ['Tellisin tassi, sain mosaiigi.','Kas see oli pusle? Nüüd on.','Ma tänan. Prügikast tänab ka.']
]
const wet=['Pudru sain ka tasuta. Oli see kott?','Kott on supp, aga sisu tunneb ära.']
export function thanks(r,random=Math.random){
  const list=r.event==='rain'&&stage(r.state)?wet:words[stage(r.state)]
  return list[Math.floor(random()*list.length)%list.length]
}

// ---- On the way. One small thing a trip; the server picks it and never the same twice running.
export const events={
  move:{share:.08},   // the customer is at another address near by: fair time on top
  extra:{share:.15},  // a second parcel a little off the way, taken or left
  dog:{seconds:9,speed:7,back:13,bite:1.3},
  rain:{}             // only while it rains
}
export const enoughRain=.15,shortest=150 // metres of walk a dog or the rain needs
export const possible=({metres,rain=0,spots={}})=>[spots.move&&'move',spots.extra&&'extra',metres>=shortest&&'dog',metres>=shortest&&rain>=enoughRain&&'rain'].filter(Boolean)
export function choose(list,last,random=Math.random){
  const left=list.filter(k=>k!==last)
  return left.length?left[Math.floor(random()*left.length)%left.length]:''
}
export const added=(route,kind)=>Math.round(route.pay*(events[kind].share||0))
export const news={
  move:(at,euros,secs)=>'Klient: „Läksin naabri juurde kohvile!“ · uus koht: '+at+' · +€'+euros+(secs?' · +'+secs+' s':''),
  extra:(at,euros)=>'Teine pakk samale kliendile ootab: '+at+' · J võtab · +€'+euros,
  dog:()=>'Üks koer arvab, et pakis on vorst. Jookse!',
  rain:()=>'Kontor pakkis kauba paberkotti ja sajab. Ava vihmavari!'
}
export const taken=euros=>'Teine pakk kaasas · +€'+euros+' · kaks lindu, üks kuller'
export const escaped='Koer andis alla. Vorsti polnudki.'

// ---- The line on the screen. d: metres to where it leads, at: whether J does something here now.
const metres=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
export function line(r,{left,d,at='',label}){
  if(!r.picked)return at?'J · '+at+' · saad €'+r.pay+' ja kiiruslisa':fit('Too pakk: ',label,' · '+metres(d)+' · saad €'+r.pay)
  const whole=r.fragile||r.state<100||r.event==='rain'?' · terve '+Math.round(r.state)+'%':'',s=Math.max(0,Math.ceil(left)),rest=' · '+(s<=10?'⚠ ':'')+s+' s · €'+worth(r,left)+whole
  return at?'J · '+at+rest:fit(r.fragile?'Vii õrn pakk: ':'Vii pakk: ',label,' · '+metres(d)+rest)
}
export const picked=(r,left)=>(r.fragile?'ÕRN PAKK! Ära kuku, hüppa ega uju':'Pakk käes')+' · '+r.to.label+' · '+Math.round(left)+' s · €'+worth(r,left)
