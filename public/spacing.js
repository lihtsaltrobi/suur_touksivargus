import {hulls} from './thing-rules.js'
import {heavy} from './trucks-rules.js'

// B1352: each car sees the same start-of-frame positions, even after its
// neighbours move. Pool only numeric snapshots so an unloaded tile can go.
// B2094: who stands talking on the road now (talk.js, road-art.js rec.still), and the prams, which reach a good metre ahead of who
// pushes them (daypart.js): records kept from frame to frame. talkNear: whether one of the first is within ALONE m of x,z.
const talks=[],prams=[],PRAM=1.05,ALONE=80
let talking=0
export function talkNear(x,z){
  for(let i=0;i<talking;i++)if(Math.abs(talks[i].x-x)<ALONE&&Math.abs(talks[i].z-z)<ALONE)return true
  return false
}
export function trafficObstacles(out,pool,players,tiles){
  out.length=0;frame++
  for(const p of players)out.push(p)
  let n=0,m=0
  talking=0
  for(const t of tiles){
    // B1674: nobody meets who is off the map (road-art.js puts them far away below the ground): over half of them all.
    for(let i=0;i<t.walkers.length;i++){
      const w=t.walkers[i],q=w.actor.position
      if(q.y<-50)continue
      out.push(q)
      if(w.shown==='parent'){
        const a=w.actor.rotation.y,o=prams[m++]??={x:.5,y:.5,z:.5,pram:true}
        o.x=q.x-Math.sin(a)*PRAM;o.y=q.y;o.z=q.z-Math.cos(a)*PRAM;out.push(o)
      }
      if(w.still!=null&&w.onRoad(q.x,q.z)){const o=talks[talking++]??={x:.5,z:.5};o.x=q.x;o.z=q.z}
    }
    for(let i=0;i<t.cars.length;i++)if(!t.cars[i].stolen&&!t.cars[i].off){
      const {actor,type,crash,speed,queued,mv}=t.cars[i],{x,y,z}=actor.position
      const car=pool[n++]??={ride:true,flow:true,x:.5,y:.5,z:.5,a:.5,v:.5,queued:false,tx:undefined,tz:undefined,hard:undefined,half:undefined,seat:-1}
      car.x=x;car.y=y;car.z=z;car.a=actor.rotation.y
      car.seat=t.cars[i].seat??-1 // B1982: whose this is: a car that looks a picture or two later has moved on from here itself
      car.v=speed||0;car.queued=!!queued // B1192: its speed for the car behind (jams-rules.js follow), and whether it waits in a queue
      // B1191: where a car blinking to change lanes goes (overtake-rules.js scanLane), so no two go for one gap.
      if(mv?.sig){const d=mv.to-mv.shift,a=actor.rotation.y;car.tx=x+Math.cos(a)*d;car.tz=z-Math.sin(a)*d}else if(car.tx!==undefined)car.tx=car.tz=undefined
      // B1193: a wreck (accident.js) is no flow of traffic: nobody pushes past it or sidesteps it as oncoming.
      // B1730: set, never deleted: a record that lost a field is slow to write to and leaves garbage each time.
      car.flow=!crash;if(crash)car.hard=true;else if(car.hard)car.hard=undefined
      if(heavy(type))car.half=hulls[type].size[1]/2;else if(car.half)car.half=undefined // B1396
      out.push(car)
    }
  }
}

// Clearance and sidestep both ignore everything beyond 14 m on either axis.
// The car can be displaced from its lane. Keep both windows, in the original order.
// B1701: every car of the tiles asks this every frame; going through all obstacles each time grew with the square of
// the traffic. A grid of CELL m squares (indices into obstacles), made once a frame, gives the few near ones; walkers
// move a few centimetres between the cars' calls, so the cells looked at reach SLACK m past the window.
// B1730: the grid is a chain of indices per bucket (heads, links, and the cell each stands in) in arrays kept from frame
// to frame, so making it leaves no garbage. Cells far apart share a bucket; those next to each other never do.
let frame=0,built=-1,of=null,size=-1,links=new Int32Array(1024),stands=new Float64Array(1024),found=new Int32Array(1024)
const CELL=16,SLACK=2,heads=new Int32Array(4096),cellKey=(i,j)=>i*65536+j,bucket=(i,j)=>(i&63)*64+(j&63)
function index(obstacles){
  built=frame;of=obstacles;size=obstacles.length;heads.fill(-1)
  if(size>links.length){links=new Int32Array(size*2);stands=new Float64Array(size*2);found=new Int32Array(size*2)}
  for(let k=0;k<size;k++){
    const p=obstacles[k],i=Math.floor(p.x/CELL),j=Math.floor(p.z/CELL),b=bucket(i,j)
    stands[k]=cellKey(i,j);links[k]=heads[b];heads[b]=k
  }
}
export const nearbyTraffic=(obstacles,car,lane,out)=>
{
  within[0]=Math.min(car.x,lane.x)-14;within[1]=Math.max(car.x,lane.x)+14;within[2]=Math.min(car.z,lane.z)-14;within[3]=Math.max(car.z,lane.z)+14
  return between(obstacles,out)
}
// The obstacles within r of x,z on both axes, in their original order: for a walker (give-way-rules.js swerve, B1730).
export const nearbyPeople=(obstacles,x,z,r,out)=>{within[0]=x-r;within[1]=x+r;within[2]=z-r;within[3]=z+r;return between(obstacles,out)}
// B1982: left, right, top and bottom lie in a list: given to a function each fraction is an object, four for every car.
const within=new Float64Array(4)
function between(obstacles,out){
  const left=within[0],right=within[1],top=within[2],bottom=within[3]
  out.length=0
  if(obstacles.length<64){
    for(const p of obstacles)if(p.x>=left&&p.x<=right&&p.z>=top&&p.z<=bottom)out.push(p)
    return out
  }
  if(built!==frame||of!==obstacles||size!==obstacles.length)index(obstacles)
  let n=0
  const i1=Math.floor((right+SLACK)/CELL),j1=Math.floor((bottom+SLACK)/CELL)
  for(let i=Math.floor((left-SLACK)/CELL);i<=i1;i++)for(let j=Math.floor((top-SLACK)/CELL);j<=j1;j++){
    const key=cellKey(i,j)
    for(let k=heads[bucket(i,j)];k>=0;k=links[k]){
      if(stands[k]!==key)continue
      const p=obstacles[k],x=p.x,z=p.z
      if(!(x>=left&&x<=right&&z>=top&&z<=bottom))continue
      // In the original order of obstacles, as the clearance and the sidestep expect.
      let at=n++
      while(at>0&&found[at-1]>k){found[at]=found[at-1];at--}
      found[at]=k
    }
  }
  for(let k=0;k<n;k++)out.push(obstacles[found[k]])
  return out
}

// B2094: whether a zebra near a car holds the traffic now (its waiting points stand among what is near). Nobody sets out round
// anything there: not round the walker the others wait for, nor round something else while people walk over.
export function zebraHolds(near){for(let i=0;i<near.length;i++)if(near[i].zebra)return true;return false}

// Return a safe distance along the current lane, measured from the bumper.
// Only obstacles on the same road level and ahead of us count.
// pushing (patience below): crossing and oncoming traffic is let be, but never a player, a pedestrian or
// the queue ahead. van: true for a van, or how far any other vehicle reaches ahead of its middle, in metres.
// B1192: a stop line at a red light (jams.js) has `stop`: a car whose middle is closer to it than that goes on.
// B2094: a van or a lorry is broader than a car, so somebody 1.6 m beside its middle is in its way.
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
    if(along<=0||Math.abs(x*dz-z*dx)>(p.ride?1.99:van?1.6:1.43)||p.stop!==undefined&&along<p.stop*(p.stop>5?bold:1))continue // B1189: bold scales the amber reach (11 m), not the red one (2.6 m, jams-rules GO)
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

// What stands within 32 m of a car's lane, on its level (by the grid: B1730).
const wide=[]
function around(obstacles,{x,y,z}){
  nearbyPeople(obstacles,x,z,32,wide)
  const out=wide.filter(p=>p.stop===undefined&&Math.abs(p.x-x)<32&&Math.abs(p.z-z)<32&&Math.abs(p.y-y)<1.65)
  wide.length=0
  return out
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
      stood=gap<.15?stood+dt:0
      if(!past&&stood<wait)return null
      const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
      const seen=p=>{const x=p.x-lane.x,z=p.z-lane.z;return {p,along:x*dx+z*dz,right:z*dx-x*dz}}
      // B1192: a red light's stop line is no hindrance to drive round.
      const near=around(obstacles,lane).map(seen)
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
