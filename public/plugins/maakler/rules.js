// B912: Maakler Mõnus, a made-up estate agency. Pure rules (listings, filters, the purchase and the
// per-home storage keys) so node tests can import them. Homes stand at real address points from the
// map data; the agency, prices and texts are invented. Everything runs in the game: money is the
// browser's stats.money, deeds and furniture stay in localStorage per player name.
import {validLayout,fresh,snap,canPlace} from '../home/layout.js'

export const agency={name:'Maakler Mõnus',x:395,z:682,street:'Kaarli pst'}
export const classes=[
  {id:'soodne',name:'Soodne',max:1000},
  {id:'keskmine',name:'Keskmine',max:3000},
  {id:'luksus',name:'Luksus',max:Infinity}
]
export const classOf=price=>classes.find(c=>price<=c.max).id
// w×d is the room in metres (w·d = m²), x/z the address point from the map data.
export const listings=[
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
  {id:'korgel',title:'Kõrgel möbleeritud korter',city:'Tallinn',area:'Kesklinn',street:'Maakri 36',x:1436.54,z:698.82,w:9,d:8,floor:21,floors:23,rooms:2,price:5200,furnished:true,
    note:'21. korrus, mööbel jääb sisse, linn jalge all.',sky:0x6fa6e0},
  {id:'penthouse',title:'Luksuslik katusekorter',city:'Tallinn',area:'Kesklinn',street:'Tartu mnt 16',x:1597.46,z:554.95,w:16,d:10,floor:12,floors:12,rooms:5,price:9800,furnished:true,
    note:'Terve katusekorrus, terrass ja vaade Kadrioru poole.',sky:0x5d93d6}
].map(l=>({...l,m2:l.w*l.d,cls:classOf(l.price)}))
export const byId=Object.fromEntries(listings.map(l=>[l.id,l]))
export const cities=[...new Set(listings.map(l=>l.city))]
// Korter 62 (plugins/home) stays the starter home behind the KORTER door; the agency only lists it.
export const starterHome={id:'korter62',title:'Korter 62',city:'Tallinn',street:'Toompuiestee 35',m2:120,floor:1}

// '' or a missing field means every city or class.
export const filter=(list,{city='',cls=''}={})=>list.filter(l=>(!city||l.city===city)&&(!cls||l.cls===cls))

const norm=name=>String(name||'').trim().toLowerCase()
// Korter 62 uses 'apartment:<name>', so these never touch its deed or its server-side furniture.
export const ownedKey=name=>'kodud:'+norm(name)
export const layoutKey=(name,id)=>'kodu:'+norm(name)+':'+id

export const roomOf=l=>({width:l.w,depth:l.d,spawn:{x:0,z:Math.max(0,l.d/2-1.5)}})

export function reviveOwned(raw){
  try{const v=JSON.parse(raw);return Array.isArray(v)?[...new Set(v.filter(id=>Object.hasOwn(byId,id)))]:[]}catch{return []}
}
// One purchase: the deed is new, the name is set and the money is there. Returns the new list and the cost.
export function buy(owned,id,money,name){
  const l=byId[id]
  if(!l)return {error:'Sellist kuulutust pole'}
  if(!norm(name))return {error:'Vali enne mängijanimi'}
  if(owned.includes(id))return {error:'See kodu on juba sinu'}
  if(!(money>=l.price))return {error:'Raha ei jätku · vaja €'+l.price}
  return {owned:[...owned,id],cost:l.price,listing:l}
}

// A furnished home starts with its furniture; the rest start empty. Items that do not fit are skipped.
const sets={
  korgel:[['sofa',0,-2.5,0],['glass',0,-1,0],['tv',0,-3.5,0],['bed',3,-2.5,0],['dining',-2,1.5,0],['chair',-2.5,.5,0],['chair',-1.5,.5,0],
    ['fridge',-4,-3.5,0],['counter',-3,-3.5,0],['stove',-2.25,-3.5,0],['plant',4.25,1.5,0],['lamp',-4.25,-1,0],['rug',0,-1,0]],
  penthouse:[['sofa',-3,-2,0],['armchair',-1,-2,0],['glass',-3,-.5,0],['tv',-3,-4.5,0],['bed',5.5,-3.5,0],['wardrobe',5.5,-1,1],
    ['dining',2,1.5,0],['chair',1.5,.5,0],['chair',2.5,.5,0],['fridge',-7,-4.5,0],['counter',-6,-4.5,0],['stove',-5.25,-4.5,0],
    ['shelf',7.5,2,1],['plant',-7.5,3,0],['plant',7.5,4.5,0],['lamp',-4.75,-2,0],['rug',-3,-1,0],['desk',0,4.5,0]]
}
export function starter(l){
  const layout=fresh(),rm=roomOf(l)
  if(l.furnished)for(const [t,x,z,r] of sets[l.id]||[]){
    const item=snap(t,r,x,z,rm)
    if(canPlace(item,layout.items,rm))layout.items.push(item)
  }
  if(l.furnished)Object.assign(layout,{wall:'#f2efe8',floor:'wood',tint:'#c9a27a'})
  return layout
}
// A saved layout that no longer fits its room falls back to the starter layout.
export function readLayout(raw,l){
  try{return raw&&validLayout(JSON.parse(raw),roomOf(l))||starter(l)}catch{return starter(l)}
}
