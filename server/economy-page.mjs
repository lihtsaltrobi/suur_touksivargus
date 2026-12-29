// B2252: Majandusleht, the weekly page of Tõuksi Tõde about the city's money, written once by the server when a week (Monday to
// Sunday, Tallinn) is over and shown by the phone's Uudised app (public/news.js). The ledger (server/economy.mjs) gives the sums.
//
// Nobody can be read out of it, however few play:
//   - a sum is printed only when at least `least` people had a part in it, and all but the two largest parts together make up a
//     fair share (`rest`) of the largest: then the second largest cannot work the largest out by taking their own away;
//   - money that belongs to no one purse (a game table, a gang's till) and the parts of people who first came that very week
//     are counted into the largest part, and those people not at all: accounts made for the purpose do not help;
//   - a printed sum has one digit that says something, the rest are noughts;
//   - work is named without numbers, in the order of the alphabet; what fewer than `least` people did is one group with what nobody did;
//   - prices are the city's own list, without what one player's selling does to them.
// Otherwise the page says that the week was quiet, and why there is no number. The kinds of work stand there by how often they
// are done and never by what they pay (docs/jobs.md).
import {reasons,plus,mondayOf,dayOf} from './economy.mjs'
import {cost} from '../public/election-rules.js'
import {produce,unitPrice} from '../public/farm-trade-rules.js'
import {every} from '../public/firms.js'
import {catalogue,garages} from '../public/autod-rules.js'
import {listings} from '../public/plugins/maakler/rules.js'
import {washPrice} from '../public/dirt-rules.js'
import {claim} from '../public/build-rules.js'
import {shopOf,itemOf} from '../public/shop-rules.js'

export const rules={least:5,rest:.25,step:.03,most:4,alike:2,named:3,keep:8}

// May a total made of these parts be printed? parts: euros by person; loose: what belongs to nobody.
export function safe(parts,loose=0){
  const list=parts.filter(n=>n>0).sort((a,b)=>b-a)
  if(list.length<rules.least)return false
  const first=list[0]+Math.max(0,loose),rest=list.slice(2).reduce((a,b)=>a+b,0)
  return rest>=first*rules.rest
}
export function rounded(n){if(!(n>=1))return 0;const p=10**Math.floor(Math.log10(n));return Math.round(n/p)*p}
export const euro=n=>n.toLocaleString('et-EE',{maximumFractionDigits:2}).replace(/\s/g,' ')+' €'

// The city's price list: {key: [name, euros, group]}. season, party: as the farm market has them; cents: the firms' prices.
export function priceList({season='summer',party=null,cents={}}={}){
  const kribu=id=>itemOf(shopOf('kribu'),id)?.price
  const out={},add=(k,name,n,group)=>{if(n>0)out[k]=[name,Math.round(n*100)/100,group]}
  for(const [k,name,base] of [['drink','kohv',kribu('kohv')],['food','kiluvõileib',kribu('kilusai')],['wash','autopesu',washPrice],['plot','ehitusplatsi krunt',claim.price]])add('city:'+k,name,cost(party,k,base),'linn')
  for(const k in produce)add('farm:'+k,produce[k].name.toLowerCase()+' turul',unitPrice(k,season,party,0),'turg')
  for(const f of every)if(cents[f.id])add('share:'+f.id,f.name+' aktsia',cents[f.id]/100,'aktsia')
  for(const c of catalogue)add('car:'+c.type,'auto '+(c.name||c.type),c.price,'auto')
  for(const g of garages)add('garage:'+g.bays,'garaaž '+g.bays+' autole',g.price,'kodu')
  for(const l of listings)add('home:'+l.id,'kodu „'+l.title+'“',l.price,'kodu')
  return out
}
// What got dearer and cheaper between two lists, the largest changes first.
export function compare(was={},now={}){
  const up=[],down=[]
  for(const k in now){
    if(!was[k])continue
    const f=now[k][1]/was[k][1]-1
    if(Math.abs(f)>=rules.step)(f>0?up:down).push({name:now[k][0],was:was[k][1],now:now[k][1],group:now[k][2],by:Math.abs(f)})
  }
  const cut=list=>{const n={};return list.sort((a,b)=>b.by-a.by).filter(q=>(n[q.group]=(n[q.group]||0)+1)<=rules.alike).slice(0,rules.most).map(({name,was,now})=>({name,was,now}))}
  return {up:cut(up),down:cut(down)}
}

const pick=(list,n)=>list[n%list.length]
const words={
  more:[['Raha tuli linna juurde','Rahakotid läksid paksemaks. Õmblejad hoiatavad, et taskud on arvestatud peenrahale.'],
    ['Linn teenis rohkem, kui kulutas','Toimetuse kajakas arvutas kaks korda üle ja nõuab nüüd palgatõusu.']],
  less:[['Linn kulutas rohkem, kui teenis','Kassaaparaadid palusid pühapäevaks puhkust.'],
    ['Raha läks liikvele ega vaadanud tagasi','Poepidajad naeratavad. Rahakotid mitte nii väga.']],
  even:[['Raha tuli ja läks, seis jäi samaks','Majandusteadlased nimetavad seda tasakaaluks, vanaema nimetab seda pühapäevaks.']],
  quiet:[['Vaikne nädal: kassas käis ainult tuul','Summasid me ei trüki: mõni rahakott paistaks neist läbi. Võõra rahakoti sisu ei ole uudis.'],
    ['Majandus puhkas','Numbreid täna ei ole: neid saaks liiga kergesti kellegi rahakotiga kokku viia. Kajakas teab, aga vaikib.']]
}
// The page of the week that begins on `week`. parts: [{who,up,down}], fresh: Set of those who first came that week,
// sums: {up, down} of the whole city, done: {why: {people}}, prices and before: two price lists.
export function write({week,parts,fresh=new Set(),sums,done={},prices={},before=null}){
  const n=Math.round(Date.parse(week+'T00:00:00Z')/6048e5),people=parts.filter(q=>q.who&&!fresh.has(q.who)),loose=parts.filter(q=>!q.who||fresh.has(q.who))
  const show=k=>safe(people.map(q=>q[k]),loose.reduce((s,q)=>s+Math.max(0,q[k]),0))?rounded(sums[k]):0
  const came=show('up'),went=show('down'),flow=came&&went?{came:euro(came),went:euro(went)}:null
  const [headline,body]=pick(words[!flow?'quiet':came>went?'more':came<went?'less':'even'],n)
  const kinds=Object.keys(reasons).filter(k=>reasons[k].work),enough=kinds.filter(k=>done[k]?.people>=rules.least)
  const abc=list=>list.map(k=>reasons[k].work).sort((a,b)=>a.localeCompare(b,'et'))
  const much=enough.sort((a,b)=>done[b].times-done[a].times).slice(0,rules.named)
  const rest=kinds.filter(k=>!(done[k]?.people>=rules.least)),turn=n*rules.named%Math.max(1,rest.length)
  const little=[...rest.slice(turn),...rest.slice(0,turn)].slice(0,rules.named)
  return {week,to:plus(week,6),headline,body,flow,prices:before?compare(before,prices):null,much:abc(much),little:abc(little)}
}

// Writes last week's page if there is none yet. now: the time; prices(): the list as it is now. Returns the page or null.
export function publish(books,now,prices){
  const week=plus(mondayOf(dayOf(now)),-7)
  if(books.page(week))return null
  const from=midnight(week),to=midnight(plus(week,7)),t=books.totals(week,plus(week,6)),list=prices()
  const last=books.pages(1)[0]
  const parts=books.parts(week)
  const page=write({week,parts,fresh:new Set(parts.filter(q=>q.who&&books.since(q.who,from)).map(q=>q.who)),sums:t,done:books.done(from,to),prices:list,before:last?.list})
  return books.keep(week,{...page,list},now)?page:null
}
// When a day begins in Tallinn (UTC+2 or +3).
export function midnight(day){const t=Date.parse(day+'T00:00:00Z');return [3,2].map(h=>t-h*36e5).find(x=>dayOf(x)===day&&dayOf(x-1)!==day)??t-2*36e5}
export const shown=({list,...page})=>page // what the phone gets
