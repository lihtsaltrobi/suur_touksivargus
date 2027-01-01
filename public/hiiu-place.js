// B2378: the places of Hiiumaa outside Kärdla (kardla-place.js): where each stands and what the boards beside them say. Coordinates are OpenStreetMap's (© OpenStreetMap
// contributors, ODbL) and the Land Board's; what the places look like is from photographs on Wikimedia Commons (docs/hiiumaa.md names them). Pure: hiiu-art.js lays them into the
// tiles. Metres of the game: x east, z south; a turns as rotation.y does; a board is read from its +v side.
export {TILE,owns,at,local} from './place-lots.js'

// Boards to read: {x, z, a, title, text}.
export const boards=[
  {id:'risti',x:-119327.6,z:47162.9,a:-2.3,title:'Ristimägi',text:'Vana komme ütleb, et kes siit esimest korda mööda läheb, teeb metsa all leiduvatest okstest risti ja jätab selle siia. Räägitakse, et kitsal teel läksid kord tülli kaks pulmarongi ja mäng lõppes kurvalt. Rist tehakse oma kätega ja ilma naelteta. Oksi leiab raja äärest, koht on vaba seal, kus teiste riste ei ole.'}
]
// The marks on the map: [x, z, colour, sign, what it says].
export const marks=[[-119290,47181,0x6d6a5c,'✝','Ristimägi']]
