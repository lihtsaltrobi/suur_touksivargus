// B868: shady street types instead of goblins. Now and then someone on the pavement notices you, walks over
// and asks for a smoke (no smoke means a knife and your money, or a stab), picks a quarrel or offers a
// dodgy parcel. More of them in Lasnamäe, Kopli and Ida-Virumaa (poll #19448). Pure rules for shady.js
// and the tests; they notice, chase and give up like the street canvassers (canvass-rules.js step).
export {step,dodging,notice,lose} from './canvass-rules.js'
import {lived} from './street-events-rules.js'

// Ida-Virumaa: everything east of about 26.9° E (projection.js), from Kunda's side to Narva.
export const eastOf=123000
// rob, 2.1.2027: too many of them, above all beside highways, where nobody would stand. One hangs about where people live: at
// least HOUSES houses within NEAR m (street-events-rules.js), by a street that is no main road, no ramp and no fast one.
export const SLOW=50
// The lists of a tile's houses: as drawn, and as they came, for the Old Town's are taken out of the first (oldtown.js).
export const housesOf=t=>[t.blocks,t.sources?.tile,t.sources?.houses].filter(l=>l?.length)
export const loiters=(way,blocks,x,z)=>{
  if(!way.name||way.link||way.ref||way.oneway&&way.width>7||way.limits?.some(l=>l[2]>SLOW))return false
  return blocks.some(l=>lived(l,x,z))
}
// Seconds this player is left alone after one of them: in hot spots less, in other towns longer, none in the country.
// B1711: counted from when the last one has gone (andres: Tõnu asking for a smoke came far too often); was 45 and 240.
export const every={hot:420,town:1200}
export function rate([,city='',district='',quarter='']=[],x=0){
  if(x>eastOf||district==='Lasnamäe linnaosa'||quarter==='Kopli asum')return every.hot
  return city?every.town:0
}
export const kinds=['suits','tüli','kaup']
export const kindOf=seed=>kinds[Math.abs(seed|0)%kinds.length]
export const names=['Tõnu','Vitja','Kalle','Sanja','Raivo','Dima','Ants','Žora']
// What they call out when they notice you.
export const calls={
  suits:['Kuule, sõber! Suitsu on?','Ära üks suits laenaks?','Hei! Suitsu annad?'],
  tüli:['Mis sa vahid?!','Kuule, mis probleem on?','Sa oled vist valel tänaval, ah?'],
  kaup:['Psst… tahad midagi head?','Kuule, mul on sulle üks pakkumine.','Odavalt, ainult täna!'],
}
export const fine={knife:20,stab:25,punch:15,parcel:15}
// The answers to each kind: [label, outcome id]. A peaceful player (p.chill) never meets them.
export const answers={
  suits:[['Anna suits (€1)','give'],['Pole suitsu','none'],['Jookse minema','run']],
  tüli:[['Vabanda','sorry'],['Mis sa ise vahid?','cheek'],['Jookse minema','run']],
  kaup:[['Osta pakk (€'+fine.parcel+')','buy'],['Ei, aitäh','no'],['Jookse minema','run']],
}
// The outcome of an answer: money and health taken, the line said and whether they leave. roll is 0..1:
// the knife comes out for every other "no smoke"; cheek gets a punch two times in three.
export function outcome(kind,id,money,roll=0){
  const r={money:0,health:0,text:'',leave:true}
  if(id==='run')return {...r,text:'Sa pistad jooksu. Selja tagant hüütakse midagi, mida ei taha korrata.'}
  if(kind==='suits'){
    if(id==='give')return money>=1?{...r,money:1,text:'Annad euro suitsuks. „Ait-täh, vennas.“ Ta lonkab minema.'}
      :{...r,text:'Sul pole isegi eurot. „Vaene nagu kirikurott…“ Ta läheb minema.'}
    if(roll<.5)return {...r,text:'„Pole või? Noh, olgu siis.“ Ta sülitab kõrvale ja läheb.'}
    if(money>=fine.knife)return {...r,money:fine.knife,text:'Välja tuleb nuga. „Siis anna raha!“ Ta võtab €'+fine.knife+' ja kaob hoovi.'}
    return {...r,money,health:fine.stab,text:'Välja tuleb nuga. Raha sul pole, nii et ta torkab ja jookseb minema.'}
  }
  if(kind==='tüli'){
    if(id==='sorry')return {...r,text:'„Noh, vaata, et sa mulle rohkem ette ei jää.“ Ta läheb edasi.'}
    if(roll<2/3)return {...r,health:fine.punch,text:'„Mida?!“ Rusikas tuleb enne, kui jõuad midagi öelda.'}
    return {...r,text:'Ta mõõdab sind pilguga, mõtleb ümber ja läheb minema.'}
  }
  if(id==='buy'){
    if(money<fine.parcel)return {...r,text:'„Raha pole? Siis ära raiska mu aega.“ Ta kaob nurga taha.'}
    return {...r,money:fine.parcel,text:'Ostad pruuni paki. Kodus selgub, et seal on pesupulber. Sind tõmmati haneks.'}
  }
  return {...r,text:'„Sinu kaotus.“ Ta pistab paki tagasi jope alla ja läheb.'}
}
// B1922: the last word on one who leaves, as one small number for everybody's page: his way (64ths of a turn) and whether
// he shouts after somebody who ran.
export const parting=(a,ran)=>(ran?128:0)|(Math.round(a/6.2832*64)&63)
export const parted=m=>({a:(m&63)/64*6.2832,ran:!!(m&128),stays:m&128?4:6})
export const shout='Kuhu sa jooksed?!'
