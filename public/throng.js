// B1475: which of the street walkers (road-art.js) are out now. Twice a second every walker's need is weighed against
// the density at its stretch for the city clock, weekday, season and weather (throng-rules.js); the quality tier's
// cap then keeps out those that need it most. A walker comes out or goes in only away from the player (going in also
// behind the camera or in the fog), or after a while at the latest, so hardly anybody pops up in front of anyone.
// city.js calls throngs() every frame before the traffic moves; `crowd` counts for the tests.
import {density,gate,cap} from './throng-rules.js'
import {weekday} from './piro-rules.js'
import {now as calendar} from './season.js'
import {today} from './weather.js'
import {live as weather,factor,riders} from './weather-npc-rules.js' // B1198
import {G,net,testApi} from './game.js'

// out: walkers out; loaded: all the tiles' walkers that have a need; scale: the cap's share (1 while under it);
// posed and simple: walkers whose limbs were posed and those that only moved, in the last frame; far: drawn as a
// plain figure in the last picture (unseen.js).
export const crowd={out:0,loaded:0,cap:0,scale:1,posed:0,simple:0,far:0,frame:{posed:0,simple:0}}
// How near the player a change waits for, and for how long at most.
export const sight=80,patience=20
// The hour, weekday, season and weather the crowd was last weighed for (throng-rules.js density), also for chats.js.
export const at={minutes:720,season:calendar.season,rain:0,snow:false,day:3}
let next=0
const ratios=[],dens=new Map()
export function throngs(all,time,px,pz){
  crowd.posed=crowd.frame.posed;crowd.simple=crowd.frame.simple;crowd.frame.posed=crowd.frame.simple=0
  if(time<next&&time>next-2)return
  next=time+.5
  const tiles=[...all]
  Object.assign(at,{minutes:G.minutes??720,season:calendar.season,rain:today.snow?0:today.rain||0,snow:!!today.snow&&today.rain>.15,
    day:net?.now?weekday(net.now(),net.epoch):3})
  ratios.length=0;dens.clear()
  for(const t of tiles)for(const rec of t.walkers){
    if(rec.need==null)continue
    let d=dens.get(rec.spot)
    // B1198: on top, the smoothed weather of the shared clock (weather-npc-rules.js factor): a clear warm day brings
    // a few more out, rain, snowfall and mist keep more in and they come back gradually; fewer ride in snow and rain.
    if(d===undefined)dens.set(rec.spot,d=density(rec.spot,at)*factor(weather.density))
    const here=rec.mount?d*riders(weather.mood):d
    rec.ratio=here>0?rec.need/here:Infinity
    ratios.push(rec.ratio)
  }
  const most=cap(G.quality),scale=gate(ratios,most)
  let out=0
  for(const t of tiles)for(const rec of t.walkers){
    if(rec.need==null){out++;continue}
    const want=rec.ratio<scale
    if(rec.on===undefined)rec.on=want
    if(want!==rec.on&&!rec.talking){
      rec.since??=time
      // Going in: out of the picture or far off. Coming out: where its route has it now, far off.
      const q=rec.on?rec.actor.position:rec.route?.(time),away=!q||Math.hypot(q.x-px,q.z-pz)>sight||rec.on&&rec.actor.userData.unseen
      if(away||time-rec.since>patience){rec.on=want;rec.since=null}
    }else rec.since=null
    if(rec.on)out++
  }
  Object.assign(crowd,{out,loaded:ratios.length,cap:most,scale})
}
testApi({crowd})
