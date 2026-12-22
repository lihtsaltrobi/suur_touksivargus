import {SHARE} from './door-build-rules.js'
// B1731: which tile the builder of city.js works on. Pure, so node tests can import it.
// Whether x,z is on tile t or within r metres of it.
export const standing=(t,x,z,r)=>Math.abs(t.x-x)<150+r&&Math.abs(t.z-z)<150+r
const away=(t,x,z)=>(t.x-x)**2+(t.z-z)**2
// tiles: the live ones, hand: the tile half built or undefined. {next: the nearest tile waiting to be built, drop:
// whether the one in hand is given up}. It goes when it has new data or was left behind (what stands half done is of
// no use), and when a tile not there yet within 40 m is nearer. Only for a nearer one: near a border two missing tiles
// would throw each other out for ever, as a tile takes several frames.
// B1735: X,Z: a point some seconds ahead of a player on the way somewhere, and nearest means nearest to it, so the tile
// one is driving into comes before those beside the road. One the player stands on or at the edge of comes before all.
// B1879: air: flying high and fast, the one below comes before none: it is out of sight and soon behind.
export function choose(tiles,hand,x,z,X=x,Z=z,air=false){
  const far=t=>!air&&!t.built&&standing(t,x,z,40)?away(t,x,z)-1e9:away(t,X,Z)
  let next,best=Infinity
  for(const t of tiles){
    const d=far(t)
    if(t.dirty&&d<best){best=d;next=t}
  }
  const drop=!!hand&&(hand.dirty||!tiles.includes(hand)||!!next&&!next.built&&!air&&standing(next,x,z,40)&&best<far(hand))
  return {next,drop}
}
export const AHEAD=8 // seconds, for choose()
// B1735: the ms of a frame the build may take. A slow machine has no time between its frames, so on a drive the build
// falls behind. The tiles beside the road were built first, until fewer than four stood (30 ms a frame, as at the start
// of a game) and then the player's own was missing (all of it in one frame, 400 ms). Now the one ahead comes first
// (choose()), and what is behind on a drive never takes as much as a game's first tiles.
// under: the tile is missing and the player on it or at its edge; soon: it will be within seconds; rushing: behind the
// loading screen; first: a game's or a warp's first tiles; built: how many of the live tiles stand.
// B1879: air: flying high and fast (tile-ahead.js airborne). Nobody can step into a tile that is missing below, so none is
// built in one frame; but three new ones come every seven seconds, so one that is in view already (soon) gets 8 ms and the
// others 4.
// B1737: doors: a tile's doors are being made too and take their share (door-build-rules.js).
export function allowance({under,soon,rushing,first,built,doors,air}){
  if(air&&!rushing)return (soon?8:4)-(doors?SHARE:0)
  if(under)return Infinity
  if(rushing)return 250 // B1836: behind the loading screen a frame may take long; 40 ms left the builder idle most of the time
  if(first)return 30
  if(soon)return 20
  return (built<4?8:3)-(doors?SHARE:0)
}
