// B2110: the mafia road of the waste firm's story (docs/waste-story.md, „Tere tulemast perekonda“), pure: one's steps in the family, the
// black money and the books, how warm it gets and what comes of that, what a mistake costs, and who of three talks to inspector Sääsk.
// The state is `pere` of the story's own (waste-story-rules.js); the server keeps it (server/waste-story.mjs) and never tells who the
// traitor is: one finds it out by telling each something else and seeing which of it comes back.
// Black money is whole euros and pays for nothing: it becomes one's own only through the firm's till, a little at a time.
import {offers,payOf,dayNumber,acts,R as FIRM} from './waste-firm-rules.js'
import {who as staffOf} from './business-staff.js'
import {known} from './business-parts.js'
import {DAY} from './business-rates.js'

export const order=['istung1','kaovad','pohi','istung2','kaitse','lepe','istung3','reetur']
export const ranks=['','Jooksupoiss','Usaldatud','Peremees']
export const rankOf=done=>done.includes('istung3')?3:done.includes('istung2')?2:done.includes('istung1')?1:0
export const F={
  again:20*36e5,works:3,         // a job once more; so much done as the boss before the last meeting
  repeat:.5,                     // a job done again brings half
  cool:18,tamed:26,              // degrees of heat gone in a day; when the traitor works for the family
  most:100,start:{pealt:35,otsing:60,reid:85},calm:3*DAY, // from here on somebody comes, and not the same one again for some days
  shut:4*DAY,fine:300,hush:.3,          // after a raid the books are under a lamp; what they want to find at least, else the till makes it up; what keeping quiet about more than the books bear costs
  least:40,look:7,               // the books bear at least so much a day; the firm's own days they are measured by
  over:42,                       // heat for a day's books twice as full as they bear
  jar:1500,                      // the sauerkraut jar holds no more
  leak:11,                       // heat when the inspector was told beforehand
  order:{wait:20*60e3},near:.55  // how long one's people are out; heat of it while the gang holds a district
}
// What a job brings into the jar and how warm it makes it. lepe is done once.
export const jobs={kaovad:{black:130,heat:8},pohi:{black:170,heat:12},kaitse:{black:150,heat:9}},once={lepe:{black:300,heat:13}}
// What the boss sends people to do, once a day.
export const orders={
  kastid:{name:'Tõstke mõni konteiner ümber',black:60,heat:6},
  kaitse:{name:'Käige kaitse all olijad läbi',black:75,heat:8},
  kaup:{name:'Tooge sadamast kaup ära',black:100,heat:12}
}
// ---- The three whom one may tell something, and one of whom tells it on. sign: what lies in the inspector's car when it is they.
export const suspects={
  kenno:{name:'Kenno',whom:'Kennole',sign:'prillid'},
  kolk:{name:'Kolk',whom:'Kolgile',sign:'sai'},
  tootaja:{name:'Töötaja',whom:'oma töötajale',sign:'kinnas'}
}
const list=Object.keys(suspects),own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
// Who was treated worst is likeliest, but nobody is out of it.
export const weights=c=>({
  kenno:2+(c.kapp==='politsei'?2:0)+(c.kapp==='peida'?1:0)+(c.toost==='leida'?2:0)+(c.amet!=='kenno'?1:0),
  kolk:3+(c.peatus==='tee'?1:0)+(c.amet!=='kolk'?1:0),
  tootaja:2+(c.teene==='tee'?1:0)+(c.virve==='vana'?1:0)+(c.koht==='mooda'?1:0)+(c.kapp==='kennole'?1:0)
})
export function draw(chose,luck){
  const w=weights(chose),all=list.reduce((n,k)=>n+w[k],0);let v=luck*all
  for(const k of list)if((v-=w[k])<0)return k
  return list.at(-1)
}
// ---- What is decided on this road, in the shape of waste-story-rules.js decisions (which takes them in).
const told=(k,to)=>({lean:0,who:{[k]:to}})
export const decisions={
  amet:{
    kenno:{lean:0,who:{kenno:'Sa võtsid minu plaani. Minu! Ma ütlesin emale.',leida:'Sa kuulasid Kennot. Üks kord võib.'}},
    leida:{lean:0,who:{leida:'Sa tegid nii, nagu mina ütlesin. Sellepärast oledki terve.',kenno:'Sa kuulasid ema, mitte mind.'}},
    kolk:{lean:0,who:{kolk:'Sa andsid mulle tööd ja kolmandiku. Kolmas kott on jälle täis.',vanahaerra:'Sa tõid Kolgi lauda. Ma jälgin.'}}
  },
  vanne:{
    vaiki:{lean:0,who:{vanahaerra:'Ma küsisin, mida sa Sääsele ütled. Sa ei öelnud midagi. Hea vastus.'}},
    kohv:{lean:0,who:{saask:'Sa lubasid mulle perekonna ees kohvi. See jõudis minuni.'}},
    pakk:{lean:0,who:{leida:'Sa ütlesid lauas, et räägid Sääsele ainult prügist. Ma naersin.'}}
  },
  kastid:{
    alles:{lean:0,who:{kenno:'Need kastid värvisime meie. Mul on püksid siiani rohelised.',asta:'Sinu õues on kaksteist minu kasti. Ma loen neid iga päev.'}},
    tagasi:{lean:0,who:{asta:'Sa tõid kastid tagasi, lehv peal. Väga ebaviisakas viisakus.',vanahaerra:'Lehviga. Ma ei tea, kas ma peaks naerma.'}},
    kolgile:{lean:0,who:{kolk:'Minu aia taga seisis hommikul võõraid kaste. Mind kuulati üle.',saask:'Kolk ei tundnud neid kaste. Ma peaaegu uskusin.'}}
  },
  teab1:{kenno:told('kenno','Sa ütlesid mulle, mis kell auto läheb. Mulle öeldakse harva kellaaegu.'),kolk:told('kolk','Sa rääkisid mulle väravast. Ma ei küsinud, sa rääkisid ise.'),tootaja:told('vanahaerra','Sinu töötaja teadis, kus topeltpõhi on.'),keegi:told('vanahaerra','Topeltpõhjast ei teadnud keegi. Nii elab kauem.')},
  raha:{
    leida:{lean:0,who:{leida:'Raha on minu juures. Kartulisalati taga, kui sa küsid.',kenno:'Ema annab mulle nüüd taskuraha. Kviitungi vastu.'}},
    vana:{lean:0,who:{vanahaerra:'Sa usaldasid raha minu kätte. Neljandik jäi sinna.'}},
    virve:{lean:0,who:{virve:'Must vihik on minu käes. Kolmas värv, mul hakkavad riiulid otsa saama.'}},
    ise:{lean:0,who:{vanahaerra:'Sa pead oma raamatut ise. Julge. Või laisk.'}}
  },
  luik:{
    raagi:{lean:0,who:{leida:'Sa valisid jutu. Jutt on odavam kui aknaklaas.',asta:'Sa saatsid enne kirja. Kommetega inimene.'}},
    hirm:{lean:0,who:{kenno:'Sa lasid mul neid hirmutada! Ma tegin hääle ka.',asta:'Sinu Kenno karjus mu väravas. Koer hakkas nutma.'}}
  },
  teab2:{kenno:told('kenno','Sa ütlesid mulle poe nime. Ma kirjutasin selle käe peale.'),kolk:told('kolk','Sa ütlesid mulle summa. Suur summa.'),tootaja:told('leida','Su töötaja teadis, mis päeval te seal käite.'),keegi:told('vanahaerra','Kaitsest ei rääkinud sa kellelegi.')},
  tasu:{
    raha:{lean:0,who:{leida:'Poemehelt võtsid sa raha. Tema naine käib minuga ühes kooris.'}},
    sai:{lean:0,who:{vanahaerra:'Terve öö tööd ühe saiakese eest. Rahvas räägib sellest. Hästi.'}},
    leping:{lean:0,who:{kolk:'Kaitse eest prügileping. Seda oleks pidanud mina välja mõtlema.'}}
  },
  teab3:{kenno:told('kenno','Sa ütlesid mulle, kumma teega me läheme. Ma ei öelnud emalegi.'),kolk:told('kolk','Mina teadsin, mitu kasti sul autos on.'),tootaja:told('vanahaerra','Sinu töötaja teadis tagavarakohta.'),keegi:told('leida','Leppe ööl ei teadnud meist keegi, kuhu sa sõidad.')},
  jagu:{
    pool:{lean:0,who:{asta:'Pool ja pool. Sa oleks minuga hakkama saanud, kui Kenno oleks vait olnud.',vanahaerra:'Pool linna. Täiesti piisav, kui õige pool.'}},
    koik:{lean:0,who:{asta:'Sa tahtsid tervet linna. Mina ka. Näed, mis sellest tuli.',kenno:'Sa ütlesid „kõik“. Nagu filmis!'}},
    kolgi:{lean:0,who:{kolk:'Sa andsid minu tänava ära. Üle laua. Mina istusin seal.',asta:'Kolgi tänav oli kena žest. Tühi, aga kena.'}}
  },
  kasi2:{
    kenno:{lean:0,who:{kenno:'Mina olen parem käsi! Ma tellisin visiitkaardid.',leida:'Sa andsid mu pojale ameti. Nüüd vastutad sina.'}},
    leida:{lean:0,who:{leida:'Lõpuks on ametlik see, mis on alati nii olnud.',kenno:'Ema on nüüd mu ülemus. Tööl ka.'}},
    kolk:{lean:0,who:{kolk:'Kakskümmend aastat ootasin, et keegi küsiks. Sina küsisid.',vanahaerra:'Kolk minu tooli kõrval. No ma ei tea.'}}
  },
  kahtlus:{
    koik:{lean:0,who:{leida:'Sa küsisid kõigilt korraga. Kõik valetasid korraga.',saask:'Teie lauas karjuti nii, et ma ei pidanudki kuulama.'}},
    vaikselt:{lean:0,who:{leida:'Sa ei öelnud lauas midagi. Ma nägin, et sa lugesid.'}}
  },
  nimi:{
    kenno:{lean:0,who:{leida:'Sa ütlesid lauas minu poja nime.'}},
    kolk:{lean:0,who:{kolk:'Sa näitasid näpuga minu peale.'}},
    tootaja:{lean:0,who:{vanahaerra:'Sa andsid välja oma esimese töötaja.'}},
    keegi:{lean:0,who:{leida:'Sa ei nimetanud kedagi. See oli kas tarkus või väsimus.'}}
  },
  saatus:{
    andeks:{lean:0,who:{leida:'Sa andsid andeks. Meie peres ei ole seda varem proovitud.',saask:'Mu kõige parem allikas räägib nüüd ainult ilmast.'}},
    laev:{lean:0,who:{vanahaerra:'Laevapilet ühes suunas. Elegantne. Ma oleks nutnud.'}},
    saask:{lean:0,who:{saask:'Sa tõid ta mulle ise. Ma pidin teise tassi ostma.'}}
  },
  lopp:{
    ise:{lean:0,who:{vanahaerra:'See tool on nüüd sinu. Kotlet ka. Iga päev.',leida:'Istu sirgelt. Selles toolis ei küürutata.'}},
    kenno:{lean:0,who:{kenno:'Sa andsid tooli mulle. Ma avan esimese asjana pagariäri.',leida:'Mu poeg saab kella viiest tõusma hakata. Aitäh.'}},
    jagas:{lean:0,who:{leida:'Üks laud, neli tooli, mitte ühtegi peremeest. Eks näis.',kolk:'Mul on nüüd veerand. Veerand on rohkem kui kolmas kott.'}},
    valja:{lean:0,who:{saask:'Sa panid võtmed lauale ja tulid välja. Kohv oli veel soe.',vanahaerra:'Ta läks ukse kaudu. Meil on alati aknast mindud.'}}
  }
}

// ---- The state. tests: [{job, who, leak}], what one told and whether it came back; again: {job: from when}; event: who is at the door;
// was: {event: when last}; ways: what one has done about each already.
export const fresh=now=>({black:0,heat:0,at:now,traitor:'',tests:[],again:{},event:null,was:{},lied:0,wash:{day:0,n:0},order:null,last:0,works:0,named:null,tale:''})
export function cool(p,now){
  const d=Math.max(0,now-p.at)/DAY,rate=p.named?.fate==='andeks'?F.tamed:F.cool
  return {...p,at:Math.max(p.at,now),heat:Math.max(0,p.heat-d*rate)}
}
// Heat in words, never a number.
export const heatStep=h=>h>=F.start.reid?4:h>=F.start.otsing?3:h>=F.start.pealt?2:h>=15?1:0
export const heatWords=['Vaikne. Isegi Sääsk joob kohvi mujal.','Sääsk küsis naabritelt, mis kell sa magama lähed.','Telefonis kostab keegi, kes joob kohvi.','Üle tee seisab valge auto. Kolmandat päeva.','Neli valget autot ja üks koer. See ei ole väljasõit.']
const events=['reid','otsing','pealt']
const warm=(p,h,now)=>notice({...p,heat:Math.max(0,Math.min(F.most,p.heat+h))},now)
// Somebody comes when it is warm enough, one at a time; only the raid does not wait for the one before it.
export function notice(p,now){
  for(const id of events){
    if(p.event&&(id!=='reid'||p.event.id==='reid'))continue
    if(p.heat>=F.start[id]&&!(now-(p.was[id]??-1e15)<F.calm))return {...p,event:{id,at:now}}
  }
  return p
}
const put=(p,n)=>({...p,black:Math.max(0,Math.min(F.jar,p.black+Math.round(n)))})
export const tamed=p=>!!p.named // nobody tells any more, whoever it was

// ---- A mission of this road is won. first: the first time (else a job done again). chose: what was decided in it. {p, said: [words]}
const detail={kaovad:'',pohi:'teab1',kaitse:'teab2',lepe:'teab3'}
export const leaks=(p,id,chose)=>!tamed(p)&&!!detail[id]&&!!p.traitor&&chose[detail[id]]===p.traitor
export function done(p,id,chose,first,now,{luck=.5}={}){
  p=cool(p,now);const said=[],j=jobs[id]||once[id]
  if(j){
    const leak=leaks(p,id,chose),who=chose[detail[id]]
    let black=j.black*(first?1:F.repeat),heat=j.heat*(first?1:.6)
    if(id==='kaovad'){if(chose.amet==='kenno'){black*=1.3;heat+=3}if(chose.amet==='kolk')black*=.67;if(chose.kastid==='tagasi'){black=0;heat-=5}if(chose.kastid==='alles'&&first)heat+=2}
    if(id==='kaitse'&&chose.tasu!=='raha'){black=0;heat-=4}
    if(id==='lepe'&&chose.jagu==='koik')heat+=5
    if(leak){black*=.6;heat+=F.leak}
    p=put(p,black);if(black>0)said.push('Purki läks '+Math.round(black)+' eurot. Kapsast jäi vähemaks.')
    if(who&&who!=='keegi'&&!tamed(p))p={...p,tests:[...p.tests,{job:id,who,leak}].slice(-8)}
    if(jobs[id])p={...p,again:{...p.again,[id]:now+F.again}}
    if(chose.kasi2&&first===false)p={...p,works:p.works+1}
    p=warm(p,heat,now)
  }
  if(id==='istung1')p={...p,traitor:p.traitor||draw(chose,luck)}
  if(id==='istung3'&&chose.kahtlus==='koik')p={...p,heat:Math.max(0,p.heat-15)}
  if(id==='reetur'){
    const right=chose.nimi===p.traitor
    p={...p,named:{who:chose.nimi,right,true:p.traitor,fate:chose.saatus},heat:Math.max(0,p.heat-(chose.saatus==='saask'?45:right?20:8))}
  }
  return {p,said}
}
// What the server adds to a mission's choices: whether what one told came back, and at the end who it really was.
export const answers=(p,part,pick)=>{
  if(!p?.traitor)return null
  if(/^teab[123]$/.test(part))return {leke:!tamed(p)&&pick===p.traitor?'jah':'ei'}
  return part==='nimi'?{oige:pick===p.traitor?'jah':'ei',tegi:p.traitor}:null
}
// What a mission knows beforehand: whether they are being watched, and what lies in the inspector's car.
export const hints=p=>p?{...p.heat>=F.start.pealt&&{kuum:'jah'},...p.traitor&&!tamed(p)&&{vihje:suspects[p.traitor].sign}}:{}

// ---- The books. A firm bears a part of what it really earns as „erivedu“; who keeps the black book takes a share.
export const keepers={leida:{cut:.2,bears:.4,name:'Leida'},vana:{cut:.25,bears:.5,name:'Vanahärra'},virve:{cut:.12,bears:.4,name:'Virve'},ise:{cut:.08,bears:.25,name:'sina ise'}}
export const keeper=chose=>keepers[chose?.raha]||keepers.ise
// sales: what customers paid on the firm's last days, cents: [one a day].
export const bears=(sales,chose)=>Math.max(F.least,Math.floor(sales.slice(0,F.look).reduce((n,c)=>n+Math.max(0,c),0)/F.look/100*keeper(chose).bears/5)*5)
const washed=(p,day)=>p.wash.day===day?p.wash.n:0
export const room=(p,day,limit)=>Math.max(0,limit-washed(p,day))
// n euros into the till: {p, cents, said} or {error}.
export function wash(p,n,{day,limit,chose,now}){
  if(!Number.isSafeInteger(n)||n<10)return {error:'Alla kümne euro ei hakka keegi pesema'}
  p=cool(p,now)
  if(p.event?.id==='reid')return {error:'Sääsk seisab ukse taga. Mitte praegu.'}
  if(n>p.black)return {error:'Purgis on '+p.black+' eurot'}
  if(now<(p.shut||0))return {error:'Raamat on Sääse lambi all. Oota '+Math.ceil((p.shut-now)/DAY)+(p.shut-now>DAY?' päeva':' päev')}
  const was=washed(p,day),all=was+n,more=Math.max(0,all-limit)-Math.max(0,was-limit),k=keeper(chose),cents=Math.round((n*(1-k.cut)-more*F.hush)*100)
  p={...p,black:p.black-n,wash:{day,n:all}}
  if(more>0)p=warm(p,4+F.over*more/limit,now)
  return {p,cents,over:more>0,said:more>0?'Raamatus on täna rohkem erivedusid kui linnas tänavaid. Sääsk laenas prillid.':'Raamat kannatas ära. Keegi isegi ei köhinud.'}
}

// ---- Who is at the door, and what one can do about it. {p, till: cents to take, fame, down: a lorry for a day, contract: one is lost, said}
export const visits={
  pealt:{who:'saask',title:'Telefon joob kohvi',text:'Telefonis kostab klõps ja siis keegi rüüpab. Sind kuulatakse pealt.',
    ways:{ilm:'Räägi kaks päeva ainult ilmast',telefon:'Osta uus telefon · €60 kassast',vale:'Räägi neile vale koht ja kellaaeg'}},
  otsing:{who:'saask',title:'Sääsk tahab õue vaadata',text:'„Ma vaataks teie õue üle. Hommikul. Ütlen juba täna, sest ma olen viisakas.“ Hapukapsapurk tuleb kuhugi panna.',
    ways:{kenno:'Anna purk Kennole hoida',kolk:'Vii purk Kolgi kätte',tootaja:'Purk läheb töötaja kappi',jata:'Jäta purk riiulile ja paku kohvi'}},
  reid:{who:'saask',title:'Sääsk ei joo täna kohvi',text:'Neli valget autot, üks koer ja kaust, millel on sinu nimi. Midagi läheb täna kaasa.',
    ways:{auto:'Las võtavad ühe auto ööpäevaks',leping:'Anna üks klient ära, vaikselt',raha:'Pane terve purk lauale'}}
}
export const waysOf=(p,chose)=>!p.event?[]:Object.entries(visits[p.event.id].ways).filter(([k])=>!(p.event.id==='otsing'&&gone(p,k))).map(([id,text])=>({id,text}))
export const gone=(p,who)=>!!p.named&&p.named.true===who&&p.named.fate!=='andeks'
export function meet(p,way,now,{luck=.5}={}){
  p=cool(p,now);const id=p.event?.id;if(!id||!own(visits[id].ways,way)||id==='otsing'&&gone(p,way))return {error:'Ukse taga ei ole kedagi'}
  const o={till:0,fame:0},end=h=>({...p,event:null,was:{...p.was,[id]:now},heat:Math.max(0,Math.min(F.most,p.heat-h))})
  if(id==='pealt'){
    if(way==='ilm')return {...o,p:end(8),said:'Kaks päeva pilvi ja kirdetuult. Pealtkuulaja hakkas ise ilmast rääkima.'}
    if(way==='telefon')return {...o,p:end(20),till:6000,said:'Uus telefon. Vana läks prügisse, sinu enda autoga.'}
    // The same trick works once.
    if(p.lied%2)return {...o,p:{...end(-8),lied:p.lied+1},said:'Sääsk ei läinud. „See oli eelmine kord ka seal,“ ütles ta telefoni. Sinu telefoni.'}
    return {...o,p:{...end(26),lied:p.lied+1},said:'Sääsk ootas kolm tundi Paljassaares. Ta tõi sealt sulle teokarbi.'}
  }
  if(id==='otsing'){
    if(way==='jata'){const n=Math.ceil(p.black*.35);return {...o,p:put(end(34),-n),fame:-2,said:n?'Sääsk maitses kapsast ja leidis '+n+' eurot. Kapsast kiitis ka.':'Purgis oli ainult kapsas. Sääsk sõi ära.'}}
    const leak=!tamed(p)&&way===p.traitor,n=leak?Math.ceil(p.black*.5):0,k=suspects[way],test={job:'otsing',who:way,leak}
    p={...p,tests:[...p.tests,test].slice(-8)}
    return leak?{...o,p:put(end(20),-n),said:'Sääsk ei vaadanud õue üldse. Ta läks otse purgi juurde. '+(n?n+' eurot jäi puudu.':'Purk oli õnneks tühi.')}
      :{...o,p:end(30),said:'Sääsk otsis tund aega ja leidis klaveri. Purk tuli tagasi, kaas peal.'}
  }
  const half=Math.ceil(p.black/2);p={...p,shut:now+F.shut}
  if(way==='auto')return {...o,p:put(end(50),-half),down:true,fame:-3,said:'Üks auto on ööpäeva politsei hoovis ja pool purki läks kaasa. Koer tahtis jääda.'}
  if(way==='leping')return {...o,p:put(end(50),-Math.ceil(half/2)),contract:true,said:'Üks klient sai kõne ja vahetas vedajat.'}
  const lack=Math.max(0,F.fine-p.black);return {...o,p:{...end(55),black:0},fame:-2,till:lack*100,said:lack?'Purgis oli liiga vähe. Ülejäänud '+lack+' eurot võeti kassast, kviitungi vastu.':'Purk läks asitõendiks. Kapsas ka. Kokk küsib purki tagasi.'}
}

// ---- The boss sends somebody. {p} or {error}; what came of it is told when they are back.
export const hands=(p,chose)=>list.filter(k=>!gone(p,k))
export function send(p,{job,who},done,now){
  if(rankOf(done)<3)return {error:'Käske annab peremees'}
  if(!own(orders,job)||!list.includes(who)||gone(p,who))return {error:'Seda ei saa praegu teha'}
  if(p.order)return {error:'Üks töö on juba käsil'}
  if(now-p.last<F.again)return {error:'Täna on kõik juba korra väljas käinud'}
  if(p.event?.id==='reid')return {error:'Sääsk seisab ukse taga. Mitte praegu.'}
  return {p:{...p,last:now,order:{job,who,until:now+F.order.wait}}}
}
// They are back: {p, said} or null. held: the player's gang holds a district.
export function back(p,chose,held,now){
  if(!p.order||now<p.order.until)return null
  const {job,who}=p.order,o=orders[job],leak=!tamed(p)&&who===p.traitor,k=chose.kasi2
  p=cool({...p,order:null,works:p.works+1},now)
  const black=leak?0:o.black*(k==='kenno'?1.3:1),heat=(o.heat*(held?F.near:1)*(k==='leida'?.6:k==='kenno'?1.25:1))+(leak?F.leak:0)
  if(!tamed(p))p={...p,tests:[...p.tests,{job:'kask',who,leak}].slice(-8)}
  p=warm(put(p,black),heat,now)
  return {p,said:leak?'Sääsk oli enne kohal. Tal oli termos ja kolm tassi. Raha ei tulnud.':'Tehtud. Purki läks '+Math.round(black)+' eurot'+(held?', ja sinu rajoonis ei näinud keegi midagi.':'.')}
}
// What the last meeting waits for: works done as the boss, a held district counts as one.
export const left=(p,done,held)=>done.includes('istung3')&&!done.includes('reetur')?Math.max(0,F.works-p.works-(held?1:0)):0
export const mayAgain=(p,id,done,now)=>own(jobs,id)&&done.includes(id)&&rankOf(done)>0&&now>=(p.again[id]||0)&&p.event?.id!=='reid'

// ---- What it does to the firm: the same shape as the effects of waste-story-rules.js.
export const effects={
  'kastid:tagasi'(b){known(b,3);return ''},
  'tasu:sai'(b){known(b,6);return 'Terve tänav räägib, et sa aitasid ja võtsid ainult saia.'},
  'tasu:leping'(b){
    if(b.deals.length>=FIRM.deals)return 'Leping jäi tegemata, sul on kõik kohad täis.'
    const n=dayNumber(b.day),p=offers(b,n).sort((p,q)=>payOf(q,'tava')-payOf(p,'tava'))[0];if(!p)return ''
    b.deals.push({p,price:'tava',due:n+1,late:0,done:0,m:0,quiet:n+9,pere:1});return 'Said ühe uue lepingu. Seekord tänu tööle.'
  },
  'jagu:koik'(b){known(b,-4);return ''},
  // One of one's own was named: whether rightly, the server says (blame).
  'saatus:andeks'(b){known(b,3);return ''}
}
// The one who worked beside the owner goes: off the firm's list as well, and a round of theirs is let go.
export function leaves(b,name){const q=b.people.find(q=>staffOf(b,q).first===name);if(q)acts.fire(b,{n:q.n});return 'Sinu töötaja pani võtmed lauale ja läks.'}
// The wrong one was named: it costs, never the firm.
export function blame(b,who,name){
  if(who==='tootaja'){leaves(b,name);known(b,-6);return 'Sinu töötaja pani võtmed lauale ja läks. Ta ei olnud midagi teinud.'}
  if(who==='kolk'){known(b,-8);return 'Kolk räägib nüüd kõigile, kuidas sa teda süüdistasid. Tal on õigus.'}
  if(who==='kenno'){known(b,-5);return 'Leida ei räägi sinuga. Kartulisalatit ka enam ei tule.'}
  return ''
}

// ---- The end, for the chapter after this one (B2111 on): null until it is there. lopp: ise, kenno, jagas or valja.
export const familyEnd=s=>{const c=s?.chose,p=s?.pere;return s?.done?.includes('reetur')&&p?.named?{lopp:c.lopp,named:p.named.who,right:p.named.right,traitor:p.named.true,fate:p.named.fate,heat:heatStep(p.heat)}:null}
export const lastWords={
  ise:'Tagumine laud on sinu. Kokk paneb iga päev kotleti valmis ja ootab, kuni sa noogutad.',
  kenno:'Kenno avas pagariäri. Tagaukse taga käib ikka keegi, aga nüüd saia järele.',
  jagas:'Laual on neli tooli ja üks kotlet. Keegi ei tea, kes otsustab. Leida teab.',
  valja:'Sa läksid uksest välja. Sääsk hoidis ust. Teine tass on siiani sinu.'
}
export const jobNames={pohi:'Topeltpõhi',kaitse:'Kaitse',lepe:'Lepe',otsing:'Purk',kask:'Käsk'}
export const testLine=(t,worker='Töötaja')=>{const n=t.who==='tootaja'?worker:suspects[t.who].name;return n+' teadis. '+(t.leak?'Sääsk teadis ka.':'Sääsk ei teadnud.')}
