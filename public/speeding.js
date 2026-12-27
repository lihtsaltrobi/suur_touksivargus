// B1450: the speed limit beside the speedometer. B1695: who minds 20 km/h over it: a patrol car with a radar (one in ten,
// speed-checks-rules.js) that is near and sees the player signals to stop (traffic-stop.js), and a fixed camera takes a
// picture (speed-cameras.js); any other police let it pass. The limits are in speeding-rules.js, the sight line in police.js.
import {G,onUi,onFrame,testApi,p,w,town,seldom} from './game.js'
import {vehicles} from './motion.js'
import {witnessed} from './police.js'
import {countryData} from './trip.js'
import {builtUp,carriageways,onCarriageway,limitAt,mappedNear,margin} from './speeding-rules.js'
import {RADAR} from './speed-checks-rules.js'
import {mayStop,measured} from './traffic-stop.js'
import {step,rest} from './speed-cameras.js'

// B1953: the limit where the player drives (km/h), null while none is known.
export const limitNow=()=>limit
let grid=null,asked=false,limit=null,next=0,looked=0,sign
// Motor vehicles only: bicycles, boards and scooters have no limit to break.
const motor=()=>p.room==='city'&&!w.game&&vehicles[p.ride]?.speed>20
function blocks(){
  const out=[]
  for(const t of town.tiles.values())if(t.blocks)out.push(t.blocks)
  return out.flat()
}
function look(){
  // The country map is parsed only once someone drives (about 1 MB).
  if(!asked){asked=true;countryData().then(d=>{grid=carriageways(d.roads)}).catch(()=>{asked=false})}
  // B977: the street's mapped limit first, the one its signs show (signs-rules.js).
  const ways=[];for(const t of town.tiles.values())if(t.ways&&Math.abs(t.x-p.x)<200&&Math.abs(t.z-p.z)<200)ways.push(...t.ways)
  return limitAt({road:town.onRoad(p.x,p.z),town:builtUp(blocks(),p.x,p.z),motorway:onCarriageway(grid,p.x,p.z),mapped:mappedNear(ways,p.x,p.z)})
}
onUi(60,()=>{
  sign??=document.getElementById('limit')
  if(!motor()){limit=null;if(sign&&!sign.hidden)sign.hidden=true;return}
  // The limit changes slowly; looking twice a second is enough.
  if(G.elapsed>=next){next=G.elapsed+.5;limit=look()}
  if(sign){
    sign.hidden=limit==null
    if(limit!=null&&sign.textContent!==String(limit))sign.textContent=limit
  }
})
// The radar car that has the player in sight now.
function radar(){
  let best=null,near=RADAR.range
  for(const t of town.tiles.values())for(const c of t.cars){
    if(!c.radar||c.stolen||c.crash||c.pursuit||!c.actor.parent)continue
    const q=c.actor.position,d=Math.hypot(q.x-p.x,q.z-p.z)
    if(d<near&&Math.abs(q.y-p.y)<12){near=d;best=c}
  }
  return best&&witnessed({x:p.x,y:p.y+1.2,z:p.z},[best.actor.position],G.walls,RADAR.range)?best:null
}
// After the player has moved this frame (420).
onFrame(421,()=>{
  if(!motor()){rest();return seldom}
  const kmh=Math.hypot(p.speed||0,p.side||0)*3.6
  step(kmh,limit)
  if(limit==null||kmh<=limit+margin||G.elapsed<looked)return
  looked=G.elapsed+.25
  if(!mayStop())return
  const car=radar()
  if(car)measured(car,kmh,limit)
})
testApi({speedLimit:()=>limit})
