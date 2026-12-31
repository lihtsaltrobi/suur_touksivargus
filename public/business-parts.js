// B2087: what every kind of business can have besides its own work: a good or bad name, equipment, and surprises. Pure; business-rules.js puts them into the scooter rental, and a later kind takes those that give it a real question.
import {rates,DAY} from './business-rates.js'
import {surprises as rental} from './business-lines.js'
import {surprises as yards} from './yard-lines.js'
import {surprises as cafes} from './cafe-lines.js'
import {surprises as bars} from './bar-lines.js'
import {surprises as ploughs,kitLines as ploughKits} from './plough-lines.js'
import {surprises as repairs,kitLines as repairKits} from './repair-lines.js'
import {surprises as wastes,kitLines as wasteKits} from './waste-firm-lines.js'
import {surprises as hauls,kitLines as haulKits} from './haul-firm-lines.js'
import {moods,who} from './business-staff.js'

export const surprises={...rental,...yards,...cafes,...bars,...ploughs,...repairs,...wastes,...hauls} // yard, cafe, baar, sahk, remont, jaatmed, veod: true marks those of the other kinds (B2091, B2088, B2213, B2106, B2232, B2108, B2115)
const none=()=>{},no=error=>({error})
// ---- What people think of the firm, 0..100: what belongs to a firm people like is treated with care.
export const careOf=b=>1-(b.fame-rates.fame)/100*rates.fameCare
export const known=(b,n)=>{b.fame=Math.max(0,Math.min(100,b.fame+n))}
export const forget=(b,dt,days=rates.fameDays)=>{if(b.fame!==rates.fame)b.fame+=(rates.fame-b.fame)*(1-Math.exp(-dt/(days*DAY)))}
export const fameWord=n=>n>=80?'kõik kiidavad':n>=60?'hea':n>=40?'tavaline':n>=20?'kehv':'halb'

// ---- Equipment: there is room for rates.kits of them, so one has to choose; each stands at the hall.
export const kits={
  big:{name:'Suured akud',line:'Üks aku kestab '+rates.big.rides+' sõitu, mitte '+rates.rides+'. Aku ise maksab ka rohkem.'},
  cart:{name:'Kastiratas',line:'Ühe käiguga tuleb linnast kaks tõuksi: nii sinul kui töötajal.'},
  bench:{name:'Remondipukk',line:'Rattad ja pidurid saavad enne teele minekut korda: katki läheb peaaegu poole vähem.'},
  corner:{name:'Puhkenurk',line:'Pink, teekann ja vari. Töötajad jaksavad päevas rohkem ja nende tuju püsib parem.'}
}
// B2091: the submarine yard has its own; the corner to rest suits both.
export const yardKits={
  robot:{name:'Keevitusrobot',line:'Hoiab kätt, kui keevitajal käsi väriseb. Lekkeid jääb vähem.'},
  basin:{name:'Proovibassein',line:'Surveproov on tasuta, võtab poole vähem aega ja leiab kõik lekked.'},
  hoist:{name:'Teine kraana',line:'Mootor ja sisustus lähevad laeva kolmandiku võrra kiiremini.'},
  corner:kits.corner
}
// B2088: the café's.
export const cafeKits={
  masin:{name:'Suur kohvimasin',line:'Neli kohvi korraga. Leti taga jõutakse kolmandiku võrra rohkem, järjekord on lühem.'},
  kylm:{name:'Külmlett',line:'Supp, võileivad ja koogid peavad päeva kauem vastu. Vähem läheb prügikasti.'},
  terrass:{name:'Terrass',line:'Lauad ja varjud ukse ees. Kuiva ilmaga tuleb rohkem rahvast.'},
  corner:{name:'Tagatuba',line:'Diivan ja teekann. Töötajad jaksavad päevas rohkem ja nende tuju püsib parem.'}
}
// B2213: the bar's.
export const barKits={
  kraanid:{name:'Pikk kraanirida',line:'Kuus kraani reas. Leti taga jõutakse kolmandiku võrra rohkem.'},
  isol:{name:'Paksud seinad',line:'Vill seinas ja topeltuks. Naabrid kuulevad poole vähem.'},
  lava:{name:'Suur lava',line:'Kõrgem lava ja prožektorid. Esineja toob rohkem rahvast.'},
  corner:{name:'Lavatagune',line:'Diivan ja teekann. Töötajad jaksavad õhtul rohkem ja nende tuju püsib parem.'}
}
export const kitsOf=b=>({yard:yardKits,cafe:cafeKits,baar:barKits,sahk:ploughKits,remont:repairKits,jaatmed:wasteKits,veod:haulKits})[b.kind]||kits
export const has=(b,k)=>b.kit.includes(k)
// A thing this release does not know (from a newer one) is worth nothing and does nothing.
const priceOf=k=>rates[k]?.price||0
export const kitWorth=b=>b.kit.reduce((s,k)=>s+Math.floor(priceOf(k)*rates.back),0)
export const acts={
  kit(b,{id},now,luck,note=none){
    if(b.rest)return no('Praegu on kinni · ava uuesti')
    if(typeof id!=='string'||!Object.hasOwn(kitsOf(b),id))return no('?')
    if(has(b,id))return {ok:true}
    if(b.kit.length>=rates.kits)return no('Ruumi on '+rates.kits+' asjale')
    if(b.till<rates[id].price)return no('Kassas ei jätku raha')
    b.till-=rates[id].price;note('kit',-rates[id].price,1);b.kit=[...b.kit,id];return {ok:true}
  },
  sell(b,{id},now,luck,note=none){
    if(!has(b,id))return no('Seda sul ei ole')
    const c=Math.floor(priceOf(id)*rates.back);b.till+=c;note('kit',c,1);b.kit=b.kit.filter(k=>k!==id);return {ok:true}
  },
  // An answer to who turned up. way: 'far' from the phone, else the number of the answer given on the spot.
  meet(b,{id,way},now,luck,note=none,kind){
    const c=b.chance;if(!c||c.id!==id||now>=c.until)return no('Juba läks')
    const s=surprises[id];if(!s)return no('Juba läks')
    const does=way==='far'?s.far[1]:Number.isInteger(way)?s.near[way]?.[1]:null;if(!does)return no('?')
    if(does.bonus&&b.till<rates.bonus)return no('Kassas ei jätku raha')
    const q=b.people.find(q=>q.n===c.n)
    if(does.till){b.till+=does.till*100;note('gift',does.till*100,1)}
    if(does.fame)known(b,does.fame)
    if(does.proud)known(b,kind?.tidy?.(b)?does.proud:Math.round(does.proud/5))
    if(does.mend)kind?.mend?.(b,does.mend)
    if(does.kind)kind?.does?.(b,does.kind,now)
    if(does.raise&&q)q.wage=Math.max(q.wage,Math.min(q.wage+does.raise*100,Math.round(who(b,q).wage*rates.wageMost)))
    if(does.raise&&q&&q.less&&q.wage>=who(b,q).wage*.95)q.less=false
    if(does.bonus){b.till-=rates.bonus;note('bonus',-rates.bonus,1)}
    if(does.mood&&q)moods(q,does.mood)
    b.chance=null;return {ok:true,way}
  }
}
// ---- Surprises. Each is an offer: whoever does not answer loses nothing. They come only to an owner who is in the game with their hands
// free (the page says so, the server keeps the time), one at a time, and wait for hours.
export const waiting=(b,now)=>b.chance&&now<b.chance.until&&surprises[b.chance.id]?b.chance:null
export function surprise(b,now,luck,may=Object.keys(surprises).filter(k=>!surprises[k].yard&&!surprises[k].cafe&&!surprises[k].baar&&!surprises[k].sahk&&!surprises[k].remont&&!surprises[k].jaatmed&&!surprises[k].veod)){
  if(b.chance&&now>=b.chance.until)b.chance=null
  if(b.rest||b.chance||now<b.gap)return null
  const can=may.filter(k=>k!==b.lastChance&&(k!=='raise'||b.people.some(q=>q.all>=20)))
  const id=can[Math.floor(luck()*can.length)];if(!id)return null
  const q=id==='raise'?[...b.people].sort((x,y)=>y.all-x.all)[0]:null
  b.chance={id,until:now+rates.stands,...q&&{n:q.n}};b.lastChance=id;b.gap=now+rates.gap+Math.floor(luck()*rates.gapMore)
  return b.chance
}
