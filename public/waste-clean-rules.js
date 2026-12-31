// B2111: the honest road of the waste firm's story (docs/waste-story.md, „Puhas töö“) and the ends of both roads, pure: the city's great
// contract, what the rival does and what one can do about it, the city's sorting plant whose machines the owner puts in order, its heat and
// power, other towns, and what leads to which end. The state is `aus` of the story's own (waste-story-rules.js); the server keeps it
// (server/waste-story.mjs). Nothing here earns while the owner is away: the plant runs when it is sent to, once a day.
import {offers,payOf,dayNumber,acts,R as FIRM} from './waste-firm-rules.js'
import {known} from './business-parts.js'
import {mix} from './firm-rules.js'
import {DAY} from './business-rates.js'

export const order=['hange','oovalve','ajaleht','plaan','streik','torm','laulupidu']
export const LAST='viimane' // the last evening, of both roads
export const C={
  again:20*36e5,wait:20*60e3,     // the plant once a day; how long a load is on the belt
  works:3,rest:20*36e5,           // loads before the last evening; how long after the mission before it the phone rings
  gap:[2.6*DAY,1.6*DAY],          // from one thing the rival does to the next: so long, and up to so much more
  sort:67,burn:.4,floor:.3,      // euros for a day's load sorted without a fault; what it brings burnt as it is; what is left however wrong the line
  boiler:350,towns:3,             // the boiler; how many towns
  risk:4,calm:1,stop:200          // so many warned risks and somebody says stop; what is left of them after it, and what stopping costs
}
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)

// ---- What is decided on this road, in the shape of waste-story-rules.js decisions (which takes them in). good, power: which end it leads
// to; risk: what somebody warned of, in the words of the list the owner can read.
export const decisions={
  hind:{
    alla:{lean:0,power:1,risk:'Pakkusid linnale hinda, millega ära ei ela',who:{asta:'Alla omahinna. Seda trikki tean mina. Ma leiutasin selle.',virve:'Sa pakkusid alla omahinna. Ma arvutasin kolm korda ja iga kord oli mul kahju.'}},
    aus:{lean:0,good:1,who:{saask:'Aus hind riigihankel. Ma lõikasin selle ajalehest välja.',virve:'Aus hind. Seda numbrit oli kerge kirjutada.'}},
    kallis:{lean:0,power:1,who:{asta:'Sa küsisid rohkem kui mina. Ma ei teadnud, et see on lubatud.'}}
  },
  lubadus:{
    koik:{lean:0,power:1,risk:'Lubasid linnale rohkem, kui auto jõuab',who:{virve:'Sa lubasid tühje kaste ka pühapäeval kell viis. Mina ei lubanud.',asta:'Sa lubasid neile kõike. Nad tulevad selle järele.'}},
    tosi:{lean:0,good:1,who:{kaja:'Sa ütlesid komisjonile, mida sa ei oska. Saalis kukkus pliiats maha.'}},
    vana:{lean:0,who:{virve:'Sa rääkisid komisjonile, mis seni tehtud. Lühike jutt, aga tõsi.'}}
  },
  villem:{
    tee:{lean:0,good:1,who:{asta:'Väike Villem tuli hommikul koju ja küsis, miks meil teed ei pakuta.',saask:'Sa andsid sissetungijale teed. Ta tuli ise mulle rääkima.'}},
    politsei:{lean:0,who:{saask:'Sa helistasid kell kolm öösel. Õige kõne, vale kellaaeg.',asta:'Villem istub ja mõtleb. Talle see ei sobi.'}},
    palka:{lean:0,power:1,who:{asta:'Sa ostsid mu Villemi ära. Kalosside hinnaga.',kolk:'Villem töötab nüüd sinu juures. Mulle ei ole keegi nii palju pakkunud.'}}
  },
  lugu:{
    tosi:{lean:0,good:2,who:{kaja:'Sa rääkisid kõik ära, ka selle, mis sulle endale kaunis ei olnud. Seda lehte loeti kaks korda.',vanahaerra:'Ma lugesin lehte. Minu kohta oli kirjas ainult tõde. Ebaviisakas.'}},
    luik:{lean:0,power:1,who:{kaja:'Sa rääkisid ainult Luigest. Ma märkasin, mis jäi rääkimata.',asta:'Terve lehekülg minust. Pilt oli õnneks ilus.'}},
    vale:{lean:0,power:1,risk:'Valetasid ajalehele oma minevikust',who:{kaja:'Sa ütlesid, et ei ole Vanahärrat kunagi näinud. Mul on teist kahest foto. Kotletiga.'}}
  },
  aeg:{
    koik:{lean:0,power:1,who:{saask:'Kaheksa kausta ja üks daalia. Ma ei teadnud, kuhu käsi panna.',leida:'Sa andsid meid kõiki ära. Mina teeksin sama. Aga ma ütleksin enne.'}},
    hoiata:{lean:0,good:1,who:{leida:'Sa andsid meile ühe öö. Me pesime nõud ja tulime ise.',saask:'Nad tulid ise. Keegi oli neile helistanud. Ma ei küsi, kes.'}},
    kenno:{lean:0,good:1,who:{kenno:'Sa ütlesid Sääsele, et mina tegin ainult saia. See on peaaegu tõsi.',leida:'Mu poeg magas kodus. Selle eest sai sult tänukaart. Allkirjata.'}}
  },
  streik:{
    maksa:{lean:0,good:1,who:{kolk:'Sa maksid neile, mis nad küsisid. Minu omad küsivad nüüd sama.',mari:'Sa andsid inimestele kindad. Soojad. Ma nutsin natuke.'}},
    ise:{lean:0,good:2,who:{mari:'Sa seisid ise tünni ümber ja laulsid. Valesti, aga laulsid.',kolk:'Sa streikisid iseenda vastu. Ma ei ole siiani aru saanud, kes võitis.'}},
    murdjad:{lean:0,power:2,risk:'Tõid streigi ajal võõrad inimesed tööle',who:{kolk:'Sa tõid bussitäie võõraid. Nad tühjendasid valed kastid. Minu omad.',mari:'Võõrad inimesed kolisid kastidega. Suppi ma neile ei andnud. Või andsin, aga lahjat.'}}
  },
  abi:{
    kool:{lean:0,good:1,who:{mari:'Tormi ajal tulid sa kõigepealt kooli juurde. Lapsed joonistasid sind. Kõrvad on suured.'}},
    luik:{lean:0,good:1,who:{asta:'Tormis päästsid sa minu katuse. Ma ei maganud seepärast terve nädala.'}},
    oma:{lean:0,power:1,risk:'Päästsid tormis kõigepealt oma õue ja jätsid linna ootama',who:{kolk:'Tormis sidusid sa kõigepealt oma kastid kinni. Inimlik. Kõik nägid.'}}
  },
  pidu:{
    tops:{lean:0,good:1,who:{kaja:'Sada tuhat topsi ja mitte ühtegi maas. Ma otsisin.',virve:'Topsid pesti ära ja loeti üle. Kaks jäi puudu. Ma tean, kellel nad on.'}},
    rahvas:{lean:0,good:1,who:{mari:'Sa andsid kotid rahvale ja rahvas korjas. Laulu ajal ka. Tenorid kõige rohkem.'}},
    saast:{lean:0,power:1,risk:'Hoidsid laulupeol raha kokku ja jätsid poole tegemata',who:{kaja:'Laulupeo järel oli hommik. Hommikul oli näha, kust sa kokku hoidsid.'}}
  },
  ots:{
    aukodanik:{lean:0,who:{vanahaerra:'Aukodanik. Mulle pakuti seda ka. Ma ei saanud tulla, mul oli aknast minek.',asta:'Sul on ordenipael ja minul on kakskümmend autot. Vahetaks.'}},
    kuningas:{lean:0,who:{asta:'Ma töötan nüüd prügikuninga linnas. Kummardama ma ei hakka.',vanahaerra:'Kuningas. Istu sirgelt. Kroon on raske, eriti see, mis on plekist.'}},
    labidas:{lean:0,who:{vanahaerra:'Labidas sobib sulle. Ma ütlesin seda juba talgutel.',kolk:'Üks auto, üks leping, üks labidas. Mina alustasin ka nii. Ma olen siiani seal.'}}
  }
}

// ---- The tender. What the committee weighs: the price, the promise, the good name and how the firm's days have been. Nobody is left without
// work: at the least it is the edge of the city.
export const cities={terve:{name:'terve linn',take:1},pool:{name:'pool linna',take:.88},aar:{name:'linna äär',take:.76}}
const paid={alla:.84,aus:1,kallis:1.14}
export function tender(chose,{fame=50,late=0}={}){
  const n=({alla:2,aus:1,kallis:-.5}[chose.hind]??0)+({koik:1.5,tosi:1,vana:0}[chose.lubadus]??0)+(fame>=80?1.5:fame>=60?1:fame>=40?0:-1)+(late?-1:.5)
  return n>=2.5?'terve':n>=1?'pool':'aar'
}
// What the server adds to the mission's choices.
export const answers=(chose,part,pick,b)=>part==='lubadus'?{linn:tender({...chose,lubadus:pick},b)}:null

// ---- The plant: four machines in the order the owner puts them, and the load of the day. before: [the one, the other, how much is lost
// when it does not come before it, what is seen on the belt].
export const machines={soel:{name:'Sõel',line:'Raputab liiva ja toidu välja'},magnet:{name:'Magnet',line:'Võtab raua, ka selle, mida ei oleks vaja'},ohk:{name:'Õhk',line:'Puhub paberi ja kile lendu'},kasi:{name:'Käed',line:'Neli inimest ja üks raadio'}}
const wet=['soel','ohk',.2,'Märg paber ei lennanud. Ta ainult ohkas.'],iron=['magnet','kasi',.15,'Käed said plekist kriimu. Magnet oleks pidanud ees olema.']
export const loads={
  tava:{name:'Tavaline teisipäev',line:'Märg, segamini ja natuke kurb.',before:[wet,iron,['soel','magnet',.12,'Magnet püüdis rauda läbi pudru.'],['ohk','kasi',.12,'Käed püüdsid lendavat kilet.']]},
  lehed:{name:'Sügislehed',line:'Pool koormat on vaher. Lehed katavad kõik kinni.',before:[['ohk','soel',.3,'Lehed ummistasid sõela.'],['ohk','magnet',.2,'Magnet nägi ainult vahtralehti.'],['soel','magnet',.1,'Magnet püüdis rauda läbi liiva.'],iron]},
  pudelid:{name:'Peojärgne pudel',line:'Klaas, klaas ja üks king. Raputada ei tohi.',before:[['kasi','soel',.35,'Sõel tegi pudelitest liiva.'],wet,['soel','magnet',.1,'Magnet püüdis korke ükshaaval.'],['magnet','ohk',.1,'Õhk puhus korgid laiali.']]},
  naelad:{name:'Remondipuru',line:'Lauad, krohv ja viis kilo naelu.',before:[['magnet','soel',.35,'Naelad jäid sõela kinni. Sõel tegi häält.'],['magnet','kasi',.15,'Naelad leidsid käed üles.'],['soel','ohk',.15,'Krohvitolm lendas. Kõik on valged.'],['ohk','kasi',.1,'Käed püüdsid lendavat kilet.']]},
  papp:{name:'Kingituste kastid',line:'Karbid karpide sees. Mõni on isegi tühi.',before:[['kasi','soel',.25,'Suur karp jäi sõela peale istuma.'],['ohk','soel',.25,'Pakkepaber ummistas sõela.'],['kasi','ohk',.15,'Õhk ei jaksanud tervet karpi tõsta.'],['soel','magnet',.1,'Magnet püüdis pakkepaelu.']]},
  lumi:{name:'Lumi ja lörts',line:'Koorem kaalub kaks korda rohkem ja pool sellest on vesi.',before:[['soel','ohk',.3,'Märg paber ei lennanud. Ta ainult ohkas.'],['kasi','ohk',.2,'Jäine papp tuli enne käsitsi lahti murda.'],['magnet','kasi',.15,'Jäine plekk hammustas.'],['soel','magnet',.12,'Magnet korjas jääd, mille sees oli nael.']]}
}
export const loadOf=day=>Object.keys(loads)[mix(day,411)%6]
export const isLine=l=>Array.isArray(l)&&l.length===4&&Object.keys(machines).every(k=>l.includes(k))
// {share: 0..1, faults: [what was seen]}
export function sorted(load,line){
  const bad=loads[load].before.filter(([a,b])=>line.indexOf(a)>line.indexOf(b))
  return {share:Math.max(C.floor,1-bad.reduce((n,q)=>n+q[2],0)),faults:bad.map(q=>q[3])}
}
// What cannot be sorted is burnt: warm houses, power, or one's own electric lorries. Euros of a whole day's rest.
export const sells={soe:{name:'Soe',line:'Radiaatoritesse'},vool:{name:'Vool',line:'Võrku'},oma:{name:'Oma autodele',line:'Elektriautod laevad tasuta'}}
export const energy=(k,day,volts=0)=>k==='oma'?volts*9:7+mix(day,k==='soe'?77:78)%19
export const energyWord=n=>n>=20?'hea hind':n>=13?'tavaline hind':n>0?'kehv hind':'ei ole, mida laadida'

// ---- Other towns. together: with those who already work there; under: under their price until they give up. Only the last one is warned of.
export const towns={paide:'Paide',rakvere:'Rakvere',haapsalu:'Haapsalu'}
export const hows={
  osta:{name:'Osta kohalik firma ära',cost:400,brings:10,power:1},
  koos:{name:'Tehke kohalikega pooleks',cost:150,brings:6,good:1},
  alla:{name:'Küsi vähem, kuni nad alla annavad',cost:80,brings:9,power:1,risk:'Surusid väikese linna vedaja hinnaga välja',warn:'Virve: „Väikeses linnas mäletatakse kauem.“'}
}

// ---- What the rival does, or the city. ways: {text, warn: what somebody says beforehand, and it is a risk then}.
export const visits={
  rehvid:{title:'Rehvid on tühjad',text:'Hommikul seisavad kõik autod põlvili. Ventiilide peal on väikesed valged kleepsud luigega.',
    ways:{pump:{text:'Laena pump ja pumpa · €35'},valva:{text:'Jäta üks auto ööpäevaks valvesse, tuled peal'},vastu:{text:'Lase Luigel ka rehvid tühjaks',warn:'Virve: „Siis on teid juba kaks.“'}}},
  kuuldus:{title:'Linn räägib',text:'Kuuldus käib, et sinu autod viivad prügi metsa. Kuuldusel on Proua Asta hääl.',
    ways:{uksed:{text:'Tee lahtiste uste päev, kohv ja kringel · €45'},vaiki:{text:'Ära vasta. Las räägivad'},vastu:{text:'Räägi Asta kohta midagi hullemat',warn:'Virve: „Mis suust välja läheb, seda tagasi ei sorteeri.“'}}},
  sildid:{title:'Kastidel on valed sildid',text:'Öösel on keegi sildid ära vahetanud. Klaasi peal seisab „Kala“ ja kala peal „Paber“.',
    ways:{kasi:{text:'Sorteerige käsitsi ümber. Üks auto seisab ööpäeva'},jaam:{text:'Maksa jaamale segaprügi hind · €45'},vastu:{text:'Vii kogu koorem Luige värava ette',warn:'Töötaja: „Ülemus, seal on kaamera.“'}}},
  alla:{title:'Proua Asta küsib vähem',text:'Su kõige suurem klient sai kirja. Kirjas on luik ja number, mis on sinu omast väiksem.',
    ways:{hind:{text:'Tee kliendile soodsam kuu · €50'},lase:{text:'Las läheb. Head teed'},raamat:{text:'Näita kliendile oma raamatut'}}},
  kontroll:{title:'Linn tuleb vaatama',text:'Kontrolör seisab värava taga. Tal on kiiver, tahvel ja väga vaba päev.',
    ways:{naita:{text:'Näita kõike, ka seda nurka'},homme:{text:'Palu tal homme tulla'},kringel:{text:'Pane tahvli peale kringel ja ümbrik · €60',warn:'Virve: „Kringel on lahkus. Ümbrik on paragrahv.“'}}}
}
// Before the last evening, and only when a row of warned risks lies behind one.
export const STOP='hoiatus'
visits[STOP]={title:'Virve paneb vihiku lauale',text:'„Ma hoiatasin iga kord. Siin nad on, reas. Kui sa nüüd ei peatu, siis ma ei saa enam midagi teha. See on viimane kord, kui ma seda ütlen.“',
  ways:{peatu:{text:'Peatu ja maksa kõik klaariks · €'+C.stop},edasi:{text:'Lase edasi',warn:'Virve: „Siis kaotad sa kõik. Ma ütlen seda selgelt.“'}}}
export const waysOf=p=>!p.event?[]:Object.entries(visits[p.event.id].ways).map(([id,q])=>({id,text:q.text,...q.warn&&{warn:q.warn}}))

// ---- The state. risks: what was done against a warning, in words; line: the machines as they stand; order: the load on the belt.
export const fresh=now=>({city:'',towns:{},boiler:false,line:['kasi','ohk','magnet','soel'],order:null,last:0,works:0,event:null,next:now+C.gap[0],nr:0,risks:[],good:0,power:0,fallen:false,stopped:false,tale:'',faults:[]})
const kinds=['rehvid','kuuldus','sildid','alla','kontroll']
const wait=n=>C.gap[0]+C.gap[1]*((mix(n,53)%100)/100)
const risky=(p,text)=>({...p,risks:[...p.risks,text].slice(-12)})
const both=(p,q)=>({...p,good:p.good+(q?.good||0),power:p.power+(q?.power||0)})
// Somebody comes when their time has come, one at a time, and only once the city's contract is there. open: something of the story waits.
export function notice(p,now,seed=0){
  if(p.event||!p.city||now<p.next)return p
  return {...p,event:{id:kinds[mix(seed+p.nr,17)%5],at:now},nr:p.nr+1,next:now+wait(seed+p.nr)}
}
// {p, till: cents to take, fame, down: a lorry for a day, contract: one is lost, said} or {error}
export function meet(p,way,now,{fame=50,late=0}={}){
  const id=p.event?.id;if(!id||!own(visits[id].ways,way))return {error:'Keegi ei oota sind praegu'}
  const o={till:0,fame:0},w=visits[id].ways[way],e={...p,event:null,next:Math.max(p.next,now+DAY)},bad=t=>risky(both(e,{power:1}),t)
  if(id===STOP){
    if(way==='peatu')return {...o,p:{...e,stopped:true,risks:p.risks.slice(-C.calm)},till:C.stop*100,fame:2,said:'Virve tõmbas ridadele joone alla. Kviitung nurrus. Seda juhtub harva, mõlemat.'}
    return {...o,p:{...e,fallen:true},said:'Virve pani vihiku kinni. Ta ei öelnud enam midagi, ja see oli kõige hullem.'}
  }
  if(id==='rehvid'){
    if(way==='pump')return {...o,p:e,till:3500,said:'Pump tegi häält nagu vihane luik. Kõik autod seisavad jälle püsti.'}
    if(way==='valva')return {...o,p:both(e,{good:1}),down:true,fame:1,said:'Auto valvas terve öö. Hommikul oli ventiili peal kleeps: „Vabandust.“'}
    return {...o,p:bad('Lasid Luige rehvid tühjaks'),fame:-3,said:'Luige autod seisid ka põlvili. Naabrid ütlesid, et nüüd on see juba tants.'}
  }
  if(id==='kuuldus'){
    if(way==='uksed')return {...o,p:both(e,{good:1}),till:4500,fame:5,said:'Kohale tuli kolmkümmend inimest. Metsa ei leidnud keegi. Kringlit ka enam mitte.'}
    if(way==='vaiki')return {...o,p:e,fame:-5,said:'Sa ei vastanud. Kuuldus sai väsinud, aga mitte kohe.'}
    return {...o,p:bad('Levitasid Proua Asta kohta kuuldust'),fame:-2,said:'Sinu kuuldus läks kiiremini kui tema oma. Nüüd ei usu inimesed kumbagi.'}
  }
  if(id==='sildid'){
    if(way==='kasi')return {...o,p:both(e,{good:1}),down:true,fame:2,said:'Õhtuks oli kala kala juures. Üks auto lõhnab nüüd arusaadavamalt.'}
    if(way==='jaam')return {...o,p:e,till:4500,said:'Jaam võttis kõik vastu ja kirjutas arvele: „Huvitav.“'}
    return {...o,p:bad('Viisid koorma Luige värava ette'),till:-3000,fame:-3,said:'Kala jõudis Luigeni. Kaamera ka jõudis. Sinuni.'}
  }
  if(id==='alla'){
    if(way==='hind')return {...o,p:e,till:5000,said:'Klient jäi. Ta ütles, et luik kirjas oli nagunii viltu.'}
    if(way==='lase')return {...o,p:e,contract:true,said:'Klient läks. Kahe nädala pärast helistas ta ja küsis, kas sa oled ikka olemas.'}
    // An open book is worth as much as what stands in it.
    return fame>=65&&!late?{...o,p:both(e,{good:1}),fame:2,said:'Klient luges raamatu läbi ja küsis, kas sellele tuleb järg. Ta jääb.'}:{...o,p:e,contract:true,said:'Klient luges raamatust, mitu päeva kastid seisid. Ta läks. Raamatu andis tagasi.'}
  }
  if(way==='naita')return late?{...o,p:both(e,{good:1}),till:4000,said:'Kontrolör leidis nurga, kus kast ootas teist päeva. Trahv oli viisakas.'}:{...o,p:both(e,{good:1}),fame:4,said:'Kontrolör ei leidnud midagi. Ta oli natuke solvunud ja kirjutas „eeskujulik“.'}
  if(way==='homme')return {...o,p:e,fame:-3,said:'Ta tuli homme. Homme oli ta juba kahtlustav.'}
  return {...o,p:bad('Panid kontrolöri tahvlile ümbriku'),till:6000,said:'Kontrolör sõi kringli ära ja ümbriku pani taskusse. Tahvlile kirjutas ta ainult kellaaja.'}
}

// ---- The owner sends a load through, once a day. line: the order of the machines, or null: everything into the fire. to: what the rest goes for.
export function run(p,{line,to},now){
  if(!p.city)return {error:'Jaam ei ole veel sinu käes'}
  if(p.order)return {error:'Lint juba jookseb'}
  if(now-p.last<C.again)return {error:'Tänane koorem on läbi. Uus tuleb homme'}
  if(line!==null&&!isLine(line))return {error:'Igat masinat on vaja üks kord'}
  if(line===null&&!p.boiler)return {error:'Katelt ei ole veel'}
  if(p.boiler&&!own(sells,to))return {error:'Vali, kuhu soe läheb'}
  const day=Math.floor(now/DAY)
  p={...p,last:now,order:{line,to:p.boiler?to:'',load:loadOf(day),day,until:now+C.wait},...line&&{line:[...line]}}
  return {p:line?p:risky(both(p,{power:1}),'Lasid kõik sorteerimata katlasse'),said:line?'Lint läks käima. Raadio ka.':'Kõik läks katlasse. Korsten kirjutas taevasse, et kõik läks katlasse.'}
}
// What a load brings, euros: {sort, heat, towns, share, faults}.
export function brings(p,chose,volts=0){
  const {line,to,load,day}=p.order,s=line?sorted(load,line):{share:0,faults:[]},take=cities[p.city].take*(paid[chose.hind]||1)
  return {sort:Math.round(C.sort*(line?s.share:C.burn)*take),heat:p.boiler&&to?Math.round(energy(to,day,volts)*(line?1:1.3)):0,towns:line?Object.values(p.towns).reduce((n,how)=>n+hows[how].brings,0):0,...s}
}
// The belt has stopped: {p, cents, fame, said} or null.
export function back(p,chose,volts,now){
  if(!p.order||now<p.order.until)return null
  const b=brings(p,chose,volts),n=b.sort+b.heat+b.towns,fine=p.order.line&&!b.faults.length
  const said=(p.order.line?fine?'Lint jooksis puhtalt. ':b.faults[0]+' ':'Põles hästi ja paistis kaugele. ')+'Kassasse tuli '+n+' eurot.'
  return {p:{...p,order:null,works:p.works+1,tale:said,faults:b.faults},cents:n*100,fame:fine?1:p.order.line?0:-3,said}
}
export function buy(p,what,done){
  if(what!=='katel')return {error:'Seda ei saa praegu teha'}
  if(!p.city)return {error:'Jaam ei ole veel sinu käes'}
  if(p.boiler)return {error:'Katel on juba olemas'}
  return {p:{...p,boiler:true},till:C.boiler*100,volts:true,said:'Katel on kohal. Ta mahub hoonesse, kui uks ära võtta. Elektriautosid saab nüüd ka laadida.'}
}
export function town(p,{id,how},done){
  if(!done.includes('plaan'))return {error:'Enne tee linnas asjad korda'}
  if(!own(towns,id)||!own(hows,how))return {error:'Seda ei saa praegu teha'}
  if(p.towns[id])return {error:'Seal oled sa juba'}
  const h=hows[how];p=both({...p,towns:{...p.towns,[id]:how}},h);if(h.risk)p=risky(p,h.risk)
  return {p,till:h.cost*100,fame:how==='alla'?-3:how==='koos'?2:0,said:towns[id]+(how==='koos'?' on nüüd pooleks. Kohalik juht tõi suitsulesta.':how==='osta'?' on sinu. Kohalik juht andis võtmed ja ühe kassi.':' andis alla. Kohalik juht ei öelnud head aega.')}
}

// ---- A mission of this road is won: {p, cents, said}. The two one is called out to can be done again, for half.
export const jobs={oovalve:{pay:46},torm:{pay:54}}
export function done(p,id,chose,first,now){
  const said=[];let cents=0
  if(id==='hange'&&first){const city=own(cities,chose.linn)?chose.linn:'aar';p={...p,city,next:now+C.gap[0]};said.push('Sinu on '+cities[city].name+', ja linna vana sorteerimisjaam. Võti on roostes, aga keerab.')}
  if(own(jobs,id)){
    if(!first){cents=Math.round(jobs[id].pay*(p.city?1:.5))*50;said.push('Linn maksis väljakutse eest '+cents/100+' eurot.')}
    p={...p,again:{...p.again,[id]:now+C.again}}
  }
  return {p,cents,said}
}
export const mayAgain=(p,id,list,now)=>!!p&&own(jobs,id)&&list.includes(id)&&now>=(p.again?.[id]||0)

// ---- What leads to which end, on both roads. chose: everything decided; p: `aus`, on the family's road null.
// good and power of the family's road, and what was warned of there, in the family missions' own words.
const family={
  'amet:kenno':{power:1,risk:'Võtsid Kenno plaani, kuigi valvurid olid ärkvel'},'kastid:tagasi':{good:1},'luik:raagi':{good:1},'luik:hirm':{power:1,risk:'Lasid Kennol poodnikke hirmutada'},
  'tasu:raha':{power:1},'tasu:sai':{good:1},'jagu:koik':{power:1,risk:'Tahtsid Proua Astalt tervet linna'},'jagu:pool':{good:1},'raha:ise':{risk:'Pidasid musta raamatut ise'},
  'kahtlus:koik':{power:1,risk:'Lõid rusikaga lauale ja küsisid kõigilt korraga'},'saatus:andeks':{good:1},'saatus:laev':{power:1},'saatus:saask':{good:1},
  'lopp:ise':{power:3},'lopp:jagas':{power:1,good:1},'lopp:kenno':{good:2},'lopp:valja':{good:3}
}
const marks=chose=>Object.entries(chose||{}).map(([k,v])=>decisions[k]?.[v]||family[k+':'+v]).filter(Boolean)
export const warned=Object.fromEntries(Object.entries(family).filter(([,q])=>q.risk))
export const risksOf=(chose,p)=>p?.stopped?p.risks:[...marks(chose).map(q=>q.risk).filter(Boolean),...p?.risks||[]]
export function scales(chose,p){const n=k=>marks(chose).reduce((s,q)=>s+(q[k]||0),0)+Math.min(4,p?.[k]||0);return {good:n('good'),power:n('power')}}
// The ends held out on the last evening: one that somebody's days lead to, both when they do not say; and only the spade for who drove on.
export function offered(chose,p){
  if(p?.fallen)return ['labidas']
  const {good,power}=scales(chose,p);return [...good>=power-1?['aukodanik']:[],...power>=good-1?['kuningas']:[]]
}
// Virve's last word waits before the last evening of whoever has a row of risks behind them.
export const mustStop=(chose,p)=>!p?.stopped&&!p?.fallen&&risksOf(chose,p).length>=C.risk
export const riskWords=['Virve ei ole midagi üles kirjutanud.','Virve kirjutas ühe rea.','Virve kirjutas teise rea ja teritas pliiatsit.','Virvel on kolm rida ja väga vaikne nägu. Veel üks, ja ta tuleb rääkima.','Virve hoiab vihikut käes.']
// What the last evening's mission knows beforehand.
export const hints=(chose,p)=>{const l=offered(chose,p);return {seis:l.length>1?'valik':l[0]}}
export const left=(p,list)=>order.every(id=>list.includes(id))&&!list.includes(LAST)?Math.max(0,C.works-p.works):0

// ---- The ends, as the firm feels them and as the town sees them (b.lopp). The firm goes on after every one.
export const ends={
  aukodanik:{name:'Aukodanik',line:'Õue ees seisab pronksist prügikast. Abilinnapea pidas kõne ja unustas nime, aga kast on kaunis.'},
  kuningas:{name:'Prügikuningas',line:'Katusel on plekist kroon. Öösel põleb tuli selle sees ja kajakad teretavad.'},
  labidas:{name:'Labida juures tagasi',line:'Üks auto, üks leping ja labidas seina ääres. Kolk tõi saia. Homme on teisipäev.'}
}
export const effects={
  'villem:palka'(b){known(b,-1);return 'Väike Villem käib nüüd sinu kalossides.'},
  'lugu:tosi'(b){known(b,8);return 'Lehte loeti kaks korda. Hea nimi kasvab.'},
  'lugu:luik'(b){known(b,3);return ''},
  'lugu:vale'(b){known(b,4);return 'Lugu tuli kena. Virve luges ja ei öelnud midagi.'},
  'streik:maksa'(b,now,note){b.till-=8000;note('bonus',-8000,1);known(b,3);return 'Kindad ja palk maksid 80 eurot.'},
  'streik:ise'(b){known(b,6);return 'Terve tänav laulis kaasa.'},
  'streik:murdjad'(b){known(b,-6);return 'Kastid said tühjaks. Tänav vaatab teisele poole.'},
  'abi:kool'(b){known(b,4);return ''},'abi:luik'(b){known(b,2);return ''},'abi:oma'(b){known(b,-5);return 'Õu jäi terveks. Linn nägi, kelle õu.'},
  'pidu:tops'(b,now,note){b.till-=4000;note('damage',-4000,1);known(b,6);return 'Topside pesu maksis 40 eurot.'},'pidu:rahvas'(b){known(b,5);return ''},'pidu:saast'(b){known(b,-6);return ''},
  'ots:aukodanik'(b){b.lopp='aukodanik';known(b,20);return 'Õue ette pandi pronksist prügikast.'},
  'ots:kuningas'(b){
    b.lopp='kuningas';const n=dayNumber(b.day),l=offers(b,n).sort((p,q)=>payOf(q,'tava')-payOf(p,'tava')).slice(0,Math.min(2,FIRM.deals-b.deals.length))
    for(const p of l)b.deals.push({p,price:'tava',due:n+1,late:0,done:0,m:0,quiet:n+9});return 'Katusele pandi kroon.'+(l.length?' Kliendid tulid ise.':'')
  },
  // One lorry, one contract and one person stay, and no more in the till than one began with. What is owed is let go.
  'ots:labidas'(b,now){
    b.lopp='labidas';b.rounds=b.rounds.filter(r=>r.who<0)
    const kept=b.lorries.find(l=>b.rounds.some(r=>r.m===l.i))||b.lorries.find(l=>l.gift)||b.lorries[0],n=dayNumber(b.day)
    b.lorries=b.lorries.filter(l=>l===kept||b.rounds.some(r=>r.m===l.i))
    const deal=b.rounds.length?null:[...b.deals].sort((x,y)=>payOf(x.p,x.price)-payOf(y.p,y.price))[0]
    for(const d of b.deals)if(d!==deal&&!b.rounds.some(r=>r.ids.includes(d.p)))b.after[d.p]=n+FIRM.again
    b.deals=b.deals.filter(d=>d===deal||b.rounds.some(r=>r.ids.includes(d.p)));for(const d of b.deals)d.m=0
    for(const q of b.people.slice(1))acts.fire(b,{n:q.n},now)
    b.till=Math.max(0,Math.min(b.till,FIRM.cash));b.fame=Math.min(b.fame,40);return 'Alles jäi üks auto, üks leping ja labidas.'
  }
}
