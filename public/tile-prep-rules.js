// B1670: the street work of a tile that needs no three.js and no page: smoothing the bends (smooth-rules.js),
// pushing forks apart and finding carriageways side by side (road-joins.js). The tile worker (tile-worker.js) does
// it before the data reaches the page; city.js does it itself for a tile that came without it (a
// browser without module workers).
import {smoothWays} from './smooth-rules.js'
import {pushApart,streetEdges} from './road-joins.js'
import {unpack as unpackStreet} from './rounds.js'

// ways: the tile's own streets first, n of them, then those just past it (reach). beyond: packed streets further on.
// at: the tile's middle [x,z].
export function joinStreets(ways,n,beyond,at){
  const j=pushApart(smoothWays(ways)),medians=streetEdges(j.ways,j.forks,at)
  return {ways:j.ways.slice(0,n),reach:j.ways.slice(n),beyond:beyond?.map(unpackStreet),forks:j.forks,medians}
}
// The joined streets of a fetched layer, kept on it as `joined`: the map tile's streets, or the live OSM streets.
export function prepLayer(layer,d,i,j){
  const at=[i*300,j*300]
  if(layer==='tile'&&d?.ways)d.joined=joinStreets([...d.ways,...d.reach||[]],d.ways.length,d.beyond||[],at),delete d.reach,delete d.beyond // B1982: only the join asks for these; joined has them
  else if(layer==='streets'&&d?.ways?.length)d.joined=joinStreets(d.ways,Infinity,undefined,at)
  return d
}
// Where a tile's layer is asked for. B1743: browsers keep /water for a day, so the answers with levels have an address of
// their own; count up when what an old answer says would look wrong.  B2060: the ground lies elsewhere, and the water with it.
// B2067: the ways under Vabaduse väljak are apart from the streets. B2175: the tram tracks with their loops. B2142: the ground at the Viru Gate. B2201: Jaani kirik by its own model.
const versions={water:3,terrain:2,tile:11} // B2263, B2264, B2448: tile, the highways' heights, town or country, no road twice
export const layerUrl=(layer,i,j)=>'/'+layer+'/'+i+'/'+j+(versions[layer]?'?v='+versions[layer]:'')
