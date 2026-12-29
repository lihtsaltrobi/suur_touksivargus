// B1481: Vabaduse väljak as measured (server/vabaduse.json, tools/pack-vabaduse.py): the ground of the square, the column
// terrace and the street over the underpass from the ALS point cloud, the flights of steps as walk lines, and the paved
// areas the tile draws (public/plaza.js). B2067: the sunken square and the underpass have shapes of their own
// (public/vabaduse-rules.js), which the page knows; here only the map's lines through them are taken out of the tile's
// streets, or they would be painted on the street above, and given apart as ways for walkers.
import {readFileSync} from 'node:fs'
import {legs} from '../public/vabaduse-rules.js'
import {climb} from '../public/vabaduse-column-rules.js' // B2078
import {onYard} from '../public/jaani-kirik-rules.js' // B2201

const data=JSON.parse(readFileSync(new URL('./vabaduse.json',import.meta.url)))
export const source=data.source
const {patch}=data,key=[patch.x+patch.step*(patch.cols-1)/2,patch.z+patch.step*(patch.rows-1)/2].map(v=>Math.round(v/300)).join(',')
// The patch lies on the ground mesh vertices of one tile, so it is eased in over 6 m at its edge only.
export const vabaduseGrades=(i,j)=>i+','+j!==key?[]:[
  {kind:'patch',...patch,edge:6},
  ...data.flights.map(f=>({kind:'road',width:f.width,shoulder:1.2,blend:0,line:f.line,walk:1,steps:f.steps,...f.rail&&{rail:1}}))
]
export const vabadusePlaza=(i,j)=>i+','+j!==key?null:{walls:data.walls.map(w=>w.line),paving:data.paving,below}
// The ways of the map that run down there, by where they begin and end; the customers' door and the flight at Roosikrantsi
// that would come up in the house of the game among them.
const gone=[[538.5,587.9,517.6,646.1],[558.3,581,534.3,570.1],[517.6,646.1,517.6,648.3],[519.3,651.6,523.9,651.6],[516.5,651.6,511.4,651.7],[506.2,649.5,511.4,651.7],[501.3,611.7,506.9,609.4],
  [506.9,609.4,520.5,607],[548.5,572.2,546,548.8],[548.5,572.2,582.7,532.8],[516.5,651.6,519.3,651.6],[517.6,648.3,517,651.6],[547.4,575.5,542.4,583.4],[542.4,583.4,538.5,587.9],[540.9,551.1,540.9,551.1],[548.5,572.2,547.4,575.5]]
// B2078: and by the column: the outlines of the wide stair and of its terrace, the steps and the tunnels in the ditch.
const lost=[[528.3,487.7,528.3,487.7],[505.7,501.4,505.7,501.4],[528.7,474.4,529.3,479.9],[528.7,474.4,536.1,472.1],[519.1,476.7,529.3,479.9],[519.1,476.7,346.1,436.3],[529.3,479.9,528,513.4],[531.1,485.5,533.9,485.4],[528,513.4,514.5,520.2],[514.5,520.2,502,527]]
gone.push(...lost)
const near=(p,x,z,r=.3)=>Math.abs(p[0]-x)<r&&Math.abs(p[1]-z)<r
export function vabaduseStreets(i,j,ways){
  if(i+','+j!==key)return ways
  // The cycle track behind the south wall runs on it on the map; it gets the metre back that lies between the two.
  for(const w of ways)if(near(w.line.at(-1),536.1,574.6)&&near(w.line[0],620.2,587))w.line=[...w.line.slice(0,-1),[588.5,583.6],[578,583.1],[566,581.8],[551,579.7],[545.5,578],w.line.at(-1)]
  // B2078: by the bus stop it keeps to the kerb, and the shelter stands against the wall behind it (vabaduseStops).

  // The path along the house would lie over the topmost steps of the stair at Roosikrantsi: it goes a metre further out.
  for(const w of ways)if(near(w.line[0],525.4,641.5))w.line=w.line.map(p=>near(p,523.9,651.6)?[524.9,651.6]:p)
  // The square's own outline is a path to the map; along the sunken square it would lie over the edge.
  const edge=([x,z])=>x>536.5&&x<588&&z>534.5&&z<581
  ways=ways.flatMap(w=>{
    if(w.line.length<20||!near(w.line[0],...w.line.at(-1))||!w.line.some(edge))return [w]
    const runs=[[]];for(const p of w.line)edge(p)?runs.at(-1).length&&runs.push([]):runs.at(-1).push(p)
    return runs.filter(line=>line.length>1).map(line=>({...w,line}))
  })
  // B2078: the square's outline ends where the ditch by the column begins, and starts at the old stair's foot.
  ways=ways.map(w=>{const k=w.line.findIndex(p=>near(p,502.1,530.4)),l=w.line.findIndex(p=>near(p,511.9,549.2));return k>l&&l>0?{...w,line:w.line.slice(0,l+1)}:near(w.line[0],528.7,473.3)?{...w,line:w.line.slice(1)}:w})
  // B2078: the old stair up to Harjumägi on one side of its handrail.
  ways=ways.map(w=>w.line.length===2&&near(w.line[0],528.7,471)&&near(w.line[1],500.9,472.4)?{...w,line:[w.line[0],...climb.slice(1,-1),w.line[1]]}:w)
  return ways.filter(({line})=>{const a=line[0],b=line.at(-1);return !gone.some(([x,z,u,v])=>near(a,x,z)&&near(b,u,v)||near(a,u,v)&&near(b,x,z))})
}
// The walkers' ways there instead: down the steps and the ramp to the mouth, through the passage and up at both ends. Each
// begins on the very point of the street it comes from, so the two are joined.
const [mouth,bend,foot,top,fork]=[legs[0].a,...legs.slice(0,4).map(l=>l.b)]
const down=[547.9,571.6],south=legs[4].b,landing=legs[7]
const below=[[[546,548.8],down],[[582.7,532.8],[580.2,534.9],[554.2,567.7],[551.5,571],down],[down,mouth,bend,foot,top,fork,south,[landing.a[0],651.2],[523.8,651.2],[524.9,651.6]],[fork,legs[11].b,legs[9].a,[501.3,611.7]]]
  .map(line=>({width:2,surface:'paving_stones',lit:true,below:1,line}))
// B2078: whether x,z lies on the stones of the square or the column's terrace, or on one of the two stairs between.
const inside=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[u,v]=ring[j];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
const stones=(x,z)=>x>500&&x<529&&z>468.6&&z<487.7&&z<474.5||x>517&&x<529&&z>485&&z<504||data.paving.some(r=>inside(r,x,z))||onYard(x,z)
// The paths over the square are lines on its stones to the map. Painted, they lie on them as pale ribbons: they are taken
// out of the tile's streets and kept as ways for walkers. {ways, square}
function lifted(ways){
  const square=[],rest=[]
  for(const w of ways){
    if(w.width>2||w.bike||w.off){rest.push(w);continue}
    let run=[w.line[0]],on=null
    const end=()=>{if(run.length>1)(on?square:rest).push(on===null?w:{...w,line:run})}
    for(let k=1;k<w.line.length;k++){
      const [a,b]=w.line[k-1],[u,v]=w.line[k],is=stones((a+u)/2,(b+v)/2)
      if(on!==null&&is!==on){end();run=[w.line[k-1]]}
      on=is;run.push(w.line[k])
    }
    end()
  }
  return {ways:rest,square}
}
// B2078: the shelter of the stop on Kaarli pst stood on the cycle track, between the kerb and the wall of the sunken square.
export const vabaduseStops=(i,j,stops)=>i+','+j!==key?stops:stops.map(s=>near(s,566.5,580.5,.6)?[566.7,579.85,...s.slice(2)]:s)
export function vabaduseSquare(plaza,ways){
  const s=lifted(ways),joined=joinBelow(plaza,ways)
  return {ways:s.ways,plaza:{...joined,below:[...joined.below,...s.square]}}
}
export function joinBelow(plaza,ways){
  const ends=[[546,548.8],[582.7,532.8],[524.9,651.6],[501.3,611.7]]
  const at=ends.map(([x,z])=>{for(const {line} of ways)for(const p of line)if(near(p,x,z))return p;return null})
  return {...plaza,below:plaza.below.map(w=>({...w,line:w.line.map(p=>{const k=ends.findIndex(([x,z])=>p[0]===x&&p[1]===z);return k>=0&&at[k]||p})}))}
}
