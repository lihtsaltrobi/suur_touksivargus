// B1300: dynamic smoke and fire. A damaged engine steams (damage 1) and smokes (2); a wreck burns for about
// 45 seconds where it went up, with flames and a thick dark column, then smoulders thinner and thinner. The smoke
// and the tyre smoke drift with the wind. All of it from what everybody sees anyway: the wear of the players' rides,
// the traffic and the parked cars, and the wreck bursts (wreck.js). Puffs share puffs.js's mesh. Rules: blaze-rules.js.
import {puff,breeze} from './puffs.js'
import {kindled} from './wreck.js'
import {far,share} from './puffs-rules.js'
import {fumes,fireLife,motor,engine,breeze as windAt,near} from './blaze-rules.js'
import {simple} from './lamps.js'
import {smoke as hazeOf} from './accident-rules.js'
import {today} from './weather.js'
import {G,onFrame,testApi,p,w,net,town,camera,floor,playerOf} from './game.js'

const fires=[],due=new Map(),v={fires,sources:0,made:{}}
// B1194: the fires, for the fire engines (rescue.js); water on one makes its flames die down within left seconds.
export const burning=()=>fires
export function douse(f,left=2){f.life=Math.max(0,Math.min(f.life,G.elapsed-f.time+left))}
// The vehicles with a damaged engine near the camera: where the smoke comes from and which way it faces.
function* sources(){
  const cam=camera.position,close=(x,z)=>Math.hypot(x-cam.x,z-cam.z)<far
  for(const [id,o] of G.actors){
    const q=playerOf(id)
    if(!q?.ride||!(q.wear>0)||q.room!=='city'||!motor(q.ride))continue
    const b=o.bike||o,e=b.matrixWorld.elements
    if(close(e[12],e[14]))yield {id:'p'+id,type:q.ride,wear:q.wear,front:q.crush?.[0],x:e[12],y:e[13],z:e[14],fx:-e[8],fz:-e[10]}
  }
  for(const c of town.about.cars){ // B1982: those on the map (traffic-turns.js)
    // B1783: one in an accident (accident.js) smokes from a hard hit, as the rest do.
    const haze=c.crash?.hard?hazeOf(true,(net.now()-c.crash.at)/1000):0
    if(!(c.wear>0||haze>0)||c.stolen||!c.actor.visible||!motor(c.type))continue
    const e=c.actor.matrixWorld.elements
    if(close(e[12],e[14]))yield {id:'t'+c.id,type:c.type,wear:c.wear||0,haze,x:e[12],y:e[13],z:e[14],fx:-e[8],fz:-e[10]}
  }
  for(const r of G.rides||[]){
    if(!(r.wear>0)||!motor(r.type)||!close(r.x,r.z))continue
    yield {id:'r'+r.id,type:r.type,wear:r.wear,front:r.crush?.[0],x:r.x,y:floor(r.x,r.z),z:r.z,fx:-Math.sin(r.a||0),fz:-Math.cos(r.a||0)}
  }
  for(const o of G.fallen?.()||[])if(close(o.x,o.z))yield o // B2332: a crashed helicopter or plane
}
onFrame(505,dt=>{
  const city=!w.game&&p.room==='city',cam=camera.position
  // The wind the drifting puffs are born into, here and now.
  const [bx,bz]=windAt(G.wind??.45,cam.x,cam.z);breeze[0]=bx;breeze[1]=bz
  // Each wreck that went up since the last frame sets one burning.
  for(const k of kindled.splice(0))fires.push({x:k.x,z:k.z,time:k.time,life:fireLife(today.snow?0:today.rain),seen:G.elapsed})
  if(!city){v.sources=0;return}
  const slow=simple();let n=0
  for(const s of sources()){
    n++
    const fire=s.wear>=3?fires.find(f=>near(f,s)):null
    if(fire)fire.seen=G.elapsed
    const d=Math.hypot(s.x-cam.x,s.z-cam.z),spot=engine(s.type),x=s.x+s.fx*spot.ahead,z=s.z+s.fz*spot.ahead,y=s.y+spot.up+(s.front>=1||s.wear>=1&&s.wear<3?.28:0) // B1783: out over the folded bonnet, not under it
    for(const [kind,rate] of fumes(s.wear,fire?G.elapsed-fire.time:null,fire?.life,s.front,s.haze)){
      const key=s.id+kind,got=(due.get(key)||0)+rate*share(d,slow)*dt,k=Math.min(4,Math.floor(got))
      due.set(key,got-k)
      for(let i=0;i<k;i++)puff(kind,x,y,z,0,0,kind==='flame'?1:s.wear>=3?1.2:.8)
      v.made[kind]=(v.made[kind]||0)+k
    }
  }
  v.sources=n
  // A fire with no wreck left by it (repaired, towed, sunk) goes out, and old ones are forgotten.
  for(let i=fires.length;i--;)if(G.elapsed-fires[i].seen>2&&G.elapsed-fires[i].time>1||G.elapsed-fires[i].time>fires[i].life+600)fires.splice(i,1)
  if(due.size>400)due.clear()
},{turn:true})
testApi({blaze:v})
