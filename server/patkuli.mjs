// B1467, B1468: the Patkuli stairs (server/patkuli.json, tools/pack-patkuli.mjs) as measured lines for the tile they
// lie in: the ground round them from the 1 m terrain model, every flight and path as a walk line the ground is cut
// to, and the passage under the house on to Rahukohtu.
import {readFileSync} from 'node:fs'

const data=JSON.parse(readFileSync(new URL('./patkuli.json',import.meta.url)))
export const source=data.source
const {patch}=data,key=[patch.x+patch.step*(patch.cols-1)/2,patch.z+patch.step*(patch.rows-1)/2].map(v=>Math.round(v/300)).join(',')
// Measured lines for grades.js: kind patch, the ground; kind road, the steps and paths (width 2.4 m, a 1.2 m shoulder).
export const patkuliGrades=(i,j)=>i+','+j!==key?[]:[
  {kind:'patch',...patch,edge:8},
  ...data.ways.map(w=>({kind:'road',width:2.4,shoulder:1.2,blend:0,line:w.line,walk:1,...w.steps&&{steps:w.steps,rail:w.rail}}))
]
// Building passages that stay open to someone on foot.
export const patkuliGates=(i,j)=>i+','+j!==key?[]:data.gates.map(g=>({line:g.line,half:g.half}))
