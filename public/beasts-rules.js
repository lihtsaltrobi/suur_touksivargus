// B2103: the wild mammals one watches: what lives where, in which season and at what hour, how shy it is and how it spends its minutes.
// As the birds (birds-rules.js), with what they share in watch-rules.js: where an animal is follows from its place and the town's clock
// alone. A new kind is a line in kinds, its places in at, its shape in tools/blender/beasts.py, its colours in beasts-art.js and its voice in
// beast-voices.js. Pure; beasts.js draws and plays it.
import {all,mild,placed,onTrails,isAbout,noise,many,between,look,inGlass,reach,fright as shies} from './watch-rules.js'
import {files as hikes} from './hike-list.js' // B2321
export {look,inGlass,reach}

// mode: walk (goes about on the ground), swim (in the water, the first of them mostly on the seat), perch (on the seat's trunk) or flit (a
// bat's: the first hangs on the seat, the others hunt round it). shy: metres at which it is off from somebody who walks (twice that from
// one who runs, two and a half from a vehicle, three and a half from one with its lamps on in the dark); hears: metres at which a shot
// sends it off, a horn half of that. flee: run, dive, ball (a hedgehog's) or glide. speed, run: metres a second. slot: seconds from one spot to the next.
// len, high: its length and the height of its back, metres. sign: what one reads from its prints in the snow; without one it leaves none.
// where and when are what the kiosk sells as a hint; say is what the book tells. pay: the euros of a first sight.
export const kinds={
  poder:{name:'põder',latin:'Alces alces',mode:'walk',flee:'run',shy:34,hears:260,n:[1,2],seasons:all,hours:[17,10],pay:18,speed:1.1,run:9,slot:42,len:2.4,high:1.9,
    sign:'Suur sõrajälg, pikem kui käelaba, samm üle meetri.',
    say:'Eesti metsa suurim elanik, isasloom kaalub kuni pool tonni. Sarved ajab ta talveks maha ja kasvatab kevadel uued.',where:'soometsade servas, Soomaal Tõramaa lähedal ja Alutagusel',when:'õhtust hommikuni, aasta läbi'},
  metskits:{name:'metskits',latin:'Capreolus capreolus',mode:'walk',flee:'run',shy:30,hears:240,n:[2,4],seasons:all,hours:[4,23],pay:6,speed:.9,run:12,slot:46,len:1.1,high:.75,
    sign:'Väike kitsas sõrajälg, nagu kaks tilka kõrvuti.',
    say:'Kõige tavalisem sõraline. Haugub nagu koer, kui kedagi märkab, ja näitab põgenedes valget peeglit.',where:'põldude servas, Viimsis, Tartu taga Ülenurmel ja Matsalus',when:'varahommikust õhtuni, aasta läbi'},
  punahirv:{name:'punahirv',latin:'Cervus elaphus',mode:'walk',flee:'run',shy:38,hears:260,n:[2,4],seasons:all,hours:[17,10],pay:18,speed:1,run:12,slot:42,len:1.9,high:1.25,
    sign:'Ümar sõrajälg, põdra omast väiksem ja kitse omast suurem.',
    say:'Sügisel möirgab pull nii, et kilomeetri kaugusel jääb jutt pooleli. Kõige rohkem elab neid saartel.',where:'saarte metsalagendikel, Saaremaal Viidumäel ja Hiiumaal Kõpu poolsaarel',when:'õhtust hommikuni, aasta läbi'},
  metssiga:{name:'metssiga',latin:'Sus scrofa',mode:'walk',flee:'run',shy:24,hears:220,n:[3,5],seasons:all,hours:[18,9],pay:12,speed:.8,run:10,slot:36,len:1.5,high:.88,
    sign:'Lai sõrajälg ja kaks lisasõra selle taga. Lumi on kärsaga pahupidi tuhnitud.',
    say:'Künnab kärsaga heinamaa üles ega küsi luba. Põrsad on triibulised. Emisega ei vaielda.',where:'metsalagendikel, Kõrvemaal Aegviidu taga ja Vooremaal',when:'õhtust hommikuni, aasta läbi'},
  karu:{name:'pruunkaru',latin:'Ursus arctos',mode:'walk',flee:'run',shy:42,hears:280,n:[1,1],seasons:mild,hours:[17,10],pay:25,speed:.9,run:11,slot:42,len:1.8,high:1,
    say:'Eestis elab ligi tuhat pruunkaru. Talve magab maha, kevadel tuleb välja näljase ja pahurana. Vaata kaugelt.',where:'suurte metsade servas, Alutagusel Iisaku lähedal ja Lahemaal Kõnnu Suursoo ääres',when:'kevadest sügiseni, õhtust hommikuni'},
  hunt:{name:'hunt',latin:'Canis lupus',mode:'walk',flee:'run',shy:46,hears:300,n:[2,4],seasons:all,hours:[17,10],pay:25,speed:1.4,run:13,slot:34,len:1.25,high:.78,
    sign:'Suur käpajälg küünistega, jäljerida sirge nagu nöör.',
    say:'Eesti rahvusloom. Elab karjas, läbib öö jooksul kümneid kilomeetreid ja ulub nii, et külakoerad jäävad vait.',where:'suurtes metsades, Soomaal ja Virumaal Tudu taga',when:'õhtust hommikuni, aasta läbi'},
  rebane:{name:'rebane',latin:'Vulpes vulpes',mode:'walk',flee:'run',shy:18,hears:180,n:[1,1],seasons:all,hours:[15,11],pay:8,speed:1.1,run:11,slot:24,len:.95,high:.38,
    sign:'Väike piklik käpajälg, jäljerida ühes joones.',
    say:'Kuuleb krabinat paksu lume alt ja sukeldub ninapidi peale. Linnas tunneb prügikaste nimepidi.',where:'niitudel ja linna servas, Tallinnas Paljassaares ja Otepää küngastel',when:'õhtupoolikust hommikuni, aasta läbi'},
  kahrik:{name:'kährik',latin:'Nyctereutes procyonoides',mode:'walk',flee:'run',shy:12,hears:140,n:[1,2],seasons:mild,hours:[19,8],pay:12,speed:.6,run:7,slot:26,len:.75,high:.33,
    say:'Näeb välja nagu pesukaru, aga on koerlane. Tuli Eestisse idast ja jäi. Pakaselise talve magab maha.',where:'niidu ja metsa piiril, Matsalus Penijõe kandis ja Peipsi pool Alatskivil',when:'kevadest sügiseni, pimedal ajal'},
  ilves:{name:'ilves',latin:'Lynx lynx',mode:'walk',flee:'run',shy:36,hears:260,n:[1,1],seasons:all,hours:[16,10],pay:25,speed:.9,run:13,slot:26,len:1.05,high:.64,
    sign:'Suur ümar käpajälg, küüniseid pole näha.',
    say:'Tuttidega kõrvad ja laiad käpad nagu räätsad. Kui sina teda näed, on tema sind juba ammu vaadanud.',where:'vaiksetes metsades, Lahemaal Sagadi lähedal ja Karulas',when:'õhtust hommikuni, aasta läbi'},
  mager:{name:'mäger',latin:'Meles meles',mode:'walk',flee:'run',shy:12,hears:140,n:[1,2],seasons:mild,hours:[19,8],pay:12,speed:.6,run:7,slot:22,len:.85,high:.31,
    say:'Kaevab sugulastega maa-aluse linnaku, mida pärandatakse põlvest põlve. Voodipesu käib väljas tuulutamas.',where:'liivastel nõlvadel, Elva lähedal Vapramäel ja Lahemaal Viitnal',when:'kevadest sügiseni, pimedal ajal'},
  nugis:{name:'metsnugis',latin:'Martes martes',mode:'walk',flee:'run',shy:13,hears:150,n:[1,1],seasons:all,hours:[17,10],pay:15,speed:1.2,run:9,slot:14,len:.7,high:.21,
    sign:'Käpajäljed paarikaupa viltu, hüpe hüppe järel.',
    say:'Kollakas kurgualune ja kõva ronija. Ajab oravat taga mööda puulatvu ja võidab sageli.',where:'vanas metsas, Järvseljal ja Lahemaal Oandul',when:'õhtust hommikuni, aasta läbi'},
  kobras:{name:'kobras',latin:'Castor fiber',mode:'swim',seat:'lodge',flee:'dive',shy:9,hears:140,n:[1,2],seasons:mild,hours:[17,10],pay:12,speed:.6,run:3,slot:24,len:1,high:.32,
    say:'Langetab hammastega puu ja ehitab tammi ilma projektita. Ohu korral lööb sabaga vastu vett.',where:'jõgedel oma pesakuhila juures, Tartus Kvissentalis, Soomaal ja Lahemaal Oandul',when:'kevadest sügiseni, õhtust hommikuni'},
  saarmas:{name:'saarmas',latin:'Lutra lutra',mode:'swim',seat:'stone',flee:'dive',shy:10,hears:150,n:[1,2],seasons:all,hours:[15,12],pay:15,speed:.9,run:4,slot:20,len:1.05,high:.27,
    sign:'Käpajäljed paarikaupa ja nende vahel pikk liurada.',
    say:'Kalamees, kes luba ei vaja. Talvel laseb lumisest kaldast kõhuli alla, ilmselt lihtsalt lõbu pärast.',where:'jõgedel ja kivises rannas, Taevaskojas, Keila-Joal ja Võsu lahel',when:'õhtupoolikust lõunani, aasta läbi'},
  orav:{name:'orav',latin:'Sciurus vulgaris',mode:'walk',flee:'run',shy:4,hears:70,n:[2,3],seasons:all,hours:[6,20],pay:4,speed:1.5,run:6,slot:11,len:.42,high:.2,
    sign:'Neli väikest käppa koos, hüpe hüppe järel ühest puust teise poole.',
    say:'Peidab sügisel pähkleid ja unustab osa neist. Nii saab mets uusi sarapuid.',where:'parkides, Kadriorus, Tartus Toomemäel ja Kuressaares',when:'valgel ajal, aasta läbi'},
  halljanes:{name:'halljänes',latin:'Lepus europaeus',mode:'walk',flee:'run',shy:14,hears:150,n:[1,3],seasons:all,hours:[16,11],pay:6,speed:1.6,run:14,slot:18,len:.6,high:.3,
    sign:'Kaks pikka jälge ees kõrvuti, kaks lühikest taga reas.',
    say:'Valgejänesest suurem ja pikemate kõrvadega, saba pealt must. Jookseb kuni seitsekümmend kilomeetrit tunnis.',where:'põldudel ja linna servas, Tallinnas Väo kandis, Tartus Raadil ja Viljandi lähedal',when:'õhtupoolikust hommikuni, aasta läbi'},
  valgejanes:{name:'valgejänes',latin:'Lepus timidus',mode:'walk',flee:'run',shy:14,hears:150,n:[1,2],seasons:all,hours:[16,11],pay:12,speed:1.5,run:13,slot:18,len:.55,high:.28,
    sign:'Jänese jälg, aga käpad laiad ja karvased.',
    say:'Vahetab kasuka talveks valgeks, kõrvaotsad jäävad mustaks. Lumeta talvel näeb teda iga rebane.',where:'rabametsades, Lahemaal Viru rabas ja Põlvamaal Meenikunnos',when:'õhtupoolikust hommikuni, aasta läbi'},
  siil:{name:'siil',latin:'Erinaceus europaeus',mode:'walk',flee:'ball',shy:2.2,hears:30,n:[1,2],seasons:mild,hours:[20,7],pay:6,speed:.25,run:.5,slot:20,len:.27,high:.13,
    say:'Kannab tuhandeid okkaid ja sööb tigusid, mitte õunu. Piima talle ei anta. Talve magab lehehunnikus.',where:'aedades ja parkides, Nõmmel, Haapsalus ja Kuressaares',when:'kevadest sügiseni, pimedal ajal'},
  lendorav:{name:'lendorav',latin:'Pteromys volans',mode:'perch',seat:'aspen',flee:'glide',shy:6,hears:90,n:[1,1],seasons:all,hours:[19,7],pay:25,speed:1,run:7,slot:21,len:.32,high:.14,
    say:'Suured silmad ja nahk käppade vahel, millega ta puult puule liugleb. Eestis elab ainult Virumaa vanades haavikutes.',where:'vanas haavikus õõnsa puu juures, Alutagusel Iisaku taga ja Tudu metsades',when:'pimedal ajal, aasta läbi'},
  hallhuljes:{name:'hallhüljes',latin:'Halichoerus grypus',mode:'swim',seat:'rock',flee:'dive',shy:30,hears:260,n:[2,3],seasons:all,hours:[5,22],pay:15,speed:.8,run:3,slot:30,len:2,high:.5,
    say:'Pikk nina nagu vanal härral. Isasloom kaalub kolmsada kilo. Kivil lebades hoiab ta pea ja saba püsti.',where:'avamere ääres kividel, Saaremaal Harilaiul ja Sõrve säärel ning Viimsis Rohuneemes',when:'valgel ajal, aasta läbi'},
  viiger:{name:'viigerhüljes',latin:'Pusa hispida',mode:'swim',seat:'rock',flee:'dive',shy:26,hears:260,n:[1,2],seasons:all,hours:[5,22],pay:20,speed:.7,run:3,slot:30,len:1.4,high:.4,
    say:'Väike ja ümar, heledad rõngad seljal. Poegib merejääl, seepärast teeb jääta talv talle muret.',where:'Väinameres ja Liivi lahes, Puise nina juures, Kihnu lõunarannas ja Hiiumaal Kassari rannas',when:'valgel ajal, aasta läbi'},
  lendlane:{name:'veelendlane',latin:'Myotis daubentonii',mode:'flit',seat:'box',flee:'',shy:0,hears:0,n:[4,6],seasons:mild,hours:[20,6],pay:10,speed:4.5,run:0,slot:20,len:.26,high:.1,
    say:'Nahkhiir, kes noppib sääski otse veepinnalt ja näeb kõrvadega. Kaalub sama palju kui paar suhkrutükki.',where:'vaikse vee kohal, Kadrioru tiigil, Tartus Emajõel ja Viljandi järvel',when:'kevadest sügiseni, pimedal ajal'}
}
export const names=Object.keys(kinds)
// Where each lives: [kind, longitude, latitude, how far round it they move, the way its trail in the snow comes from (degrees from north)].
// The places are real; dev/birds-check.mjs --book beast stands at each of them.
const at=[
  ['poder',25.03263,58.43173,18,255],['poder',27.25060,59.16891,18,0],
  ['metskits',24.86038,59.49607,17,195],['metskits',26.68873,58.33128,19,315],['metskits',23.65000,58.73000,19,0],
  ['punahirv',22.12866,58.28743,18,240],['punahirv',22.40107,58.91947,18,150],
  ['metssiga',25.66709,59.29135,13,270],['metssiga',26.62202,58.62942,13,210],
  ['karu',27.27295,59.12946,15],['karu',25.76969,59.45646,15],
  ['hunt',24.90101,58.46910,17,150],['hunt',26.89552,59.22513,17,15],
  ['rebane',24.68540,59.48231,12,30],['rebane',26.49000,58.07000,12,240],
  ['kahrik',23.83449,58.72036,9],['kahrik',27.16866,58.59039,9],
  ['ilves',26.08038,59.54035,11,195],['ilves',26.49332,57.72049,11,210],
  ['mager',26.46663,58.24893,6.5],['mager',26.01413,59.45332,6.5],
  ['nugis',27.31488,58.27995,7,210],['nugis',26.09622,59.56186,7,255],
  ['kobras',26.70585,58.39931,8],['kobras',25.03038,58.42582,7],['kobras',26.10616,59.56716,5],
  ['saarmas',27.04759,58.11101,5,315],['saarmas',24.29642,59.39489,5,30],['saarmas',25.97659,59.58776,7,100],
  ['orav',24.79343,59.44071,6.5,285],['orav',26.71500,58.37900,6.5,255],['orav',22.48064,58.24891,6.5,30],
  ['halljanes',24.86000,59.43000,11,45],['halljanes',26.76003,58.40536,11,120],['halljanes',25.55205,58.34998,11,75],
  ['valgejanes',25.64649,59.46924,9,15],['valgejanes',27.32575,57.95003,9,0],
  ['siil',24.67001,59.38536,3.5],['siil',23.53501,58.94128,3.5],['siil',22.48431,58.25517,3.5],
  ['lendorav',27.32834,59.10594,1],['lendorav',26.85965,59.17001,1],
  ['hallhuljes',21.85908,58.48990,12],['hallhuljes',22.05154,57.91475,12],['hallhuljes',24.79690,59.56767,11],
  ['viiger',23.51840,58.77628,10],['viiger',23.97369,58.09743,10],['viiger',22.78377,58.77860,10],
  ['lendlane',24.78752,59.43466,10],['lendlane',26.73664,58.37896,10],['lendlane',25.59263,58.36197,10]
]
export const places=placed(at);places.forEach((q,i)=>{if(at[i][4]!=null)q.from=at[i][4]*Math.PI/180})
places.push(...onTrails(hikes,'beasts')) // B2321
export const placeOf=id=>places.find(q=>q.id===id)||null
export const about=(kind,now)=>isAbout(kinds[kind],now)
export const count=q=>many(kinds[q.kind],q)
export const fright=(kind,d,pace,vehicle,lit)=>shies(kinds[kind],d,pace,vehicle,lit)
export const gone=90 // seconds a frightened one stays away
// ---- Where each animal is and what it does. t: the town's clock in seconds.
const clear=2.6 // metres a swimmer keeps from the middle of the stone it does not lie on
// The slots the first swimmer spends on its stone: three of five.
const lies=(q,i,n)=>i===0&&((n+q.i)%5+5)%5<3
// {x, z, a (the way it faces, -z at 0), moves, does: walk, stand, look, eat, swim, rest, hang, fly, cling or sit; y over the water or the
// ground for one that flies; on: 0 to 1, how far a swimmer is up on its stone; side: which way it looks}.
// fits(x,z): whether it may stand (or swim) there; mem: the animal's own, so that fits is asked once a spot.
export function where(q,i,t,fits,mem){
  const k=kinds[q.kind]
  if(k.mode==='perch'){
    // Beside its hole on the trunk, then out on the branch and back.
    const n=Math.floor(t/k.slot+q.i*.37),u=(t/k.slot+q.i*.37-n)*k.slot,out=noise(n*3.1+q.i)<.45
    return {x:q.x,z:q.z,y:0,a:0,moves:false,does:out?'sit':'cling',side:u<k.slot/2?1:-1}
  }
  if(k.mode==='flit'){
    if(!i)return {x:q.x,z:q.z,y:0,a:0,moves:false,does:'hang'}
    const w=k.speed/q.r,at=s=>{const a=s*w*(i%2?1:-1)+i*2.1,r=q.r*(.68+.32*Math.sin(a*1.7+i));return [q.x+Math.cos(a)*r,q.z+Math.sin(a)*r,1+.7*Math.sin(a*2.3+i)]},[x,z,y]=at(t),[c,d]=at(t+.05)
    return {x,z,y,a:Math.atan2(-(c-x),-(d-z)),moves:true,does:'fly'}
  }
  const swims=k.mode==='swim',own=swims?n=>lies(q,i,n)?{x:q.x,z:q.z,rest:true}:null:null
  const {from,to,d,u,n}=between(q,i,t,k.slot,swims?(x,z)=>Math.hypot(x-q.x,z-q.z)>clear&&(!fits||fits(x,z)):fits,mem,own)
  const go=Math.min(k.slot*.9,d/k.speed),f=go?Math.min(1,u/go):1,x=from.x+(to.x-from.x)*f,z=from.z+(to.z-from.z)*f,moves=f<1&&d>.3,a=Math.atan2(-(to.x-from.x),-(to.z-from.z))
  if(swims){
    const rest=from.rest&&to.rest||to.rest&&f===1,near=from.rest||to.rest?1-Math.min(1,Math.max(0,Math.hypot(x-q.x,z-q.z)-.5)/1.5):0
    return {x,z,y:0,a:rest?noise(q.i*5.3)*Math.PI*2:a,moves,does:rest?'rest':'swim',on:rest?1:near}
  }
  if(moves)return {x,z,y:0,a,moves,does:'walk'}
  // It stands: first it looks round, then it eats, and looks up between.
  const s=u-go,m=Math.floor(s/4.5),c=noise(q.i*3.3+i*7.7+n*1.9+m*.71),does=s<3?'look':c<.55?'eat':c<.82?'look':'stand'
  return {x,z,y:0,a,moves:false,does,side:noise(n*2.3+m+i)<.5?1:-1}
}
