// B2100: the birds one watches: what lives where, in which season and at what hour, how shy it is and how it spends its minutes. A new
// kind is a line in kinds, its places in places, its shape in tools/blender/birds.py and its colours in birds-art.js. The same on
// every page and on the server: where a bird is follows from its place and the town's clock alone. Pure; birds.js draws and plays it.
import {project} from './projection.js'

const all=['spring','summer','autumn','winter'],warm=['spring','summer'],mild=['spring','summer','autumn']
// mode: walk (steps about on the ground), swim, perch (sits on the seat of its place) soar (circles high up) or dart (a swallow's). shy: metres at which it
// takes off from somebody who walks (twice that from one who runs, two and a half from a vehicle). n: how many there are together. len: its length in metres; beat: its wings' beats a second.
// where and when are what the society sells as a hint; say is what the book tells. pay: the euros of a first sight.
export const kinds={
  vares:{name:'hallvares',latin:'Corvus cornix',mode:'walk',shy:6,n:[3,5],seasons:all,hours:[6,21],pay:4,speed:.7,len:.5,beat:2.6,
    say:'Tark, uudishimulik ja alati kohal. Mäletab nägusid ja ka seda, kes jättis pirukata.',where:'linnaparkides, Tallinnas Hirvepargis ja Tartus Toomemäel',when:'valgel ajal, aasta läbi'},
  tuvi:{name:'kodutuvi',latin:'Columba livia domestica',mode:'walk',shy:3.5,n:[4,6],seasons:all,hours:[6,21],pay:4,speed:.6,len:.34,beat:2.6,
    say:'Linnaväljakute omanik. Kõnnib nii, nagu oleks tal koosolek, ja hilineb sinna alati.',where:'suurtel väljakutel, Vabaduse väljakul ja Tartu raekoja ees',when:'valgel ajal, aasta läbi'},
  kajakas:{name:'hõbekajakas',latin:'Larus argentatus',mode:'walk',shy:8,n:[3,5],seasons:all,hours:[5,22],pay:5,speed:.7,len:.62,beat:2.6,
    say:'Tuhkhall selg, kollane nokk punase täpiga. Punast täppi nokib poeg, kui tahab süüa. Sinu burgerit nokib ta ise.',where:'sadamates ja rannas, Lennusadamas, Pärnu rannas ja Kuressaares',when:'valgel ajal, aasta läbi'},
  part:{name:'sinikael-part',latin:'Anas platyrhynchos',mode:'swim',shy:6,n:[3,5],seasons:all,hours:[5,22],pay:5,speed:.45,len:.58,beat:2.6,
    say:'Isaslind kannab rohelist pead ja valget kaelarõngast. Saia talle ei anta, sellest jääb ta haigeks. Kaer sobib.',where:'linna veekogudel, Tallinnas Šnelli tiigil, Tartus Anne kanalil ja Võrus Tamulal',when:'valgel ajal, aasta läbi'},
  luik:{name:'kühmnokk-luik',latin:'Cygnus olor',mode:'swim',shy:7,n:[2,2],seasons:all,hours:[5,22],pay:8,speed:.4,len:1.5,beat:1.5,
    say:'Oranž nokk musta kühmuga. Kaalub kuni kaksteist kilo ja lendab ikka. Pesa juures ei tasu temaga vaielda.',where:'järvedel, Tartus Raadil ja Viljandi järvel',when:'valgel ajal, aasta läbi'},
  toonekurg:{name:'valge-toonekurg',latin:'Ciconia ciconia',mode:'perch',seat:'nest',shy:14,n:[1,1],seasons:warm,hours:[5,22],pay:10,speed:.8,len:1.1,beat:1.5,
    say:'Tuleb Aafrikast aprillis ja läheb augustis. Ei laula, vaid klõbistab nokka. Lapsi ta ei too, küll aga konni.',where:'maal, pesaposti otsas, Matsalus Penijõel ja Tartu lähedal Ropka-Ihastes',when:'kevadel ja suvel päeval'},
  kurg:{name:'sookurg',latin:'Grus grus',mode:'walk',shy:45,n:[4,6],seasons:mild,hours:[5,21],pay:12,speed:.7,len:1.2,beat:1.5,
    say:'Suur, hall ja punase laiguga pealael. Sügisel kogunevad tuhanded põldudele. Väga ettevaatlik, vaata kaugelt.',where:'suurtel põldudel, Matsalus Haeska kandis ja Tartu taga Aardlas',when:'kevadest sügiseni, hommikul ja õhtul kõige kindlamalt'},
  merikotkas:{name:'merikotkas',latin:'Haliaeetus albicilla',mode:'soar',shy:0,n:[1,1],seasons:all,hours:[7,18],pay:18,speed:9,len:.95,beat:2.6,
    say:'Eesti suurim röövlind, tiibade siruulatus kuni kaks ja pool meetrit. Vana linnu saba on valge.',where:'suurte lahtede kohal, Matsalus Haeska torni juures ja Pakri pangal',when:'päeval, aasta läbi'},
  leevike:{name:'leevike',latin:'Pyrrhula pyrrhula',mode:'perch',seat:'bush',shy:7,n:[2,3],seasons:['autumn','winter','spring'],hours:[8,16],pay:12,speed:1,len:.18,beat:4,
    say:'Isaslind on punase kõhu ja musta mütsiga. Suvel peidab end metsas, talvel tuleb pihlakate juurde.',where:'pihlapõõsaste otsas, Nõmmel Glehni pargis ja Tartu Toomemäel',when:'sügisest kevadeni, päeval'},
  kakk:{name:'händkakk',latin:'Strix uralensis',mode:'perch',seat:'snag',shy:9,n:[1,1],seasons:all,hours:[20,6],pay:20,speed:1,len:.6,beat:2.6,
    say:'Suur hele kakk pika sabaga ja mustade silmadega. Istub vana puutüüka otsas ja kuuleb ka lume all sibajat.',where:'vanas metsas, Mustamäe nõlval ja Elva lähedal Vapramäel',when:'pimedal ajal, aasta läbi'},
  // B2101: twenty more, all over Estonia. dart: a swallow's; some sit on the line, the others hunt round it.
  suitsupaasuke:{name:'suitsupääsuke',latin:'Hirundo rustica',mode:'dart',seat:'wire',shy:4,n:[5,7],seasons:warm,hours:[5,22],pay:8,speed:7,len:.18,beat:4,
    say:'Eesti rahvuslind. Pikk harkis saba ja punane kurgualune. Pesitseb laudas ja toob maale suve.',where:'taluõuedes liini peal, Palmses, Kihnus ja Moostes',when:'kevadel ja suvel päeval'},
  kaljukotkas:{name:'kaljukotkas',latin:'Aquila chrysaetos',mode:'soar',shy:0,n:[1,1],seasons:all,hours:[8,17],pay:25,speed:9,len:.88,
    say:'Tume kotkas kuldse kuklaga. Eestis elab neid umbes seitsekümmend paari, pesad on vanade soosaarte mändides.',where:'suurte rabade kohal, Soomaal Riisa rabas ja Alutagusel',when:'päeval, aasta läbi'},
  jaalind:{name:'jäälind',latin:'Alcedo atthis',mode:'perch',seat:'stick',shy:10,n:[1,1],seasons:mild,hours:[5,21],pay:20,speed:1,len:.17,beat:4.5,
    say:'Sinine välgatus jõe kohal. Istub oksal, sukeldub ja tuleb kalaga tagasi. Pesa kaevab liivakaldasse.',where:'selgete jõgede kaldal oksa peal, Ahja jõel Taevaskojas ja Keila jõel Keila-Joal',when:'kevadest sügiseni päeval'},
  rukkiraak:{name:'rukkirääk',latin:'Crex crex',mode:'walk',shy:9,n:[1,2],seasons:warm,hours:[21,5],pay:20,speed:.8,len:.28,beat:3.4,
    say:'Teda kuuleb sagedamini, kui näeb: krääks-krääks, terve öö. Jookseb heinas, selle asemel et lennata.',where:'niitudel, Matsalus Kasari luhal ja Tartu taga Aardlas',when:'kevadel ja suvel öösel'},
  rasvatihane:{name:'rasvatihane',latin:'Parus major',mode:'perch',seat:'bush',shy:4,n:[2,3],seasons:all,hours:[7,20],pay:5,speed:1,len:.15,beat:4.5,
    say:'Kollane kõht ja must lips. Mida laiem lips, seda tähtsam härra. Talvel ootab rasvapalli.',where:'parkides ja aedades, Kadriorus, Tartus Raadil ja Pärnus',when:'päeval, aasta läbi'},
  koduvarblane:{name:'koduvarblane',latin:'Passer domesticus',mode:'walk',shy:3.5,n:[5,7],seasons:all,hours:[6,20],pay:4,speed:.7,len:.16,beat:4.5,
    say:'Isaslinnul on hall lagi ja must põlleke. Elab seal, kus elab inimene, ja sööb seda, mis inimesel maha kukub.',where:'turgude ja majade juures, Balti jaama turul ja Tartu turuhoone taga',when:'päeval, aasta läbi'},
  kuldnokk:{name:'kuldnokk',latin:'Sturnus vulgaris',mode:'walk',shy:6,n:[4,7],seasons:mild,hours:[5,21],pay:6,speed:.9,len:.21,beat:3.6,
    say:'Must, läikiv ja täpiline. Matkib teisi linde, uksekella ja autosignalisatsiooni. Kevade kuulutaja.',where:'murul ja pargis, Viljandi lossimägedes ja Kuressaare lossi juures',when:'kevadest sügiseni päeval'},
  mustrastas:{name:'musträstas',latin:'Turdus merula',mode:'walk',shy:6,n:[1,2],seasons:all,hours:[5,22],pay:6,speed:.9,len:.26,beat:3.4,
    say:'Isaslind on süsimust ja oranži nokaga. Laulab õhtul katuseharjal nii, et naabrid jäävad kuulama.',where:'vanades parkides, Kadriorus ja Tartu botaanikaaias',when:'hommikul ja õhtul, aasta läbi'},
  harakas:{name:'harakas',latin:'Pica pica',mode:'walk',shy:8,n:[2,3],seasons:all,hours:[6,21],pay:4,speed:.8,len:.45,beat:3,
    say:'Must-valge, pika rohelise läikega sabaga. Hõbelusikaid ta tegelikult ei varasta, aga mainet enam ei paranda.',where:'uusasumite hoovides, Lasnamäel, Annelinnas ja Narvas',when:'päeval, aasta läbi'},
  kirjurahn:{name:'suur-kirjurähn',latin:'Dendrocopos major',mode:'perch',seat:'snag',shy:7,n:[1,1],seasons:all,hours:[7,19],pay:10,speed:1,len:.24,beat:3.2,
    say:'Punane kõhualune ja valged õlalaigud. Trummeldab kuni kakskümmend lööki sekundis ja pea ei valuta.',where:'männimetsas vana puutüüka otsas, Nõmmel ja Elvas',when:'päeval, aasta läbi'},
  hallhaigur:{name:'hallhaigur',latin:'Ardea cinerea',mode:'walk',shy:28,n:[1,2],seasons:mild,hours:[4,22],pay:10,speed:.35,len:.95,beat:1.4,
    say:'Seisab kaldal nagu unustatud vihmavari, kuni kala tuleb lähedale. Lennus on kael kokku tõmmatud.',where:'madalas kaldavees, Haapsalu Väikesel viigil ja Luunjas Emajõe ääres',when:'kevadest sügiseni'},
  laululuik:{name:'laululuik',latin:'Cygnus cygnus',mode:'swim',shy:22,n:[4,6],seasons:['autumn','winter','spring'],hours:[6,20],pay:12,speed:.45,len:1.5,beat:1.5,
    say:'Kollane nokk ja sirge kael. Kühmnokk-luigest valjem: tema hääl kostab mitme kilomeetri taha.',where:'madalates lahtedes, Haapsalu ja Matsalu lahel ning Paljassaares',when:'sügisest kevadeni, rände ajal kõige rohkem'},
  aul:{name:'aul',latin:'Clangula hyemalis',mode:'swim',shy:20,n:[5,8],seasons:['autumn','winter','spring'],hours:[7,18],pay:15,speed:.6,len:.5,beat:4,
    say:'Arktika part, kes tuleb meile talveks merele. Isaslinnul on pikk peenike saba. Hüüab oma nime: a-auli!',where:'mere ääres, Sõrve sääre tipus, Paldiskis ja Pirita all',when:'sügisest kevadeni päeval'},
  kiivitaja:{name:'kiivitaja',latin:'Vanellus vanellus',mode:'walk',shy:22,n:[3,5],seasons:warm,hours:[4,22],pay:8,speed:1,len:.3,beat:2.4,
    say:'Põllulind peene tutiga. Kevadel viskab õhus kukerpalle ja hüüab: kii-vit!',where:'põldudel ja rannaniitudel, Rapla lähedal ja Matsalus Haeskas',when:'kevadel ja suvel'},
  metsis:{name:'metsis',latin:'Tetrao urogallus',mode:'walk',shy:26,n:[1,2],seasons:all,hours:[4,10],pay:25,speed:.5,len:.9,beat:2.8,
    say:'Metsa suurim kana, kukk kaalub üle nelja kilo. Kevadel mängib ta koidikul ega kuule laulu ajal midagi.',where:'vanas männimetsas, Alutagusel Iisaku taga ja Kõrvemaal',when:'varahommikul, aasta läbi'},
  teder:{name:'teder',latin:'Lyrurus tetrix',mode:'walk',shy:30,n:[3,6],seasons:all,hours:[4,10],pay:18,speed:.7,len:.55,beat:3,
    say:'Sinakasmust kukk lüürakujulise sabaga. Kevadhommikul kudrutavad kuked rabas nii, et kostab kaugele.',where:'rabaservades, Kõrvemaal Kakerdaja rabas ja Läänemaal Tuhu soos',when:'varahommikul, aasta läbi'},
  kassikakk:{name:'kassikakk',latin:'Bubo bubo',mode:'perch',seat:'snag',shy:16,n:[1,1],seasons:all,hours:[20,6],pay:25,speed:1,len:.7,beat:1.8,
    say:'Eesti suurim kakk, oranžide silmade ja kõrvatuttidega. Üks sügav huu, ja mets jääb vait.',where:'Lääne-Eestis ja saartel, Virtsu lähedal ja Saaremaal Kaarma karjääri juures',when:'pimedal ajal, aasta läbi'},
  siidisaba:{name:'siidisaba',latin:'Bombycilla garrulus',mode:'perch',seat:'bush',shy:4,n:[3,5],seasons:['autumn','winter'],hours:[8,17],pay:12,speed:1,len:.2,beat:3.8,
    say:'Tutt peas ja kollane äär sabal. Tuleb põhjast parvega ja sööb pihlaka tühjaks. Vahel on marjad käärima läinud.',where:'linnade pihlakatel, Tallinnas Lillekülas, Tartus Karlovas ja Narvas',when:'hilissügisel ja talvel päeval'},
  valgeposklagle:{name:'valgepõsk-lagle',latin:'Branta leucopsis',mode:'walk',shy:32,n:[6,9],seasons:['spring','autumn'],hours:[5,21],pay:10,speed:.5,len:.64,beat:2.6,
    say:'Must kael ja valge nägu. Rändab kümnete tuhandete kaupa läbi Lääne-Eesti ja pügab põllud puhtaks.',where:'rannaniitudel, Matsalus Haeskas ja Kuressaare lahe ääres',when:'kevadel ja sügisel, rände ajal'},
  oobik:{name:'ööbik',latin:'Luscinia luscinia',mode:'perch',seat:'thicket',shy:5,n:[1,1],seasons:warm,hours:[20,7],pay:15,speed:1,len:.17,beat:4.5,
    say:'Pruun ja silmatorkamatu, aga kui ta maiöös laulma hakkab, jääb linn seisma. Ööpikk soolo.',where:'niisketes võsades, Tartus Supilinnas, Pirital ja Pärnu jõe ääres',when:'kevadel ja suve hakul õhtust hommikuni'}
}
export const names=Object.keys(kinds)
// Where each lives: [kind, lon, lat, how far round it they move]. The places are real; dev/birds-check.mjs stands at each of them.
const at=[
  ['vares',24.7378,59.4338,14],['vares',26.71487,58.37969,12],['vares',24.4985,58.3789,14],
  ['tuvi',24.7447,59.4337,9],['tuvi',26.72249,58.38016,8],['tuvi',26.3480,59.3470,9],
  ['kajakas',24.73998,59.45201,11],['kajakas',24.50108,58.37246,14],['kajakas',22.4725,58.2468,12],
  ['part',24.73716,59.43823,9],['part',27.00396,57.84705,11],['part',26.74182,58.37161,11],
  ['luik',26.74561,58.39490,10],['luik',25.60077,58.35725,12],
  ['toonekurg',23.8180,58.7130,1],['toonekurg',26.7560,58.3370,1],['toonekurg',25.5300,58.8900,1],
  ['kurg',23.6900,58.7800,26],['kurg',26.73186,58.32398,25],
  ['merikotkas',23.6580,58.7740,45],['merikotkas',24.0380,59.3900,45],
  ['leevike',24.6560,59.3890,1],['leevike',26.71678,58.37882,1],
  ['kakk',24.6730,59.3990,1],['kakk',26.46373,58.25401,1],
  ['suitsupaasuke',25.9560,59.5125,20],['suitsupaasuke',23.9900,58.1300,20],['suitsupaasuke',27.1950,58.1540,20],
  ['kaljukotkas',24.9900,58.4900,45],['kaljukotkas',27.3600,59.1500,45],
  ['jaalind',27.0480,58.1110,1],['jaalind',24.2960,59.39466,1],
  ['rukkiraak',23.9850,58.7300,14],['rukkiraak',26.7450,58.3180,14],
  ['rasvatihane',24.7890,59.4370,1],['rasvatihane',26.7400,58.3960,1],['rasvatihane',24.5070,58.3740,1],
  ['koduvarblane',24.7345,59.4408,7],['koduvarblane',26.7300,58.3790,5],
  ['kuldnokk',25.5975,58.3600,13],['kuldnokk',22.4790,58.2478,13],
  ['mustrastas',24.7940,59.4390,9],['mustrastas',26.7195,58.3848,9],
  ['harakas',24.8300,59.4370,11],['harakas',26.7600,58.3750,11],['harakas',28.1800,59.3750,11],
  ['kirjurahn',24.6850,59.3900,1],['kirjurahn',26.4200,58.2200,1],
  ['hallhaigur',23.5370,58.9470,12],['hallhaigur',26.8830,58.3530,6],
  ['laululuik',24.7016,59.4808,12],['laululuik',24.6837,59.4450,12],
  ['aul',24.8255,59.4700,12],['aul',24.8084,59.5059,12],
  ['kiivitaja',24.7700,59.0200,20],['kiivitaja',23.6800,58.7880,20],
  ['metsis',27.3000,59.0900,12],['metsis',25.5800,59.3000,12],
  ['teder',25.6000,59.2400,16],['teder',23.9000,58.5700,16],
  ['kassikakk',23.6200,58.6010,1],['kassikakk',22.5000,58.3600,1],
  ['siidisaba',24.7180,59.4240,1],['siidisaba',26.7271,58.36736,1],['siidisaba',28.1880,59.3770,1],
  ['valgeposklagle',23.6700,58.7830,22],['valgeposklagle',22.4600,58.2430,22],
  ['oobik',26.7080,58.3875,1],['oobik',24.8330,59.4660,1],['oobik',24.5300,58.4000,1],
  // B2198: with the sea all round the coast, the sea birds where most of them are.
  ['laululuik',23.51909,58.95906,14],['laululuik',23.68077,58.74993,14],['aul',22.05139,57.90742,14],['aul',24.03982,59.35425,14]
]
export const places=at.map(([kind,lon,lat,r],i)=>{const [x,z]=project([lon,lat]);return {id:kind+i,i,kind,x,z,r}})
export const placeOf=id=>places.find(q=>q.id===id)||null
// Whether a kind is about at now {h, season} (nowAt of fish-rules.js).
export function about(kind,now){
  const k=kinds[kind],[a,b]=k.hours
  return k.seasons.includes(now.season)&&(a<b?now.h>=a&&now.h<b:now.h>=a||now.h<b)
}
// ---- Where each bird is. t: the town's clock in seconds.
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
export const count=q=>{const [a,b]=kinds[q.kind].n;return a+Math.floor(noise(q.i*3.7+1)*(b-a+1))}
const slot=16
// A spot of bird i in slot n; fits(x,z) says whether it may stand there (water for a swimmer). Its place's middle when none does.
function spot(q,i,n,fits){
  for(let k=0;k<5;k++){
    const a=noise(q.i*17.3+i*5.1+n*1.37+k*.61)*Math.PI*2,r=q.r*Math.sqrt(noise(q.i*7.9+i*2.3+n*2.11+k*.37)),x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r
    if(!fits||fits(x,z))return {x,z}
  }
  return {x:q.x+Math.cos(i*2.4)*Math.min(q.r,1.2),z:q.z+Math.sin(i*2.4)*Math.min(q.r,1.2)}
}
// {x, z, y over its ground or water, a (the way it faces, -z at 0), moves; flies: on the wing though its kind sits}. A perched bird's y is told by birds.js, from the seat.
// mem: an object of the bird's own that keeps its last spots, so that fits is asked once a spot.
export function where(q,i,t,fits,mem){
  const k=kinds[q.kind]
  if(k.mode==='soar'){const w=k.speed/q.r,a=t*w+q.i;return {x:q.x+Math.cos(a)*q.r,z:q.z+Math.sin(a)*q.r,y:48+8*Math.sin(t*.07+q.i),a:Math.atan2(Math.sin(a),-Math.cos(a)),moves:true}}
  if(k.mode==='dart'){
    // Two of three sit in a row on the line, turned into the wind; the third hunts round it in low loops, a glide between the beats.
    if(i%3)return {x:q.x+(i%2?1:-1)*(.3+Math.floor(i/3)*.55+(i%3)*.17),z:q.z+(i%2?.2:-.2),y:0,a:(Math.floor(t/29+i*.3)&1)*Math.PI,moves:false}
    const w=k.speed/q.r,a=t*w+i*2.1,r=q.r*(.72+.28*Math.sin(a*1.7+i)),dr=q.r*.28*1.7*Math.cos(a*1.7+i)
    return {x:q.x+Math.cos(a)*r,z:q.z+Math.sin(a)*r,y:3.4+2.2*Math.sin(a*2.3+i),a:Math.atan2(Math.sin(a)*r-Math.cos(a)*dr,-Math.cos(a)*r-Math.sin(a)*dr),moves:true,flies:true}
  }
  if(k.mode==='perch'){const d=k.seat==='bush'?.73:k.seat==='thicket'?.61:0,a=i*2.4;return {x:q.x+Math.cos(a)*d,z:q.z+Math.sin(a)*d,y:0,a:noise(Math.floor(t/23+i*.4)+i*9)*Math.PI*2,moves:false}} // on the tips of the bush's first stems (birds-art.js)
  const at=t+i*4.7,n=Math.floor(at/slot),u=at-n*slot,get=m=>!mem?spot(q,i,m,fits):mem[m&1]?.m===m?mem[m&1].at:(mem[m&1]={m,at:spot(q,i,m,fits)}).at,from=get(n),to=get(n+1),d=Math.hypot(to.x-from.x,to.z-from.z)
  const go=k.mode==='swim'?slot:Math.min(slot,d/k.speed),f=go?Math.min(1,u/go):1,a=Math.atan2(-(to.x-from.x),-(to.z-from.z))
  return {x:from.x+(to.x-from.x)*f,z:from.z+(to.z-from.z)*f,y:0,a,moves:f<1&&d>.3}
}
// ---- Shyness. pace: metres a second of who comes; vehicle: they sit in or on one.
export const fright=(kind,d,pace=0,vehicle=false)=>d<kinds[kind].shy*(vehicle?2.5:pace>3.2?2:pace<1?.7:1)
export const gone=45 // seconds a flock stays away once it has flown off
// ---- Looking. A bird counts when it is held near the middle of the binoculars for `hold` seconds.
export const look={hold:1.6,far:420,middle:.055,least:.0022}
// How well a bird sits in the glasses, 0 or 1: v from the eye to it, f the way one looks (unit), size: its length in metres.
export function inGlass(v,f,size){
  const d=Math.hypot(v.x,v.y,v.z)
  if(d>look.far||d<1||size/d<look.least)return false
  const c=(v.x*f.x+v.y*f.y+v.z*f.z)/d
  return c>0&&Math.acos(Math.min(1,c))<Math.max(look.middle,size/d*.7)
}
// How far from the middle of its place one may stand to have seen it: what the server checks.
export const reach=q=>look.far+q.r+30
