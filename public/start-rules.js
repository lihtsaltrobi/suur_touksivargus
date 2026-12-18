// B1482: where a new player starts, chosen on the welcome screen (start-map.js): the office by default, a named
// place in Tallinn, the last spot this browser stood on (start.js), or a point picked on the map. A picked point moves
// to the nearest free ground the way the hospital respawn spots were placed (tools/place-hospitals.mjs, B1079/B1306):
// off house footprints and the carriageway, and here out of the sea and the ponds too. In the game the spot then
// lands like a session resume (resume.js arrive): held until the ground is in, then moved out of any house that only
// the 3D tiles know about. Pure, so node tests can import it.
import {within,carriageway} from './roadway.js'
import {distance} from './shapes.js'

export const keys={choice:'start',last:'lastSpot'}
// The named places: a spot on the pavement checked against the bundled tiles (tests/start.test.mjs), a looks along
// (-sin a, -cos a) like every spawn. The office itself is the empty choice, the default spawn in main.js.
export const places=[
  {id:'vanalinn',name:'Vanalinn',x:637.7,z:117.8,a:3.14}, // Raekoja plats, facing the town hall
  {id:'balti',name:'Balti jaam',x:198.3,z:-105.8,a:.48}, // the square before the station, facing the platforms
  {id:'ylemiste',name:'Ülemiste',x:3667.1,z:1763.6,a:.82}, // beside Ülemiste keskus on Keevise
]
// A picked point stays inside Tallinn as the hospitals count it (hospital-rules.js, 11 km round Balti jaam) and moves
// at most this far to dry ground; the walls stand back like round a respawn spot.
export const area={x:0,z:0,r:11000},reach=150,clear={wall:1.2,kerb:.6}
const real=v=>typeof v==='number'&&Number.isFinite(v)
const inArea=(x,z)=>real(x)&&real(z)&&Math.hypot(x-area.x,z-area.z)<area.r
// The world the server sends tiles for (server/geo.mjs data), for the last spot, which may be in another rail city.
const inWorld=(x,z)=>real(x)&&real(z)&&x>-220000&&x<210000&&z>-40000&&z<220000
const heading=a=>real(a)?Math.atan2(Math.sin(a),Math.cos(a)):0

// The stored choice: '' (the office), a place id, 'last', or 'map' with its point. Anything else is the office.
export function readChoice(text){
  let c
  try{c=typeof text==='string'?JSON.parse(text):text}catch{return {id:''}}
  if(!c||typeof c!=='object')return {id:''}
  if(c.id==='last')return {id:'last'}
  if(places.some(q=>q.id===c.id))return {id:c.id}
  if(c.id==='map'&&inArea(c.x,c.z))return {id:'map',x:Math.round(c.x*10)/10,z:Math.round(c.z*10)/10,a:heading(c.a)}
  return {id:''}
}
// The last spot: {x,z,a} anywhere in the world, or null.
export function readLast(text){
  let s
  try{s=typeof text==='string'?JSON.parse(text):text}catch{return null}
  return s&&typeof s==='object'&&inWorld(s.x,s.z)?{x:Math.round(s.x*10)/10,z:Math.round(s.z*10)/10,a:heading(s.a)}:null
}
// Where to start: {x,z,a}, or null for the office (also when the last spot is missing).
export function startSpot(choice,last){
  const c=readChoice(choice)
  if(c.id==='last')return readLast(last)
  if(c.id==='map')return {x:c.x,z:c.z,a:c.a}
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
