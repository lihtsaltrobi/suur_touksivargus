import {parkShare,understory} from './tree-rules.js'

// B1401: land cover per 300 m tile as a 30×30 grid of 10 m cells, one digit a cell (server/landcover.mjs).
// Row r runs along +x from the tile's west edge, rows from its north (−z) edge.
export const CELL=10,SIDE=30
export const NONE=0,FOREST=1,SCRUB=2,MEADOW=3,OPEN=4,FIELD=5,YARD=6,WETLAND=7,PARK=8,BOG=9 // BOG (B2321): the open bog by a trail (hike-rules.js bogCover), no class of the server's
// The painted ground's colours (B1714, ground-paint-rules.js) and, faded, a tint over the aerial photo. B1712: the palette's grass (docs/art-direction.md,
// at most 45 % saturated; the light gives the shade): lawn, the woodland floor under a forest and scrub, dry grass on a
// field and a wetland.
export const LAWN=0x7c9e58,WOODLAND=0x56794a,DRY=0xa5a46c,HEATH=0x767c4b // B2321: the mean of a bog's colours (hike-paint-rules.js)
export const ground=[LAWN,WOODLAND,WOODLAND,LAWN,LAWN,DRY,LAWN,DRY,LAWN,HEATH]
// Per cell: chance of a tree, chance of a bush, the share of spruce among the trees and how tall they grow.
const growth=[
  [0,0,0,1],
  [.92,.1,.5,1.9], // forest: nearly every cell, conifer-heavy and tall
  [.14,.5,.2,1.1], // scrub
  [.025,.04,.1,1.2], // meadow: a lone tree or bush now and then
  [.05,.08,.15,1.2], // other open land, often the verge itself
  [0,0,0,1], // field
  [.03,.03,.2,1.1], // yard
  [.12,.12,.4,.9], // wetland: low and sparse
  [.1,.05,.15,1.3], // park
  [0,0,0,1], // bog: its stunted pines are hike-art.js's
]
export const classAt=(grid,x0,z0,x,z)=>{
  const c=Math.floor((x-x0)/CELL),r=Math.floor((z-z0)/CELL)
  return grid&&c>=0&&r>=0&&c<SIDE&&r<SIDE?+grid[r*SIDE+c]||0:NONE
}
// A fixed number in [0,1) for a world cell, so every player sees the same wood.
const hash=(a,b,k)=>{
  let h=Math.imul(a|0,0x27d4eb2d)^Math.imul(b|0,0x165667b1)^Math.imul(k,0x9e3779b1)
  h=Math.imul(h^h>>>15,0x85ebca6b);h^=h>>>13
  return (h>>>0)/4294967296
}
// What grows on a tile: [x,z,kind,size] in world metres, from the cell grid and the tile's west/north edge.
// B1277: a forest is layered, a young tree or a bush under most cells' tree (tree-rules.js understory), marked
// 'under' as the fifth: it may stand among mapped trees too. A park has groves and clearings (tree-rules.js parkShare).
export function plantings(grid,x0,z0){
  const out=[]
  if(!grid)return out
  for(let r=0;r<SIDE;r++)for(let c=0;c<SIDE;c++){
    const cls=+grid[r*SIDE+c]
    let [tree,bush,spruce,size]=growth[cls]||growth[0]
    if(!tree&&!bush)continue
    const a=Math.round((x0+c*CELL)/CELL),b=Math.round((z0+r*CELL)/CELL),roll=hash(a,b,1)
    const dx=1.5+7*hash(a,b,2),dz=1.5+7*hash(a,b,3),x=x0+c*CELL+dx,z=z0+r*CELL+dz
    if(cls===PARK){const s=parkShare(x,z);tree*=s;bush*=s?1.5:.4}
    if(roll<tree){
      const k=hash(a,b,4)
      out.push([x,z,k<spruce?'spruce':k<spruce+(1-spruce)*.45?'birch':'broadleaf',size*(.8+.4*hash(a,b,5))])
    }else if(roll<tree+bush)out.push([x,z,'bush',.7+.6*hash(a,b,5)])
    const under=cls===FOREST&&understory(a,b)
    if(under)out.push([x0+c*CELL+(dx+3.5+3*under[2])%CELL,z0+r*CELL+(dz+3.5+3*under[3])%CELL,under[0],under[1],'under'])
  }
  return out
}
// How far past a way's edge a plant keeps: trees clear the shoulder and ditch of a road, bushes less,
// and a footpath only needs a step.
export const roadside=(kind,width)=>width<4?(kind==='bush'?.8:1.5):kind==='bush'?2:3.5
