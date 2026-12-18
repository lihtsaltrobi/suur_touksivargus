// B1387: other guests at the tables of eateries, eating, drinking and talking over important things. Who sits where
// comes from the eatery, the table and a 20-minute window of the shared clock, so every player who walks in at the
// same time sees the same people. Pure, for diners.js and the tests.
import {hash} from './chats-rules.js'

const R=Math.PI/2,frac=n=>(n>>>0)/4294967296
// A seat {x,z} in the room, a the heading (a person looks along -sin a, -cos a), y how far the body is lowered to sit
// (hip .91 over a seat of y+.85); top: the height of the table top. People face their table.
const beside=(x,z,dx,y)=>[{x:x-dx,z,a:-R,y},{x:x+dx,z,a:R,y}]
const across=(x,z,dz,y,xs=[x])=>xs.flatMap(sx=>[{x:sx,z:z-dz,a:Math.PI,y},{x:sx,z:z+dz,a:0,y}])
export const layouts={
  // Purksikunn and every shop room with the four plain tables and their stools (shop-art.js room).
  shop:[-3,3].flatMap(x=>[0,2.6].map(z=>({x,z,top:.75,seats:beside(x,z,1.1,-.4)}))),
  // Burgerikunn: four tables between purple booths along the walls (shop-looks.js kunn).
  kunn:[-4.3,4.3].flatMap(x=>[-.8,2.2].map(z=>({x,z,top:.75,seats:across(x,z,.62,-.4)}))),
  // Kringel: one long table for the whole club, benches both sides; parties of a few at four places along it.
  kringel:[-.8,.35,1.5,2.65].map(z=>({x:-3,z,top:.76,seats:beside(-3,z,.95,-.4)})),
  // The roadside café's veranda: six light tables with a bench each side, two places per bench (puhvet-art.js).
  puhvet:[-6.9,-4.6,-2.3,2.3,4.6,6.9].map(x=>({x,z:4.05,top:.79,seats:[3.55,4.55].flatMap(z=>beside(x,z,.62,-.365))})),
  // The eateries from the map: four big tables with a bench on either side, two places per bench (places.js).
  place:[-3.7,3.7].flatMap(x=>[-1,3].map(z=>({x,z,top:.94,seats:across(x,z,1.05,-.35,[x-.42,x+.42])})))
}
// Which layout a shop's room has; the others (a corner shop, the armory, the pharmacy) have no tables to sit at.
export const shopLayout={purks:'shop',kunn:'kunn',kringel:'kringel',puhvet:'puhvet'}

// How busy eateries are through the day (minutes since midnight, the game clock): the share of tables taken.
const rush=[[0,.06],[6,.1],[8,.35],[10,.22],[12,.7],[14,.35],[17,.55],[20,.45],[22,.25],[24,.06]]
export function busy(minutes){
  const h=((minutes/60)%24+24)%24
  for(let i=1;i<rush.length;i++)if(h<=rush[i][0]){const [a,u]=rush[i-1],[b,v]=rush[i];return u+(v-u)*(h-a)/(b-a)}
  return rush[0][1]
}
export const stay=1200
const idOf=id=>[...String(id)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
// The parties at the tables of eatery `id` at t seconds of the shared clock: [{table, seed, lang, people:[{seat,seed}]}].
// Each table has its own window, a little out of step with the others, so they do not all change at once.
export function parties(id,layout,t,minutes){
  const home=idOf(id),share=busy(minutes),out=[]
  layout.forEach((table,i)=>{
    const n=Math.floor((t+i*317)/stay),seed=hash(home+i*7919,n)
    if(frac(seed)>=share)return
    // Mostly two, sometimes one alone, now and then a bigger party, never more than the table seats.
    const r=frac(Math.imul(seed,0x9e3779b1)),size=Math.min(table.seats.length,r<.22?1:r<.72?2:r<.9?3:4)
    // Seats facing each other first, so a pair talks across the table.
    const order=table.seats.map((s,k)=>k).sort((a,b)=>(a%2)-(b%2)||((a>>1)-(b>>1)))
    const pick=size===2?[order[0],order[order.length/2]]:order.slice(0,size)
    out.push({table:i,seed,lang:frac(hash(seed,3))<.25?'ru':'et',people:pick.map((k,j)=>({seat:k,seed:hash(seed,11+j)}))})
  })
  return out
}
// Who of n at a table speaks in the 4-second span at t: from .3 to 3.6 s, then a pause; alone nobody does.
export const span=4
export function turn(seed,t,n){
  const k=Math.floor(t/span),into=t-k*span,h=hash(seed,k)
  return {k,who:n>1?h%n:-1,talking:n>1&&into>=.3&&into<3.6,nod:(h>>>4)%3===0}
}
// How far a hand is lifted to the mouth (0 to 1): a bite or a sip every few seconds, lasting a little over a second.
export function bite(seed,t){
  const cycle=6+seed%5,s=((t+seed%97)%cycle+cycle)%cycle
  return s<1.3?Math.sin(Math.PI*s/1.3):0
}
// What is heard from the next table: the important things people talk about over lunch. Made up, no real people.
export const lines={
  et:['…ja siis otsustati koosolekul, et peab veel ühe koosoleku tegema.',
    '…ma ütlen sulle, kui intressid veel tõusevad, kolin kuuri ja üürin korteri välja.',
    '…ta oli terve nädala kodukontoris. Kodukontor oli Tenerifel.',
    '…aga eelarve läks kõik tõukerataste peale, ära küsi.',
    '…ma pean selle aruande reedeks valmis saama, aga reede on homme.',
    '…mu vennapoeg teeb tehisintellektiga mängu ja seal varastatakse ainult tõukerattaid.',
    '…Raekoja platsil müüakse jälle kuivatatud krokodilli, ma ei teagi, kes seda ostab.',
    '…kui ülemuse auto jälle ära viiakse, siis mina küll midagi ei näinud.',
    '…pidin tõestama, et ma pole robot, ja valisin kolm korda valed foorid.',
    '…võtsin täna kaks kohvi, sest esimene ei usaldanud mind.',
    '…meie idufirma nimi on lihtsalt „Idu“. Investorid on vaimustuses.',
    '…ja siis ta ütles, et Ülemiste tunnel saab enne valmis kui tema remont.',
    '…ära räägi kellelegi, aga ma tean, kus on linna parim tšeburekk.',
    '…ma ei saa aru, miks bussis on alati üks inimene, kes sööb kala.',
    '…kui ma pensionile lähen, ostan kalavaguni ja müün räimi.',
    '…tead, mis on Eesti suvi? Kaks nädalat halba suusailma.'],
  ru:['…а я говорю: парковка в центре дороже, чем обед.',
    '…он сказал, что отчёт готов. Отчёт был не готов.',
    '…на этой неделе три совещания о том, как сократить совещания.',
    '…брат купил самокат, теперь ездит на работу на десять минут дольше.',
    '…главное — не говори начальнику, где мы обедаем.',
    '…в Таллинне две погоды: дождь и почти дождь.']
}
export function overheard(seed,lang,t){
  const list=lines[lang]||lines.et
  return list[hash(seed,Math.floor(t/8))%list.length]
}
