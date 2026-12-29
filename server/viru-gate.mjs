// B2142: the ground round the Viru Gate as measured (server/viru-gate.json, tools/pack-viru-gate.py), a patch on the ground
// mesh of its tile. The gate itself, the kiosks and the steps are shapes the page knows (public/viru-gate-rules.js).
import {readFileSync} from 'node:fs'
import {tile} from '../public/viru-gate-rules.js'

const {source,patch}=JSON.parse(readFileSync(new URL('./viru-gate.json',import.meta.url)))
export {source}
export const viruGrades=(i,j)=>i*300===tile.x&&j*300===tile.z?[{kind:'patch',...patch,edge:6}]:[]
// Two outlines are paths to the map: of the row of kiosks, which would lead the walkers through the flowers, and of the
// summer theatre, which runs through the walls beside the steps and stops short of them here.
const near=(p,x,z)=>Math.abs(p[0]-x)<.4&&Math.abs(p[1]-z)<.4,through=[[914.6,218.3],[914.7,223.8],[914.1,225],[913,225]]
export function viruStreets(i,j,ways){
  if(i*300!==tile.x||j*300!==tile.z)return ways
  return ways.flatMap(w=>{
    const l=w.line;if(l.length<8||!near(l[0],...l.at(-1)))return [w]
    if(near(l[0],913.4,213.8))return []
    if(!through.every(q=>l.some(p=>near(p,...q))))return [w]
    const runs=[[]];for(const p of l)through.some(q=>near(p,...q))?runs.at(-1).length&&runs.push([]):runs.at(-1).push(p)
    return runs.filter(line=>line.length>1).map(line=>({...w,line}))
  })
}
