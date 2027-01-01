// B1881: every paid job, paid game and mission of the game, for the phone's Tööotsad (job-registry.js says what each field
// means, docs/jobs.md how to add one). Places and pay come from the job's own rules, never typed in again here. The order
// means nothing: the book sorts by distance.
import * as plateGame from './plate-hunt-rules.js' // B2223
import {books as natureBooks} from './nature-rules.js' // B2100
import {board as stoneBoard} from './hiiu-throw-rules.js' // B2417
import {fold,pay as flockPay} from './hiiu-sheep-rules.js'
import {stamps as lightStamps} from './hiiu-stamp-rules.js'
import {register,range} from './job-registry.js'
import {byId,posts,payText} from './work-rules.js'
import {desks,levels} from './desk-rules.js'
import {spot} from './venues.js'
import {errands,fruitDay,fridge} from './errand-rules.js'
import {upstairs} from './office-rules.js'
import {spots,names as fish,payOf,kinds as fishKinds,junk} from './fish-rules.js'
import {kinds as chores} from './chores-rules.js'
import {middle as farm,site} from './farm-rules.js'
import {produce} from './farm-trade-rules.js'
import {prizes} from './earn-rules.js'
import {prize as diamond} from './plugins/diamond/rules.js'
import {prize as horse} from './plugins/horse/rules.js'
import {run as tunnel} from './plugins/tunnel/rules.js'
import {pay as song} from './plugins/laulupidu/rules.js'
import {pay as evening} from './plugins/rahvamaja/rules.js' // B1928
import {sort} from './plugins/varvitehas/rules.js'
import {plan as lembitu} from './plugins/lembitu/rules.js'
import {pay as curling} from './plugins/jaakeegel/rules.js'
import {spot as thief,reward} from './thief-rules.js'
import {yard,pay as daam} from './daam-rules.js'
import {site as fire,place as firePlace,name as fireName,most as fireMost,pay as firePay,kinds as wood} from './kevadtuli-rules.js'
import {door as tower,dayCap} from './sniper-rules.js'
import {title as bench,places as benchAt} from './kilekott-rules.js'
import {spot as jasper,list as wanted} from './jasper-rules.js'
import {spot as kapajev,parts} from './kapajev-rules.js'
import {payText as talePay,taleOf,firstPay} from './tale-rules.js'
import {colleague} from './cider-rules.js'
import {view as seaView} from './kutse-rules.js'
import {market as hidden} from './smuggle-rules.js'
import {spots as turgSpots} from './turg-places.js'
import {client as vello} from './horse-thief-rules.js'
import {title as photo,parts as photoParts} from './zurr-rules.js'
import {stop as photoStop} from './zurr-place.js'
import {pin as vargamae} from './vargamae-place.js'
import {pay as farmPay} from './vargamae-rules.js'
import {pin as vabaohu} from './vabaohu-place.js'
import {pin as zooGate} from './zoo-place.js'
import {reward as zooPay} from './zoo-rules.js'
import {works as islandWorks} from './island-work-rules.js'
import {firm as haulers,base as haulPay} from './haul-rules.js'
import {places as haulPlaces} from './haul-places.js'
import {sites as snowPaths,askAt,payText as snowPay,reach as snowReach} from './lumi-rules.js'
import {routes as snowStreets,bossAt as snowBoss,payText as ploughPay} from './night-plough-rules.js'
import {now as today} from './season.js'
import {nearest as nearStation,at as inStation,plan as stationPlan,pay as sortPay} from './waste-station-rules.js'
import {bossAt as wasteBoss,firm as wasteFirm,pay as wastePay} from './waste-rules.js'
import {talkSpot as court,pay as lads} from './varbola-court-rules.js'
import {world as vosu,pay as band} from './vosu-rules.js'
import {box as glider,payFor as flightPay,most as flightMost} from './glider-course-rules.js'
import {title as story} from './story-rules.js'
import {runs as drives,pays as marks} from './codriver-rules.js'
import {world as tourneyAt,herald,prize as swordPay} from './turniir-rules.js'
import {pay as laksPay,counter as laksCounter} from './laks-job-rules.js' // B2135

const span=(list,unit='')=>range(Math.min(...list),Math.max(...list))+unit
export const office={x:0,z:0,label:'Industry62'}
const upstairsAt=(q,r=2)=>p=>upstairs(p.y)&&Math.hypot(p.x-q.x,p.z-q.z)<r

// ---- Jobs. The first seven are followed step by step by their own modules (track()).
register({id:'courier',kind:'job',simple:true,title:byId.courier.title,line:'Vii pakk kohale. Mida kiiremini ja tervemana, seda parem tasu.',at:office,pay:()=>payText('courier'),earns:['parcel'],
  steps:['Mine kontori juurde ja võta pakk','Vii pakk enne aja lõppu kohale']})
register({id:'taxi',kind:'job',title:byId.taxi.title,line:'Korja tänavalt sõitjaid ja vii nad kohale.',needs:'taksot liiklusest',at:()=>null,pay:()=>payText('taxi'),earns:['taxi'],
  steps:['Peata tänaval takso ja istu rooli','Alusta taksotööd','Sõida ringi, kuni keegi viipab','Peata viipaja kõrval','Vii sõitja kohale']})
register({id:'windows',kind:'job',simple:true,title:byId.windows.title,line:'Pese turuhoone vitriinid puhtaks.',at:{...posts.windows,label:'Balti Jaama Turg'},pay:()=>payText('windows'),earns:['work'],
  steps:['Mine turu sisehoovi töösildi juurde','Alusta tööd sildi juures','Seisa iga vitriini ees, kuni see on puhas']})
register({id:'leaflets',kind:'job',simple:true,title:byId.leaflets.title,line:'Jaga flaierid postkastidesse enne aja lõppu.',at:{...posts.leaflets,label:'Kalamaja park'},pay:()=>payText('leaflets'),earns:['work'],
  steps:['Mine Kalamaja parki töösildi juurde','Alusta tööd sildi juures','Käi kõik postkastid läbi']})
register({id:'errand',kind:'job',title:'Poeskäik kontorile',line:'Osta kontorile toitu, kontor maksab kauba kinni.',needs:'raha kauba ostuks',
  at:{...spot([fridge.u+1.2,fridge.v]),label:'Industry62'},pay:()=>span([...errands,fruitDay].map(e=>e.pay)),earns:['errand'],
  steps:['Mine Industry62 majja','Sõida liftiga 3. korrusele ja võta külmkapilt nimekiri','Korja Toidupoest nimekirja kaubad','Maksa kassas','Vii kaubad 3. korrusele külmkapi juurde']})
register({id:'desk',kind:'job',title:'Programmeerija',line:'Lahenda kontoris arvuti taga tööpileteid.',at:{...spot(desks[0]),label:'Industry62'},pay:()=>span(levels.map(l=>l.pay),' pilet'),earns:['desk','standup'],
  steps:['Mine Industry62 majja','Sõida liftiga 3. korrusele arvuti taha','Võta tööpilet ja lahenda see']})
register({id:'fishing',kind:'job',simple:true,title:'Kalapüük',line:'Püüa kala merest, jõest või järvest üle Eesti ja täida raamat.',at:Object.values(spots).map(s=>({x:s.x,z:s.z,label:s.name})),
  pay:()=>span([...fish.flatMap(n=>fishKinds[n].barred===true?[]:fishKinds[n].kg.map(kg=>payOf(n,kg,1e3))),...Object.keys(junk).map(n=>payOf(n))],' kala'),earns:['fishing'],
  steps:['Mine paadisilla, kai või kalda servale','Hoia ja lase lahti: õng lendab märgi peale','Vaata korki ja tõmba kohe, kui kala võtab','Suur kala: keri, ja kui ta jookseb, anna järele']})
register({id:'birds',kind:'job',simple:true,title:'Linnuvaatlus',line:'Leia linnud üle Eesti, vaata kiikriga ja täida raamat.',at:{...natureBooks.bird.seller,label:natureBooks.bird.seller.name},
  pay:()=>span(Object.values(natureBooks.bird.rules.kinds).map(k=>k.pay),' uus lind'),earns:['nature'],steps:['Mine Linnusilma Seltsi Tartus ja osta raamat','Küsi vihjet või leia lind ise','Tõsta kiikar ja hoia lindu hetk pildis','Too täis raamat seltsi ja võta auhind']})
register({id:'beasts',kind:'job',simple:true,title:'Loomavaatlus',line:'Leia metsloomad jälje või hääle järgi, vaata kiikriga ja täida raamat.',at:{...natureBooks.beast.seller,label:natureBooks.beast.seller.name},
  pay:()=>span(Object.values(natureBooks.beast.rules.kinds).map(k=>k.pay),' uus loom'),earns:['nature'],steps:['Mine Käpajälje Putka juurde Tallinna loomaaia väravas ja osta raamat','Küsi vihjet või leia loom jälje ja hääle järgi','Tõsta kiikar ja hoia looma hetk pildis','Too täis raamat putkasse ja võta auhind']})
register({id:'plates',kind:'job',simple:true,title:'Numbrijaht',line:'Kogu linnas autonumbrid 001 kuni 999 järjekorras.',at:{x:plateGame.hunters[0].x,z:plateGame.hunters[0].z,label:plateGame.hunters[0].name},
  pay:()=>span(plateGame.prizes.map(q=>q[1]),' auhind'),earns:['plates'],steps:['Alusta telefoni äpis Numbrijaht','Vaata autode numbreid või küsi vihjet teiselt kogujalt','Kui õige number on ees, tee telefoniga pilt','Auhind tuleb 10., 50., 100. ja edasiste numbrite eest']})
register({id:'chores',kind:'job',simple:true,title:'Abitöö külas',line:'Aita kohalikku mõne väikse asjaga.',at:()=>null,pay:()=>span(Object.values(chores).map(k=>k.pay)),earns:['chores'],
  steps:['Mine hüüumärgiga postini','Räägi abivajajaga','Tee töö ära','Mine tagasi abivajaja juurde']})
register({id:'codriver',kind:'job',title:'Sõida kaardilugejaga',line:'Vii närviline Kaardi-Heldur tervelt kohale.',needs:'autot',at:drives.map(q=>q.from),near:30,
  pay:()=>span(marks.filter(n=>n)),earns:['codriver'],steps:['Kutsu telefonist Kaardi-Heldur autosse ja sõida stardi juurde','Peatu ja alusta sõitu, siis kuula teda']})
register({id:'farm',kind:'job',title:'Põllumees',line:'Kasvata Lapitalus köögivilju ja müü need turul.',needs:'aega, kuni saak valmib',at:{...farm,label:site.name},near:20,
  pay:()=>span(Object.values(produce).map(q=>Math.round(q.base)),' tk'),earns:['farm'],steps:['Sõida '+site.place+'a Lapitallu','Võta vaba põllulapp']})

// ---- Paid games with their own marker on the map: the book leads to the marker.
register({id:'glider',kind:'game',title:'Punktilend tiibvariga',line:'Lenda Patkulilt läbi rõngaste ja maandu märgile.',needs:'€5 tiiva eest',at:{...glider,label:'Patkuli vaateplatvorm'},near:6,pay:()=>'kuni €'+flightPay(flightMost)+' lend',earns:['glider'],
  steps:['Mine Patkuli vaateplatvormile kapi juurde','Vali Punktilend ja maandu märgile']}) // B1944
const game=(id,title,line,pay,o={})=>register({id,kind:'game',plugin:id,title,line,pay,earns:[id],near:6,steps:['Mine mängu märgini','Astu märgi juures sisse'],...o})
game('diamond','Teemandirööv','Üks valgustab, teine korjab teemandid.',()=>range(diamond),{needs:'kaaslast'})
game('race','Ringrada','Sõida ringrajal võidu.',()=>range(prizes.race.at(-1),prizes.race[0]))
game('arena','Depot 62','Meeskonnad depoohoovis.',()=>range(prizes.arena)+' voor')
game('duel','Kahevõitlus','Üks ühe vastu.',()=>range(prizes.duel),{needs:'vastast'})
game('blocks','Klotsisõda','Ehita sild üle vee ja jõua lipuni.',()=>range(prizes.blocks.point,prizes.blocks.match))
game('ctf','Lipuvargus','Too vastase lipp koju.',()=>range(prizes.ctf.capture,prizes.ctf.round))
game('horse','Viis miinust','Korda vastase viset.',()=>range(horse)+' võit')
game('tunnel','Tunnelijooks','Jookse läbi rahvast täis tunneli.',()=>range(tunnel.pay,tunnel.clean))
game('laulupidu','Laulupidu','Laula või tantsi kaasa.',()=>range(song(20),song(100)))
game('rahvamaja','Kõik koos ja mööda','Laula saaliga kaasa ja hoia rütmi.',()=>range(evening(50,50),evening(100,200))+' laul',{earns:['singalong']})
game('varvitehas','Värvitehas','Sorteeri Sillamäel värvipurke.',()=>'kuni '+range(sort.cap))
game('lembitu','Lehola linnus','Kaitse muistset linnust.',()=>range(lembitu.prize))
game('jaakeegel','Jääkeegel','Lükka kivi pesa keskele.',()=>{
  const won=other=>curling({over:1,score:[1,0],teams:[['a'],other]},'a')
  return range(won([]),won(['b']))
})

// ---- B2034: the borrowed sword by the Viru Gate.
register({id:'turniir',kind:'job',title:'Mõõgaturniir',line:'Võitle Viru väravate juures rüütli või teise mängijaga.',at:{...tourneyAt(herald.u,herald.v),label:'Viru väravad'},near:12,pay:()=>range(swordPay)+' võit',earns:['turniir'],
  steps:['Mine Viru väravate juurde heeroldi jutule','Vali vastane ja võida ta mõõgaga']})

// ---- B883: once an hour, for whoever brings wood to the bonfire or dances round it.
register({id:'kevadtuli',kind:'job',title:fireName,line:'Too kevadtulele puid ja tantsi ringis.',at:{...fire,label:firePlace},near:30,pay:()=>range(firePay.wood+wood.small.points,fireMost)+' lõke',earns:['kevadtuli'],
  steps:['Mine Stroomi randa lõkkeplatsile','Vii riidast sületäis puid lõkke juurde','Kui lõke põleb, tantsi ringis kaasa']})

// ---- The main mission. story.js follows it: a step is a chapter.
register({id:'story',kind:'main',title:story,line:'Rämpsu-Raivo otsib oma kadunud tõuksi.',steps:['Lugu ootab']})

// ---- Side missions: in the book only once the player has been there. No title or place of one shows before that.
register({id:'thief',kind:'side',title:'Poevaras',line:'Püüa poevaras kinni ja vii politseisse.',at:{...thief,label:'Pelgu Poeke'},near:18,pay:()=>range(reward),earns:['thief'],hint:'Pelgulinnas kaob poest kaupa.',
  steps:['Mine Pelgulinna poe juurde','Püüa varas kinni ja vii politseijaoskonda']})
register({id:'daam',kind:'side',title:'Valge daam',line:'Püüa lossihoovis valge daam kinni.',at:{...yard,label:'Haapsalu lossihoov'},near:45,pay:()=>range(daam),earns:['daam'],hint:'Haapsalus nähakse öösiti midagi valget.',
  steps:['Mine Haapsalu lossihoovi','Oota, kuni ta madalale laskub, ja püüa kinni']})
register({id:'sniper',kind:'side',title:'Õhupallid tornist',line:'Lase Pika Hermanni tipust õhupalle.',at:{...tower,label:'Pikk Hermann'},near:6,pay:()=>'kuni '+range(dayCap)+' päevas',earns:['sniper'],
  steps:['Mine Pika Hermanni jalamile','Mine trepist üles ja võta relv riiulilt']})
register({id:'jasper',kind:'side',title:'Jasperi nimekiri',line:'Too Jasperile autosid, mida ta otsib.',needs:'autot tema nimekirjast',at:{...jasper,label:'Jasperi töökoda'},near:18,pay:()=>span(wanted.map(q=>q.pay),' auto'),earns:['jasper'],
  steps:['Vii auto Jasperi töökotta','Pargi auto töökotta ja räägi Jasperiga']})
register({id:'kilekott',kind:'side',title:bench,line:'Uuri, kuhu jäi Leili pink.',at:{...benchAt.leili,label:'Leili'},near:14,pay:()=>'oleneb valikust',earns:['kilekott'],hint:'Ühes pargis istub keegi pingil, mida pole.',
  steps:['Mine Leili juurde','Küsi pingispetsialist Tempelilt','Otsusta, kes kilekoti saab']})
register({id:'kapajev',kind:'side',title:'Kapajevi garaaž',line:'Võta Kapajeviga auto juppideks.',needs:'autot',at:{...kapajev,label:'Kapajevi garaaž'},near:18,pay:()=>span(Object.values(parts).map(q=>q.pay),' jupp'),earns:['kapajev'],
  hint:'Tartu garaažides räägitakse ühest osavast mehest.',steps:['Vii auto Tartusse Hiinalinna garaaži','Pargi auto boksi ja aita see lahti võtta']})
register({id:'cider',kind:'side',title:'Omatehtud siider',line:'Tee kolleeg Kadrile siidrit.',at:{...spot([colleague.u,colleague.v]),label:'Industry62'},there:upstairsAt(spot([colleague.u,colleague.v]),3),pay:()=>talePay(taleOf('cider')),earns:['tale','cider'],
  steps:['Mine Industry62 majja','Räägi 3. korrusel kolleeg Kadriga']})
register({id:'kutse',kind:'side',title:'Ootamatu kutse',line:'Käi ära metsalaagris.',needs:'kirja telefoni Postis',at:{x:seaView.x,z:seaView.z,label:seaView.name},near:14,pay:()=>talePay(taleOf('kutse')),earns:['tale','kutse'],
  steps:['Mine Patarei merevaate juurde','Vaata terrassi postkasti']})
register({id:'salakaup',kind:'side',title:'Salaturud',line:'Osta odavalt, sõida teise linna ja müü kallimalt.',needs:'raha kauba ostuks',at:{x:turgSpots.kopli.x,z:turgSpots.kopli.z,label:'Salaturg · Kopli'},near:8,pay:'kasum, umbes €200–€350 tunnis',earns:['salakaup'],
  steps:['Osta müüja käest kaupa','Sõida teise linna turule','Müü seal, kus on kallim']}) // B2324: turg.js
register({id:'smuggle',kind:'side',title:'Tamsalu garaaž',line:'Osta kaup ja vii see rongiga teise linna.',needs:'raha kauba ostuks',at:{...hidden,label:'Tamsalu'},near:8,pay:'oleneb kaubast',earns:['smuggle'],
  steps:['Sõida Tamsallu garaaži juurde','Vali kaup ja sihtlinn']})
register({id:'hobusevaras',kind:'side',title:'Hobusevaras',line:'Too Vellole naabri hobune.',at:{x:vello.x,z:vello.z,label:'Vello heinapall'},near:14,pay:()=>talePay(taleOf('hobusevaras')),earns:['tale','hobuvaras'],
  hint:'Põldudel lõuna pool Tallinna otsitakse hobusetundjat.',steps:['Räägi Velloga heinapalli juures','Hiili Heino koplisse ja istu Kuldari selga','Vii Kuldar Vellole']})
register({id:'udunefoto',kind:'side',title:photo,line:'Ülo on kindel, et naabri silos elab tulnukas.',at:{x:photoStop.x,z:photoStop.z,label:'Põllu bussipeatus'},near:40,pay:()=>talePay(taleOf('udunefoto'))+' ja Zurri müts',earns:['tale'],
  hint:'Raplamaal ootab keegi bussi, mis ei tule. Tal on pilt kaasas.',steps:photoParts.map(q=>q.steps)})
register({id:'vargamae',kind:'side',title:'Vargamäe',line:'Aita Andrest või Pearut piiritülis.',at:{...vargamae,label:'Vargamäe'},near:120,pay:()=>'€'+farmPay+' töö, kohtu järel '+talePay(taleOf('vargamae')),earns:['tale','vargamae'],
  hint:'Järvamaal Vetepere kandis riidlevad kaks naabrit ühe kraavi pärast.',steps:['Sõida Vargamäele ja räägi Andrese või Pearuga','Tee töö ära','Räägi oma peremehega']})
// B2031: what there is to do on the islands, one entry with a place on each.
register({id:'saared',kind:'job',title:'Saarte tööd',line:'Igal suuremal saarel vajab keegi abi.',at:islandWorks.map(q=>({...q.at,label:q.island+': '+q.title})),near:6,pay:()=>range(...islandWorks.filter(q=>!taleOf(q.id)).map(q=>q.pay))+', pikem sõit kuni €'+Math.max(...islandWorks.map(q=>taleOf(q.id)?firstPay(taleOf(q.id)):0)),earns:['tale','island'],
  steps:['Sõida praamiga saarele ja räägi abi otsijaga','Tee töö ära']})
// B2417: what one can do on Hiiumaa: a record, a flock and a badge.
register({id:'kivivise',kind:'game',title:'Kivivise Saaremaa poole',line:'Viska Sääretirbi otsast nii kaugele, kui jaksad. Hiiud alustasid.',at:{...stoneBoard,label:'Sääretirbi ots'},near:30,pay:'raha ei saa, kuulsus oleneb viskest',
  steps:['Kõnni Sääretirbi lõppu ja võta kivi','Jookse valge joone poole ja vinnasta käsi','Lase kivi lahti enne joont']})
register({id:'lambad',kind:'job',title:'Sääretirbi lambad',line:'Kuus lammast läks merd vaatama. Aja nad aeda.',at:{x:fold.x,z:fold.z,label:'Sääretirbi lambaaed'},near:16,pay:'€'+flockPay+' igale aitajale',earns:['island'],
  steps:['Kõnni Sääretirbil lammaste taha','Aja nad rahulikult aeda. Kõnni, ära jookse']})
register({id:'majakad',kind:'game',title:'Kolm majakat',line:'Hiiumaal on kolm tuletorni ja igal oma tempel.',at:lightStamps.map(s=>({x:s.w.x,z:s.w.z,label:s.name+' tuletorn'})),near:20,pay:'raha ei saa, märk oleneb jalgadest',
  steps:['Mine Kõpu, Ristna või Tahkuna tuletorni juurde','Roni üles ja löö rõdul tempel kaardile']})
// B2113: the dispatcher at Muuga; the app Veod offers the same from anywhere.
register({id:'vedu',kind:'job',title:'Rekkajuht',line:'Vea haagisega koormaid üle Eesti. Tagurdada tuleb ka.',at:{x:haulPlaces[0].x,z:haulPlaces[0].z,label:haulPlaces[0].name},near:60,pay:()=>span([haulPay('luugid',21000),haulPay('lehmad',356000)],' vedu'),earns:['haul'],
  steps:['Võta '+haulers.name+' Mallelt või telefoni äpist Veod vedu','Tagurda haagise alla','Ühenda voolikud, keri jalad üles, vaata tuled üle','Vii koorem sihtkoha laadimissillale']})
// B2099: there only while snow lies: with no place now it is left out of the list.
register({id:'lumi',kind:'job',simple:true,title:'Lumelükkaja',line:'Lükka kõnnitee lumest puhtaks. Lumi kaob päriselt, vähemalt siit.',near:snowReach.talk+3,pay:snowPay,earns:['lumi'],
  at:()=>today.season==='winter'?snowPaths.map(s=>({...askAt(s),label:s.name})):null,steps:['Mine lumise kõnnitee juurde ja küsi labidas','Lükka lumi ära, raiu jää ja puista liiv','Vii labidas tagasi']})
// B2280: in winter, by night.
register({id:'nightplough',kind:'job',title:'Öine lumesahk',line:'Lükka öösel tänav puhtaks. Suurem osa tasust ootab lõpus.',near:8,pay:ploughPay,earns:['nightplough'],
  at:()=>today.season==='winter'?snowStreets.map(s=>({...snowBoss(s),label:s.title})):null,steps:['Mine kella 22 ja 3 vahel teemeistri juurde','Lase sahk alla ja lükka tänav mõlemalt poolt puhtaks','Vii traktor teemeistrile tagasi']})
// B2107: one drives, one rolls the bins, or one does both.
register({id:'waste',kind:'job',title:'Prügivedaja',line:'Tühjenda hoovide kastid enne, kui linn ärkab.',near:6,pay:'€35–€'+wastePay.most,earns:['waste'],at:{...wasteBoss,label:wasteFirm},
  steps:['Võta Betooni tänaval Ülo Kolgilt ring','Vii kastid auto taha ja tühjenda need','Sõida jäätmejaama kaalule','Tagurda punkri ette ja tühjenda koorem']})
// B2135: Laksu- ja Molliameti töö, taken at counter 4 inside the Amet on Liivalaia.
register({id:'laksuamet',kind:'job',title:'Laksuametnik',line:'Leia võlglane üles ja anna õigel hetkel viisakas laks.',near:14,pay:'€'+laksPay.weak+'–€'+laksPay.first+' kviitung',earns:['laksuamet'],
  at:{x:laksCounter.door.x,z:laksCounter.door.z,label:'Laksu- ja Molliamet'},
  steps:['Võta Laksu- ja Molliameti letist 4 võlglane','Leia võlglane ja anna õigel hetkel laks','Vii kviitung letti 4']})
// B2323: a neighbour's trailer to sort, or a pile found in the woods brought in one's own car.
register({id:'sorting',kind:'job',simple:true,title:'Jäätmejaama abiline',line:'Pane naabri haagis õigetesse konteineritesse.',near:6,pay:'€'+sortPay.start+'–€'+sortPay.most,earns:['sorting'],
  at:q=>{const s=nearStation(q);if(!s)return null;const g=stationPlan(s.size).guard;return {...inStation(s,g.u,g.v),label:'Jäätmejaam · '+s.name}},steps:['Räägi jäätmejaama valvuriga','Võta haagiselt asi','Viska see õigesse konteinerisse']})
register({id:'vabaohu',kind:'side',title:'Kusti kirves',line:'Too Vabaõhumuuseumis laenatud kirves koju.',at:{...vabaohu,label:'Eesti Vabaõhumuuseum'},near:60,pay:()=>talePay(taleOf('vabaohu'))+'; kogu ring €'+firstPay(taleOf('muuseum'))+', üks kord',earns:['tale','vabaohu'],
  hint:'Rocca al Mares otsib üks hiidlane oma kirvest.',steps:['Räägi Kolga taluõuel Kustiga ja küsi kirvest Pulga Jaanilt','Küsi kirvest Sassi-Jaani Miinalt','Vii kirves Kolga Kustile']})
register({id:'loomaaed',kind:'side',title:'Kes varastas ämbri?',line:'Leia Tallinna loomaaiast talitaja kadunud ämber.',at:{...zooGate,label:'Tallinna loomaaed'},near:60,pay:()=>range(zooPay.bucket,zooPay.signs),earns:['zoo'],
  hint:'Veskimetsas jäi üks talitaja oma ämbrist ilma.',steps:['Räägi loomaaia köögi juures talitaja Taimoga','Leia ämber aedikust ja paku omanikule tema toitu','Vii ämber Taimole']})
register({id:'varbola',kind:'side',title:'Varbola plats',line:'Kaarel ja Andrus kooli platsi pingil.',at:{...court,label:'Varbola'},near:18,pay:()=>range(Math.min(...Object.values(lads)),Math.max(...Object.values(lads))),earns:['varbola'],
  hint:'Varbolas otsib keegi abi.',steps:['Mine Varbola kooli platsile','Räägi pingil istujatega']})
register({id:'vosu',kind:'side',title:'Bänd Võsul',line:'Kutsu Liis korvpalliplatsile.',at:{...vosu(-6,-2),label:'Võsu suvila'},near:22,pay:()=>range(band),earns:['vosu'],
  hint:'Võsul kostab ühest suvilast muusikat.',steps:['Mine Võsule bändi suvila juurde','Kutsu Liis vaheajal mängima']})
