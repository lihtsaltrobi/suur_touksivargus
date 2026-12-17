// B1401: land cover per 300 m tile as a 30×30 grid of 10 m cells, one digit a cell (server/landcover.mjs).
// Row r runs along +x from the tile's west edge, rows from its north (−z) edge.
export const CELL=10,SIDE=30
export const NONE=0,FOREST=1,SCRUB=2,MEADOW=3,OPEN=4,FIELD=5,YARD=6,WETLAND=7,PARK=8
// Bare ground (no photo) and, faded, a tint over the aerial photo. Forest floor dark, field brown, wetland olive.
export const ground=[0x94bb66,0x3f6b2e,0x6f8f48,0x8fc35a,0x9db06a,0xa48a5e,0x94bb66,0x7f7f4a,0x86b85c]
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
export function plantings(grid,x0,z0){
  const out=[]
  if(!grid)return out
  for(let r=0;r<SIDE;r++)for(let c=0;c<SIDE;c++){
    const [tree,bush,spruce,size]=growth[+grid[r*SIDE+c]]||growth[0]
    if(!tree&&!bush)continue
    const a=Math.round((x0+c*CELL)/CELL),b=Math.round((z0+r*CELL)/CELL),roll=hash(a,b,1)
    const x=x0+c*CELL+1.5+7*hash(a,b,2),z=z0+r*CELL+1.5+7*hash(a,b,3)
    if(roll<tree){
      const k=hash(a,b,4)
      out.push([x,z,k<spruce?'spruce':k<spruce+(1-spruce)*.45?'birch':'broadleaf',size*(.8+.4*hash(a,b,5))])
    }else if(roll<tree+bush)out.push([x,z,'bush',.7+.6*hash(a,b,5)])
  }
  return out
}
// How far past a way's edge a plant keeps: trees clear the shoulder and ditch of a road, bushes less,
// and a footpath only needs a step.
export const roadside=(kind,width)=>width<4?(kind==='bush'?.8:1.5):kind==='bush'?2:3.5
