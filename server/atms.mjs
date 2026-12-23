// B1909: the cash machines of Estonia (server/atms.json, tools/pack-atms.mjs): each tile gets its own rows, the big map
// all of them, and the purse asks whether a player stands at one of a given bank.
import {readFileSync} from 'node:fs'
import {bankOf} from '../public/bank-rules.js'
import {slack} from '../public/atm-place-rules.js'

// {x, z, a (radians), bank, free (no wall behind it)}
export const atms=JSON.parse(readFileSync(new URL('./atms.json',import.meta.url))).atms.map(([x,z,deg,bank,free])=>{
  if(!bankOf(bank)||![x,z,deg].every(Number.isFinite))throw Error('A bad row in server/atms.json: '+[x,z,deg,bank])
  return {x,z,a:deg*Math.PI/180,bank,free:!!free}
})
const tiles=new Map(),none=[]
for(const q of atms){const k=Math.round(q.x/300)+','+Math.round(q.z/300);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(q)}
export const atmsAt=(i,j)=>tiles.get(i+','+j)||none
// Whether a machine of the bank stands within reach of x, z. A tile may have moved it by `slack` to the wall it draws.
export function atmNear(bank,x,z,reach){
  const r=reach+slack
  for(let i=Math.round((x-r)/300);i<=Math.round((x+r)/300);i++)for(let j=Math.round((z-r)/300);j<=Math.round((z+r)/300);j++)
    for(const q of atmsAt(i,j))if(q.bank===bank&&Math.hypot(q.x-x,q.z-z)<=r)return true
  return false
}
