// B1590: Pudeli-Enn (a.k.a. Korgi-Enn), a made-up local of Jõgeva who walks the town centre by day collecting
// "taara", the empty bottles and cans that bring back their deposit, and asks the player for theirs. Giving him
// some is +10 street rep ("tänavarepp", kept by the server per identity, server/rep.mjs) and makes you a "kõva vend".
// His walk comes from the shared clock alone, so every player sees him at the same spot and the server can check
// that whoever hands him bottles really stands next to him. No real person; the lines are friendly, he has dignity
// (an environmental activist, in his own words). Pure, for enn.js, server/msg/enn.mjs, stats.js and the tests.
import {headingOf} from './facing.js'
import {cityMinutes} from './clock.js'
import {hash} from './chats-rules.js'
import {houseOf,benches} from './jogeva-rules.js'

export const enn={name:'Pudeli-Enn',nick:'Korgi-Enn',title:'Jõgeva keskkonnaaktivist'}

// ---- The deposit machine ("taaraautomaat") outside the supermarket's door on the car park (jogeva-rules.js 'pood'),
// a little to one side of the doors, its front to the car park.
const door=houseOf('pood').signs[0],side={x:-door.nz,z:door.nx}
export const machine={x:door.x+door.nx*.45+side.x*3.2,z:door.z+door.nz*.45+side.z*3.2,a:Math.atan2(door.nx,door.nz)}
const front=(o,m)=>[o.x+door.nx*m,o.z+door.nz*m]

// ---- The walk: one loop through the centre on the game's own footways (Jõgeva tiles 323,249 and 324,249),
// from the machine over the car park to Kesk's west pavement, north to Aia, west along it, over Aia onto the
// square's long path, out to Suur, east to Kesk, over it, past the railway station's door, back south along Kesk's
// east pavement and over the car park to the machine again. stop: seconds he stays at that point (feeding the
// machine, a look into the bin by a bench, a look at the timetable at the station).
const points=[
  {at:front(machine,1.3),stop:50,what:'machine'},
  {at:[97157.6,74606]},
  {at:[97198,74714]},{at:[97192,74718]},
  {at:[97123,74743]},
  {at:[97091,74754]},
  {at:[97074,74774]},
  {at:[benches[2][0]+.9,benches[2][1]-1.2],stop:14,what:'bin'},
  {at:[97101,74807]},{at:[97105,74812]},
  {at:[97122,74832]},
  {at:[97133,74829]},{at:[97220,74796]},{at:[97229,74791]},
  {at:[97242,74786]},{at:[97258,74778]},
  {at:[97268,74757],stop:20,what:'station'},
  {at:[97256,74728]},{at:[97249,74714]},
  {at:[97210,74708]},{at:[97189,74649]},{at:[97170,74600]},
  {at:[97155,74598]}
]
export const pace=.9 // a stroll with a full bag, m/s
// The loop as legs and stops on one timeline: {from,to,t0,t1} for walking, {at,t0,t1,what} for a stop.
export const loop=(()=>{
  const parts=[];let t=0
  const P=points.map(p=>({x:p.at[0],z:p.at[1],stop:p.stop||0,what:p.what||''}))
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length]
    if(a.stop){parts.push({at:a,t0:t,t1:t+a.stop,what:a.what});t+=a.stop}
    const len=Math.hypot(b.x-a.x,b.z-a.z)
    if(len>0){parts.push({from:a,to:b,t0:t,t1:t+len/pace,len});t+=len/pace}
  }
  return {parts,period:t,length:parts.reduce((s,p)=>s+(p.len||0),0),points:P}
})()
const mod=(a,n)=>(a%n+n)%n
// He is out from 07:00 to 21:00 city time (clock.js); evenings and nights he is at home.
export const hours={from:7*60,to:21*60}
export const isOut=minutes=>{const m=mod(minutes,1440);return m>=hours.from&&m<hours.to}
// Where he is at now (ms, the server's clock: net.now() in the browser), or null when he is not out.
// {x,z,a (a figure looks along -sin a,-cos a, as in staff-rules.js),walking,what (the stop's kind or '')}.
export function where(now,epoch){
  if(!isOut(cityMinutes(now,epoch)))return null
  const t=mod(now/1000,loop.period)
  let lo=0,hi=loop.parts.length-1
  while(lo<hi){const m=lo+hi>>1;if(loop.parts[m].t1<=t)lo=m+1;else hi=m}
  const p=loop.parts[lo]
  if(p.at){
    // Standing at a stop he faces the thing he came for: the machine, the bin, the station door.
    const look={machine:[machine.x,machine.z],bin:[benches[2][0],benches[2][1]],station:[97273.9,74751.6]}[p.what]
    return {x:p.at.x,z:p.at.z,a:headingOf(look[0]-p.at.x,look[1]-p.at.z),walking:false,what:p.what}
  }
  const f=(t-p.t0)/(p.t1-p.t0),dx=p.to.x-p.from.x,dz=p.to.z-p.from.z
  return {x:p.from.x+dx*f,z:p.from.z+dz*f,a:headingOf(dx,dz),walking:true,what:''}
}

// ---- Empties. The game has no bag of things, so the empties are a number kept per player name in this browser
// (enn.js): finishing a bottled drink by hand (look 'soda' in shop-rules.js: lemonade, kali, sparkling water) leaves
// one, and a few lie about Jõgeva's centre by benches, the station and Kaubahall, back a while after you take one.
export const bag={most:12}
export const leavesEmpty=food=>!!food&&food.look==='soda'
const hall=houseOf('hall').signs[0]
export const litter=[
  {x:benches[0][0]+.8,z:benches[0][1]+.9,what:'pudel'},
  {x:benches[4][0]-.9,z:benches[4][1]+.7,what:'purk'},
  {x:97264.5,z:74766,what:'pudel'},
  {x:hall.x+hall.nx*3.2+hall.nz*2.5,z:hall.z+hall.nz*3.2-hall.nx*2.5,what:'purk'},
  {x:97196,z:74781,what:'pudel'},
  {x:97162,z:74626,what:'purk'}
]
export const regrow=10*60000 // ms before a taken empty lies there again
// An empties record from this browser's storage, checked: {n, taken:{index: ms}}.
export function revive(o){
  const n=Number.isSafeInteger(o?.n)?Math.max(0,Math.min(bag.most,o.n)):0,taken={}
  for(const [k,v] of Object.entries(o?.taken||{}))if(/^\d$/.test(k)&&+k<litter.length&&Number.isFinite(v))taken[k]=v
  return {n,taken}
}
export const lying=(e,i,now)=>!(now-(e.taken[i]??-Infinity)<regrow)
// Picks up the empty at litter[i]; false when it is not there or the bag is full.
export function pick(e,i,now){
  if(!litter[i]||!lying(e,i,now)||e.n>=bag.most)return false
  e.n++;e.taken[i]=now
  return true
}
// One more empty from a drink; false when the bag is full.
export const drained=e=>e.n<bag.most?(e.n++,true):false
// Gives n of them away: only whole numbers he can have, never more than there are.
export function hand(e,n){
  if(!Number.isSafeInteger(n)||n<1||n>e.n)return false
  e.n-=n
  return true
}
export const words=n=>n===1?'1 tühi pudel':n+' tühja pudelit'

// ---- The handover and the server's check. +10 per handover, however many bottles (a few or a bagful, the
// gesture counts); once in 10 minutes per identity, at most 5 times a real day (UTC), so 50 rep a day at most.
export const reach={prompt:3,server:7,build:140,drop:160,hear:40}
export const gift={rep:10,most:20,cool:10*60000,perDay:5}
export const dayOf=now=>Math.floor(now/864e5)
// The closest he came to x,z over the last few seconds (lag: the server checks its own copy of the player).
export function nearEnn(x,z,now,epoch){
  let best=Infinity
  for(let dt=-4000;dt<=1000;dt+=500){const q=where(now+dt,epoch);if(q)best=Math.min(best,Math.hypot(q.x-x,q.z-z))}
  return best<=reach.server
}
// p: the server's player ({uid,room,x,z}); rec: the identity's record ({last, day, today}) or null; n: bottles.
// Returns an error text in his words, or null when the handover counts.
export function refused(p,rec,n,now,epoch){
  if(!p?.uid)return 'Kes sa üldse oled, vennas?'
  if(!Number.isSafeInteger(n)||n<1||n>gift.most)return 'Tühja kotiga ei tule ju, vennas.'
  if(p.room!=='city'||!nearEnn(p.x,p.z,now,epoch))return 'Kus sa oled, vennas? Tule lähemale.'
  if(rec&&now-rec.last<gift.cool)return 'Sa just andsid, kõva vend! Las teised ka aitavad.'
  if(rec&&rec.day===dayOf(now)&&rec.today>=gift.perDay)return 'Täna aitab küll, vennas. Homme jälle!'
  return null
}
// The title the rep gives, highest first.
export const titles=[[50,'Taaralegend'],[10,'Kõva vend']]
export const title=rep=>titles.find(([min])=>rep>=min)?.[1]||''
// What the server sends about an identity's rep, checked on arrival.
export function validView(v){
  if(!v||typeof v!=='object')return null
  const ok=k=>Number.isSafeInteger(v[k])&&v[k]>=0
  return ok('rep')&&ok('given')&&ok('bottles')?{rep:v.rep,given:v.given,bottles:v.bottles}:null
}

// ---- What he says. Bubbles change every few seconds while you are near.
export const lines={
  idle:['Taarat on? Taarat?','Iga pudel loeb, vennas.','Mõni kutsub mind ka Korgi-Enn.','Mina olen keskkonnaaktivist, mitte mingi kolaja.',
    'Jõgeva on puhas linn. Minu teene ka.','Purk siia, pudel sinna, korgid eraldi.','Külmalinn, aga taara on soe kaup.'],
  machine:['Kõlks… kõlks… kõlks.','Masin, ära jupsi, see on puhas pudel!','Veel kolm ja on sai ja piim.'],
  bin:['Vaatame, mis rahvas täna ära viskas…','Prügikasti ei visata taarat, inimesed!'],
  station:['Rong läks, pudelid jäid.','Jaam on hea koht. Inimesed ootavad ja joovad.'],
  ask:'Vennas, taarat on?',
  askNone:'Vennas, taarat on? Pole? Noh, joo üks limps ära, siis on.',
  what:'Viin automaati, saan raha, ostan saia. Ja loodus on puhtam. Mina olen keskkonnaaktivist, saad aru? Mõni kutsub mind ka Korgi-Enn, aga see on teine lugu.',
  thanks:'Kõva vend!',
  thanksMany:'Oi, terve kott! Kõva vend!',
  no:['No mis siis. Järgmine kord.','Eks ma leian ise. Alati leian.','Hea küll, vennas. Jõudu.'],
  toMachine:'Lähen kohe automaati. Kõlks-kõlks!'
}
// The line he says at now (ms) for the stop he is at, or '' (silent spells between).
export function said(q,now,seed=0){
  if(!q)return ''
  const n=Math.floor(now/6000),h=hash(seed+n,1590)
  if(h%3===0)return ''
  const list=lines[q.what]||lines.idle
  return list[(h>>>4)%list.length]
}
