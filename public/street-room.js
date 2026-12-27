// Where there is room for somebody in a tile's streets, from the streets, houses and water of the tile alone (not from what
// one page has there by chance, a parked scooter say), so that every page finds the same. For care.js and favours.js.
import {inside,kept} from './city.js'
import {distance} from './shapes.js'
import {covered} from './balta.js'
import {inRing} from './cemetery-rules.js'
import {onYard} from './fuel-yard-rules.js'
import {town} from './game.js'

export const roomIn=(tile,r=.8)=>{
  // B1982: a favour asks for hundreds of places at once and each went through all the houses of the tile: they are sorted
  // into squares when the first is asked for. For one search, not to be kept: houses come and go.
  let cells=null
  const at=(x,z)=>Math.floor(x/SQUARE)*65536+Math.floor(z/SQUARE)
  return (x,z)=>{
    if(!cells){
      cells=new Map()
      for(const b of tile.solids)if(b.line)for(let i=Math.floor((b.minX-r)/SQUARE);i<=Math.floor((b.maxX+r)/SQUARE);i++)for(let j=Math.floor((b.minZ-r)/SQUARE);j<=Math.floor((b.maxZ+r)/SQUARE);j++){
        const k=i*65536+j,l=cells.get(k);l?l.push(b):cells.set(k,[b])
      }
    }
    return !cells.get(at(x,z))?.some(b=>inside(b,x,z,r))&&!town.water?.(x,z)
  }
}
const SQUARE=16
// B1795: room for whoever brings a table, a ladder or a queue along: also off every carriageway and the crossings, out of
// car parks, forecourts and the ground of the game's own places, and clear of parked cars, trees, posts and benches.
// tiles: all that lie round the place, for a house of the next tile may reach over its edge. road: true lets them
// stand on any carriageway, a street on its own (a car at its edge).
export function openIn(tiles,x0,z0,r=.7){
  const parts=tiles.map(t=>[t,openOf(t,x0,z0,r)]),home=(x,z)=>tiles.some(t=>Math.abs(x-t.x)<=150&&Math.abs(z-t.z)<=150)
  return (x,z,road=false)=>home(x,z)&&parts.every(([t,ok])=>ok(x,z,road))
}
function openOf(tile,x0,z0,r){
  const near=(x,z,m=165)=>Math.abs(x-x0)<m&&Math.abs(z-z0)<m,plain=roomIn(tile,r)
  // The parked cars come and go, and not at one moment on every page: all their places count, taken or not.
  const bays=new Set(tile.berths),props=[...tile.props.filter(b=>!bays.has(b)),...bays].filter(b=>near(b.x,b.z)),trunks=(tile.g?.userData.trunks||[]).filter(k=>near(k[0],k[1]))
  const roads=[...tile.ways,...tile.reach||[]].filter(w=>w.width>=4),lots=(tile.lots||[]).filter(l=>l.ring?.length>2).map(l=>l.ring),zebras=(tile.crossings||[]).filter(c=>near(c[0],c[1]))
  return (x,z,road=false)=>plain(x,z)&&!props.some(b=>inside(b,x,z,r-.25))&&!trunks.some(k=>Math.hypot(k[0]-x,k[1]-z)<r+.35)&&!kept(tile,x,z)&&!covered(x,z,1)
    &&!onYard(tile.yards,x,z)&&!lots.some(q=>inRing(q,x,z))&&!zebras.some(c=>Math.hypot(c[0]-x,c[1]-z)<6)
    &&(road===true||!roads.some(w=>{if(w===road)return false;const m=w.width/2+.25;return distance(w.line,x,z,m)<m}))
}
// The streets under the open sky.
export const openWays=tile=>tile.ways.filter(w=>!w.passage&&!w.tunnel&&!w.bridge&&!w.under)
// B1796: the front doors of the houses about, without those a tree stands before.
export const doorsOf=q=>(q.stories?.doors||[]).filter(d=>!q.g?.userData.trunks?.some(k=>Math.hypot(k[0]-d.x-d.nx,k[1]-d.z-d.nz)<2.2))
// Whether this player is helping somebody already, by which module: one at a time.
export const helps={care:()=>false,favour:()=>false}
