// B2157: the stairs of Tallinn as walked lines with their flights and landings, and the measured ground round them (server/stairs.json.gz,
// tools/pack-stairs.mjs), as lines and patches for a tile's grades (public/grades.js). They go out with the tile, so the server and
// every page have the same heights.
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {CELL,nodeAt} from './stair-lay.mjs'

const file=new URL('./stairs.json.gz',import.meta.url),data=existsSync(file)?JSON.parse(gunzipSync(readFileSync(file))):{source:'',stairs:[],patches:[]}
export const {source,stairs,patches}=data
// The patches that reach into a tile, a corner on its very edge included: both tiles of a seam have it.
export const stairPatches=(list,i,j)=>list.filter(({at,cols,rows})=>at[0]<=i*96+96&&at[0]+cols-1>=i*96&&at[1]<=j*96+96&&at[1]+rows-1>=j*96)
  .map(({at,cols,rows,h})=>{const [x,z]=nodeAt(...at);return {kind:'patch',nodes:1,x,z,step:CELL,cols,rows,h}})
const tiles=new Map(),near=3
for(const s of stairs){
  const xs=s.line.map(p=>p[0]),zs=s.line.map(p=>p[1]),r=s.w/2+near,g={kind:'stair',walk:1,width:s.w,blend:0,id:s.id,steps:s.n,line:s.line,...s.rail&&{rail:s.rail},...s.of&&{of:s.of},...s.riser&&{riser:s.riser}}
  for(let i=Math.round((Math.min(...xs)-r)/300);i<=Math.round((Math.max(...xs)+r)/300);i++)for(let j=Math.round((Math.min(...zs)-r)/300);j<=Math.round((Math.max(...zs)+r)/300);j++){
    const k=i+','+j;if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(g)
  }
}
// B2425: the squares of ground that a tile's stairs give their own height, which a street's edge keeps out of.
export const stairGround=(i,j)=>stairPatches(patches,i,j).flatMap(p=>p.h.flatMap((h,k)=>{
  if(h===null)return []
  const x=p.x+k%p.cols*CELL,z=p.z+Math.floor(k/p.cols)*CELL,r=CELL*.97
  return [[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]]]
}))
export const stairGrades=(i,j)=>[...stairPatches(patches,i,j),...tiles.get(i+','+j)||[]]
