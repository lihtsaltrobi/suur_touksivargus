// B1482: where a new player starts, chosen on the welcome screen (start-map.js): the office by default, a named
// place, the last spot this browser stood on (start.js), or a point picked on the map. A picked point moves
// to the nearest free ground the way the hospital respawn spots were placed (tools/place-hospitals.mjs, B1079/B1306):
// off house footprints and the carriageway, and here out of the sea and the ponds too. In the game the spot then
// lands like a session resume (resume.js arrive): held until the ground is in, then moved out of any house that only
// the 3D tiles know about. B1509: named places all over Estonia, a map point anywhere on its land (start-live-rules.js
// pick), and what is happening right now (start-live-rules.js happening). Pure, so node tests can import it.
import {within,carriageway} from './roadway.js'
import {distance} from './shapes.js'

export const keys={choice:'start',last:'lastSpot'}
// The named places: a spot on the pavement or the square beside a street, checked against the bundled tiles
// (tests/start.test.mjs); a looks along (-sin a, -cos a) like every spawn, mostly at the sight. town groups the list;
// text is the line under it. The office itself is the empty choice, the default spawn in main.js.
export const places=[
  {id:'vanalinn',town:'Tallinn',name:'Vanalinn',x:637.7,z:117.8,a:3.14,text:'Raekoja plats, nägu raekoja poole'},
  {id:'balti',town:'Tallinn',name:'Balti jaam',x:198.3,z:-105.8,a:.48,text:'Jaama ees platsil, rongid ootavad'},
  {id:'ylemiste',town:'Tallinn',name:'Ülemiste',x:3667.1,z:1763.6,a:.82,text:'Keevise tänaval Ülemiste keskuse kõrval'},
  // B1817: more of Tallinn's best-known spots (andres #22340), snapped to free ground in the bundled tiles.
  {id:'kadriorg',town:'Tallinn',name:'Kadriorg',x:3156.5,z:38.8,a:0,text:'Kadrioru lossi ees, park ja luiged'},
  {id:'pirita',town:'Tallinn',name:'Pirita',x:5077.9,z:-3382.5,a:0,text:'Pirita tee rannapromenaadi ääres, laht ja rand'},
  {id:'telliskivi',town:'Tallinn',name:'Telliskivi',x:-267.5,z:-145.3,a:0,text:'Loomelinnak, kohvikud ja tänavakunst'},
  {id:'lennusadam',town:'Tallinn',name:'Lennusadam',x:246.4,z:-1398.7,a:0,text:'Vesilennukite angaar ja jäämurdja'},
  {id:'teletorn',town:'Tallinn',name:'Teletorn',x:8617.2,z:-3717.3,a:0,text:'Teletorni jalamil Pirita metsas'},
  {id:'toompea',town:'Tallinn',name:'Toompea',x:100,z:251.8,a:0,text:'Lossi plats, Toompea loss ja katedraal'},
  {id:'kalamaja',town:'Tallinn',name:'Kalamaja',x:289.1,z:-618.5,a:0,text:'Puumajad ja Kalamaja park'},
  {id:'tartu',town:'Tartu',name:'Tartu · Raekoja plats',x:117590,z:114855,a:2.73,text:'Suudlevad tudengid ja raekoda'},
  {id:'tartu-toome',town:'Tartu',name:'Tartu · Toomemägi',x:117240.6,z:114910.8,a:0,text:'Toomemäe park ja toomkiriku varemed'},
  {id:'tartu-ylikool',town:'Tartu',name:'Tartu · ülikool',x:117387.1,z:114771.1,a:0,text:'Ülikooli peahoone sammaste ees'},
  {id:'parnu',town:'Pärnu',name:'Pärnu · Rüütli',x:-12320,z:117499.5,a:1.65,text:'Vanalinna jalakäijate tänav'},
  {id:'parnu-rand',town:'Pärnu',name:'Pärnu · rand',x:-12362.4,z:118743.6,a:3.13,text:'Rannapromenaad, meri on nina ees'},
  {id:'narva',town:'Narva',name:'Narva · linnus',x:196849.4,z:-291.4,a:-1.6,text:'Hermanni linnuse lähedal, üle jõe on Ivangorod'},
  {id:'rakvere',town:'Rakvere',name:'Rakvere · keskväljak',x:92671,z:7917,a:1.6,text:'Ruupori juures, kus Maestro Mart tiirutab'},
  {id:'rapla',town:'Rapla',name:'Rapla',x:3997.7,z:48273.3,a:2.74,text:'Kultuurikeskuse ees Tallinna maanteel'},
  {id:'varbola',town:'Varbola',name:'Varbola · korvpalliväljak',x:-15648.5,z:43886,a:-.65,text:'Kooli väljak, pingil Kaarel ja Andrus'},
  {id:'paldiski',town:'Paldiski',name:'Paldiski',x:-38299.8,z:10119.9,a:-1.9,text:'Rae tänav, sadam ja linnak lähedal'},
  {id:'haapsalu',town:'Haapsalu',name:'Haapsalu · Lossiplats',x:-68202.5,z:54739.8,a:2.99,text:'Piiskopilinnuse värava ees'},
  {id:'kuressaare',town:'Kuressaare',name:'Kuressaare',x:-130645.5,z:131445.7,a:2.59,text:'Lossi tänava kandis, nägu piiskopilinnuse poole'},
  {id:'kardla',town:'Kärdla',name:'Kärdla',x:-113701.9,z:48630,a:1.4,text:'Keskväljaku lähedal Hiiumaal'},
  {id:'paide',town:'Paide',name:'Paide',x:48400,z:60700.9,a:1.85,text:'Muusika- ja teatrimaja juures'},
  {id:'viljandi',town:'Viljandi',name:'Viljandi',x:51946.2,z:118877.5,a:-2.11,text:'Laidoneri plats, lossimäed kõrval'},
  {id:'jogeva',town:'Jõgeva',name:'Jõgeva',x:97064.7,z:74798.4,a:.13,text:'Keskus, kus Pudeli-Enn taarat korjab'},
  {id:'polva',town:'Põlva',name:'Põlva',x:138640.9,z:150476.8,a:1.75,text:'Kultuurikeskuse juures, gängisõja kandis'},
  {id:'otepaa',town:'Otepää',name:'Otepää',x:105648.9,z:151316.7,a:-1.46,text:'Lipuväljak, talvepealinna süda'},
  {id:'voru',town:'Võru',name:'Võru',x:136506,z:173903.1,a:1.67,text:'Kesklinn kino Kannel ja teatri juures'},
  {id:'valga',town:'Valga',name:'Valga',x:79470.1,z:183452,a:1.87,text:'Kesklinnas kino Säde lähedal, Valka on üle piiri'},
]
// The world the server sends tiles for (server/geo.mjs data): every place, the last spot and a map point.
export const world={x0:-220000,x1:210000,z0:-40000,z1:220000}
// Tallinn as the hospitals count it (hospital-rules.js, 11 km round Balti jaam): its places come first on the map.
// A picked point moves at most reach metres to dry ground; the walls stand back like round a respawn spot.
export const area={x:0,z:0,r:11000},reach=150,clear={wall:1.2,kerb:.6}
const real=v=>typeof v==='number'&&Number.isFinite(v)
export const inWorld=(x,z)=>real(x)&&real(z)&&x>world.x0&&x<world.x1&&z>world.z0&&z<world.z1
const heading=a=>real(a)?Math.atan2(Math.sin(a),Math.cos(a)):0
const tenth=v=>Math.round(v*10)/10
// A live entry's key (start-live-rules.js) and the name shown for it.
const liveKey=k=>typeof k==='string'&&/^[a-z0-9:-]{1,40}$/.test(k)
const label=t=>typeof t==='string'?t.replace(/[\u0000-\u001f<>]/g,'').slice(0,60):''

// The stored choice: '' (the office), a place id, 'last', 'map' with its point, or 'live' with the key, name and spot
// of something that was happening when it was picked. Anything else is the office.
export function readChoice(text){
  let c
  try{c=typeof text==='string'?JSON.parse(text):text}catch{return {id:''}}
  if(!c||typeof c!=='object')return {id:''}
  if(c.id==='last')return {id:'last'}
  if(places.some(q=>q.id===c.id))return {id:c.id}
  if(c.id==='map'&&inWorld(c.x,c.z))return {id:'map',x:tenth(c.x),z:tenth(c.z),a:heading(c.a)}
  if(c.id==='live'&&liveKey(c.key)&&inWorld(c.x,c.z))return {id:'live',key:c.key,name:label(c.name),x:tenth(c.x),z:tenth(c.z),a:heading(c.a)}
  return {id:''}
}
// The last spot: {x,z,a} anywhere in the world, or null.
export function readLast(text){
  let s
  try{s=typeof text==='string'?JSON.parse(text):text}catch{return null}
  return s&&typeof s==='object'&&inWorld(s.x,s.z)?{x:tenth(s.x),z:tenth(s.z),a:heading(s.a)}:null
}
// Where to start: {x,z,a}, or null for the office (also when the last spot is missing).
export function startSpot(choice,last){
  const c=readChoice(choice)
  if(c.id==='last')return readLast(last)
  if(c.id==='map'||c.id==='live')return {x:c.x,z:c.z,a:c.a}
  const place=places.find(q=>q.id===c.id)
  return place?{x:place.x,z:place.z,a:place.a}:null
}

// The tiles (300 m, /tile/i/j) a search round x,z reads.
export function tilesAround(x,z,r=reach){
  const out=[]
  for(let i=Math.round((x-r)/300);i<=Math.round((x+r)/300);i++)
    for(let j=Math.round((z-r)/300);j<=Math.round((z+r)/300);j++)out.push([i+0,j+0]) // never -0
  return out
}
// The ground test for a set of raw tiles ({i,j,blocks,ways,sea,ponds} as /tile sends them; sea x is from the tile
// centre). free(x,z) is true on dry ground clear of walls and off the carriageway.
export function ground(tiles){
  const blocks=[],roads=[],seas=[],ponds=[]
  for(const t of tiles){
    if(!t)continue
    for(const b of t.blocks||[])if(b.line?.length>2)blocks.push(b)
    for(const w of t.ways||[])if(carriageway(w)&&w.line?.length>1)roads.push(w)
    for(const [a,b,c,d] of t.sea||[])seas.push([t.i*300+a,t.i*300+b,c,d])
    for(const poly of t.ponds||[])ponds.push(poly)
  }
  const odd=(r,x,z)=>{
    let hit=false
    for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
      const a=r[i],b=r[i+1],u=r[j],v=r[j+1]
      if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))hit=!hit
    }
    return hit
  }
  const wet=(x,z)=>seas.some(([a,b,c,d])=>x>=a&&x<b&&z>=c&&z<d)||ponds.some(poly=>poly.reduce((o,r)=>o!==odd(r,x,z),false))
  const walled=(x,z)=>blocks.some(b=>{
    const near=distance(b.line,x,z,clear.wall)<clear.wall
    return near||within(b.line,x,z)&&!b.holes?.some(h=>within(h,x,z))
  })
  const onRoad=(x,z)=>roads.some(w=>distance(w.line,x,z,w.width/2+clear.kerb)<w.width/2+clear.kerb)
  return {wet,walled,onRoad,free:(x,z)=>!wet(x,z)&&!walled(x,z)&&!onRoad(x,z)}
}
// The nearest free spot to x,z within r metres, searched in rings as resume-spot.js does, or null.
export function snap(x,z,tiles,r=reach){
  const {free}=ground(tiles)
  if(free(x,z))return {x,z,moved:0}
  for(let d=.75;d<=r;d+=d<12?.75:2){
    const n=Math.min(120,Math.max(16,Math.ceil(2*Math.PI*d/2)))
    for(let k=0;k<n;k++){
      const a=k*2*Math.PI/n,u=x+d*Math.sin(a),v=z+d*Math.cos(a)
      if(free(u,v))return {x:Math.round(u*10)/10,z:Math.round(v*10)/10,moved:d}
    }
  }
  return null
}

// B1509: how many players stand round each named place now (the server's /here, for "2 mängijat" on the list):
// those in the city within r metres, each counted at its nearest place only. players: [{room,x,z}].
export function crowds(players,list=places,r=1500){
  const out={}
  for(const q of players){
    if(q.room!=='city'||!real(q.x)||!real(q.z)||!q.x&&!q.z)continue // a fresh connection stands at 0,0 until it moves
    let best=null,gap=r
    for(const s of list){const d=Math.hypot(s.x-q.x,s.z-q.z);if(d<gap){gap=d;best=s}}
    if(best)out[best.id]=(out[best.id]||0)+1
  }
  return out
}

// B1817: the places whose name or line matches typed text: every typed word (without case and accents) begins a word of
// the place, by its first five letters at most, so "tartu raekoda" finds "Tartu · Raekoja plats". The best first: a
// match in the name before one only in the line under it.
const fold=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const wordsOf=t=>fold(t).split(/[^a-z0-9]+/).filter(Boolean)
export function findPlaces(text,list=places,max=6){
  const asked=wordsOf(text)
  if(!asked.length)return []
  const has=(words,w)=>words.some(v=>v.startsWith(w.slice(0,5))&&(w.length<=5||v.startsWith(w)||w.startsWith(v.slice(0,5))))
  const scored=[]
  for(const q of list){
    const name=wordsOf(q.name+' '+(q.town||'')),all=[...name,...wordsOf(q.text)]
    if(!asked.every(w=>has(all,w)))continue
    scored.push([asked.every(w=>has(name,w))?0:1,q])
  }
  return scored.sort((a,b)=>a[0]-b[0]).slice(0,max).map(([,q])=>q)
}
