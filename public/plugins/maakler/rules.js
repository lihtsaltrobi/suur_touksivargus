// B912: Maakler Mõnus, a made-up estate agency. Pure rules (listings, price classes, filters, the purchase,
// floor plans, starter furniture and the placement check) so node tests and the server can import them.
// Homes stand at real buildings of the map data; the agency, prices, house numbers off the address data
// and texts are invented. B1559: about forty more homes in three price classes (luxury, middle, "peldik"),
// owned on the server per player identity (server/estate.mjs), not in localStorage.
// Prices are game euros, roughly a hundredth of what such a home costs on an Estonian listing site.
import {validLayout,readLayout as readHome,fresh,snap,canPlace} from '../home/layout.js'
import {homes,prices,areaOf} from '../../luxury-rules.js'
import {roomOfHouse} from '../../luxury-room.js'
import {furnishedHouse} from '../../luxury-homes.js'

// B2064: x, z: the spot before its door, 1.1 m off the east wall of the corner house by Roosikrantsi; a: the way out of it.
export const agency={name:'Maakler Mõnus',x:521.46,z:663.45,a:1.5145,street:'Kaarli pst ja Roosikrantsi nurgal'}
// Upper price bounds of each class: a home's class follows its price.
export const classes=[
  {id:'peldik',name:'Peldik',max:1000},
  {id:'keskmine',name:'Keskmine',max:3000},
  {id:'luksus',name:'Luksus',max:Infinity}
]
export const classOf=price=>classes.find(c=>price<=c.max).id
const classRank=Object.fromEntries(classes.map((c,i)=>[c.id,i]))
// w×d is the room in metres (w·d = m²), x/z a point inside the home's building in the map data.
const raw=[
  // The first eight (B912).
  {id:'kristiine',title:'Stuudio Kristiines',city:'Tallinn',area:'Kristiine',street:'Meleka 10',x:-1055.71,z:1427.89,w:4,d:3,floor:2,floors:5,rooms:1,price:200,
    note:'12 m² stardikodu: voodi, laud ja külmik mahuvad ära.'},
  {id:'annelinn',title:'Annelinna 2-toaline',city:'Tartu',area:'Annelinn',street:'Kaunase pst 21',x:120240.96,z:115453.44,w:8,d:6,floor:4,floors:9,rooms:2,price:900,
    note:'Paneelmaja, rõdu Emajõe poole, kõik poed käe-jala juures.'},
  {id:'narva',title:'Narva vaatega korter',city:'Narva',area:'Kesklinn',street:'Koidula 1',x:196860.49,z:-362.23,w:9,d:6,floor:5,floors:5,rooms:2,price:650,
    note:'Ülemine korrus, aknast paistavad jõgi ja kindlus.',sky:0x8fb8d8},
  {id:'lasnamae',title:'Lasnamäe 3-toaline',city:'Tallinn',area:'Lasnamäe',street:'Vikerlase 6',x:5749.39,z:106.08,w:11,d:6,floor:7,floors:9,rooms:3,price:1400,
    note:'Avar perekorter, lift ja lasteaed kõrval.'},
  {id:'rapla',title:'Rapla eramu',city:'Rapla',area:'Muruplatsi',street:'Muruplatsi 5',x:3434.51,z:48588.84,w:11,d:10,floor:1,floors:2,rooms:4,price:1800,
    note:'Oma maja aiaga, rong Tallinna tunniga.',sky:0xa8d8a0},
  {id:'kalamaja',title:'Kalamaja puumaja korrus',city:'Tallinn',area:'Kalamaja',street:'Tööstuse 16',x:-2.24,z:-774.51,w:8,d:7,floor:2,floors:2,rooms:3,price:2400,
    note:'Puumaja teine korrus, kõrged laed ja ahi, meri 5 minuti kaugusel.'},
  {id:'korgel',title:'Kõrgel möbleeritud korter',city:'Tallinn',area:'Kesklinn',street:'Maakri 36',x:1436.54,z:698.82,w:9,d:8,floor:21,floors:23,rooms:2,price:5200,
    note:'21. korrus, mööbel jääb sisse, linn jalge all.',sky:0x6fa6e0},
  {id:'penthouse',title:'Luksuslik katusekorter',city:'Tallinn',area:'Kesklinn',street:'Tartu mnt 16',x:1597.46,z:554.95,w:16,d:10,floor:12,floors:12,rooms:5,price:9800,
    note:'Terve katusekorrus, terrass ja vaade Kadrioru poole.',sky:0x5d93d6},

  // B1559 · Tallinn, luxury
  {id:'kadriorg',title:'Kadrioru katusekorter',city:'Tallinn',area:'Kadriorg',street:'Lydia Koidula 15',x:2788.58,z:42.32,w:16,d:11,floor:6,floors:6,rooms:4,price:8900,sky:0x6fa6e0,
    note:'Pargivaade, saun ja terrass. Naabrid jalutavad koeri, kes on paremini riides kui sina.'},
  {id:'pikk',title:'Vanalinna penthouse',city:'Tallinn',area:'Vanalinn',street:'Pikk 3',x:531.1,z:62.2,w:15,d:10,floor:5,floors:5,rooms:4,price:11500,sky:0x7fb0e0,
    note:'Keskaegsed talad, moodne saun ja terrass tornide vaatega. Turistid lehvitavad hommikuti.'},
  {id:'rotermann',title:'Rotermanni loft',city:'Tallinn',area:'Kesklinn',street:'Rotermanni 18/2',x:1346.4,z:-120.15,w:16,d:10,floor:8,floors:8,rooms:4,price:7400,sky:0x5d93d6,
    note:'Kõrged laed, betoon ja klaas, katuseterrass. Kohvik all korrusel teab su tellimust juba ette.'},
  {id:'soo',title:'Kalamaja mereäärne penthouse',city:'Tallinn',area:'Kalamaja',street:'Soo 48',x:-72.55,z:-941.64,w:14,d:10,floor:4,floors:4,rooms:3,price:6200,sky:0x8fc4e8,
    note:'Terrassilt paistab meri, saunast samuti. Rattahoidla on suurem kui mõni stuudio.'},
  // Tallinn, middle
  {id:'endla',title:'Kristiine 3-toaline',city:'Tallinn',area:'Kristiine',street:'Endla 92',x:-1500.16,z:1071.86,w:10,d:7,floor:3,floors:5,rooms:3,price:2300,
    note:'Kolm tuba, rõdu ja kaubanduskeskus üle tee. Lastetuba ootab lapsi või trenažööri.'},
  {id:'ehitajate',title:'Mustamäe 2-toaline',city:'Tallinn',area:'Mustamäe',street:'Ehitajate tee 66',x:-3577.68,z:3688.95,w:8,d:6,floor:4,floors:5,rooms:2,price:1600,
    note:'Renoveeritud maja, uued aknad, vana naaber, kes teab kõike.'},
  {id:'jaama7',title:'Nõmme männiku korter',city:'Tallinn',area:'Nõmme',street:'Jaama 7',x:-2717.76,z:5778.87,w:9,d:7,floor:2,floors:3,rooms:3,price:2100,sky:0xa8d8a0,
    note:'Männid akna all ja rong kesklinna 20 minutiga. Oravad on tasuta.'},
  {id:'orase',title:'Pelgulinna puitmaja korter',city:'Tallinn',area:'Pelgulinn',street:'Orase 10',x:-1127.1,z:-531.18,w:8,d:7,floor:2,floors:3,rooms:2,price:2500,
    note:'Puumaja, kõrged laed ja ahjuküte. Hoovis kasvab rabarber, mis kuulub kõigile.'},
  {id:'tatari',title:'Kesklinna 2-toaline',city:'Tallinn',area:'Kesklinn',street:'Tatari 24',x:800.64,z:950.52,w:8,d:6,floor:3,floors:4,rooms:2,price:2800,
    note:'Kõik on jalutuskäigu kaugusel, ka parkimisarve.'},
  {id:'joesuu',title:'Pirita jõe-äärne korter',city:'Tallinn',area:'Pirita',street:'Jõesuu tee 6',x:5415.52,z:-3400.34,w:9,d:7,floor:2,floors:2,rooms:3,price:2900,sky:0x8fc4e8,
    note:'Jõgi ja rand käe-jala juures, suvel on hoovis rohkem paadimehi kui elanikke.'},
  // Tallinn, peldik
  {id:'mahtra',title:'Mahtra peldik',city:'Tallinn',area:'Lasnamäe',street:'Mahtra 58',x:8223.62,z:-237.74,w:5,d:4,floor:6,floors:9,rooms:1,price:520,
    note:'Üks tuba, vana köök ja tapeet, mis mäletab Brežnevit. Lift töötab, kui tal tuju on.'},
  {id:'koorti',title:'Koorti kõrge peldik',city:'Tallinn',area:'Lasnamäe',street:'Jaan Koorti 16',x:5387.32,z:-260.22,w:5,d:4,floor:14,floors:16,rooms:1,price:560,sky:0x8fb8d8,
    note:'14. korrus, vaade on miljonit väärt, korter mitte päris.'},
  {id:'kalevipoja',title:'Kalevipoja põik ühetoaline',city:'Tallinn',area:'Lasnamäe',street:'Kalevipoja põik 5',x:5460.86,z:-72.61,w:4,d:4,floor:3,floors:9,rooms:1,price:480,
    note:'Kompaktne elu: voodist ulatub külmkapini, külmkapist uksele.'},
  {id:'susta',title:'Kopli Süsta peldik',city:'Tallinn',area:'Kopli',street:'Süsta 1',x:-3670.21,z:-2361.95,w:5,d:3,floor:1,floors:4,rooms:1,price:390,
    note:'Esimene korrus, meri lähedal, tapeet ise koorub. Hipsterid tulevad varsti.'},
  {id:'vasara',title:'Vasara ühetoaline',city:'Tallinn',area:'Kopli',street:'Vasara 2',x:-3087.55,z:-1806.85,w:5,d:4,floor:4,floors:5,rooms:1,price:430,
    note:'Remonti vajav, aga aus: kraan tilgub ainult öösiti.'},
  {id:'oismae',title:'Õismäe ühetoaline',city:'Tallinn',area:'Õismäe',street:'Õismäe tee 72',x:-5218.81,z:2700.76,w:5,d:4,floor:7,floors:9,rooms:1,price:590,
    note:'Järve poole aken ja vana pliit, millel on oma tahe.'},

  // Tartu
  {id:'raekoja',title:'Raekoja platsi katusekorter',city:'Tartu',area:'Kesklinn',street:'Raekoja plats 11',x:117650.81,z:114871.75,w:14,d:10,floor:4,floors:4,rooms:4,price:4900,sky:0x7fb0e0,
    note:'Terrass raekoja kohal ja saun. Tudengid laulavad all tasuta, vahel ka öösel.'},
  {id:'emajoe',title:'Supilinna jõeäärne loft',city:'Tartu',area:'Supilinn',street:'Emajõe 10',x:117250.32,z:114039.6,w:14,d:10,floor:3,floors:3,rooms:3,price:3600,sky:0x8fc4e8,
    note:'Saun, terrass ja Emajõgi akna taga. Supilinna kõige kallim supp.'},
  {id:'marta',title:'Karlova puitmaja korter',city:'Tartu',area:'Karlova',street:'Marta 3',x:118267.88,z:115961.89,w:9,d:7,floor:2,floors:3,rooms:3,price:1900,
    note:'Puumaja, aed ja naabrid, kes korraldavad hooviõhtuid.'},
  {id:'riia93',title:'Tammelinna 2-toaline',city:'Tartu',area:'Tammelinn',street:'Riia 93',x:116270.12,z:116656.37,w:8,d:6,floor:2,floors:4,rooms:2,price:1500,
    note:'Rahulik maja, bussipeatus ukse ees, kesklinn kümne minutiga.'},
  {id:'narvamnt',title:'Ülejõe 2-toaline',city:'Tartu',area:'Ülejõe',street:'Narva mnt 69',x:117782.71,z:114318.73,w:8,d:6,floor:3,floors:5,rooms:2,price:1700,
    note:'Kahe toaga kodu, jõgi ja raekoda jala kaugusel.'},
  {id:'kaunase35',title:'Annelinna peldik',city:'Tartu',area:'Annelinn',street:'Kaunase pst 35',x:120246.56,z:115667.12,w:5,d:4,floor:5,floors:6,rooms:1,price:380,
    note:'Üks tuba, vana köök ja tapeet lilledega, mis on ammu ära närtsinud.'},
  {id:'raua20',title:'Ropka ühetoaline',city:'Tartu',area:'Ropka',street:'Raua 20',x:118464.11,z:116822.02,w:4,d:4,floor:2,floors:5,rooms:1,price:330,
    note:'Tudengi unistus: odav, soe ja kõrtsini on 300 sammu.'},
  {id:'tammsaare8',title:'Jaamamõisa peldik',city:'Tartu',area:'Jaamamõisa',street:'A. H. Tammsaare 8',x:115784.01,z:114522.46,w:5,d:3,floor:4,floors:6,rooms:1,price:350,
    note:'Tõde ja õigus: tuba on väike, aga oma.'},

  // Pärnu (no address points there in the map data: real streets, made-up numbers)
  {id:'merepst',title:'Rannarajooni luksuskorter',city:'Pärnu',area:'Rannarajoon',street:'Mere pst 13',x:-12824.9,z:118253.35,w:15,d:10,floor:4,floors:4,rooms:4,price:4200,sky:0x8fc4e8,
    note:'Rand üle tee, saun ja terrass. Suvel sõbrad, keda sa ei mäletanudki, tulevad külla.'},
  {id:'ruutli',title:'Rüütli tänava katusekorter',city:'Pärnu',area:'Vanalinn',street:'Rüütli 21',x:-12671.9,z:117510.05,w:14,d:10,floor:4,floors:4,rooms:3,price:3400,sky:0x7fb0e0,
    note:'Vanalinna katuste kohal terrass ja saun, suvepealinn jalge all.'},
  {id:'ringi',title:'Pärnu kesklinna 3-toaline',city:'Pärnu',area:'Kesklinn',street:'Ringi 34',x:-12184.48,z:117711.22,w:9,d:7,floor:2,floors:3,rooms:3,price:1600,
    note:'Kolm tuba, rand ja turg jalutuskäigu kaugusel.'},
  {id:'ouna',title:'Ülejõe 2-toaline',city:'Pärnu',area:'Ülejõe',street:'Õuna 5',x:-11507.42,z:116667.05,w:8,d:6,floor:2,floors:3,rooms:2,price:1200,
    note:'Rahulik hoov, sild üle jõe kesklinna.'},
  {id:'pirni',title:'Rääma peldik',city:'Pärnu',area:'Rääma',street:'Pirni 7',x:-10877.15,z:116330.23,w:4,d:4,floor:2,floors:3,rooms:1,price:290,
    note:'Üks tuba ja vana köök. Suvel üüri välja ja ela ise rõdul.'},
  {id:'lina',title:'Rääma ühetoaline',city:'Pärnu',area:'Rääma',street:'Lina 11',x:-11077.2,z:116190.9,w:5,d:3,floor:3,floors:3,rooms:1,price:270,
    note:'Tapeet on vintage, mitte meelega.'},
  {id:'manni',title:'Ülejõe peldik',city:'Pärnu',area:'Ülejõe',street:'Männi 9',x:-11634.52,z:116643.74,w:5,d:4,floor:4,floors:4,rooms:1,price:310,
    note:'Ülemine korrus, katus ei lekita, kui vihma ei saja.'},

  // Small towns: one or two very cheap homes each
  {id:'valga',title:'Valga piiriäärne peldik',city:'Valga',area:'Kesklinn',street:'Jaama pst 11',x:80450.93,z:183589.65,w:5,d:4,floor:2,floors:4,rooms:1,price:90,
    note:'Hommikukohv Eestis, lõunasöök Lätis. Tapeet on mõlemalt poolt piiri.'},
  {id:'maleva',title:'Valga ühetoaline',city:'Valga',area:'Kesklinn',street:'Maleva 1',x:80565.86,z:183528.52,w:4,d:4,floor:3,floors:4,rooms:1,price:120,
    note:'Odav kui saiake, aga soojem.'},
  {id:'voru',title:'Võru ühetoaline',city:'Võru',area:'Kesklinn',street:'Jüri 32',x:136960.15,z:174393.9,w:5,d:4,floor:2,floors:3,rooms:1,price:140,
    note:'Tamula järv lähedal, naabrid räägivad võro keelt ja kiidavad su suitsusauna-plaane.'},
  {id:'johvi',title:'Jõhvi stalinka tuba',city:'Jõhvi',area:'Kesklinn',street:'Viru 7',x:152246.05,z:3996.72,w:5,d:4,floor:2,floors:4,rooms:1,price:110,
    note:'Kõrged laed, paksud seinad, pliit vanem kui maakler.'},
  {id:'narvatln',title:'Narva peldik Tallinna maanteel',city:'Narva',area:'Kesklinn',street:'Tallinna mnt 4',x:196340.79,z:-365.19,w:5,d:4,floor:3,floors:6,rooms:1,price:80,
    note:'Eesti kõige odavam vaade Euroopa Liidu piirile.'},
  {id:'rakvere',title:'Rakvere ühetoaline',city:'Rakvere',area:'Kesklinn',street:'Posti 4',x:92354.49,z:7872.72,w:4,d:4,floor:2,floors:3,rooms:1,price:160,
    note:'Tarvas valvab linnust, sina valvad oma külmkappi.'},
  {id:'viljandi',title:'Viljandi peldik',city:'Viljandi',area:'Kesklinn',street:'Leola 8',x:51433,z:118661.73,w:5,d:4,floor:3,floors:4,rooms:1,price:170,
    note:'Folgi ajal üürid voodi välja ja saad remondiraha tagasi.'},
  {id:'paide',title:'Paide ühetoaline',city:'Paide',area:'Kesklinn',street:'Pärnu 12',x:47858.1,z:60806.2,w:5,d:3,floor:2,floors:3,rooms:1,price:100,
    note:'Eesti süda, aga korter on pigem pimesool.'},
  {id:'kardla',title:'Kärdla puumaja tuba',city:'Kärdla',area:'Kesklinn',street:'Rookopli 14',x:-113727.92,z:48665.14,w:4,d:4,floor:1,floors:2,rooms:1,price:150,sky:0xa8d8a0,
    note:'Saare rahu, praam kord päevas, pliit kord nädalas.'},
  {id:'haapsalu',title:'Haapsalu ühetoaline',city:'Haapsalu',area:'Kesklinn',street:'Tallinna mnt 37',x:-67276.18,z:55926.8,w:5,d:3,floor:1,floors:3,rooms:1,price:180,
    note:'Valge daam linnuses, hall tapeet sinu toas.'},
  {id:'kuressaare',title:'Kuressaare ühetoaline',city:'Kuressaare',area:'Kesklinn',street:'Garnisoni 9',x:-130590.3,z:131042.29,w:5,d:4,floor:2,floors:3,rooms:1,price:190,
    note:'Saaremaa õlu poes, Saaremaa tuul aknaraamides.'},

  // B2074: homes designed one by one, above all of these. house: which of luxury-rules.js it is: a house of several floors at x, z that
  // one sees from the street, with its own door and garage. w and d are the frame's; the prices stand in luxury-rules.js.
  house('tormilind',{title:'Villa Tormilind',city:'Tallinn',area:'Paljassaare',street:'Tormilinnu 1',floor:1,floors:2,rooms:5,
    note:'Klaasist saal kahe tõrvatud kasti vahel, bassein ja linn üle lahe. Naabrid on kajakad.'}),
  house('pilvepiir',{title:'Penthouse Pilvepiir',city:'Tallinn',area:'Kesklinn',street:'Pilvepiiri 1',floor:20,floors:20,rooms:4,
    note:'Kaks klaaskorrust torni katusel. Auto sõidab liftiga elutuppa, bassein lõpeb seal, kus algab vanalinn.'}),
  house('katlamaja',{title:'Katlamaja',city:'Tallinn',area:'Kopli',street:'Korstna 1',floor:1,floors:2,rooms:5,
    note:'Üheksameetrine katlasaal, kus katel on kamin ja magamistuba ripub kraana all. Korstnat puhastati viimati eelmisel sajandil.'}),
  house('klindimaja',{title:'Klindimaja',city:'Tallinn',area:'Maarjamäe',street:'Klindi 1',floor:1,floors:3,rooms:8,
    note:'Kolm korrust paekalda sees, bassein serva peal, terve laht ees. Koobas on päris ja nahkhiired maksavad üüri õigel ajal.'}),
  house('mannimaja',{title:'Männimaja',city:'Tallinn',area:'Kose',street:'Männiõue 1',floor:1,floors:3,rooms:7,
    note:'Palkmaja ringis ümber vana männi, tume tiik ja klaasist pesa võrade vahel. Oravad tulid majaga kaasa.'}),
  house('kiviait',{title:'Kiviait',city:'Tallinn',area:'Vanalinn',street:'Vintsi 1',floor:1,floors:5,rooms:8,
    note:'Kaupmehe viiekorruseline ait linnamüüri all, valgusšaht vintsiga ja bassein võlvi all. Soolakotid on välja kolinud.'}),
  house('paadimaja',{title:'Paadimaja',city:'Tallinn',area:'Pirita',street:'Kiilu 1',floor:1,floors:3,rooms:8,
    note:'Tagurpidi laevakere vaiadel, pool liival ja pool lahe kohal. Paat ripub toas, sest nii ei saa ta merehaigeks.'})
]
function house(id,l){const h=homes[id];return {id,house:id,x:h.at.x,z:h.at.z,w:h.half.w*2,d:h.half.d*2,area2:areaOf(h),price:prices[id],garage:true,...l}}
export const listings=raw.map(({area2,...l})=>({...l,m2:area2||l.w*l.d,cls:classOf(l.price)}))
export const byId=Object.fromEntries(listings.map(l=>[l.id,l]))
// The towns in the panel's order: the three big ones first, then the small towns alphabetically.
const big=['Tallinn','Tartu','Pärnu']
export const cities=[...big,...[...new Set(listings.map(l=>l.city))].filter(c=>!big.includes(c)).sort((a,b)=>a.localeCompare(b,'et'))]
// Korter 62 (plugins/home) stays the starter home behind the KORTER door; the agency only lists it.
export const starterHome={id:'korter62',title:'Korter 62',city:'Tallinn',street:'Toompuiestee 35',m2:120,floor:1}

// '' or a missing field means every city or class.
export const filter=(list,{city='',cls=''}={})=>list.filter(l=>(!city||l.city===city)&&(!cls||l.cls===cls))
export const priceRange=list=>list.length?[Math.min(...list.map(l=>l.price)),Math.max(...list.map(l=>l.price))]:null
// The panel's grouping: town by town (cities order), in each the classes from luxury down, cheapest first.
export function grouped(list){
  return cities.flatMap(city=>{
    const here=list.filter(l=>l.city===city)
    if(!here.length)return []
    const groups=[...classes].reverse().flatMap(c=>{
      const homes=here.filter(l=>l.cls===c.id).sort((a,b)=>a.price-b.price)
      return homes.length?[{cls:c.id,name:c.name,range:priceRange(homes),homes}]:[]
    })
    return [{city,count:here.length,groups}]
  })
}
export const counts=list=>Object.fromEntries(cities.map(c=>[c,Object.fromEntries(classes.map(k=>[k.id,filter(list,{city:c,cls:k.id}).length]))]))

const norm=name=>String(name||'').trim().toLowerCase()
// Before B1559 the deeds and furniture were kept in this browser under these keys; they move to the server once.
export const ownedKey=name=>'kodud:'+norm(name)
export const layoutKey=(name,id)=>'kodu:'+norm(name)+':'+id
export const validId=id=>typeof id==='string'&&Object.hasOwn(byId,id)

// The floor plan by class. The room spans x -w/2…w/2 and z -d/2…d/2; the entrance is at +z, the windows at -z.
// walls: thin partitions {x,z,w,d} (one of w, d is 0) between rooms, with 1-m door gaps; glass: the terrace's
// glass wall; keep: where no furniture may stand (the sauna's benches and stove, the passage through each door gap);
// zones: what the rooms are, for the look and the listing text.
export function plan(l){
  if(l.house){const f=roomOfHouse(l.house).floors;return {walls:f[0].walls,keep:f[0].keep,zones:f.flatMap(q=>q.plan.zones),terrace:true,sauna:true,floors:f}}
  const W=l.w/2,D=l.d/2,walls=[],keep=[],zones=[]
  const seg=(x0,z0,x1,z1,o={})=>{if(Math.hypot(x1-x0,z1-z0)>1e-6)walls.push({x:(x0+x1)/2,z:(z0+z1)/2,w:Math.abs(x1-x0),d:Math.abs(z1-z0),...o})}
  // A wall along z at x from z0 to z1 with a gap [g, g+size], and the passage through it kept clear.
  const alongZ=(x,z0,z1,g,o={},size=1)=>{seg(x,z0,x,g,o);seg(x,g+size,x,z1,o);keep.push({x,z:g+size/2,w:1,d:size,pass:true})}
  const alongX=(z,x0,x1,g,o={},size=1)=>{seg(x0,z,g,z,o);seg(g+size,z,x1,z,o);keep.push({x:g+size/2,z,w:size,d:1,pass:true})}
  if(l.cls==='peldik'){
    zones.push({kind:'tuba',x:0,z:0,w:l.w,d:l.d},{kind:'köögiNurk',x:-W+1.25,z:-D+.5,w:2.5,d:1})
    return {walls,keep,zones,worn:true}
  }
  if(l.cls==='keskmine'){
    const B=Math.max(3,Math.floor(l.w*.4)),X=W-B
    alongZ(X,-D,D,D-3)
    zones.push({kind:'magamistuba',x:(X+W)/2,z:0,w:B,d:l.d})
    let L=-W
    if(l.rooms>=3&&l.w>=9){
      const B2=Math.max(3,Math.floor(l.w*.3));L=-W+B2
      alongZ(L,-D,D,D-3)
      zones.push({kind:'lastetuba',x:(-W+L)/2,z:0,w:B2,d:l.d})
    }
    zones.push({kind:'elutuba',x:(L+X)/2,z:0,w:X-L,d:l.d})
    return {walls,keep,zones}
  }
  if(l.cls==='luksus'){
    const T=l.d>=8?2.5:0,S=l.w>=12,bed=l.w>=10
    if(T){
      alongX(-D+T,-W,W,-1,{glass:true},2)
      zones.push({kind:'terrass',x:0,z:-D+T/2,w:l.w,d:T})
    }
    let R=W
    if(bed){
      R=W-5
      alongZ(R,-D+T,D,D-3)
      zones.push({kind:'magamistuba',x:(R+W)/2,z:(T)/2,w:5,d:l.d-T})
    }
    if(S){
      // The sauna in the front corner by the entrance: its own wooden walls, a door from the hall.
      const sx=-W+3,sz=D-2.5
      seg(-W,sz,sx,sz,{wood:true})
      alongZ(sx,sz,D,D-2,{wood:true})
      keep.push({x:-W+1.5,z:D-1.25,w:3,d:2.5,sauna:true})
      zones.push({kind:'saun',x:-W+1.5,z:D-1.25,w:3,d:2.5})
    }
    zones.push({kind:'elutuba',x:(-W+R)/2,z:T/2,w:R+W,d:l.d-T})
    return {walls,keep,zones,terrace:!!T,sauna:S}
  }
  return {walls,keep,zones}
}
const names={tuba:'tuba',köögiNurk:'vana kööginurk',elutuba:'elutuba köögiga',magamistuba:'magamistuba',lastetuba:'lastetuba',saun:'saun',terrass:'terrass',esik:'esik',köök:'köök',vannituba:'vannituba',garaaž:'garaaž',galerii:'galerii',koridor:'koridor',töötuba:'töötuba',külalistuba:'külalistuba'}
export const planText=l=>{
  const p=plan(l),z=l.house?[...new Set(p.zones.filter(q=>q.kind!=='koridor').map(q=>q.name.toLowerCase())),'bassein']:p.zones.map(q=>names[q.kind])
  return (p.worn?z.concat('kulunud tapeet'):z).join(' · ')
}

export const roomOf=l=>{
  if(l.house)return roomOfHouse(l.house)
  const p=plan(l)
  return {width:l.w,depth:l.d,spawn:{x:0,z:Math.max(0,l.d/2-1.5)},walls:p.walls,keep:p.keep,plan:p}
}

export function reviveOwned(raw){
  try{const v=JSON.parse(raw);return Array.isArray(v)?[...new Set(v.filter(validId))]:[]}catch{return []}
}
// One purchase: the deed is new, the buyer is known and the money is there. Returns the new list and the cost.
// The server (server/estate.mjs) judges it with the identity's own purse; the panel asks it first to explain.
// price: what was agreed with the broker (B2072), else the listing's.
export function buy(owned,id,money,who,price=byId[id]?.price){
  const l=validId(id)&&byId[id]
  if(!l)return {error:'Sellist kuulutust pole'}
  if(!norm(who))return {error:'Vali enne mängijanimi'}
  if(owned.includes(id))return {error:'See kodu on juba sinu'}
  if(!(money>=price))return {error:'Raha ei jätku · vaja €'+price}
  return {owned:[...owned,id],cost:price,listing:l}
}

// Starter furniture by class, placed with the same checks as a click: items that do not fit are skipped.
export function starter(l){
  if(l.house)return furnishedHouse(l.house)
  const layout=fresh()
  if(!l.cls)return layout
  const rm=roomOf(l),W=l.w/2,D=l.d/2,items=layout.items
  const put=(t,x,z,r=0)=>{const it=snap(t,r,x,z,rm);if(canPlace(it,items,rm))items.push(it)}
  const kitchen=(x0,z)=>{put('fridge',x0+.5,z);put('stove',x0+1.25,z);put('counter',x0+2,z);put('counter',x0+3,z)}
  if(l.cls==='peldik'){
    Object.assign(layout,{wall:'#cdbf8e',floor:'carpet',tint:'#8c7356'})
    put('fridge',-W+.5,-D+.25);put('stove',-W+1.25,-D+.25);put('counter',-W+2,-D+.25)
    put('bed',W-.75,-D+1)
    put('cafe',-W+.5,D-.5);put('chair',-W+1.25,D-.25)
    put('chair',-W+.25,0);put('lamp',W-.25,D-.25)
    return layout
  }
  const p=rm.plan,zone=k=>p.zones.find(q=>q.kind===k)
  if(l.cls==='keskmine'){
    Object.assign(layout,{wall:'#e9dcc6',floor:'wood',tint:'#b98457'})
    const liv=zone('elutuba'),L=liv.x-liv.w/2,R=liv.x+liv.w/2
    kitchen(L,-D+.25)
    put('sofa',R-.5,-D+2,1);put('glass',R-1.75,-D+2,1);put('tv',L+.25,-D+2,1);put('rug',(L+R)/2,-D+2.25)
    put('table',(L+R)/2,D-2.5);put('chair',(L+R)/2-.25,D-1.75);put('plant',R-.25,D-.25)
    const bed=zone('magamistuba');put('bed',bed.x,-D+1);put('wardrobe',bed.x+bed.w/2-.25,D-1.25,1);put('lamp',bed.x+bed.w/2-.25,-D+.25)
    const kids=zone('lastetuba');if(kids){put('bed',kids.x,-D+1);put('desk',kids.x,D-.25);put('shelf',kids.x-kids.w/2+.5,-D+2.75,1)}
    return layout
  }
  Object.assign(layout,{wall:'#f4f1ea',floor:'tile',tint:'#d8d2c4'})
  const liv=zone('elutuba'),L=liv.x-liv.w/2,R=liv.x+liv.w/2,top=liv.z-liv.d/2,ter=zone('terrass')
  if(ter){put('armchair',-W+1,-D+1);put('armchair',-W+2.5,-D+1);put('side',-W+1.75,-D+1.75);put('plant',W-.25,-D+.25);put('plant',-W+.25,-D+.25);put('low',W-2,-D+1)}
  kitchen(L+.5,top+.25);put('fridge',L+4.5,top+.25)
  put('dining',(L+R)/2+1,top+2.5);for(const dx of [-.75,.25,1.25])put('chair',(L+R)/2+.5+dx,top+3.25)
  put('sofa',R-.5,D-4.5,1);put('sofa',R-.5,top+1.5,1);put('armchair',R-2.5,D-1.5);put('glass',R-1.75,D-4.5,1);put('tv',(L+R)/2+.5,D-.25);put('rug',R-1.5,D-4)
  put('shelf',L+.25+3,D-.5,1);put('lamp',R-.25,top+.25);put('plant',R-.25,D-.25)
  const bed=zone('magamistuba')
  if(bed){put('bed',bed.x,top+1);put('wardrobe',W-.25,D-1.25,1);put('desk',bed.x,D-.25);put('lamp',W-.25,top+.25);put('plant',bed.x-bed.w/2+.75,top+.25)}
  return layout
}
// A saved layout. What has no place in its room any more is in its aside (B2068); one that cannot be read at all is the starter's.
// more: what older releases do not know (plugins/home/layout.js wire), kept beside it.
export function readLayout(raw,l,more=null){
  try{return raw&&readHome({...JSON.parse(raw),...more?{more:JSON.parse(more)}:{}},roomOf(l))||starter(l)}catch{return starter(l)}
}
export const validHomeLayout=(v,id)=>validId(id)?validLayout(v,roomOf(byId[id])):null

// --- Placement (B1559): a home stands at a real building of the map data, with a door on its street.
// geo: {inside, frontageFor, distance} from shapes.js and places.js (passed in, so this file stays pure);
// blocks: the tile data's building outlines round the home, ways: its streets.
export function bound(b){
  if(b.minX!==undefined)return b
  const xs=b.line.map(p=>p[0]),zs=b.line.map(p=>p[1])
  return {...b,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
}
export const buildingOf=(l,blocks,{inside})=>blocks.find(b=>b.line&&inside(b,l.x,l.z,0))
export const doorOf=(l,blocks,{inside,frontageFor})=>frontageFor({x:l.x,z:l.z},blocks,inside)
// '' when the home is placed well, else why not.
export function placementError(l,blocks,ways,geo){
  if(l.house)return '' // B2074: tests/luxury.test.mjs looks at these
  const house=buildingOf(l,blocks,geo)
  if(!house)return 'not inside a building'
  if(house.h<3)return 'the building is too low for a home'
  const door=doorOf(l,blocks,geo)
  if(!door)return 'no outer wall for a door'
  if(Math.hypot(door.x-l.x,door.z-l.z)>40)return 'the door is far from the home'
  if(blocks.some(b=>geo.inside(b,door.x,door.z,.3)))return 'the door stands in a building'
  const street=Math.min(Infinity,...ways.filter(w=>w.line?.length>1).map(w=>geo.distance(w.line,door.x,door.z)))
  if(!(street<=35))return 'no street before the door'
  return ''
}
