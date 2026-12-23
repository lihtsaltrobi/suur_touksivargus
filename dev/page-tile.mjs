// B1927: a tile as the page has it, for the tools that count over all of Estonia (bridge-water.mjs, bridge-ends.mjs): its
// ways, ground, measured lines and water with its levels. The ground of the tiles round it is waited for first: a tile
// worked out while the Land Board's server was slow lacks the lines that need it, and the server keeps it like that.
import {mkdirSync} from 'node:fs'
import {data,useElevationCache} from '../server/geo.mjs'
import {prepare} from '../public/grades.js'
import {datum} from '../public/streets.js'
import {unpack} from '../public/water-level-rules.js'

mkdirSync(new URL('../.debug/',import.meta.url),{recursive:true})
useElevationCache(new URL('../.debug/elevation.sqlite',import.meta.url).pathname)
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function ground(i,j){for(let k=0;k<8;k++){const g=await data('terrain',i,j).catch(()=>null);if(g)return g;await wait(1000*(k+1))}return null}
async function water(i,j){for(let k=0;;k++){const v=await data('water',i,j).catch(()=>null);if(v&&!v.late||k>12)return v;await wait(1500)}}
// null without ways or ground; late: its water came too late.
export async function pageTile(i,j){
  const grid=await ground(i,j)
  if(!grid)return null
  for(let u=-1;u<=1;u++)await Promise.all([-1,0,1].map(v=>ground(i+u,j+v)))
  const w=await water(i,j),raw=await data('tile',i,j)
  if(!raw)return null
  const t={...raw,x:i*300,z:j*300,grid,ponds:[...raw.ponds||[],...w?.ponds||[]],grades:prepare(raw.grades||[],datum),late:!w||!!w.late}
  if(w?.bed?.length&&w.levels)t.lie={...unpack(w),levels:w.levels,known:w.known||[]}
  return t
}
