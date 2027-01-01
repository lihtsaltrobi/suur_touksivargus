// B2321: the trails' part of a tile's ground: what carries a foot on a deck or a stair, the bog that gives way beside it, the map's ways the deck stands
// for, and the walls a vehicle meets at the edge of a deck. The numbers are hike-rules.js; no three.js here.
import {terrain,waterLevel} from './streets.js'
import {raise,carries,ours,bogCover,bogAt,SINK} from './hike-rules.js'
import {classAt,BOG,FOREST} from './landcover-rules.js'
import {waysBy} from './squares-rules.js'
import {nearer} from './shapes.js'
import {now} from './season.js'

// The decks of a tile, made when its ground and its water are there and again when either is new.
export function decks(t){
  const h=t?.hikes;if(!h||!t.grid||!h.pieces.length&&!h.towers.length)return null
  if(h.of!==t.grid||h.by!==t.lie){h.of=t.grid;h.by=t.lie;h.made=raise(h,(x,z)=>terrain(t,x,z),(x,z)=>waterLevel(t,x,z))}
  return h.made
}
export const onDeck=(t,x,z)=>{const d=t?.hikes&&decks(t);return !!d&&carries(d,x,z)!==null}
// The open bog of a trail, off every way. Frozen in winter: it carries.
export const soft=(t,x,z)=>!!t?.hikes?.bog&&now.season!=='winter'&&classAt(t.cover,t.x-150,t.z-150,x,z)===BOG&&!waysBy(t.ways||[],x,z).some(w=>nearer(w.line,x,z,w.width/2+.4))
// y: the height of who asks; without it the ground is as it is drawn, for what is placed on it.
export function hikeHeight(t,x,z,y,h){
  const known=y!=null&&y!==-Infinity,d=decks(t),deck=d&&carries(d,x,z,known?y:null)
  if(deck!=null)return Math.max(deck,h)
  return known&&soft(t,x,z)&&waterLevel(t,x,z)===null?h-SINK:h
}
export function hikeUnder(t,x,y,z){
  if(!t?.hikes)return null
  const d=decks(t),deck=d&&carries(d,x,z,y);if(deck!=null)return y>deck-.5?'floor':null
  return y<terrain(t,x,z)+.4&&soft(t,x,z)?'bog':null
}
export function hikeWays(t,o){
  if(!t.hikes.pieces.length)return
  for(const k of ['ways','reach']){const l=o[k];if(l?.some(w=>ours(w,t.hikes)))o[k]=l.filter(w=>!ours(w,t.hikes))}
}
// The pools near a tile for its painted ground (hike-paint-rules.js).
export const bogWaters=t=>({pools:t.hikes.trails.flatMap(h=>h.pools).filter(q=>Math.abs(q[0]-t.x)<220+q[2]&&Math.abs(q[1]-t.z)<220+q[2]),rings:(t.ponds||[]).filter(p=>bogAt(p[0][0],p[0][1],t.hikes.trails)).flat()})
export const hikeCover=(t,grid)=>t.hikes?.bog?bogCover(grid,t.hikes,t.x-150,t.z-150,BOG,[FOREST]):grid
// Walls for whatever drives: each piece of deck within `far` metres, as rides.js gathers its walls. Nothing is made anew while one drives on.
export function deckWalls(t,x,z,y,far,out,n){
  const d=t?.hikes&&decks(t);if(!d)return n
  for(const p of d.list){
    if(Math.abs((p.x+p.u)/2-x)>far||Math.abs((p.z+p.v)/2-z)>far||p.ya>y+3||p.ya<y-3)continue
    out[n++]=p.wall??={x:(p.x+p.u)/2,z:(p.z+p.v)/2,w:p.l,d:p.half*2,h:Math.max(p.ya,p.yb)+1,a:Math.atan2(-p.dz,p.dx),c:p.dx,s:-p.dz,prop:true,hike:true}
  }
  return n
}
