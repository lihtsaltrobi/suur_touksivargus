// B1481: Vabaduse väljak as measured (server/vabaduse.json, tools/pack-vabaduse.py): the ground of the square, the column
// terrace and the sunken ramp from the ALS point cloud, the flights of steps as walk lines, and the retaining walls and
// paved areas the tile draws (public/plaza.js).
import {readFileSync} from 'node:fs'

const data=JSON.parse(readFileSync(new URL('./vabaduse.json',import.meta.url)))
export const source=data.source
const {patch}=data,key=[patch.x+patch.step*(patch.cols-1)/2,patch.z+patch.step*(patch.rows-1)/2].map(v=>Math.round(v/300)).join(',')
// The patch lies on the ground mesh vertices of one tile, so it is eased in over 6 m at its edge only.
export const vabaduseGrades=(i,j)=>i+','+j!==key?[]:[
  {kind:'patch',...patch,edge:6},
  ...data.flights.map(f=>({kind:'road',width:f.width,shoulder:1.2,blend:0,line:f.line,walk:1,steps:f.steps,...f.rail&&{rail:1}}))
]
export const vabadusePlaza=(i,j)=>i+','+j!==key?null:{walls:data.walls.map(w=>w.line),paving:data.paving}
