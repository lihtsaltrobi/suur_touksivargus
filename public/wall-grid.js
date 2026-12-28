// B1982: the walls within a box, by a grid of squares: for shoulder.js nearby() and police.js crossing(), which went through some
// thousands of them a dozen times a frame, though they are the same for minutes. walls.kept (rides.js objects) is the list the
// first ones of walls come from, never changed: once it has been asked a few times it gets a grid of CELL m squares, and only
// what reaches into the squares of the box is looked at. Pure, for the node tests.
import {OnKey} from './on-key.js'
const CELL=32,ASKED=20,WIDE=64,grids=new OnKey()
function gridOf(list){
  let g=grids.get(list)
  if(!g||g.n!==list.length)grids.set(list,g={n:list.length,asked:0,cells:null,wide:[],seen:null,turn:0})
  if(g.cells||++g.asked<ASKED)return g
  g.cells=new Map();g.seen=new Uint32Array(g.n)
  for(let i=0;i<g.n;i++){
    const b=list[i],s=b.line?0:(b.w+b.d)/2
    const i0=Math.floor((b.line?b.minX:b.x-s)/CELL),i1=Math.floor((b.line?b.maxX:b.x+s)/CELL),j0=Math.floor((b.line?b.minZ:b.z-s)/CELL),j1=Math.floor((b.line?b.maxZ:b.z+s)/CELL)
    if(!((i1-i0+1)*(j1-j0+1)<=WIDE)){g.wide.push(i);continue}
    for(let u=i0;u<=i1;u++)for(let v=j0;v<=j1;v++){const k=u*65536+v,cell=g.cells.get(k);if(cell)cell.push(i);else g.cells.set(k,[i])}
  }
  return g
}
const picked=[],byPlace=(a,b)=>a-b
function pick(g,x0,x1,z0,z1){
  picked.length=0
  const turn=++g.turn
  for(const i of g.wide)picked.push(i)
  for(let u=Math.floor(x0/CELL),u1=Math.floor(x1/CELL);u<=u1;u++)for(let v=Math.floor(z0/CELL),v1=Math.floor(z1/CELL);v<=v1;v++){
    const cell=g.cells.get(u*65536+v)
    if(cell)for(let n=0;n<cell.length;n++){const i=cell[n];if(g.seen[i]!==turn){g.seen[i]=turn;picked.push(i)}}
  }
  return picked.sort(byPlace)
}
// The places in walls (and in walls.kept), in their order, of what may reach into the box: every one that does and some
// others, so the caller measures each itself, and the walls after the kept ones too. null: no grid, all have to be gone
// through. The list serves until the next call.
export function among(walls,x0,x1,z0,z1){
  const kept=walls.kept
  if(!kept||kept.length<=64||walls.length<kept.length||!(x1-x0<=128&&z1-z0<=128))return null
  const g=gridOf(kept)
  return g.cells?pick(g,x0,x1,z0,z1):null
}
