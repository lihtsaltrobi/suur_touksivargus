import {hulls} from './thing-rules.js'
import {heavy} from './trucks-rules.js'

// B1352: each car sees the same start-of-frame positions, even after its
// neighbours move. Pool only numeric snapshots so an unloaded tile can go.
export function trafficObstacles(out,pool,players,tiles){
  out.length=0;frame++
  for(const p of players)out.push(p)
  let n=0
  for(const t of tiles){
    for(const {actor} of t.walkers)out.push(actor.position)
    for(const {actor,stolen,type,crash,speed,queued,mv} of t.cars)if(!stolen){
      const car=pool[n++]??={ride:true,flow:true}
      const {x,y,z}=actor.position
      car.x=x;car.y=y;car.z=z;car.a=actor.rotation.y
      car.v=speed||0;car.queued=!!queued // B1192: its speed for the car behind (jams-rules.js follow), and whether it waits in a queue
      // B1191: where a car blinking to change lanes goes (overtake-rules.js scanLane), so no two go for one gap.
      if(mv?.sig){const d=mv.to-mv.shift,a=actor.rotation.y;car.tx=x+Math.cos(a)*d;car.tz=z-Math.sin(a)*d}else if(car.tx!==undefined)car.tx=car.tz=undefined
      // B1193: a wreck (accident.js) is no flow of traffic: nobody pushes past it or sidesteps it as oncoming.
      car.flow=!crash;if(crash)car.hard=true;else if(car.hard)delete car.hard
      if(heavy(type))car.half=hulls[type].size[1]/2;else if(car.half)delete car.half // B1396
      out.push(car)
    }
  }
}

// Clearance and sidestep both ignore everything beyond 14 m on either axis.
// The car can be displaced from its lane. Keep both windows, in the original order.
// B1701: every car of the tiles asks this every frame; going through all obstacles each time grew with the square of
// the traffic. A grid of CELL m squares (indices into obstacles), made once a frame, gives the few near ones; walkers
// move a few centimetres between the cars' calls, so the cells looked at reach SLACK m past the window.
let frame=0,built=-1,of=null,size=-1
const CELL=16,SLACK=2,cells=new Map(),found=[],cellKey=(i,j)=>i*65536+j
function index(obstacles){
  cells.clear();built=frame;of=obstacles;size=obstacles.length
  for(let k=0;k<obstacles.length;k++){
    const p=obstacles[k],key=cellKey(Math.floor(p.x/CELL),Math.floor(p.z/CELL))
    const list=cells.get(key);if(list)list.push(k);else cells.set(key,[k])
  }
}
export function nearbyTraffic(obstacles,car,lane,out){
  const left=Math.min(car.x,lane.x)-14,right=Math.max(car.x,lane.x)+14
  const top=Math.min(car.z,lane.z)-14,bottom=Math.max(car.z,lane.z)+14
  out.length=0
  if(obstacles.length<64){
    for(const p of obstacles)if(p.x>=left&&p.x<=right&&p.z>=top&&p.z<=bottom)out.push(p)
    return out
  }
  if(built!==frame||of!==obstacles||size!==obstacles.length)index(obstacles)
  found.length=0
  for(let i=Math.floor((left-SLACK)/CELL);i<=Math.floor((right+SLACK)/CELL);i++)
    for(let j=Math.floor((top-SLACK)/CELL);j<=Math.floor((bottom+SLACK)/CELL);j++){const list=cells.get(cellKey(i,j));if(list)for(const k of list)found.push(k)}
  // In the original order of obstacles, as the clearance and the sidestep expect.
  found.sort((a,b)=>a-b)
  for(const k of found){const p=obstacles[k];if(p.x>=left&&p.x<=right&&p.z>=top&&p.z<=bottom)out.push(p)}
  return out
}

// Return a safe distance along the current lane, measured from the bumper.
// Only obstacles on the same road level and ahead of us count.
// pushing (patience below): crossing and oncoming traffic is let be, but never a player, a pedestrian or
// the queue ahead. van: true for a van, or how far any other vehicle reaches ahead of its middle, in metres.
// B1192: a stop line at a red light (jams.js) has `stop`: a car whose middle is closer to it than that goes on.
// ahead.p is whatever the last call found nearest, for the car's following speed and whether it queues.
export const ahead={p:null}
export function clearance(origin,yaw,van,obstacles,pushing=false,bold=1){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  let gap=Infinity
  ahead.p=null
  for(const p of obstacles){
    const x=p.x-origin.x,z=p.z-origin.z
    if(Math.abs(x)>14||Math.abs(z)>14||Math.abs(p.y-origin.y)>1.65)continue
    if(pushing&&p.flow&&!p.hard&&Math.cos(p.a-yaw)<.8)continue
    // B1001: the road a bus or tram is about to cover only stops a car crossing it; one alongside
    // or behind keeps its gap to the body itself.
    if(p.claim&&Math.abs(Math.cos(p.a-yaw))>.7)continue
    const along=x*dx+z*dz
    if(along<=0||Math.abs(x*dz-z*dx)>(p.ride?1.99:1.43)||p.stop!==undefined&&along<p.stop*(p.stop>5?bold:1))continue // B1189: bold scales the amber reach (11 m), not the red one (2.6 m, jams-rules GO)
    const g=along-(typeof van==='number'?van:van?2.55:2.22)-(p.half??(p.ride?2.4:.38))-.65
    if(g<gap){gap=g;ahead.p=p}
  }
  return Math.max(0,gap)
}

// B937: how far a traffic car at this lane position should move to its right (or left, below zero)
// to let an oncoming car or bus by. Two lanes of a split road can overlap, and without this both
// wait for each other for good. Only traffic itself (flow) counts, never a player.
export function sidestep(origin,yaw,obstacles){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  let shift=0
  for(const p of obstacles){
    if(!p.flow)continue
    const x=p.x-origin.x,z=p.z-origin.z
    if(Math.abs(x)>14||Math.abs(z)>14||Math.abs(p.y-origin.y)>1.65||Math.cos(p.a-yaw)>-.6)continue
    const along=x*dx+z*dz,right=z*dx-x*dz
    if(along<-5||along>13||Math.abs(right)>=2.15)continue
    const move=right>.8?right-2.15:right+2.15
    if(Math.abs(move)>Math.abs(shift))shift=move
  }
  return shift
}

// B950: two cars that cross at a junction can wait for each other for good. One that has stood still for
// `wait` seconds pushes on for a few; the waits differ from car to car, so only one of them goes.
export function patience(wait){
  let stood=0,until=-Infinity
  return {
    pushing:time=>time<until,
    stand(time,dt,gap){
      if(gap>=.15||time<until){stood=0;return}
      stood+=dt
      if(stood>=wait){stood=0;until=time+4}
    }
  }
}

export function travelSpeed(speed,dt,gap){
  if(dt<=0)return speed
  return Math.min(7,speed+dt*3.2,Math.sqrt(10*gap),gap/dt)
}

// Resolve a person against an already placed neighbour. Never change a
// remote player's position or push someone through a solid wall.
export function separate(p,q,blocked,sign=1){
  const dx=p.x-q.x,dz=p.z-q.z,d2=dx*dx+dz*dz
  if(d2>=.72*.72||Math.abs(p.y-q.y)>1.55)return
  const d=Math.sqrt(d2)
  const x=q.x+(d?dx*.72/d:sign*.72),z=q.z+(d?dz*.72/d:0)
  if(!blocked(x,z)){p.x=x;p.z=z}
  else if(!blocked(x,p.z))p.x=x
  else if(!blocked(p.x,z))p.z=z
}

// B1016: a car held up for `wait` seconds by something that does not move drives round it and back into
// its lane. Offsets are metres to the right of the lane, like sidestep's. free(side,ahead): no wall there.
export function detour(wait){
  let past=null,side=0,stood=0,since=0,tries=0
  return {
    get on(){return past},
    // lane: where the car would be in its lane; aside: how far it is from there; gap: clearance().
    // Returns the offset to steer for, or null when the lane is fine.
    aim(dt,lane,yaw,aside,gap,obstacles,free){
      const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
      const seen=p=>{const x=p.x-lane.x,z=p.z-lane.z;return {p,along:x*dx+z*dz,right:z*dx-x*dz}}
      stood=gap<.15?stood+dt:0
      if(!past&&stood<wait)return null
      // B1192: a red light's stop line is no hindrance to drive round.
      const near=obstacles.filter(p=>p.stop===undefined&&Math.abs(p.x-lane.x)<32&&Math.abs(p.z-lane.z)<32&&Math.abs(p.y-lane.y)<1.65).map(seen)
        .filter(q=>Math.hypot(q.along,q.right-aside)>.6) // not the car itself
      // Whoever waits right behind in the same lane is no hindrance.
      const clear=(to,from,ahead,but)=>near.every(q=>q.p===but||q.along<from||q.along>ahead||q.along<0&&Math.abs(q.right-aside)<1.5||Math.abs(q.right-to)>(q.p.ride?2:1.45))
      if(past){
        const q=seen(past);since+=dt
        // In a bend the lane swings towards what is being passed, so the room is kept from there.
        if(q.along>-3&&q.along<12)side=Math.max(-5.5,Math.min(5.5,q.right+past.room))
        if((q.along<-5.5||Math.abs(q.along)>30||since>25)&&clear(0,-4,10)||since>40)past=null
        return past&&side
      }
      const by=near.filter(q=>q.along>0&&q.along<10&&Math.abs(q.right-aside)<2).sort((a,b)=>a.along-b.along)[0]
      stood=wait-1 // look again in a second when there is no room
      // B1192: nor is a queue that waits at a light: nobody overtakes it on the wrong side.
      if(!by||by.p.queued){tries=0;return null}
      const room=by.p.ride?2.4:1.9,far=Math.max(6,16-3*tries++)
      // The middle of the road first, with a look at who is coming, then the kerb side.
      for(const [to,ahead] of [[by.right-room,by.along+far],[by.right+room,by.along+Math.min(9,far)]]){
        if(Math.abs(to)>4.8||!clear(to,-6,ahead,by.p)||!free(to,by.along+6))continue
        past={x:by.p.x,y:by.p.y,z:by.p.z,ride:!!by.p.ride,room:to-by.right};side=to;since=stood=tries=0
        return side
      }
      return null
    }
  }
}
