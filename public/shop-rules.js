// B909: three small businesses with made-up names: a Kalamaja corner shop in the
// retail house at Vabriku 7, the Purksikunn burger bar at Kopli 4 by Balti jaam and
// the Pardiburger kiosk on the north shore of Šnelli tiik. Pure rules: places, menus, buying.
import {tills} from './vabaohu-place.js'
import {stalls as saareTurg} from './island-market-rules.js' // B2276
import {stalls as kardlaTurg} from './kardla-market-rules.js' // B2378
import {shops as names,iceTea} from './parody-names.js'
import {frame} from './venues.js'
import {frames,world} from './balta.js'
import {price} from './policy.js'
import {weapons,grenade,buyWeapon,buyRounds,buyGrenade} from './weapons.js'
import {maxArmour} from './pickup-rules.js'
import {funds,pay,paid} from './pay-rules.js'
import {front as rita} from './rita-rules.js'
import {front as puhvet} from './puhvet-rules.js'
import {street} from './busstation-hall-rules.js'
import {address,door,curios,add} from './raeapteek-rules.js'
import {cafe as praam,shop as praamipood} from './ferry-life-rules.js' // B2421
import {shop as kolde,door as koldeDoor,inner as koldeAt} from './thief-rules.js'

// B1067: Balti jaam's own frame: u along the tracks, v towards Toompuiestee.
const jaam=frames.jaam,station=(u,v)=>{const [x,z]=world(jaam,u,v);return {x,z}}
const pond=frame(92.3,67.2,.121) // the fishing jetty (fish-rules.js); -z is the park
// at: the OSM address point (server/addresses), the facade goes on the nearest outer wall
// of the building there; a free-standing pavilion faces `a` where no footprint is mapped.
// B1014: Alma äri at the start of Vana-Kalamaja sells gear: gun (index in weapons.js), grenade, armour.
// hung: the front stands exactly here, on a wall that balta.js builds; stand: the look of a street stand
// (shop-looks.js) and board: the menu painted on it.
// look: how food-art.js draws it in the hand.
// curio: a thing for the player's curio shelf (raeapteek-rules.js), nothing to eat.
// heal: health back; boost: seconds of faster sprint; stock: pantry ingredients (bake-rules.js).
const {kolu,lau}=tills // B1802
export const shops=[
  {id:'kribu',gifts:true,name:names.kribu,kind:'Nurgapood',address:'Vabriku 7, Kalamaja',x:-56.95,z:-418.4,a:-2.1,room:true,
    wall:0x2f7d6d,trim:0xf3e6c4,stripes:[0x2f7d6d,0xf3e6c4],bg:'#1f5a4e',fg:'#ffe9a8',line:'Kõik vajalik nurga peal. Ka kilu.',
    menu:[
      {id:'kilusai',name:'Kiluvõileib',price:3,heal:15,look:'sandwich'},
      {id:'komm',name:'Kommikott "Kribu"',price:1,heal:5,look:'sweets'},
      {id:'kohv',name:'Nurgakohv',price:2,boost:30,look:'cup'},
      {id:'jahu',name:'Jahu',price:2,stock:{jahu:1}},
      {id:'munad',name:'Munad',price:3,stock:{munad:1}},
      {id:'piim',name:'Piim',price:2,stock:{piim:1}},
      {id:'või',name:'Või',price:3,stock:{või:1}},
      {id:'pannkook',name:'Pannkoogikomplekt',price:6,stock:{jahu:1,piim:2,munad:1}},
    ]},
  {id:'purks',name:names.purks,kind:'Burgeribaar',address:'Kopli 4, Balti jaama juures',x:147.97,z:-322.94,a:2.6,room:true,
    wall:0xc8402c,trim:0xffd54a,stripes:[0xffd54a,0xc8402c],bg:'#7d1d14',fg:'#ffd54a',line:'Purks sisse, nälg välja!',
    menu:[
      {id:'purks',name:'Purksiburger',price:7,heal:30,look:'burger'},
      {id:'topelt',name:'Topelt-Purks',price:11,heal:50,look:'double'},
      {id:'friikad',name:'Friikad',price:3,heal:10,look:'fries'},
      {id:'limps',name:'Rabarberilimps',price:2,boost:20,look:'soda'},
    ]},
  {id:'part',name:names.part,kind:'Kiosk',address:'Šnelli tiik',...pond.world(-7,-9),a:Math.PI+.121,room:false,
    wall:0xffcc2e,trim:0x2b6fb3,stripes:[0x2b6fb3,0xffffff],bg:'#2b6fb3',fg:'#ffe14a',line:'Prääks! Värske burger tiigi äärest.',
    menu:[
      {id:'part',name:'Pardiburger',price:8,heal:35,look:'burger'},
      {id:'prääks',name:'Prääksfriikad',price:3,heal:12,look:'fries'},
      {id:'jäätis',name:'Tiigijäätis',price:2,heal:5,boost:25,look:'icecream'},
    ]},
  {id:'alma',name:names.alma,kind:'Majakraam ja relvad',address:'Vana-Kalamaja tänava algus',x:228.7,z:-326.8,a:2.6,room:true,
    wall:0x3f5a3c,trim:0xe9dcc0,stripes:[0x3f5a3c,0xe9dcc0],bg:'#24361f',fg:'#ffe08a',line:'Naelad, nöör ja natuke tulejõudu.',
    menu:[
      {id:'vest',name:'Kuulivest',price:60,armour:50},
      {id:'raske',name:'Raske kuulivest',price:110,armour:100},
      {id:'püstol',name:'Püstol',price:weapons[0].packPrice,gun:0},
      {id:'automaat',name:'Automaat',price:280,gun:1},
      {id:'haavlipüss',name:'Haavlipüss',price:420,gun:2},
      {id:'granaat',name:'Granaat',price:grenade.price,grenade:1},
      {id:'mask',name:'Kootud näomask',price:12,mask:true}, // B2122: nobody sees one's face (known.js)
      {id:'prillid',name:'Tumedad prillid',price:9,hide:600}, // B2119: nobody knows one for a while (repute.js)
    ]},
  // The glazed wing of the station building, towards Toompuiestee.
  {id:'kunn',name:names.kunn,kind:'Burgerirestoran',address:'Balti jaama hoone tiib',...station(48,.5),a:jaam.a,room:true,hung:true,
    wall:0x5a2a78,trim:0xffc83a,stripes:[0xffc83a,0x5a2a78],bg:'#3d1a54',fg:'#ffd54a',line:'Krooni saab iga sööja.',
    menu:[
      {id:'kroon',name:'Kroonburger',price:9,heal:40,look:'burger'},
      {id:'troon',name:'Troonieine',price:14,heal:65,look:'double'},
      {id:'kartul',name:'Kuninglikud friikad',price:4,heal:15,look:'fries'},
      {id:'kohv',name:'Rongikohv',price:2,boost:25,look:'cup'},
    ]},
  // In the yard between the station and the footpath that leads to the waiting pavilion.
  {id:'putka',name:names.putka,kind:'Putka',address:'Balti jaama esine',...station(50,13.5),a:jaam.a+Math.PI/2,room:false,stand:'putka',
    wall:0x2f8f9d,trim:0xf7f1df,stripes:[0xf7f1df,0x2f8f9d],bg:'#c8452f',fg:'#fff6dc',line:'Kuum! Puhu enne, kui hammustad.',
    board:'LIHAGA €4 · JUUSTUGA €4 · TEE €1',
    menu:[
      {id:'liha',name:'Tšeburekk lihaga',price:4,heal:22,look:'pasty'},
      {id:'juust',name:'Tšeburekk juustuga',price:4,heal:18,look:'pasty'},
      {id:'suur',name:'Reisija tšeburekk',price:6,heal:33,look:'pasty'},
      {id:'tee',name:'Tee klaasis',price:1,boost:15,look:'glass'},
    ]},
  // B1068: Telliskivi, each in the part of the quarter it belongs to. The bakery café is in the long old
  // factory house along Telliskivi street and opens to its yard.
  {id:'kringel',name:names.kringel,kind:'Pagarikohvik',address:'Telliskivi Loomelinnak, hoovi pool',x:-325.4,z:-113.4,a:.8,room:true,
    wall:0xb5533c,trim:0xf2e3c6,stripes:[0xf2e3c6,0x7c9a6b],bg:'#3b2a20',fg:'#ffe7b8',line:'Klubisse pääseb kringliga.',
    menu:[
      {id:'rosin',name:'Rosinakringel',price:4,heal:20,look:'ring'},
      {id:'sool',name:'Soolakringel',price:3,heal:13,look:'ring'},
      {id:'rull',name:'Kaneelirull',price:3,heal:14,look:'roll'},
      {id:'filter',name:'Klubikohv',price:3,boost:35,look:'cup'},
    ]},
  // An old goods wagon on its own piece of track, between the footpath and the street by the railway.
  {id:'raim',name:names.raim,kind:'Kalavagun',address:'Reisijate tänava ääres',x:-241.4,z:-217.8,a:Math.PI,room:false,stand:'wagon',
    wall:0x7a2f2a,trim:0xe8d9b5,stripes:[0xe8d9b5,0x2f5d7c],bg:'#1f3d52',fg:'#ffe9b0',line:'Järgmine peatus: praetud räim.',
    board:'RÄIMED €6 · KALASUPP €5 · KALI €2',
    menu:[
      {id:'praetud',name:'Praetud räimed',price:6,heal:28,look:'fish'},
      {id:'räimekas',name:'Räimeburger',price:7,heal:32,look:'burger'},
      {id:'supp',name:'Kalasupp',price:5,heal:25,look:'bowl'},
      {id:'kali',name:'Kali',price:2,boost:20,look:'glass'},
    ]},
  // A round-nosed van in the snowy yard, where the concerts' crowd walks past.
  {id:'soorik',name:names.soorik,kind:'Sõõrikuauto',address:'Telliskivi Loomelinnaku hoov',x:-311.7,z:-92.8,a:-2.42,room:false,stand:'truck',
    wall:0xf58fb0,trim:0xfff4e0,stripes:[0xfff4e0,0x4bb8c4],bg:'#4bb8c4',fg:'#fffdf4',line:'Auk on tasuta.',
    board:'SUHKRU €2 · MOOSI €3 · KAKAO €3',
    menu:[
      {id:'suhkur',name:'Suhkrusõõrik',price:2,heal:9,look:'donut'},
      {id:'moos',name:'Moosisõõrik',price:3,heal:14,look:'donut'},
      {id:'kott',name:'Kuus sõõrikut',price:6,heal:32,look:'donut'},
      {id:'kakao',name:'Kakao vahuga',price:3,boost:30,look:'cup'},
    ]},
  // B1402: the real village shop in Varbola (locally Rita pood), its own house after Karl's photos (rita-art.js).
  {id:'rita',gifts:true,name:names.rita,kind:'Külapood',address:'Varbola, Rapla–Varbola tee ääres',x:rita.x,z:rita.z,a:rita.a,room:true,house:'rita',
    wall:0x6f6040,trim:0xe8c95a,stripes:[0xe0457b,0xffffff],bg:'#ffffff',fg:'#d9336f',line:'Tere! Värsket leiba ja jahedat kalja, sokid ka.',
    menu:[
      {id:'pirukas',name:'Lihapirukas',price:2,heal:14,look:'pasty'},
      {id:'võileib',name:'Singivõileib',price:3,heal:16,look:'sandwich'},
      {id:'kommid',name:'Kommid kaalu pealt',price:2,heal:6,look:'sweets'},
      {id:'jäätis',name:'Pulgajäätis',price:2,heal:5,boost:20,look:'icecream'},
      {id:'kali',name:'Leivakali',price:2,boost:25,look:'soda'},
      {id:'kohv',name:'Külakohv',price:1,boost:20,look:'cup'},
      {id:'munad',name:'Külamunad',price:3,stock:{munad:1}},
      {id:'piim',name:'Talupiim',price:2,stock:{piim:1}},
    ]},
  // B1403: the 24-hour roadside café at Vaimõisa on the E67 (locally Kati putka), its own house and yard (puhvet-art.js).
  {id:'puhvet',name:names.puhvet,kind:'Teeäärne puhvet',address:'Vaimõisa, Tallinn–Pärnu maantee (E67) ääres',x:puhvet.x,z:puhvet.z,a:puhvet.a,room:true,house:'puhvet',
    wall:0x4a3222,trim:0xd0662f,stripes:[0x7a3a2e,0xfafafa],bg:'#fafafa',fg:'#111111',line:'Avatud ööpäev läbi. Seljanka on soe, kohv ka.',
    menu:[
      {id:'seljanka',name:'Seljanka',price:4,heal:24,look:'bowl'},
      {id:'karbonaad',name:'Karbonaad kartulitega',price:7,heal:36,look:'fries'},
      // B1579: Karl found no burger at Kati putka; the same bun as Purksikunn's (food-art.js burger).
      {id:'burks',name:'Puhveti burks',price:5,heal:28,look:'burger'},
      {id:'friisealiha',name:'Friikad sealihaga',price:6,heal:32,look:'fries'}, // B1605: karl (#21350)
      {id:'pirukas',name:'Puhveti pirukas',price:2,heal:12,look:'pasty'},
      {id:'saiake',name:'Kohupiimasaiake',price:2,heal:8,look:'roll'},
      {id:'kohv',name:'Masinakohv',price:2,boost:25,look:'cup'},
      {id:'kali',name:'Kali kraanist',price:2,boost:20,look:'glass'},
      // B1486: Kaarel at the Varbola court wants one of these, unopened (varbola-court.js).
      {id:'jaatee',name:'Sidruni jäätee · '+iceTea,price:2,boost:20,look:'icetea'},
    ]},
  // B1407: the kiosk and café inside Tallinna bussijaam's waiting hall (busstation-hall.js serves it); no front in
  // the street, so storefronts() leaves it out. x,z: the station's main door.
  {id:'ootepaus',name:names.ootepaus,kind:'Bussijaama kiosk ja kohvik',address:'Tallinna bussijaam, ooteala',...street.at,a:0,room:false,inside:'busstation',
    wall:0xf2b705,trim:0x1d3f8f,stripes:[0x1d3f8f,0xf2b705],bg:'#1d3f8f',fg:'#ffd21a',line:'Kohv kaasa ja buss ei lähe ilma sinuta.',
    menu:[
      {id:'pirukas',name:'Bussijaama pirukas',price:2,heal:12,look:'pasty'},
      {id:'wrap',name:'Ootepausi wrap',price:5,heal:24,look:'sandwich'},
      {id:'saiake',name:'Kaneelisaiake teele',price:2,heal:9,look:'roll'},
      {id:'kohv',name:'Reisikohv',price:2,boost:30,look:'cup'},
      {id:'limps',name:'Mullivesi',price:1,boost:12,look:'soda'},
    ]},
  // B1473: Raeapteek on Raekoja plats keeps its real name; its door is on the plaza wall of no. 11 (raeapteek-art.js).
  {id:'raeapteek',name:names.raeapteek,kind:'Apteek aastast 1422',address:'Raekoja plats 11',x:address.x,z:address.z,a:door.a,room:true,house:'raeapteek',
    wall:0x3a2516,trim:0xc9a45a,stripes:[0x2c3b2a,0xc9a45a],bg:'#1f2a1c',fg:'#e8c66a',line:'Kuussada aastat rohtusid. Krokodill on ka müügis.',
    menu:[
      {id:'krokodill',name:'Kuivatatud krokodill',price:120,curio:'krokodill'},
      // The real shop's historic cures, as its museum shows them.
      {id:'mesilased',name:'Põletatud mesilased',price:9,curio:'mesilased'},
      {id:'kabjad',name:'Täku kabjad',price:28,curio:'kabjad'},
      {id:'siilid',name:'Kõrvetatud siilid',price:19,curio:'siilid'},
      {id:'ussiõli',name:'Vihmaussiõli',price:7,curio:'ussiõli'},
      {id:'fekaalid',name:'Valgeks pleegitatud koerafekaalid',price:5,curio:'fekaalid'},
      {id:'marsipan',name:'Raeapteegi martsipan',price:4,heal:12,look:'sweets'},
      {id:'klaret',name:'Klareti tee',price:3,boost:30,look:'cup'},
    ]},
  // B1389: the public sauna in the old sauna house at Vana-Kalamaja 9a. sauna: the room has benches and
  // a stove (shop-looks.js) where E throws steam, and everyone inside wears a towel (shops.js).
  {id:'saun',name:names.saun,kind:'Avalik saun',address:'Vana-Kalamaja 9a',x:131.04,z:-603.51,a:-1.5,room:true,sauna:true,
    wall:0x9a6b3f,trim:0xd9b98a,stripes:[0x9a6b3f,0xd9b98a],bg:'#5a3a22',fg:'#ffe2b0',line:'Leil on valmis. Rätik jääb ümber.',
    menu:[
      {id:'kali',name:'Leilikali',price:2,heal:10,look:'cup'},
      {id:'tee',name:'Kaselehetee',price:2,boost:20,look:'cup'},
      {id:'vorst',name:'Saunavorst',price:3,heal:20,look:'sandwich'},
    ]},
  // B1521: the small corner shop in Pelgulinn (OSM "Kolde pood", Ristiku 54 / Kolde pst 4/6), where MC Mähe
  // steals (thief-rules.js); the front goes on the house's west wall, on the living street through the block.
  {id:'kolde',name:names.kolde,kind:'Väikepood',address:kolde.address,x:koldeAt.x,z:koldeAt.z,a:koldeDoor.a,room:true,
    wall:0x7d4fa0,trim:0xf5e9c8,stripes:[0x7d4fa0,0xf5e9c8],bg:'#4a2a66',fg:'#ffe58a',line:'Väike pood, suur valik. Ja jälle see räppar ukse taga…',
    menu:[
      {id:'pirukas',name:'Pelgu pirukas',price:2,heal:12,look:'pasty'},
      {id:'krõpsud',name:'Krõpsupakk',price:2,heal:7,look:'sweets'},
      {id:'lutsukomm',name:'Lutsukomm',price:1,heal:4,look:'sweets'},
      {id:'limps',name:'Nurgalimps',price:2,boost:20,look:'soda'},
      {id:'piim',name:'Pelgu piim',price:2,stock:{piim:1}},
    ]},
  // B1802: the inn and the village shop of the Open Air Museum (vabaohu.js serves them at their doors).
  {id:'kolu',name:names.kolu,kind:'Söök ja kali',address:'Vabaõhumuuseum, Rocca al Mare',x:kolu.x,z:kolu.z,a:kolu.a,room:false,inside:'vabaohu',
    wall:0x77705f,trim:0xd9d2c0,stripes:[0x77705f,0xd9d2c0],bg:'#4a4036',fg:'#efe9dc',line:'Hobune ette, mees taha. Süüa saavad mõlemad.',
    menu:[
      {id:'hernesupp',name:'Hernesupp suitsulihaga',price:4,heal:26,look:'bowl'},
      {id:'mulgipuder',name:'Mulgipuder',price:3,heal:20,look:'plate'},
      {id:'räim',name:'Räim leival',price:2,heal:13,look:'sandwich'},
      {id:'kama',name:'Kama hapupiimaga',price:2,heal:8,boost:15,look:'cup'},
      {id:'kali',name:'Kõrtsikali',price:2,boost:25,look:'glass'},
    ]},
  {id:'lau',name:names.lau,kind:'Kaup nagu vanasti',address:'Vabaõhumuuseum, Rocca al Mare',x:lau.x,z:lau.z,a:lau.a,room:false,inside:'vabaohu',
    wall:0x5b2a27,trim:0xf0ebe0,stripes:[0x5b2a27,0xf0ebe0],bg:'#5b2a27',fg:'#f0ebe0',line:'Kõike on. Ühte korraga.',
    menu:[
      {id:'kringel',name:'Kringel nööri otsast',price:2,heal:10,look:'ring'},
      {id:'lutsukas',name:'Suhkrukukk pulga otsas',price:1,heal:4,look:'sweets'},
      {id:'heeringas',name:'Heeringas ajalehes',price:2,heal:14,look:'fish'},
      {id:'selter',name:'Seltersivesi',price:1,boost:12,look:'soda'},
      {id:'sigur',name:'Sigurikohv, päris oma maitsega',price:1,boost:14,look:'cup'},
      {id:'jahu',name:'Jahu, naelad täis kaalutud',price:2,stock:{jahu:1}},
    ]},
  // B2276: the four stalls of Kuressaare's market (island-market.js serves them).
  ...[['mesi','Mesi',[
      {id:'leib',name:'Koduleib kadakameega',price:3,heal:16,look:'sandwich'},
      {id:'komm',name:'Meekomm',price:1,heal:5,look:'sweets'},
      {id:'kook',name:'Meekook',price:3,heal:14,look:'roll'},
      {id:'tee',name:'Kadakatee meega',price:2,boost:25,look:'cup'}]],
    ['suits','Suitsukala',[
      {id:'lest',name:'Suitsulest paberis',price:5,heal:26,look:'fish'},
      {id:'räim',name:'Suitsuräim',price:2,heal:13,look:'fish'},
      {id:'kilusai',name:'Räimevõileib',price:3,heal:15,look:'sandwich'}]],
    ['talu','Talukaup sahvrisse',[
      {id:'munad',name:'Leida kanade munad',price:3,stock:{munad:1}},
      {id:'piim',name:'Saare piim',price:2,stock:{piim:1}},
      {id:'või',name:'Talu või',price:3,stock:{või:1}},
      {id:'jahu',name:'Angla veski jahu',price:2,stock:{jahu:1}},
      {id:'sepik',name:'Karask',price:2,heal:12,look:'pasty'}]],
    ['paju','Mahl ja marjad',[
      {id:'mahl',name:'Astelpajumahl',price:2,boost:25,look:'glass'},
      {id:'kali',name:'Saare koduõlu, alkovaba',price:3,boost:30,look:'glass'},
      {id:'marjad',name:'Astelpajukommid',price:2,heal:7,look:'sweets'}]]].map(([id,kind,menu])=>{
    const q=saareTurg.find(q=>q.id===id),[u,v]=q.colours;return {id:'saare'+id,name:names['saare'+id],kind,address:'Kuressaare turg',...q.front,room:false,inside:'kuressaare',wall:u,trim:v,stripes:[u,v],bg:'#2f2a24',fg:'#f6ecd2',line:q.line,menu}}),
  // B2378: the three stalls of Kärdla's market (kardla-work.js serves them).
  ...[['lest','Suitsukala',[
      {id:'suitsulest',name:'Hiiu suitsulest',price:5,heal:26,look:'fish'},
      {id:'kilusai',name:'Soolaräim rukkileival',price:3,heal:15,look:'sandwich'},
      {id:'räim',name:'Marineeritud räim',price:2,heal:12,look:'fish'}]],
    ['leib','Leib ja sai',[
      {id:'leib',name:'Hiiu leiva käär võiga',price:2,heal:13,look:'sandwich'},
      {id:'sepik',name:'Kohupiimakorp',price:2,heal:12,look:'pasty'},
      {id:'jahu',name:'Rukkijahu kott',price:2,stock:{jahu:1}},
      {id:'munad',name:'Külakanade munad',price:3,stock:{munad:1}}]],
    ['moos','Mahl ja moos',[
      {id:'mahl',name:'Õunamahl klaasist',price:2,boost:22,look:'glass'},
      {id:'kook',name:'Rabarberikook',price:3,heal:14,look:'roll'},
      {id:'tee',name:'Vaarikavarretee',price:1,boost:15,look:'cup'}]]].map(([id,kind,menu])=>{
    const q=kardlaTurg.find(q=>q.id===id),[u,v]=q.colours;return {id:'kardla'+id,name:names['kardla'+id],kind,address:'Kärdla turg',...q.front,room:false,inside:'kardla',wall:u,trim:v,stripes:[u,v],bg:'#2f2a24',fg:'#f6ecd2',line:q.line,menu}}),
]
// B1442: what the shops from the map sell at the till, by their kind (shop-room-rules.js types), with the same kinds of
// goods as the shops above: food and drink for the hand, groceries for the pantry. Kinds without goods of the game
// (clothes, electronics, hardware…) sell nothing new: their till has the gift counter or the talk, the clothes shops
// the fitting room's mirror. A ware list stands in for its shops in the food keys ("toit:leib").
export const wares={
  toit:{id:'toit',line:'Kõik vajalik, ka see, mida ei vajanud.',menu:[
    {id:'leib',name:'Rukkileib',price:2,heal:12,look:'sandwich'},
    {id:'kilusai',name:'Kiluvõileib',price:3,heal:15,look:'sandwich'},
    {id:'mahl',name:'Õunamahl',price:2,boost:20,look:'soda'},
    {id:'komm',name:'Kommikott',price:1,heal:5,look:'sweets'},
    {id:'piim',name:'Piim',price:2,stock:{piim:1}},
    {id:'munad',name:'Munad',price:3,stock:{munad:1}},
    {id:'jahu',name:'Jahu',price:2,stock:{jahu:1}},
    {id:'või',name:'Või',price:3,stock:{või:1}}]},
  kiosk:{id:'kiosk',line:'Ajaleht, pirukas ja limps. Mida veel?',menu:[
    {id:'pirukas',name:'Kioski pirukas',price:2,heal:12,look:'pasty'},
    {id:'šokolaad',name:'Šokolaaditahvel',price:2,heal:7,look:'sweets'},
    {id:'limps',name:'Limonaad',price:2,boost:20,look:'soda'},
    {id:'jäätis',name:'Pulgajäätis',price:2,heal:5,boost:20,look:'icecream'},
    {id:'kohv',name:'Kohv topsis',price:2,boost:25,look:'cup'}]},
  apteek:{id:'apteek',line:'Retsepti pole vaja. Hea tuju on käsimüügis.',menu:[
    {id:'vitamiin',name:'Vitamiinikommid',price:6,heal:22,look:'sweets'},
    {id:'pastill',name:'Kurgupastillid',price:3,heal:9,look:'sweets'},
    {id:'tee',name:'Kummelitee',price:2,boost:15,look:'cup'}]},
  pagar:{id:'pagar',line:'Täna hommikul küpsetatud. Või eile õhtul.',menu:[
    {id:'rull',name:'Kaneelirull',price:3,heal:14,look:'roll'},
    {id:'kringel',name:'Rosinakringel',price:4,heal:20,look:'ring'},
    {id:'sõõrik',name:'Sõõrik',price:2,heal:9,look:'donut'},
    {id:'pirukas',name:'Kapsapirukas',price:2,heal:12,look:'pasty'},
    {id:'kohv',name:'Kohv kaasa',price:2,boost:30,look:'cup'}]},
  alko:{id:'alko',line:'Kali on külm ja mahl on magus.',menu:[
    {id:'kali',name:'Leivakali',price:2,boost:20,look:'soda'},
    {id:'siider',name:'Õunasiider (alkoholivaba)',price:3,boost:25,look:'soda'},
    {id:'mahl',name:'Mustsõstramahl',price:2,boost:15,look:'glass'}]},
  loom:{id:'loom',line:'Kassile, koerale ja natuke ka omanikule.',menu:[
    {id:'küpsis',name:'Koerte maiuspala (inimesele ka sobib)',price:2,heal:6,look:'sweets'}]},
}
// Kinds that sell the Christmas gifts at the till (gifts.js counter, B1483).
export const giftKinds=['lilled','raamat','ilu','kalts','sisustus']
export const shopOf=id=>shops.find(s=>s.id===id)||(Object.hasOwn(wares,id)?wares[id]:[praam,praamipood].find(s=>s.id===id))
export const itemOf=(s,id)=>s?.menu.find(i=>i.id===id)
const MOST=90 // seconds a sprint boost can stack up to, as with drinks (boost.js)
export const boostUntil=(until,now,seconds)=>Math.min(now+MOST*1000,Math.max(until,now)+seconds*1000)
// What an item does, in a few words for the menu button.
export function effect(i){
  const out=[]
  if(i.heal)out.push('+'+i.heal+' elu')
  if(i.boost)out.push(i.boost+' s kiirem')
  if(i.stock)out.push('sahvrisse '+Object.entries(i.stock).map(([k,n])=>n+' × '+k).join(', '))
  if(i.armour)out.push('kaitse +'+i.armour)
  if(i.gun!==undefined)out.push('koos '+weapons[i.gun].pack+' padruniga')
  if(i.grenade)out.push('viskad Q-ga')
  if(i.curio)out.push('kogusse koju')
  if(i.mask)out.push('nägu ei näe keegi, paned ette ja võtad eest telefonist')
  if(i.hide)out.push(i.hide/60+' min ei tunta sind ära')
  return out.join(' · ')
}
// B918: the price under the city policy; groceries for the pantry and gear keep theirs.
// B2119: what people think of one is in the price of food (repute.js sets by).
export const till={by:1}
export const priceOf=i=>i.heal||i.boost?Math.max(1,Math.round(price(i.boost?'drink':'food',i.price)*till.by)):i.price
// What the counter offers this player: a gun they own turns into its rounds, and a full vest or a full
// belt of grenades is not sold (why says so).
export function offer(stats,i,shelf={}){
  const base={name:i.name,price:priceOf(i),effect:effect(i),why:''}
  if(i.gun!==undefined&&stats.owned?.includes(i.gun)){
    const g=weapons[i.gun];return {...base,rounds:true,name:g.name+' · '+g.pack+' padrunit',price:g.packPrice,effect:'sul on '+(i.gun?stats.rounds[i.gun]:stats.ammo)}
  }
  if(stats.snack&&(i.heal||i.boost))return {...base,why:'Käes on veel toit · F'}
  if(i.armour&&(stats.armour||0)>=maxArmour)return {...base,why:'Vest on juba terve'}
  if(i.grenade&&stats.grenades>=grenade.max)return {...base,why:'Rohkem granaate vööle ei mahu'}
  if(i.curio&&(shelf[i.curio]||0)>=curios[i.curio].most)return {...base,why:'Kogusse rohkem ei mahu'}
  if(i.curio&&shelf[i.curio])return {...base,effect:'kogus on '+shelf[i.curio]}
  return base
}
// Pays; the caller puts food (its key in foods.js) into the hand and stock into the pantry. Health and
// speed come from the bites (bite-rules.js). Nothing changes without the money.
// shelf: the player's curios, which a curio goes onto.
export function buy(stats,s,id,shelf={}){
  const i=itemOf(s,id)
  if(!i)return {ok:false,text:'Seda siin ei müüda'}
  const o=offer(stats,i,shelf),cost=o.price
  if(o.why)return {ok:false,text:o.why}
  const gear=i.gun!==undefined||!!i.grenade,cash=gear||s.id==='alma' // B2039: Alma äri takes cash only
  const can=cash?Math.floor(stats.money)||0:funds(stats)
  if(!(can>=cost))return {ok:false,text:o.name+' maksab €'+cost+', sul on €'+can}
  if(gear){ // the gun shop takes cash
    // The gun shop's own rules hand the thing over; this counter only sets the price.
    const purse=stats.money;stats.money=1e9
    const done=i.grenade?buyGrenade(stats):o.rounds?buyRounds(stats,i.gun):buyWeapon(stats,i.gun)
    stats.money=purse-(done?cost:0)
    return done?{ok:true,item:i,gun:i.gun,text:s.name+' · '+o.name+' · €'+cost}:{ok:false,text:o.name+' on otsas'}
  }
  // B2039: by card or from the pocket (pay-rules.js).
  const how=cash?(stats.money-=cost,'cash'):pay(stats,cost,'shop'),$=' · €'+cost+paid(how)
  if(i.curio){add(shelf,i.curio);return {ok:true,item:i,curio:i.curio,text:s.name+' · '+i.name+$+' · kogus on nüüd '+shelf[i.curio]+(i.curio==='krokodill'?' · ta ei hammusta enam':'')}}
  if(i.armour){
    stats.armour=Math.min(maxArmour,(stats.armour||0)+i.armour)
    return {ok:true,item:i,text:s.name+' · '+i.name+$+' · kaitse '+stats.armour}
  }
  const food=i.heal||i.boost?s.id+':'+i.id:null
  return {ok:true,item:i,food,stock:i.stock||null,text:s.name+' · '+i.name+$+(food?' · söö F-iga':' · '+effect(i))}
}
