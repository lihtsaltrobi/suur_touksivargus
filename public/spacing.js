import {hulls} from './thing-rules.js'
import {claims,onGround} from './long-turn.js'
import {heavy} from './trucks-rules.js'

// B1352: each car sees the same start-of-frame positions, even after its
// neighbours move. Pool only numeric snapshots so an unloaded tile can go.
// B2094: who stands talking on the road now (talk.js, road-art.js rec.still), and the prams, which reach a good metre ahead of who
// pushes them (daypart.js): records kept from frame to frame. talkNear: whether one of the first is within ALONE m of x,z.
const talks=[],prams=[],steps=[],PRAM=1.05,STEP=1.6,PASS=1.6,ALONE=80 // B2136: PASS: m before its bumper within which a car goes on
let talking=0
export function talkNear(x,z){
  for(let i=0;i<talking;i++)if(Math.abs(talks[i].x-x)<ALONE&&Math.abs(talks[i].z-z)<ALONE)return true
  return false
}
export function trafficObstacles(out,pool,players,tiles){
  out.length=0;frame++
  for(const p of players)out.push(p)
  let n=0,m=0,s=0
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
      // B2136: where one who goes over the road, or wants to, will be in a moment (step-out-rules.js): the cars stop for it there.
      if(w.asks&&w.still==null){
        const a=w.actor.rotation.y,o=steps[s++]??={x:.5,y:.5,z:.5,stop:4.2,zebra:true,pram:true,step:true}
        o.x=q.x-Math.sin(a)*STEP;o.y=q.y;o.z=q.z-Math.cos(a)*STEP;out.push(o)
      }
      if(w.still!=null&&w.onRoad(q.x,q.z)){const o=talks[talking++]??={x:.5,z:.5};o.x=q.x;o.z=q.z}
    }
    for(let i=0;i<t.cars.length;i++)if(!t.cars[i].stolen&&!t.cars[i].off){
      const {actor,type,crash,speed,queued,stuckFor,bend,halt,hold,mv,turns}=t.cars[i],{x,y,z}=actor.position
      if(turns&&!crash)claims(turns,y,out)
      const car=pool[n++]??={ride:true,flow:true,x:.5,y:.5,z:.5,a:.5,v:.5,queued:false,rests:false,bend:null,tx:undefined,tz:undefined,hard:undefined,half:undefined,seat:-1,of:null}
      car.x=x;car.y=y;car.z=z;car.a=actor.rotation.y
      car.of=t.cars[i];car.seat=car.of.seat??-1 // B1982: whose this is: a car that looks a picture or two later has moved on from here itself
      // B2388: how fast its body goes (back below 0), not how fast it means to: walkers and the others reckon with it.
      const w=t.cars[i].wheel;car.v=w?.on&&!crash?w.b[4]:speed||0;car.bend=bend||null
      // B2136: whoever stands behind something is in a queue too, whatever its head waits for: nobody goes round that, only the first
      // behind what stands there for good (a van that delivers, a wreck, a player).
      car.queued=!!queued||stuckFor>0;car.rests=!!halt||hold>0 // B1192: its speed for the car behind (jams-rules.js follow), and whether it waits in a queue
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
  if(obstacles.length<64||!(right-left<800&&bottom-top<800)){ // one whose place went astray: no walk over millions of squares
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
// B2136: a car looks along the way it will drive (bend: its lane some metres on, numbers only, kept by road-art.js), not straight
// ahead: one that turned saw the others of the street it left, and nobody in the street it turned into. A vehicle that
// stands or goes across that way reaches into it with its length, not with its middle alone. Of two that are in each other's way
// the one nearer to the place goes first; both reckon it alike, so they do not wait for each other.
// pushing 2: one that has stood for long goes on past crossing and oncoming traffic whatever is in its way.
export const ahead={p:null}
const FACING=-.85 // the cosine under which two cars meet head on and make room (sidestep); those whose ways cross let one another by
// INNER: in a bend its body goes nearer to who stands inside it than the line of its middle.
const OWN=.99,WIDE=1,INNER=.25,PUSHED=.5,LEAST=.25
// The way of a car on along its path (traffic.js), its lane at x, z going a; off: metres it keeps to the right of it.
const LOOKS=[5,10],STRAIGHT=.35
// keep: B2388: tell it also where its way is straight (it steers for another line of it).
// behind: m its body is behind its place by the clock.
const soon={x:0,z:0,dx:0,dz:0,pace:1},later={x:0,z:0,dx:0,dz:0,pace:1}
export function wayOn(bend,path,speed,lane,off,keep=false,behind=0){
  bend.on=false
  if(path.phase+(LOOKS[1]-behind)/speed>path.ends)return
  const q=path.on(LOOKS[1]-behind,later)
  const x=q.x-lane.x,z=q.z-lane.z
  if(!keep&&Math.abs(x*Math.cos(lane.a)-z*Math.sin(lane.a))<STRAIGHT)return
  const m=path.on(LOOKS[0]-behind,soon)
  bend.x1=m.x-m.dz*off;bend.z1=m.z+m.dx*off
  bend.x2=q.x-q.dz*off;bend.z2=q.z+q.dx*off;bend.on=true
}
// How far a body (x, z, a its yaw, half its length, w its half width) lies ahead along a way, to its near side: from ox, oz going dx, dz and by the
// bend's two places; Infinity when it is not on it. side: how far beside the way still counts, on top of what it reaches.
function along(ox,oz,dx,dz,bend,x,z,a,half,w,side){
  const fx=-Math.sin(a),fz=-Math.cos(a);let run=0
  for(let k=0;;k++){
    let left=Infinity,ux=dx,uz=dz
    if(bend?.on&&k<2){
      const tx=(k?bend.x2:bend.x1)-ox,tz=(k?bend.z2:bend.z1)-oz;left=Math.sqrt(tx*tx+tz*tz)
      if(left>LEAST){ux=tx/left;uz=tz/left}
    }
    const rx=x-ox,rz=z-oz,on=rx*ux+rz*uz,cos=Math.abs(ux*fx+uz*fz),sin=Math.abs(ux*fz-uz*fx),near=on-half*cos-w*sin
    if((k?on+half*cos+w*sin>0:on>0)&&near<left&&Math.abs(rx*uz-rz*ux)<=side+half*sin+w*cos)return run+near
    if(left===Infinity)return Infinity
    run+=left;ox+=ux*left;oz+=uz*left;dx=ux;dz=uz
  }
}
// Two ways that cross within SIGHT m of both: Infinity where they do not, where I am there first or where the other is long gone; else the metres left to
// the place where I let it by. Only one that moves is let by, so nobody waits for one that waits.
const BACK=3 // B2337: m further off one stops for a trailer that swings round behind its lorry
const GOING=.8,SIGHT=14,crossed={mine:.5,his:.5,sin:.5}
function meets(ox,oz,dx,dz,bend,px,pz,fx,fz,his){
  let run=0
  for(let k=0;k<3;k++){
    let left=SIGHT-run,ux=dx,uz=dz
    const more=bend?.on&&k<2
    if(more){
      const tx=(k?bend.x2:bend.x1)-ox,tz=(k?bend.z2:bend.z1)-oz;left=Math.sqrt(tx*tx+tz*tz)
      if(left>LEAST){ux=tx/left;uz=tz/left}
    }
    let sx=px,sz=pz,went=0,gx=fx,gz=fz
    for(let n=0;n<3;n++){
      let far=SIGHT-went,vx=gx,vz=gz
      const on=his?.on&&n<2
      if(on){
        const tx=(n?his.x2:his.x1)-sx,tz=(n?his.z2:his.z1)-sz;far=Math.sqrt(tx*tx+tz*tz)
        if(far>LEAST){vx=tx/far;vz=tz/far}
      }
      const den=ux*vz-uz*vx
      if(den>.17||den<-.17){
        const rx=sx-ox,rz=sz-oz,s=(rx*vz-rz*vx)/den,t=(rx*uz-rz*ux)/den
        if(s>=0&&s<=left&&t>=0&&t<=far){crossed.mine=run+s;crossed.his=went+t;crossed.sin=Math.abs(den);return true}
      }
      if(!on)break
      went+=far;sx+=vx*far;sz+=vz*far;gx=vx;gz=vz
    }
    if(!more)break
    run+=left;ox+=ux*left;oz+=uz*left;dx=ux;dz=uz
  }
  return false
}
function crossing(origin,dx,dz,bend,own,v,p,half){
  if(!meets(origin.x,origin.z,dx,dz,bend,p.x,p.z,-Math.sin(p.a),-Math.cos(p.a),p.bend))return Infinity
  const wide=Math.min(4,(OWN+WIDE)/crossed.sin)+(p.bend?.tows&&p.bend.on?BACK:0),mine=crossed.mine-own-wide,his=crossed.his-half-wide // to where each comes into the other's way
  if(mine<=0)return Infinity // in it already: out of it again
  if(his>0){
    const a=mine/Math.max(v,2),b=his/Math.max(p.v,2)
    if(a<b||a===b&&bend&&bend.seat<p.seat)return Infinity
    if(b+(2*(half+wide))/Math.max(p.v,2)+.4<a)return Infinity
  }else if((crossed.his+half+wide)/Math.max(p.v,2)+.4<mine/Math.max(v,2))return Infinity
  return mine
}
// B2388: whether somebody is on foot in the street a few metres ahead, beside the way of a car at p: it goes by him slowly, for he may set off any moment.
export const CAREFUL=4
export function beside(near,p,yaw){
  const s=Math.sin(yaw),c=Math.cos(yaw)
  for(let i=0;i<near.length;i++){
    const o=near[i];if(o.ride||o.claim||o.stop!==undefined||o.sweep!==undefined||o===p)continue
    const dx=o.x-p.x,dz=o.z-p.z,on=-dx*s-dz*c,right=dx*c-dz*s
    if(on>1&&on<13&&right>-3.3&&right<1.7&&Math.abs((o.y??p.y)-p.y)<1.65)return true
  }
  return false
}
// B2388: what does not move now: a car of the traffic, a piece of a bus, a player's vehicle.
export const unmoved=p=>!(Math.abs(p.v??p.pace??p.speed??0)>GOING)
const still=p=>!(Math.abs(p.flow?p.v||0:p.speed||0)>GOING)
// B2388: whether its nose is a metre or more into the road that a bus or a siren is about to cover: then it drives on out of it. It stood there, and the ambulance before it.
function inClaim(list,origin,dx,dz,own){
  for(let i=0;i<list.length;i++){
    const p=list[i];if(!p.claim||Math.abs(p.y-origin.y)>1.65)continue
    const x=p.x-origin.x,z=p.z-origin.z,cos=Math.abs(Math.sin(p.a)*dx+Math.cos(p.a)*dz);if(cos>.7)continue
    const on=x*dx+z*dz;if(on<own+.27&&on>-own-1.27&&Math.abs(x*dz-z*dx)<1.9)return true
  }
  return false
}
export function clearance(origin,yaw,van,obstacles,pushing=false,bold=1,bend=null,speed=0,skip=false){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw),own=typeof van==='number'?van:van?2.55:2.22
  let gap=Infinity
  ahead.p=null;let into=null,off=null,passes=null
  for(const p of obstacles){
    const x=p.x-origin.x,z=p.z-origin.z
    if(Math.abs(x)>14||Math.abs(z)>14||Math.abs(p.y-origin.y)>1.65)continue
    // B1001: the road a bus or tram is about to cover only stops a car crossing it; one alongside
    // or behind keeps its gap to the body itself.
    if(p.claim&&(Math.abs(Math.cos(p.a-yaw))>.7||(passes??=inClaim(obstacles,origin,dx,dz,own))))continue
    if(skip&&p.ride&&!p.claim&&p.stop===undefined&&p.sweep===undefined&&unmoved(p))continue // B2388: met by room() of drive-rules.js
    let near
    if(p.sweep!==undefined){
      // B2369: ground a long lorry needs for its turn: whoever is on it already goes on.
      if(!bend||p.sweep===bend.seat||p.ground===into)continue
      if(p.ground!==off){if(onGround(p.ground,origin.x,origin.z,yaw,own-1.5)){into=p.ground;continue}off=p.ground}
      near=along(origin.x,origin.z,dx,dz,bend,p.x,p.z,yaw,1.3,1.1,.9)
    }else if(p.stop!==undefined&&!p.step){
      if(p.hx!==undefined&&p.hx*dx+p.hz*dz<.3)continue // the line of another street into the junction
      const on=x*dx+z*dz
      if(on<=0||Math.abs(x*dz-z*dx)>(van?1.6:1.43)||on<(p.stop>5?p.stop*bold:p.zebra?Math.max(p.stop,own+.6,own+speed*speed/11-1.2):p.stop))continue // B2388: who cannot stop before it any more goes on and clears the zebra, a long one too. B1189: bold scales the amber reach (11 m), not the red one (2.6 m, jams-rules GO)
      near=on-.38
    }else if(p.ride&&p.a!==undefined&&!p.claim){
      if(bend&&p.seat===bend.seat)continue // itself
      const half=p.half??2.4,free=p.flow&&!p.hard,cos=free?Math.cos(p.a-yaw):1
      if(free&&cos<.9&&pushing!==2&&(p.v||0)>GOING){
        const g=crossing(origin,dx,dz,bend,own,speed,p,half)-.65
        if(g<gap){gap=g;ahead.p=p}
      }
      // B2337: two that began in the very same place overtook each other by a millimetre in turn and stood there for good: the one with the lower seat goes.
      const same=free&&cos>.8&&bend&&x*x+z*z<1
      if(same&&bend.seat<p.seat)continue
      near=same?0:along(origin.x,origin.z,dx,dz,bend,p.x,p.z,p.a,half,WIDE,OWN)
      if(near===Infinity)continue
      // B2337: after MOST s also close by a trailer or a player that stands beside its way: two long ones wedged in a bend stood there for good.
      if(!free&&pushing===2&&still(p)&&along(origin.x,origin.z,dx,dz,bend,p.x,p.z,p.a,half,WIDE,OWN-PUSHED)===Infinity)continue
      // Those side by side in lanes that run together as well.
      if(free&&(cos<.8||near<own)){
        if(pushing&&(pushing===2||along(origin.x,origin.z,dx,dz,bend,p.x,p.z,p.a,half,WIDE,OWN-PUSHED)===Infinity))continue
        if(cos>FACING){
          const his=along(p.x,p.z,-Math.sin(p.a),-Math.cos(p.a),p.bend,origin.x,origin.z,yaw,own,WIDE,OWN)
          if(his<Infinity&&his-half>near-own)continue
        }
      }
    }else near=along(origin.x,origin.z,dx,dz,bend,p.x,p.z,yaw,p.half??(p.ride?2.4:.38),p.ride?WIDE:.38,p.ride?OWN:(van?1.6:1.43)+(bend?.on?INNER:0)-.38)
    if(p.step&&near-own<PASS)continue
    const g=near-own-.65
    if(g<gap){gap=g;ahead.p=p}
  }
  return Math.max(0,gap)
}

// B937: how far a traffic car at this lane position should move to its right (or left, below zero)
// to let an oncoming car or bus by. Two lanes of a split road can overlap, and without this both
// wait for each other for good. Only traffic itself (flow) counts, and B2337 a player's vehicle that stands there: a lorry stopped 30 cm
// over the middle of the road held up both ways for as long as it stood.
// B2136: in a bend that is asked of the way round it (bend, wayOn, which lies aside m to the right of its lane by now): straight ahead of a car that turns stands the queue of the street
// it leaves or comes into, in its own lane, and it went up the pavement at the corner to make room for that.
const CORNER=1.2
export function sidestep(origin,yaw,obstacles,bend=null,aside=0){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  let shift=0
  for(const p of obstacles){
    if(!p.flow&&!(p.ride&&p.speed!==undefined&&p.a!==undefined&&still(p)))continue
    const x=p.x-origin.x,z=p.z-origin.z
    if(Math.abs(x)>14||Math.abs(z)>14||Math.abs(p.y-origin.y)>1.65)continue
    let along=x*dx+z*dz,right=z*dx-x*dz,ux=dx,uz=dz
    if(bend?.on&&along>0){
      // On the piece of the way it stands by.
      let ox=0,oz=0,run=0
      for(let k=0;k<3;k++){
        let left=Infinity
        if(k<2){const tx=(k?bend.x2:bend.x1)-origin.x-ox,tz=(k?bend.z2:bend.z1)-origin.z-oz;left=Math.sqrt(tx*tx+tz*tz);if(left>LEAST){ux=tx/left;uz=tz/left}}
        const on=(x-ox)*ux+(z-oz)*uz
        if(on<=left){along=run+on;right=(z-oz)*ux-(x-ox)*uz+aside;break}
        run+=left;ox+=ux*left;oz+=uz*left
      }
    }
    if(-Math.sin(p.a)*ux-Math.cos(p.a)*uz>FACING)continue
    if(along<-5||along>13||Math.abs(right)>=2.15)continue
    const move=right>.8?right-2.15:right+2.15
    if(Math.abs(move)>Math.abs(shift))shift=move
  }
  // Round a corner no further than this: people stand there.
  return bend?.on?Math.max(-CORNER,Math.min(CORNER,shift)):shift
}

// B950: two cars that cross at a junction can wait for each other for good. One that has stood still for
// `wait` seconds pushes on for a few; the waits differ from car to car, so only one of them goes.
// B2136: pushing answers 1 then, and 2 once it has stood for MOST s in all but for such tries: then it goes on through whatever
// crosses or faces it, for a knot that nothing else unties.
export const MOST=20
export function patience(wait){
  let stood=0,until=-Infinity,all=0,through=-Infinity
  return {
    pushing:time=>time<through?2:time<until?1:0,
    stand(time,dt,gap,line=false){
      if(gap>=.15&&time>=until||line)all=0
      else if((all+=dt)>MOST+wait&&time>=through){all=0;through=time+6}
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

// B2136: whether a car may come onto the road at x, z: no vehicle within ROOM m, nor one that came there a moment ago, which
// the others do not see yet.
const ROOM=7,FEET=3.5,came=Array.from({length:8},()=>({x:.5,z:.5,t:-1.5}));let turn=0
// way: the heading of a lorry with a trailer (B2369), which needs room behind it too.
export function roomAt(obstacles,x,z,time,way=null){
  if(way&&!(free(obstacles,x-way[0]*6,z-way[1]*6)&&free(obstacles,x-way[0]*13,z-way[1]*13)))return false
  for(const q of came)if(Math.abs(time-q.t)<.5&&Math.abs(q.x-x)<ROOM&&Math.abs(q.z-z)<ROOM)return false
  if(!free(obstacles,x,z))return false
  // B2385: nor onto somebody who walks there.
  nearbyPeople(obstacles,x,z,FEET,wide);let walked=false
  for(let i=0;i<wide.length;i++)if(!wide[i].ride&&wide[i].stop===undefined)walked=true
  wide.length=0;if(walked)return false
  const q=came[turn=(turn+1)%came.length];q.x=x;q.z=z;q.t=time
  return true
}
function free(obstacles,x,z){
  nearbyPeople(obstacles,x,z,ROOM,wide);let yes=true
  for(let i=0;i<wide.length;i++)if(wide[i].ride){yes=false;break}
  wide.length=0
  return yes
}
// B2385: whether somebody on foot is where a long body swings as it turns: its tail comes round to the outside, over the kerb. Past them it goes at a
// walking pace (TURNING m/s), and they have the time to step aside.
export const TURNING=1.5
export function swings(p,yaw,half,near,bend){
  if(!bend.on)return false
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),dx=bend.x2-bend.x1,dz=bend.z2-bend.z1,l=Math.sqrt(dx*dx+dz*dz)||1
  if((dx*fx+dz*fz)/l>.94)return false
  const r=half+2
  for(let i=0;i<near.length;i++){
    const q=near[i];if(q.ride||q.stop!==undefined||Math.abs((q.y??p.y)-p.y)>1.65)continue
    const x=q.x-p.x,z=q.z-p.z,u=q.x-bend.x1,v=q.z-bend.z1
    if(x*x+z*z<r*r||u*u+v*v<r*r)return true
  }
  return false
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
    drop(){past=null;stood=0}, // B2388: that way round it does not get by
    // lane: where the car would be in its lane; aside: how far it is from there; gap: clearance().
    // Returns the offset to steer for, or null when the lane is fine.
    // own: half of its own length. B2108: behind a bin lorry a truck stopped so far off that it never saw what it had to go round.
    aim(dt,lane,yaw,aside,gap,obstacles,free,own=2.4){
      stood=gap<.15?stood+dt:0
      if(!past&&stood<wait)return null
      const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
      const longer=p=>Math.max(0,(p.half||2.4)-2.4)+Math.max(0,own-2.4)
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
        if((q.along<-5.5-longer(past)||Math.abs(q.along)>30||since>25)&&clear(0,-4,10)||since>40)past=null
        return past&&side
      }
      const by=near.filter(q=>q.along>0&&q.along<10+longer(q.p)&&Math.abs(q.right-aside)<2).sort((a,b)=>a.along-b.along)[0]
      stood=wait-1 // look again in a second when there is no room
      // B1192: nor is a queue that waits at a light: nobody overtakes it on the wrong side.
      // B2136: nor another car of the traffic that merely waits, for whatever it is.
      if(!by||by.p.queued||by.p.flow&&!by.p.hard&&!by.p.rests){tries=0;if(by)stood=0;return null}
      const room=by.p.ride?own>3?2.7:2.4:1.9,far=Math.max(6,16-3*tries++)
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
