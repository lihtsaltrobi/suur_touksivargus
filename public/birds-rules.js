// B2100: the birds one watches: what lives where, in which season and at what hour, how shy it is and how it spends its minutes. A new
// kind is a line in kinds, its places in places, its shape in tools/blender/birds.py and its colours in birds-art.js. The same on
// every page and on the server: where a bird is follows from its place and the town's clock alone. Pure; birds.js draws and plays it.
import {project} from './projection.js'

const all=['spring','summer','autumn','winter'],warm=['spring','summer'],mild=['spring','summer','autumn']
// mode: walk (steps about on the ground), swim, perch (sits on the seat of its place) or soar (circles high up). shy: metres at which it
// takes off from somebody who walks (twice that from one who runs, two and a half from a vehicle). n: how many there are together.
// where and when are what the society sells as a hint; say is what the book tells. pay: the euros of a first sight.
export const kinds={
  vares:{name:'hallvares',latin:'Corvus cornix',mode:'walk',shy:6,n:[3,5],seasons:all,hours:[6,21],pay:4,speed:.7,
    say:'Tark, uudishimulik ja alati kohal. Mäletab nägusid ja ka seda, kes jättis pirukata.',where:'linnaparkides, Tallinnas Hirvepargis ja Tartus Toomemäel',when:'valgel ajal, aasta läbi'},
  tuvi:{name:'kodutuvi',latin:'Columba livia domestica',mode:'walk',shy:3.5,n:[4,6],seasons:all,hours:[6,21],pay:4,speed:.6,
    say:'Linnaväljakute omanik. Kõnnib nii, nagu oleks tal koosolek, ja hilineb sinna alati.',where:'suurtel väljakutel, Vabaduse väljakul ja Tartu raekoja ees',when:'valgel ajal, aasta läbi'},
  kajakas:{name:'hõbekajakas',latin:'Larus argentatus',mode:'walk',shy:8,n:[3,5],seasons:all,hours:[5,22],pay:5,speed:.7,
    say:'Tuhkhall selg, kollane nokk punase täpiga. Punast täppi nokib poeg, kui tahab süüa. Sinu burgerit nokib ta ise.',where:'sadamates ja rannas, Lennusadamas, Pärnu rannas ja Kuressaares',when:'valgel ajal, aasta läbi'},
  part:{name:'sinikael-part',latin:'Anas platyrhynchos',mode:'swim',shy:6,n:[3,5],seasons:all,hours:[5,22],pay:5,speed:.45,
    say:'Isaslind kannab rohelist pead ja valget kaelarõngast. Saia talle ei anta, sellest jääb ta haigeks. Kaer sobib.',where:'linna veekogudel, Tallinnas Šnelli tiigil, Tartus Anne kanalil ja Võrus Tamulal',when:'valgel ajal, aasta läbi'},
  luik:{name:'kühmnokk-luik',latin:'Cygnus olor',mode:'swim',shy:7,n:[2,2],seasons:all,hours:[5,22],pay:8,speed:.4,
    say:'Oranž nokk musta kühmuga. Kaalub kuni kaksteist kilo ja lendab ikka. Pesa juures ei tasu temaga vaielda.',where:'järvedel, Tartus Raadil ja Viljandi järvel',when:'valgel ajal, aasta läbi'},
  toonekurg:{name:'valge-toonekurg',latin:'Ciconia ciconia',mode:'perch',seat:'nest',shy:14,n:[1,1],seasons:warm,hours:[5,22],pay:10,speed:.8,
    say:'Tuleb Aafrikast aprillis ja läheb augustis. Ei laula, vaid klõbistab nokka. Lapsi ta ei too, küll aga konni.',where:'maal, pesaposti otsas, Matsalus Penijõel ja Tartu lähedal Ropka-Ihastes',when:'kevadel ja suvel päeval'},
  kurg:{name:'sookurg',latin:'Grus grus',mode:'walk',shy:45,n:[4,6],seasons:mild,hours:[5,21],pay:12,speed:.7,
    say:'Suur, hall ja punase laiguga pealael. Sügisel kogunevad tuhanded põldudele. Väga ettevaatlik, vaata kaugelt.',where:'suurtel põldudel, Matsalus Haeska kandis ja Tartu taga Aardlas',when:'kevadest sügiseni, hommikul ja õhtul kõige kindlamalt'},
  merikotkas:{name:'merikotkas',latin:'Haliaeetus albicilla',mode:'soar',shy:0,n:[1,1],seasons:all,hours:[7,18],pay:18,speed:9,
    say:'Eesti suurim röövlind, tiibade siruulatus kuni kaks ja pool meetrit. Vana linnu saba on valge.',where:'suurte lahtede kohal, Matsalus Haeska torni juures ja Pakri pangal',when:'päeval, aasta läbi'},
  leevike:{name:'leevike',latin:'Pyrrhula pyrrhula',mode:'perch',seat:'bush',shy:7,n:[2,3],seasons:['autumn','winter','spring'],hours:[8,16],pay:12,speed:1,
    say:'Isaslind on punase kõhu ja musta mütsiga. Suvel peidab end metsas, talvel tuleb pihlakate juurde.',where:'pihlapõõsaste otsas, Nõmmel Glehni pargis ja Tartu Toomemäel',when:'sügisest kevadeni, päeval'},
  kakk:{name:'händkakk',latin:'Strix uralensis',mode:'perch',seat:'snag',shy:9,n:[1,1],seasons:all,hours:[20,6],pay:20,speed:1,
    say:'Suur hele kakk pika sabaga ja mustade silmadega. Istub vana puutüüka otsas ja kuuleb ka lume all sibajat.',where:'vanas metsas, Mustamäe nõlval ja Elva lähedal Vapramäel',when:'pimedal ajal, aasta läbi'}
}
export const names=Object.keys(kinds)
// Where each lives: [kind, lon, lat, how far round it they move]. The places are real; dev/birds-check.mjs stands at each of them.
const at=[
  ['vares',24.7378,59.4338,14],['vares',26.71487,58.37969,12],['vares',24.4985,58.3789,14],
  ['tuvi',24.7447,59.4337,9],['tuvi',26.72249,58.38016,8],['tuvi',26.3480,59.3470,9],
  ['kajakas',24.73998,59.45201,11],['kajakas',24.4990,58.3706,16],['kajakas',22.4725,58.2468,12],
  ['part',24.73716,59.43823,9],['part',27.00396,57.84705,11],['part',26.74182,58.37161,11],
  ['luik',26.74561,58.39490,10],['luik',25.60077,58.35725,12],
  ['toonekurg',23.8180,58.7130,1],['toonekurg',26.7560,58.3370,1],['toonekurg',25.5300,58.8900,1],
  ['kurg',23.6900,58.7800,26],['kurg',26.73186,58.32398,25],
  ['merikotkas',23.6580,58.7740,45],['merikotkas',24.0380,59.3900,45],
  ['leevike',24.6560,59.3890,1],['leevike',26.71678,58.37882,1],
  ['kakk',24.6730,59.3990,1],['kakk',26.46373,58.25401,1]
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
// {x, z, y over its ground or water, a (the way it faces, -z at 0), moves}. A perched bird's y is told by birds.js, from the seat.
// mem: an object of the bird's own that keeps its last spots, so that fits is asked once a spot.
export function where(q,i,t,fits,mem){
  const k=kinds[q.kind]
  if(k.mode==='soar'){const w=k.speed/q.r,a=t*w+q.i;return {x:q.x+Math.cos(a)*q.r,z:q.z+Math.sin(a)*q.r,y:48+8*Math.sin(t*.07+q.i),a:Math.atan2(Math.sin(a),-Math.cos(a)),moves:true}}
  if(k.mode==='perch'){const b=k.seat==='bush',d=b?.5:0;return {x:q.x+Math.cos(i*2.1)*d,z:q.z+Math.sin(i*2.1)*d,y:0,a:noise(Math.floor(t/23+i*.4)+i*9)*Math.PI*2,moves:false}}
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
