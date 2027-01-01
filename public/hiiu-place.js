// B2378: the places of Hiiumaa outside Kärdla (kardla-place.js): where each stands and what the boards beside them say. Coordinates are OpenStreetMap's (© OpenStreetMap
// contributors, ODbL) and the Land Board's; what the places look like is from photographs on Wikimedia Commons (docs/hiiumaa.md names them). Pure: hiiu-art.js lays them into the
// tiles. Metres of the game: x east, z south; a turns as rotation.y does; a board is read from its +v side.
import {lot,lots,at} from './place-lots.js'
import {bare as spit,beside,length} from './hiiu-spit.js'
import {path} from './hiiu-cross-rules.js'
import {wool} from './hiiu-yards.js'
export {TILE,owns,at,local} from './place-lots.js'

const PIT={draw:'kahuripesa',open:10}
// Houses and figures on their own outlines: [x, z, turn, how near a mapped one must be to go, what of it is solid].
export const houses={
  kabel:lot(-107276.5,69644,-Math.PI/2,7,[[-4.3,4.3,-6.7,6.6,6],[-2.15,2.15,5,9.05,12],[4.3,7,-6.4,-3.6,2.6]]),
  mois:lot(-102526.71,63050.17,-1.216,14,[[-21.6,23.9,-17,2.95,12],[-33,-18.8,-3.4,21.8,7],[19.8,33,-2.6,20.3,7],[-5.4,5.2,-21.7,-17,9],[23.9,28.7,-11.3,-5.4,3.4]]),
  leiger:lot(-109131,71891,1.05,0,[[-1.25,1.25,-1.25,1.25,4.4]]),
  // The wool mill in the old barn of Vaemla manor, and the houses of the farm museum of Soera round their yard.
  vaemla:lot(-109388.5,67247.55,-2.312,9,wool.map(q=>[...q,6])),
  rehi:lot(-107881.9,51783,-.2137,8.5,[[-12.75,12.75,-4.3,4.3,5]]),suvekook:lot(-107931.15,51780.8,-.271,6,[[-6.45,6.45,-3.45,3.45,4]]),
  laut:lot(-107918,51829,1.515,7,[[-11.6,11.6,-2.65,2.65,3.5]]),ait:lot(-107916.3,51803.2,0,5,[[-4.6,4.6,-2.7,3.8,3.5]]),saun:lot(-107935.9,51824.7,1.66,5,[[-2.9,2.9,-3.4,3.4,3.5]]),
  // Ristna: the four gun pits of the coast battery, its tower, the surfers' hut. What stops one in a pit is told as it is drawn.
  kahur1:lot(-154063,55365,1.77,0,[],PIT),kahur2:lot(-154126,55400,1.77,0,[],PIT),kahur3:lot(-154167,55469,1.77,0,[],PIT),kahur4:lot(-154237,55502,1.77,0,[],PIT),
  tulejuht:lot(-154079,55803,1.45,6,[[-2.2,2.2,-2.2,2.2,10.2]]),
  surf:lot(-154203,55668,-1.1,0,[[-2.1,2.1,-1.5,1.5,2.4]]),
  // Tahkuna: the memorial to the children lost with the ferry Estonia. Nothing of the game's own stands, calls or is marked near it (docs/hiiumaa.md).
  malestus:lot(-122814,37984,.35,5,[[-1.5,1.5,-1.5,1.5,2]])
}
// The chapel of the archive of churches (server/churches.mjs), which church.js would draw in its own manner.
export const church='osm:way/231746186'
const mine=lots(houses)
export const {list,near}=mine
// Kept clear of trees; a pit with its shelter and the beach before the hut have nothing of their own that stops one yet.
export const clear=[...mine.clear,...mine.list.filter(h=>h.open).map(h=>[h.x,h.z,h.open]),[-154207,55670,9],[-122814,37984,9]]
// The doors of the map's places that are in these houses: [what its name says, house, u, v, the way out of the door in the house's frame].
const doors=[[/^kpt/i,'mois',19.8,12.8,-Math.PI/2],[/^suuremõisa haru/i,'mois',-18.8,12.8,Math.PI/2],[/^vaemla villa/i,'vaemla',-6.8,4.6,0],[/^soera talu/i,'rehi',-7.15,4.3,0]]
export function doorOf(place){
  const d=doors.find(([n,id])=>n.test(place.name||'')&&Math.hypot(place.x-houses[id].x,place.z-houses[id].z)<60);if(!d)return null
  const h=houses[d[1]];return {...at(h,d[2],d[3]),a:h.a+d[4]}
}
// The avenue of Suuremõisa: old oaks, lindens and maples on both sides of the road to Käina, [x, z, kind, size].
export const avenue=(()=>{const o=[],[a,b]=[-102548,62929.8],[c,d]=[-102246,62820.4],l=Math.hypot(c-a,d-b),u=(c-a)/l,v=(d-b)/l,kinds=['oak','linden','oak','maple','linden'];for(let s=4,i=0;s<l;s+=8.4,i++)for(const e of [-1,1]){const q=s+(e>0?0:3.1);o.push([+(a+u*q-v*e*6.3).toFixed(1),+(b+v*q+u*e*6.3).toFixed(1),kinds[(i*3+(e>0?0:2))%5],+(1.25+.2*Math.sin(i*2.3+e)).toFixed(2)])}return o})()
// Mapped blocks that give way to something that is no house of ours: the bird tower of Orjaku is the trail's (hike-orjaku.js).
const gone=[[-112592,71283,8]]
export const replaced=line=>mine.replaced(line)||gone.some(([x,z,r])=>Math.hypot(line[0][0]-x,line[0][1]-z)<r+6&&Math.hypot(line.reduce((s,q)=>s+q[0],0)/line.length-x,line.reduce((s,q)=>s+q[1],0)/line.length-z)<r)
// The sheep of Kassari, on the meadow by the road to Sääretirp (herds.js).
export const flock={id:'kassarilambad',i:-364,j:241,x:-109318,z:72415,r:14,kind:'lammas',n:9,fence:true,gate:3,saddles:0}
// Ground that is no lawn (bare-ground-rules.js).
// A point of the manor's court.
const court=(u,v)=>{const q=houses.mois,c=Math.cos(q.a),s=Math.sin(q.a);return [q.x+u*c+v*s,q.z-u*s+v*c]}
export const bare=[...spit,{kind:'gravel',half:3.4,soft:1.2,line:[court(-14,12.9),court(16,12.9)]},{kind:'gravel',half:2.6,soft:1,line:[court(1.2,12),court(1.2,34)]},{kind:'needles',half:12,soft:7,line:path.slice(1,3)},{kind:'needles',half:2,soft:2,line:path},
  // The sand of Ristna's south beach, the stones of its point, the stony shore of Tahkuna round the memorial.
  {kind:'sand',half:22,soft:9,line:[[-154322,55552],[-154294,55577],[-154266,55604],[-154244,55630],[-154226,55656],[-154208,55682],[-154194,55715],[-154184,55765]]},
  {kind:'shingle',half:24,soft:9,line:[[-154640,55512],[-154590,55500],[-154545,55490],[-154500,55478]]},{kind:'shingle',half:9,soft:7,line:[[-122838,37978],[-122814,37984],[-122796,37972]]}]

// Where one goes into the manor, out of the door along a: up the steps into the hall, and from behind down into the cellar. Rooms behind them can be hung on these (B2394).
export const manor=(()=>{const q=houses.mois,[x,z]=court(1.15,3.7),[u,v]=court(-9.3,-17.8);return {hall:{x,z,a:q.a},cellar:{x:u,z:v,a:q.a+Math.PI}}})()

// Boards to read: {x, z, a, title, text}.
export const boards=[
  {id:'risti',x:-119327.6,z:47162.9,a:-2.3,title:'Ristimägi',text:'Vana komme ütleb, et kes siit esimest korda mööda läheb, teeb metsa all leiduvatest okstest risti ja jätab selle siia. Räägitakse, et kitsal teel läksid kord tülli kaks pulmarongi ja mäng lõppes kurvalt. Rist tehakse oma kätega ja ilma naelteta. Oksi leiab raja äärest, koht on vaba seal, kus teiste riste ei ole.'},
  {id:'leiger',x:-109127.2,z:71896.6,a:1.05,title:'Leiger',text:'Hiiumaa hiid. Vend Suur Tõll elas Saaremaal, ja et külas käia, hakkas Leiger üle mere silda ehitama. Silla algus on alles, selle nimi on Sääretirp ja tee sinna algab siit.'},
  {id:'kabel',x:-107303.5,z:69654.5,a:-1.57,title:'Kassari kabel',text:'18. sajandi kivikabel, millel on ainsana Eestis roost katus. Elektrit sees ei ole, jõuluõhtul põlevad küünlad. Kabeliaias puhkavad Kassari kalurid, meremehed ja mõisarahvas.'},
  {id:'mois',x:-102559.5,z:63051.2,a:-1.216,title:'Suuremõisa loss',text:'Krahvinna Ebba Margaretha Stenbock lasi lossi ehitada 1750. aastatel. Hiljem elas siin parun Otto Reinhold Ludwig von Ungern-Sternberg, kes saadeti Siberisse. Rahvajutus meelitas ta valetuledega laevu karile. Kohus mõistis ta süüdi hoopis kapteni tapmises.'},
  {id:'patarei',x:-154149,z:55458.5,a:-1.4,title:'Ristna patarei nr 42',text:'Nõukogude rannakaitse patarei aastast 1941. Neli suurt kahurit valvasid siit mereteed Soome lahte. Kahureid enam ei ole, alles on nende betoonist pesad, varjendid ja mere ääres tulejuhtimistorn.'},
  {id:'surf',x:-154199,z:55656,a:1.2,title:'Ristna lõunarand',text:'Eesti kõige lainelisem rand. Kui läänest puhub, on siin surfarid vees ka hilissügisel. Ujuja, ole ettevaatlik: hoovus on tugev ja kisub rannast eemale.'},
  {id:'vaemla',x:-109396.5,z:67240,a:-2.312,title:'Vaemla villavabrik',text:'Mõisa vana ait, kus lambavillast saab lõng. Kraasimis- ja ketrusmasinad on üle saja aasta vanad ja käivad siiani. Vill tuleb saare lammastelt.'},
  {id:'soera',x:-107892,z:51796.5,a:.2,title:'Soera talumuuseum',text:'Vana Hiiumaa talu: pikk rehielamu roostiku all, suveköök, ait, laut ja saun. Rehetoas kuivatati vilja ja elati talvel ise samas soojas.'}
]
// The big board with the island's map at Heltermaa, its face towards those who come off the ferry (hiiu-map-rules.js says what it shows).
export const plan={x:-96612.9,z:63572.2,a:1.35,w:3.4}
// The marks on the map: [x, z, colour, sign, what it says].
export const marks=[[-119290,47181,0x6d6a5c,'✝','Ristimägi'],[-109131,71891,0x6d6a5c,'🗿','Leiger'],[-107276,69644,0xe6e2d6,'✝','Kassari kabel'],[-102540,63045,0xb0482c,'🏛','Suuremõisa loss'],[...beside(length,0).map(Math.round),0x3c8a4a,'⚑','Sääretirbi ots'],
  [-145374,57042,0xe6e2d6,'🗼','Kõpu tuletorn'],[-153610,54127,0xb5332b,'🗼','Ristna tuletorn'],[-122698,38037,0xe6e2d6,'🗼','Tahkuna tuletorn'],[-109390,67248,0x6d6a5c,'🧶','Vaemla villavabrik'],[-107889,51814,0x8f8268,'🏚','Soera talumuuseum'],[-112592,71284,0x3c8a4a,'🐦','Orjaku linnutorn']]
