// B2115: the career of a long-haul driver (haul-rules.js): what the hauls have taught, which kinds of load that opens, and a lorry of
// one's own with its loan, fuel, wear and extras. Pure, for the server (server/haul.mjs, the only one that keeps any of it), the page
// (haul-app.js) and the simulation (dev/haul-career-sim.mjs). Sums are whole euros. Whose the lorry is stands in the game's own list of
// cars (server/autod.mjs, type Rig); what is here is the rest of it.
// d, the driver: {exp, days: days played, day, towns: [ids], whole: undamaged hauls, row, best, own: a lorry or null, use: 'own' | 'firm',
// lost: the exp at which one was taken back}.
import {loads} from './haul-rules.js'
import {sellFor} from './autod-rules.js'

// ---- The kinds of load, in the order in which they open. from: the experience it takes.
export const kinds=[
  {id:'tava',from:0,name:'Tavaline veos',line:'Kaevukaaned, klaas, palgid ja lehmad.'},
  {id:'kylm',from:40,name:'Külmaveos',line:'Marjad ja jäätis. Kell käib kiiremini kui külmik.'},
  {id:'vedel',from:110,name:'Paagiveos',line:'Piim ja siirup. Vedelik jõuab kurvi pärast sind.'},
  {id:'ohtlik',from:230,name:'Ohtlik veos',line:'Bensiin ja ilutulestik. Üle 80 ei sõida, tunnelisse ei lähe.'},
  {id:'lai',from:400,name:'Lai veos',line:'Katlad ja purjekad. Laiem kui rekka, üle 60 ei sõida.'},
  {id:'eri',from:600,name:'Eritellimus',line:'Elevant, tuuliku laba ja laululava. Neid tuleb harva, aga jutt jääb kauaks.'} // B2116
]
export const kindOf=load=>loads[load]?.kind||'tava'
export const openKinds=exp=>kinds.filter(k=>exp>=k.from)
export const isOpen=(load,exp)=>exp>=(kinds.find(k=>k.id===kindOf(load))?.from??1/0)
export const nextKind=exp=>kinds.find(k=>exp<k.from)||null
// What opened between two heights of experience.
export const opened=(was,now)=>kinds.filter(k=>was<k.from&&now>=k.from)
// What a haul has taught: a part for each, more for a long way, less for harm and for coming late. rolled: metres driven by oneself.
export const learn=({metres,state,late,clean})=>Math.max(1,Math.round((10+Math.min(400,metres/1000)*.08)*(.2+.8*state/100)*(late?.7:1)*(clean?1.15:1)))
// Those who drove before there was a career: what their hauls would have taught.
export const before=(n,km)=>Math.round((n||0)*12+Math.min(400*(n||0),km||0)*.08)

// ---- A lorry of one's own. down: paid at once, the rest in so many parts; tank: kilometres; fuel: euros a kilometre; wears: points of 100
// a kilometre; service: euros a point; earns: times what the firm's own lorry brings.
export const trucks={
  vana:{name:'Kasutatud Maanteemammut',line:'Eelmine omanik pesi teda kord aastas. Jõulude ajal.',price:2400,down:600,parts:12,tank:900,fuel:.1,wears:.04,service:1.1,earns:1.75},
  uus:{name:'Uus Maanteemammut',line:'Lõhnab nagu pood. Kestab kauem, joob vähem.',price:7800,down:1600,parts:20,tank:1400,fuel:.075,wears:.02,service:1.3,earns:1.95}
}
export const rate=.01,every=5,patience=40 // what is asked for the loan with each part, of what is still owed; days played between two parts; experience after a lorry was taken back until the next loan
export const paints=[0x1f6f78,0xb3262b,0xf2a900,0x23406b,0x2d6a4c,0xe8e6df,0x1d1d1f,0x7a5a8c]
export const paintPrice=120,tired=70,worn=100 // euros; the wear from which it drinks more; where it goes no farther without service
// power: times the engine's; cab: something to see inside.
export const kits={
  mootor:{name:'Tugevam mootor',line:'Mäest üles ka täis haagisega. Kütust ei säästa.',price:900,power:1.22},
  tuled:{name:'Tulelatt katusel',line:'Viis laternat. Põdrad panevad päikeseprillid ette.',price:260},
  karu:{name:'Karu armatuurlaual',line:'Noogutab igas kurvis. Ei vaidle kunagi.',price:45,cab:true},
  vimplid:{name:'Vimplid esiklaasil',line:'Iga linna kohta üks lipp. Või peaaegu.',price:35,cab:true}
}
export const kitKeys=Object.keys(kits)
export const fresh=()=>({exp:0,days:0,day:'',towns:[],whole:0,row:0,best:0,own:null,use:'firm',lost:null})
export const isOwn=d=>!!d.own&&d.use==='own'
const no=error=>({error}),truckOf=o=>trucks[o?.type]

export const mayBorrow=d=>d.lost==null||d.exp>=d.lost+patience
// The next part of the loan: a share of the price's rest and what the loan costs. Never more than what is owed.
export const partOf=o=>{const q=truckOf(o);if(!q||!o.owed)return 0;return Math.min(o.owed,Math.ceil((q.price-q.down)/q.parts))+Math.ceil(o.owed*rate)}
export const daysLeft=o=>Math.max(0,every-(o.days||0))
// What the shop gives: half of the price as for any car, less for the wear, and a third of what the extras cost.
export const worthOf=o=>Math.floor(sellFor({price:o.price})*(1-.5*Math.min(1,o.wear/worn)))+Math.floor(o.kit.reduce((s,k)=>s+(kits[k]?.price||0),0)*.3)
export const tankOf=o=>truckOf(o).tank
export const fuelFor=km=>km
export const fuelPrice=(o,km=tankOf(o)-o.fuel)=>Math.ceil(Math.max(0,km)*truckOf(o).fuel*10)/10
export const fillCost=o=>Math.ceil(fuelPrice(o))
export const serviceCost=o=>Math.ceil(o.wear*truckOf(o).service)
export const thirst=o=>o.wear>=tired?1.2:1
// May this lorry take a haul of so many metres? Why not, in words, or ''.
export function ready(o,metres){
  if(o.wear>=worn)return 'Rekka ei vea enam · vii hooldusse'
  const km=metres/1000*1.1*thirst(o);return o.fuel<km?'Paagis on '+Math.floor(o.fuel)+' km · vaja '+Math.ceil(km)+' km. Tangi enne':''
}
// The way it went: fuel and wear. fell: it lay on its side.
export function drove(o,metres,{fell=false,harm=0}={}){
  const km=Math.max(0,metres)/1000
  o.fuel=Math.max(0,o.fuel-km*thirst(o));o.wear=Math.min(worn,o.wear+km*truckOf(o).wears+(fell?14:0)+Math.max(0,harm)*.06);o.km+=km
}
export const earns=d=>isOwn(d)?truckOf(d.own).earns:1

// ---- What the driver does about it. Each gives {error} or {cost: euros to pay (minus: to get), why: the reason in the books, do(): what
// is so once it is paid}: the server moves the money, the simulation too, and only then calls do().
export const deals={
  buy(d,{type,loan,color,price}){
    const q=Object.hasOwn(trucks,type)?trucks[type]:null
    if(!q)return no('Sellist rekkat ei müüda');if(d.own)return no('Sul on juba oma rekka')
    if(price!==q.price)return no('Hind on muutunud · nüüd €'+q.price)
    if(!paints.includes(color))return no('Vali värv')
    if(loan&&!mayBorrow(d))return no('Järelmaksu saab uuesti, kui firma rekkaga on paar vedu tehtud')
    return {cost:loan?q.down:q.price,why:'car-buy',do(){d.own={type,price:q.price,color,owed:loan?q.price-q.down:0,days:0,late:0,fuel:q.tank,wear:type==='vana'?22:0,kit:[],km:0};d.use='own'}}
  },
  // Sold: what is owed goes off first; what the sale does not cover is forgiven.
  sell(d){const o=d.own;if(!o)return no('Sul ei ole oma rekkat');return {cost:-Math.max(0,worthOf(o)-o.owed),why:'car-sell',do(){d.own=null;d.use='firm';if(o.owed>worthOf(o))d.lost=d.exp}}},
  // The whole rest of the loan at once, without what it would still have cost.
  payoff(d){const o=d.own;if(!o?.owed)return no('Kõik on makstud');return {cost:o.owed,why:'car-buy',do(){o.owed=0;o.late=0}}},
  fuel(d){const o=d.own;if(!o)return no('Sul ei ole oma rekkat');const c=fillCost(o);if(c<1)return no('Paak on täis');return {cost:c,why:'haul-cost',do(){o.fuel=tankOf(o)}}},
  service(d){const o=d.own;if(!o)return no('Sul ei ole oma rekkat');const c=serviceCost(o);if(o.wear<1)return no('Rekka on korras');return {cost:c,why:'haul-cost',do(){o.wear=0}}},
  kit(d,{id}){const o=d.own;if(!o||!Object.hasOwn(kits,id))return no('?');if(o.kit.includes(id))return no('See on juba küljes');return {cost:kits[id].price,why:'haul-cost',do(){o.kit=[...o.kit,id]}}},
  paint(d,{color}){const o=d.own;if(!o||!paints.includes(color))return no('Vali värv');if(o.color===color)return no('See värv on juba peal');return {cost:paintPrice,why:'haul-cost',do(){o.color=color}}},
  use(d,{who}){if(!d.own||!['own','firm'].includes(who))return no('Sul ei ole oma rekkat');return {cost:0,why:'',do(){d.use=who}}}
}
// Costs in the yard, where the pump and the pit are; the rest may be done from anywhere.
export const inYardOnly=new Set(['fuel','service','kit','paint'])

// ---- A new day on which the driver is in the game: only those count, so nothing falls due while one is away. pay(n): takes n euros and
// says whether it could. Gives '' or what became of it: 'paid', 'late' (it could not be paid: until the next part there is time), 'lost'
// (nobody paid twice: the lorry goes back, what the sale leaves over is the driver's, what it does not cover is forgiven).
export function newDay(d,day,pay){
  if(!day||d.day===day)return ''
  d.day=day;d.days++;const o=d.own;if(!o||!o.owed)return ''
  o.days++
  if(o.late&&pay(due(o))){settle(o);return 'paid'}
  if(o.days<every)return ''
  if(!o.late){if(pay(partOf(o))){paid(o);o.days=0;return 'paid'}o.late=partOf(o);o.days=0;return 'late'}
  const left=Math.max(0,worthOf(o)-o.owed);d.own=null;d.use='firm';d.lost=d.exp;if(left)pay(-left);return 'lost'
}
export const due=o=>o.late||0
const paid=o=>{const principal=partOf(o)-Math.ceil(o.owed*rate);o.owed=Math.max(0,o.owed-principal)}
export function settle(o){paid(o);o.late=0}
// A late part is taken from what a haul with this lorry brings: gives what is left for the driver.
export function fromPay(d,sum){const o=d.own;if(!o?.late||sum<o.late)return {left:sum,took:0};const n=o.late;settle(o);return {left:sum-n,took:n}}

// ---- A haul is over: what it leaves in the driver's book. Gives {exp, open: kinds it opened, town: a new one}.
export function arrived(d,{to,metres,state,late,clean}){
  const was=d.exp,whole=state>=97;d.exp+=learn({metres,state,late,clean});const town=!d.towns.includes(to);if(town)d.towns.push(to)
  if(whole){d.whole++;d.row++;d.best=Math.max(d.best,d.row)}else d.row=0
  return {exp:d.exp-was,open:opened(was,d.exp).map(k=>k.id),town}
}
export const titles=[[0,'Algaja'],[40,'Vedaja'],[110,'Rekkamees'],[230,'Maanteehunt'],[400,'Vana kala'],[800,'Legend']]
export const titleOf=exp=>titles.filter(t=>exp>=t[0]).at(-1)[1]
