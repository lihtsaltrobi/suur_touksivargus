// B2378: the places of Hiiumaa outside Kärdla (kardla-place.js): where each stands and what the boards beside them say. Coordinates are OpenStreetMap's (© OpenStreetMap
// contributors, ODbL) and the Land Board's; what the places look like is from photographs on Wikimedia Commons (docs/hiiumaa.md names them). Pure: hiiu-art.js lays them into the
// tiles. Metres of the game: x east, z south; a turns as rotation.y does; a board is read from its +v side.
import {lot,lots} from './place-lots.js'
import {bare as spit,beside,length} from './hiiu-spit.js'
import {path} from './hiiu-cross-rules.js'
export {TILE,owns,at,local} from './place-lots.js'

// Houses and figures on their own outlines: [x, z, turn, how near a mapped one must be to go, what of it is solid].
export const houses={
  kabel:lot(-107276.5,69644,-Math.PI/2,7,[[-4.3,4.3,-6.7,6.6,6],[-2.15,2.15,5,9.05,12],[4.3,7,-6.4,-3.6,2.6]]),
  leiger:lot(-109131,71891,1.05,0,[[-1.25,1.25,-1.25,1.25,4.4]])
}
const mine=lots(houses)
export const {list,near,clear}=mine
// Mapped blocks that give way to something that is no house of ours: the bird tower of Orjaku is the trail's (hike-orjaku.js).
const gone=[[-112592,71283,8]]
export const replaced=line=>mine.replaced(line)||gone.some(([x,z,r])=>Math.hypot(line[0][0]-x,line[0][1]-z)<r+6&&Math.hypot(line.reduce((s,q)=>s+q[0],0)/line.length-x,line.reduce((s,q)=>s+q[1],0)/line.length-z)<r)
// The sheep of Kassari, on the meadow by the road to Sääretirp (herds.js).
export const flock={id:'kassarilambad',i:-364,j:241,x:-109318,z:72415,r:14,kind:'lammas',n:9,fence:true,gate:3,saddles:0}
// Ground that is no lawn (bare-ground-rules.js).
export const bare=[...spit,{kind:'needles',half:12,soft:7,line:path.slice(1,3)},{kind:'needles',half:2,soft:2,line:path}]

// Boards to read: {x, z, a, title, text}.
export const boards=[
  {id:'risti',x:-119327.6,z:47162.9,a:-2.3,title:'Ristimägi',text:'Vana komme ütleb, et kes siit esimest korda mööda läheb, teeb metsa all leiduvatest okstest risti ja jätab selle siia. Räägitakse, et kitsal teel läksid kord tülli kaks pulmarongi ja mäng lõppes kurvalt. Rist tehakse oma kätega ja ilma naelteta. Oksi leiab raja äärest, koht on vaba seal, kus teiste riste ei ole.'},
  {id:'leiger',x:-109127.2,z:71896.6,a:1.05,title:'Leiger',text:'Hiiumaa hiid. Vend Suur Tõll elas Saaremaal, ja et külas käia, hakkas Leiger üle mere silda ehitama. Silla algus on alles, selle nimi on Sääretirp ja tee sinna algab siit.'},
  {id:'kabel',x:-107303.5,z:69654.5,a:-1.57,title:'Kassari kabel',text:'18. sajandi kivikabel, millel on ainsana Eestis roost katus. Elektrit sees ei ole, jõuluõhtul põlevad küünlad. Kabeliaias puhkavad Kassari kalurid, meremehed ja mõisarahvas.'}
]
// The marks on the map: [x, z, colour, sign, what it says].
export const marks=[[-119290,47181,0x6d6a5c,'✝','Ristimägi'],[-109131,71891,0x6d6a5c,'🗿','Leiger'],[-107276,69644,0xe6e2d6,'✝','Kassari kabel'],[...beside(length,0).map(Math.round),0x3c8a4a,'⚑','Sääretirbi ots']]
