// B1448: quad bikes in farmyards, on the big beaches and in the forests. Rules: quad-rules.js, body: quad-art.js,
// the rider: cycle.js, which seats everyone who rides in the open.
import './quad-art.js'
import {posts,farmyard,beside} from './quad-rules.js'
import {floors,kept} from './clearings.js'
import {waterbed} from './sea.js'
import {covered} from './balta.js'
import {within} from './roadway.js'
import {distance} from './shapes.js'
import {testApi} from './game.js'

const own=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
const free=t=>(x,z)=>!kept(t,x,z)&&!covered(x,z,1.5)&&!waterbed(t,x,z)&&!t.blocks.some(b=>within(b.line,x,z)||distance(b.line,x,z,1)<.9)&&
  !t.ways.some(w=>distance(w.line,x,z,w.width/2+1)<w.width/2+1)
floors.push(t=>{
  if(!t.blocks)return // The houses of the tile have not arrived; it is built again with them.
  const put=(q,at=q)=>{t.rides.push({x:at.x,z:at.z,a:q.a,type:'Quad',color:q.color,id:'atv'+q.x.toFixed(0)+':'+q.z.toFixed(0)});t.keep.push([at.x,at.z,1.6])}
  for(const q of posts)if(own(t,q.x,q.z)){const at=beside(q,free(t));if(at)put(q,at)}
  const yard=farmyard(t,free(t));if(yard)put(yard)
})
testApi({quads:posts})
