// B2072: the broker as somebody to talk to. Pure rules for the server (server/msg/haggle.mjs), the talk (broker-talk.js) and the
// tests: which homes fit what one looks for, what the broker says about a home, and how the price is haggled over. The lines
// are whole sentences without numbers or names, so that each can have a voice (voice-rules.js); prices stand in the answers.
import {plan} from './plugins/maakler/rules.js'

const seedOf=s=>{let h=11;for(const c of s)h=(Math.imul(h,33)^c.charCodeAt(0))>>>0;return h}
const pick=(list,seed)=>list[seed%list.length]

// ---- What one looks for, and the money there is for it.
export const wishes=[
  {id:'odav',text:'Midagi odavat, peaasi et uks käib kinni',fits:()=>true,by:(a,b)=>a.price-b.price},
  {id:'pere',text:'Mitu tuba, et igaüks saaks ukse kinni panna',fits:l=>l.rooms>=2,by:(a,b)=>b.rooms-a.rooms||a.price-b.price},
  {id:'uhke',text:'Midagi uhket, saun ja terrass',fits:l=>plan(l).sauna||plan(l).terrace,by:(a,b)=>b.price-a.price},
  {id:'vaikne',text:'Kesklinnast eemal, kus on vaikne',fits:l=>l.city!=='Tallinn'||!['Kesklinn','Vanalinn'].includes(l.area),by:(a,b)=>b.m2/b.price-a.m2/a.price}
]
// At most three homes, all within the money when there are such; else the cheapest ones that would fit, and over:true.
export function recommend(list,wish,money){
  const w=wishes.find(q=>q.id===wish)||wishes[0],fit=list.filter(w.fits),can=fit.filter(l=>l.price<=money)
  if(can.length)return {homes:can.sort((a,b)=>w.by(a,b)||a.id.localeCompare(b.id)).slice(0,3),over:false}
  return {homes:fit.sort((a,b)=>a.price-b.price).slice(0,3),over:true}
}
export const hello=['Tere tulemast! Kohvi ei ole, aga kodusid on.','Tere! Istuge, ruutmeetrid ei jookse eest ära.','Tere, tere! Teie näos on kirjas, et üürikorterist on villand.']
export const seek='Mida te otsite? Ausalt, ma olen kõike kuulnud.',budget='Ja kui palju raha selle unistuse taga seisab?'
export const found='Mul on teile kohe midagi näidata. Vaadake neid.',poor='Selle raha eest saab uksemati. Aga need on kõige lähemal.'
export const yours='Mis te ise pakute? Ärge kartke, ma olen kindlustatud.'
export const time='Millal teile sobib? Mina ootan ukse juures, see on mu elukutse.'
export const about='Hea silm! Mida te selle kohta teada tahate?'

// ---- One home: the neighbours, its condition and why it is for sale.
const near=[
  'Naabrid on vaiksed. Üks neist harjutab küll trompetit, aga ainult laupäeviti.',
  'All elab proua, kes teab kõigi pakke, külalisi ja saladusi. Turvasüsteemi pole vaja.',
  'Kõrval elab noormees, kes parandab öösiti tõukse. Ärge küsige, kelle omi.',
  'Naabrimees tervitab alati esimesena. Ka siis, kui te teda ei näe.',
  'Üleval on lapsed. Päeval jooksevad, öösel joostakse neile järele.',
  'Korteriühistu esimees armastab koosolekuid. Tooge kaasa padi.']
const own='Naabreid ei ole, on aed. Aed ei kurda kellegi peale.'
const state={
  worn:['Seinad on sirged, tapeet mitte. Pintsel ja nädalavahetus teevad imet.','Torud on vanad, aga ausad: kui lekib, siis on kohe näha.'],
  fine:['Korras. Eelmine omanik pühkis isegi pööningut.','Elektrijuhtmed on uued, põrand krigiseb ainult ühes kohas.'],
  grand:['Kõik on tipptasemel. Isegi kraan tilgub viisakalt.','Laitmatu. Ma võtan siin jalanõud ära ka siis, kui keegi ei vaata.']
}
const why=[
  'Omanik kolib Hispaaniasse. Nii ta ütles, kohver oli küll väike.',
  'Pärijaid on kolm ja nad ei räägi omavahel. Raha räägib nende eest.',
  'Omanikul sündisid kaksikud ja ruum sai otsa.',
  'Omanik kaotas võtmed nii palju kordi, et otsustas ukse maha müüa.',
  'Lahutus. Tema sai koera, teine sai müügikuulutuse.',
  'Omanik ostis suvila ja unustas linna tagasi tulla.']
export const questions=[{id:'naabrid',text:'Kes on naabrid?'},{id:'seis',text:'Mis seisus see on?'},{id:'miks',text:'Miks see müügis on?'}]
export function answer(l,id){
  const s=seedOf(l.id)
  if(id==='naabrid')return l.floors<=2&&l.floor===1&&l.rooms>=4?own:pick(near,s)
  if(id==='seis')return pick(state[plan(l).worn?'worn':l.cls==='luksus'?'grand':'fine'],s>>>3)
  return pick(why,s>>>5)
}

// ---- The haggling. The server keeps one row for each identity and home: {luck, used, price, deal, until}. luck (0..1) is
// drawn once and stays, so the lowest price one can get is the same however often one asks.
//   soft: how much of the price the owner may let go; about every fourth home has a fixed price.
//   Three offers; each answer comes nearer to the limit. An offer under 60 % of the listed price insults: the talk about this home is
//   over for a day, at the full price. An agreed price holds for an hour.
export const most=3,hour=3600e3,holds=hour,rest=24*hour,rude=.6
export const step=price=>price<500?5:price<5000?10:50
export const round=(n,price)=>Math.round(n/step(price))*step(price)
export function soft(l){const s=seedOf('hind'+l.id);return s%4===0?0:(plan(l).worn?.1:.06)+(s>>>4)%4*.015}
export const limit=(l,luck)=>Math.min(l.price,Math.max(1,round(l.price*(1-soft(l)*(.5+.5*Math.max(0,Math.min(1,luck)))),l.price)))
export const open=(l,luck)=>({luck,used:0,price:l.price,deal:false,until:0})
// The row as it is now: a deal or a sulk whose time is over starts again from the full price, with the same luck.
export const alive=(l,row,now)=>!row?null:row.until&&now>=row.until?open(l,row.luck):row
export const priceNow=(l,row,now)=>{const r=alive(l,row,now);return r?.deal?Math.min(l.price,r.price):l.price}
// Returns {row, kind}: deal (agreed at row.price), counter (row.price is what the broker asks now), firm (this price does not
// move), last (no more offers: row.price or nothing), insult, closed (asked again while it is over).
export function offer(l,was,n,now,luck=0){
  const r={...(alive(l,was,now)||open(l,luck))}
  if(r.deal)return {row:r,kind:'deal'}
  if(r.until&&r.price>=l.price&&r.used>=most)return {row:r,kind:'closed'}
  if(!Number.isSafeInteger(n)||n<1)return {row:r,kind:'closed'}
  if(n>=r.price)return {row:{...r,deal:true,until:now+holds},kind:'deal'}
  if(r.used>=most)return {row:r,kind:'last'}
  if(n<l.price*rude)return {row:{...r,used:most,price:l.price,until:now+rest},kind:'insult'}
  const low=limit(l,r.luck);r.used++
  if(low>=l.price){if(r.used>=most)r.until=now+rest;return {row:r,kind:'firm'}}
  if(n>=low)return {row:{...r,price:n,deal:true,until:now+holds},kind:'deal'}
  r.price=Math.max(low,Math.min(r.price,round(l.price-(l.price-low)*r.used/most,l.price)))
  if(r.used>=most){r.until=now+rest;return {row:r,kind:'last'}}
  return {row:r,kind:'counter'}
}
const says={
  full:['Täishind! Omanik nutab rõõmust, mina ka natuke.'],
  deal:['Kokku lepitud! Kirjutage alla, enne kui omanik ümber mõtleb.','Olgu! Te kauplete nagu mu vanaema turul.'],
  counter:['Oi-oi. Selle peale omanik nutaks. Aga natuke saan ma alla tulla.','Poolel teel võiksime kohtuda, ainult et minu pool on lühem.'],
  firm:['Selle kodu hind on kivisse raiutud. Kivi on ka omaniku oma.','Omanik ütles: mitte sentigi. Ja vaatas mulle väga pikalt otsa.'],
  last:['See on minu viimane sõna. Järgmine sõna on head aega.','Rohkem alla ei saa, muidu maksan ise peale.'],
  insult:['Selle raha eest müün teile uksekella. Kodust me täna enam ei räägi!','Kas see on hind või telefoninumber? Solvav! Tulge homme tagasi.'],
  closed:['Selle kodu hinnast me täna enam ei räägi. Täishind kehtib alati.']
}
export const reply=(kind,l,used=0)=>pick(says[kind]||says.closed,seedOf(l.id)+used)
// What one may offer: a little under what is asked now, well under, and far too little.
export const bids=(l,now)=>[...new Set([.96,.91,.84,.5].map(k=>round(now*k,l.price)))].filter(n=>n>0&&n<now)
export const lines=()=>[...hello,seek,budget,found,poor,yours,time,about,...near,own,...Object.values(state).flat(),...why,...Object.values(says).flat()]
