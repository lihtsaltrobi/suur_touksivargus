// B1450: the speed limit beside the speedometer, and a star when police see the player 20 km/h over it.
// The rules are in speeding-rules.js; the witness check is B851's (police.js).
import {G,onUi,testApi,p,w,town,deed} from './game.js'
import {vehicles} from './motion.js'
import {crimes} from './chase.js'
import {tell} from './wanted.js' // B1628: the server keeps the level too
import {witnessed} from './police.js'
import {watchers} from './police-play.js'
import {toast} from './hud.js'
import {countryData} from './trip.js'
import {builtUp,carriageways,onCarriageway,limitAt,speeding,ticket,mappedNear} from './speeding-rules.js'

// B1953: the limit where the player drives (km/h), null while none is known.
export const limitNow=()=>limit
let grid=null,asked=false,limit=null,next=0,last=-Infinity,sign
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
  const kmh=Math.hypot(p.speed||0,p.side||0)*3.6
  // The sight line is the dear part, so it is only cast once the speed alone would earn the star.
  const t=speeding(kmh,limit,G.elapsed,last)&&ticket({wanted:w.wanted,crime:w.crime,last},kmh,limit,G.elapsed,witnessed(p,watchers(),G.walls))
  if(!t)return
  last=t.last;w.wanted=t.wanted;w.crime=t.crime;deed('crime',{crime:crimes.speeding});tell(crimes.speeding,'ticket') // B1628
  toast('Politsei nägi kiiruseületamist · '+Math.round(kmh)+' km/h, lubatud '+limit)
})
testApi({speedLimit:()=>limit})
