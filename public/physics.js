import {falls,fallOf} from './fall-core.js'
import {landing} from './cycle-skid-rules.js'
import {T} from './art.js'
import {inside,solid} from './city.js'

export const enclosed=type=>Object.hasOwn(vehicles,type)&&!!vehicles[type].mass
export {vehicles} from './motion.js'
import {vehicles,controls,contact} from './motion.js'
import {drift} from './airborne-rules.js' // B1996
import {normalAt,split,throwDistance} from './crash.js'
import {impact as crashRule,weight} from './mass-rules.js'
import {threshold} from './crash-rules.js'
import {body,collide,own} from './collide-rules.js'
import {coming} from './police-ram-rules.js' // B1807
import {rebound,touching,springy,blowFrom,deflect} from './wall-hit-rules.js' // B956
export {crashWear} from './crash.js'
const twoWheels=type=>!enclosed(type)
// B1297: the last hit, for the sparks (sparks.js): where (x, z, inside the solid), the solid's normal towards the
// vehicle, the way it went (ux, uz) and the speeds into and along the solid (m/s). n counts the hits.
// B1147: after a hit on a vehicle that was shoved (collide-rules.js), other is that vehicle and hit the answer.
// B1807: met is the vehicle that stood in the way, shoved or not, mine the player's own speed into it and theirs its
// speed towards the player, so the police know who drove into whom.
export const lastHit={n:0,other:null,hit:null,met:null,mine:0,theirs:0}
// B1147: a vehicle still sliding from a shove, ride → {vx, vz, w}, so a second hit meets it moving (rides.js).
export const sliding=new WeakMap()

// B1359: broad phase once per frame, before the 18 cm contact steps.
// The centre travels at most travel metres. The nose and tail may turn
// through any angle, and inside() expands both local axes of a rotated box.
export function sweepWalls(p,walls,travel,length,r){
  const reach=travel+length,boxReach=reach+Math.SQRT2*r,polyReach=reach+r
  return walls.filter(b=>{
    if(b.h<=p.y+.32)return false
    if(b.line)return !(b.minX>p.x+polyReach||b.maxX<p.x-polyReach||
                       b.minZ>p.z+polyReach||b.maxZ<p.z-polyReach)
    // The sum of half-extents bounds either world axis for every yaw.
    const extent=boxReach+(b.w+b.d)/2
    return Math.abs(b.x-p.x)<=extent&&Math.abs(b.z-p.z)<=extent
  })
}

// B2273: whether p's vehicle stands in a railing, deeper than any contact brings it: put down there (a saved place, a ride left
// there before it was solid), its nose on one side and its tail on the other, it could move neither way. It gets off it first.
function astride(p,walls,length,r){
  const s=Math.sin(p.a),c=Math.cos(p.a),n=length>2?2:1
  for(const b of walls)if(b.rail)for(let i=-n;i<=n;i++)if(inside(b,p.x-s*length*i/n,p.z-c*length*i/n,r-.1))return true
  return false
}

// B1147: p's vehicle (body A) and the vehicle ride (body B) share the blow at cx,cz, nx,nz the normal there towards A. Answers
// p's own share, or -1 when they do not close in or the other one does not give way (shove).
function share(p,A,B,ride,cx,cz,nx,nz,ux,uz,along,shove){
  const hit=collide(A,B,cx,cz,nx,nz),theirs=B.vx*nx+B.vz*nz
  if(!hit.j||!shove(ride,hit,B,{x:cx,z:cz,nx,nz}))return -1
  const after=own(A,hit.a.vx,hit.a.vz)
  p.speed=after.speed;p.side=after.side;p.yaw=hit.a.w;delete p.move
  Object.assign(lastHit,{n:lastHit.n+1,x:cx,z:cz,nx,nz,ux,uz,normal:hit.closing,along,other:ride,hit,met:ride,mine:hit.closing-theirs,theirs})
  return hit.a.blow
}
// Whether p's vehicle stands in the vehicle q: any of its circles in any of the other's.
function overlap(p,q){
  const a=vehicles[p.ride],b=vehicles[q.type],near=(a.r+b.r)*.9
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)
    if(Math.hypot(p.x-Math.sin(p.a)*a.length*i-q.x+Math.sin(q.a||0)*b.length*j,p.z-Math.cos(p.a)*a.length*i-q.z+Math.cos(q.a||0)*b.length*j)<near)return true
  return false
}
// B1997: the rear wheel went from under the rider (motion.js, cycle-skid-rules.js): they go down and slide on the way they were
// going, and the ride with them. Answers the blow.
function spilled(p){
  const v=p.spill,a=p.a-p.slip
  delete p.spill;delete p.move
  p.hurl={speed:v*.7,a,at:Date.now(),x:p.x,z:p.z}
  p.speed=p.side=p.drift=p.skid=p.slip=0
  return landing(v)
}
const NUDGE=4 // m/s: a vehicle slower than this is held to a walking pace by whoever stands before it
// Sweep the body in small steps so a fast car cannot cross a thin wall.
// Sample the turn as well as the translation, including the rear overhang.
export function drive(p,throttle,dt,walls,nearby,options={}){
  const {r,length}=vehicles[p.ride]
  // B1996: options.air: off the ground nothing the driver does moves it.
  const turn=options.air?drift(p,throttle,options.steer||0,dt):controls(p,throttle,options.steer||0,options.brake,dt,options.grade,options.surface,options.hold,options.loose,options.pace)
  // Cars report the path they slid along this frame (forward and sideways
  // from the heading they started with); two-wheelers go along the nose.
  const [X,Y]=p.move||[p.speed*dt,0]
  if(p.spill){const down=spilled(p);if(down)return down}
  const travel=Math.hypot(X,Y),steps=Math.ceil((travel+length*Math.abs(turn))/.18)
  if(!steps)return 0
  walls=sweepWalls(p,walls,travel,length,r)
  if(astride(p,walls,length,r))walls=walls.filter(b=>!b.rail)
  // Five metres bounds a parked van's diagonal half-extent padded by r.
  // Include our own overhang and the whole step even at turbo speed.
  const range=Math.max(10,travel+length+5)
  let obstacles=nearby.filter(v=>(v.x-p.x)**2+(v.z-p.z)**2<range*range&&
    (v.y===undefined||Math.abs(v.y-p.y)<1.6)).map(v=>{
    const spec=vehicles[v.type],b=solid(v.x,v.z,spec.r*2,(spec.length+spec.r)*2,p.y+2,v.a)
    b.ride=v;return b
  })
  // B1546: the hardest blow of what gave way on the way (mass-rules.js), for the damage.
  let felt=0
  // B1396: a lorry is too long for three probes.
  const probes=length>2?[length,length/2,0,-length/2,-length]:[length,0,-length]
  const s0=Math.sin(p.a),c0=Math.cos(p.a)
  // B956: a wall changes them on the way (below), and the rest of the frame goes on from there.
  let stepX=(-s0*X-c0*Y)/steps,stepZ=(-c0*X+s0*Y)/steps,stepA=turn/steps,met=0,stood=null
  if(p.touch>dt)p.touch-=dt;else delete p.touch
  // B1996: another player's car comes by snapshots and may stand right in this one from one frame to the next.
  if(options.shove&&!twoWheels(p.ride))for(const {ride:q} of obstacles)if(typeof q.ride==='string'&&enclosed(q.type)){
    const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)
    if(d<.1||d>length+r+vehicles[q.type].length+vehicles[q.type].r||!overlap(p,q))continue
    const A=body(p.ride,{x:p.x,z:p.z,a:p.a,speed:p.speed,side:p.side||0,yaw:p.yaw||0}),B=body(q.type,{x:q.x,z:q.z,a:q.a||0,speed:q.speed||0}),go=Math.hypot(A.vx,A.vz)||1
    const blow=share(p,A,B,q,(p.x+q.x)/2,(p.z+q.z)/2,dx/d,dz/d,A.vx/go,A.vz/go,0,options.shove)
    if(blow>=0)return blow
  }
  step:for(let i=0;i<steps;i++){
    const a=p.a+stepA,dx=-Math.sin(a),dz=-Math.cos(a)
    const x=p.x+stepX,z=p.z+stepZ
    for(const offset of probes){
      const u=x+dx*offset,v=z+dz*offset
      const oldX=p.x-Math.sin(p.a)*offset,oldZ=p.z-Math.cos(p.a)*offset
      const hit=b=>b.h>p.y+.32&&inside(b,u,v,r)&&!inside(b,oldX,oldZ,r)
      const b=walls.find(hit)||obstacles.find(hit)
      if(b){
        // B920: only the speed into the wall counts as impact. A shallow
        // scrape keeps most of the speed along the wall and turns onto it.
        const speed=Math.hypot(p.speed,p.side||0),go=Math.hypot(stepX,stepZ),back=p.speed<0?-1:1,angle=go?Math.atan2(-stepX,-stepZ):p.a
        // B1384, B1546: what a lamp post, a bench or a parked scooter does is the one crash rule of mass-rules.js.
        // knock() breaks the thing, bump() sends the light vehicle flying; one that stands stops the car like a wall.
        // B1147: one vehicle on another is the shove below, even a lorry on a car, not a light thing knocked away
        // (B1996: another player's car too, ramming.js).
        const meets=b.ride&&options.shove&&!twoWheels(p.ride)&&enclosed(b.ride.type)
        const o=b.thing?b.thing!==stood&&options.knock?.(b.thing,speed,angle):b.ride&&speed&&!meets?crashRule(weight(p.ride),speed,b.ride.type,weight(b.ride.type,!!b.ride.ride)):null
        if(o&&o.gives!=='stops'&&(b.thing||options.bump?.(b.ride,o,angle))){
          if(b.thing)walls=walls.filter(w=>w.thing!==b.thing)
          else obstacles=obstacles.filter(s=>s!==b)
          if(speed){p.speed*=o.after/speed;if(p.side)p.side*=o.after/speed}
          felt=Math.max(felt,o.blow)
          Object.assign(lastHit,{n:lastHit.n+1,x:u,z:v,nx:Math.sin(p.a)*back,nz:Math.cos(p.a)*back,ux:-Math.sin(p.a)*back,uz:-Math.cos(p.a)*back,normal:speed-o.after,along:0,other:null,hit:null,met:null})
          // B1536: a rider who feels it goes down there and flies on over it.
          if(twoWheels(p.ride)&&o.blow>threshold){
            p.speed=p.side=p.yaw=0;delete p.move
            p.hurl={speed,a:angle,at:Date.now(),x:p.x,z:p.z}
            return felt
          }
          i--;continue step
        }
        if(b.thing)stood=b.thing // B956: asked once a frame, though it may touch it more than once
        const ux=go?stepX/go:-Math.sin(p.a)*back,uz=go?stepZ/go:-Math.cos(p.a)*back
        let n=normalAt(b,oldX,oldZ),[rx,rz]=touching(b,oldX,oldZ,n,r)
        // B956: a house front of many pieces: the narrow end of the next piece is no wall. Of the walls met at once the
        // one that is met most from along it comes first, of two in one line the nearer; a real corner's other wall is
        // met right after.
        if(!b.ride)for(const q of walls)if(q!==b&&hit(q)){
          const m=normalAt(q,oldX,oldZ),more=ux*m[0]+uz*m[1]-ux*n[0]-uz*n[1]
          if(more<-1e-6||ux*m[0]+uz*m[1]>-1e-6)continue
          const [mx,mz]=touching(q,oldX,oldZ,m,r)
          if(more>1e-6||Math.hypot(mx-oldX,mz-oldZ)<Math.hypot(rx-oldX,rz-oldZ))[n,rx,rz]=[m,mx,mz]
        }
        const {normal,along,into}=split(speed,ux,uz,n)
        if(p.slip&&twoWheels(p.ride)){p.speed=back*speed;p.side=p.drift=p.slip=0} // B1997: a wall ends its skid
        // B1147: a car, van or lorry that meets another vehicle shares the blow by weight (collide-rules.js): both
        // move on, each dented by its own share. shove() moves the other one and says whether it could.
        if(b.ride&&options.shove&&!twoWheels(p.ride)){
          const moving=sliding.get(b.ride)||b.ride.car&&sliding.get(b.ride.car),B=body(b.ride.type,{x:b.ride.x,z:b.ride.z,a:b.ride.a||0,speed:b.ride.speed||0,kg:b.ride.kg,ridden:!!b.ride.ride})
          if(moving)Object.assign(B,moving)
          const A=body(p.ride,{x:p.x,z:p.z,a:p.a,speed:p.speed,side:p.side||0,yaw:p.yaw||0})
          const blow=share(p,A,B,b.ride,u-n[0]*r,v-n[1]*r,n[0],n[1],ux,uz,along,options.shove)
          if(blow>=0)return Math.max(felt,blow)
        }
        // How fast what it met comes along the normal: a car that drives on ahead (below 0) is only caught up with.
        const other=b.ride?.speed||0,wall=!b.ride,theirs=other?coming(other,b.ride.a,n[0],n[1]):0
        const left=(steps-i)*dt/steps // the time still to go this frame
        let mine=normal,held=++met>12
        if(!twoWheels(p.ride)){
          // B956: the wall pushes back where it was touched (wall-hit-rules.js): off it, along it and round.
          const sa=Math.sin(p.a),ca=Math.cos(p.a),side=p.side||0
          const o=rebound(p.ride,p.x,p.z,-sa*p.speed-ca*side,-ca*p.speed+sa*side,p.yaw||0,rx,rz,n[0],n[1],-Math.sin(b.ride?.a||0)*other,-Math.cos(b.ride?.a||0)*other)
          mine=o.closing-theirs
          p.speed=-sa*o.vx-ca*o.vz;p.side=-ca*o.vx+sa*o.vz;p.yaw=o.w
          stepX=o.vx*left/(steps-i);stepZ=o.vz*left/(steps-i);stepA=o.w*left/(steps-i)
        }else if(into<Math.sin(deflect.most)&&along>.3&&speed){
          // The wall turns the wheel: the ride goes on along it while its heading comes round.
          const tx=(ux+into*n[0])*speed/along,tz=(uz+into*n[1])*speed/along
          const want=Math.atan2(-tx*back,-tz*back)-p.a,off=Math.atan2(Math.sin(want),Math.cos(want))
          const da=Math.sign(off)*Math.min(Math.abs(off),deflect.turn*left)
          p.speed*=Math.exp(-deflect.loss*Math.abs(da))
          const go=Math.abs(p.speed)*left/(steps-i)
          stepX=tx*go;stepZ=tz*go;stepA=da/(steps-i)
        }else{
          const closing=Math.max(0,normal+theirs)
          p.speed=back*(Math.max(0,-theirs)-springy(closing)*closing)
          stepX=stepZ=stepA=0
        }
        // Touching again though it now only slides along the wall: a hair off it.
        stepX+=n[0]*.004*(met-1)/(steps-i);stepZ+=n[1]*.004*(met-1)/(steps-i)
        delete p.move
        // The blow is its own speed into it, as before, less what the other one drives on ahead.
        const blow=Math.max(0,mine+Math.min(0,theirs))
        // It touches still: only a new blow counts (sound, dent, a rider thrown), a scrape goes on quietly.
        const fresh=blow>=blowFrom&&!(twoWheels(p.ride)&&p.touch>0&&blow<threshold)
        p.touch=.15
        // Wedged between two walls: no farther this frame.
        if(held){p.speed*=.5;p.side*=.5;p.yaw*=.5;stepX=stepZ=stepA=0}
        // A rider flies on over a vehicle, but off a wall only along it, with a little bounce.
        if(twoWheels(p.ride)&&fresh){
          const bounce=.25*normal,k=wall?into+bounce/speed:0
          p.hurl={speed:wall?Math.hypot(along,bounce):speed,a:Math.atan2(-ux-n[0]*k,-uz-n[1]*k),at:Date.now(),x:p.x,z:p.z}
        }
        if(fresh||along>3)Object.assign(lastHit,{n:lastHit.n+1,x:u,z:v,nx:n[0],nz:n[1],ux,uz,normal:blow,along,other:null,hit:null,met:b.ride||null,mine,theirs})
        if(fresh)felt=Math.max(felt,blow)
        if(!stepX&&!stepZ&&!stepA)return felt
        i--;continue step
      }
    }
    p.x=x;p.z=z;p.a=a
    for(const walker of options.walkers||[]){
      const impact=contact(p,walker)
      if(!impact)continue
      options.onContact?.(walker,impact)
      // At walking pace the car keeps rolling and nudges the person along. B2451: at more than that it goes on by the one
      // crash rule: a person weighs little, and one it only brushes past takes nothing of its speed (a car at 50 km/h had
      // dropped to 9 at the brush of a shoulder, without a blow to be seen).
      const went=Math.abs(p.speed),nudge=impact.strength<3&&went<NUDGE,left=nudge?1:1-(1-crashRule(weight(p.ride),went,'person').after/(went||1))*Math.min(1,impact.strength/(went||1))
      if(p.side)p.side*=left
      if(twoWheels(p.ride)&&impact.strength>=3)p.hurl={speed:Math.abs(p.speed),a:p.a+(p.speed<0?Math.PI:0),at:Date.now(),x:p.x,z:p.z}
      p.speed=nudge?Math.sign(p.speed)*Math.min(went,2.5):twoWheels(p.ride)&&impact.strength>=3?0:p.speed*left
      return felt
    }
  }
  return felt
}

// B920: a rider thrown off a two-wheeler flies on along the crash path, as
// far as the speed carries, but stops at the first wall (slide). Returns the
// push main.js plays out on the ground; null without a fresh crash.
export function fling(p,at,walls){
  const h=p.hurl;delete p.hurl
  if(!h||Date.now()-h.at>3000)return null
  // From the saddle, not the side step off the bike, which may be past a thin wall.
  if(Number.isFinite(h.x)){p.x=h.x;p.z=h.z}
  const distance=slide({x:p.x,y:p.y,z:p.z},h.a,throwDistance(h.speed),walls)
  const reach=Math.hypot(distance.x-p.x,distance.z-p.z)
  p.fallAngle=h.a
  return reach>.05?{angle:h.a,at,duration:.35+reach*.07,distance:reach,used:0}:null
}
export function slide(position,angle,distance,walls){
  const steps=Math.ceil(distance/.12)
  for(let i=0;i<steps;i++){
    const x=position.x-Math.sin(angle)*distance/steps,z=position.z-Math.cos(angle)*distance/steps
    if(walls.some(b=>b.h>position.y+.32&&inside(b,x,z,.32)))break
    position.x=x;position.z=z
  }
  return position
}
// Simulate a short fall in the actor's local frame at fixed 60 Hz. The rigid
// torso and each independent limb follow particles joined by length constraints.
const V=T.Vector3,up=new V(0,1,0),down=new V(0,-1,0)
const limb=j=>[j.body,...j.legs,...j.shins,...j.arms,...j.forearms]
// B1810: the pose a figure has when it is hit, for tumble()'s `was`: the fall begins from it, not from standing straight.
export const stance=({userData:{joints:j}})=>({turns:limb(j).map(o=>o.quaternion.clone()),body:j.body.position.clone(),legs:j.legs.map(l=>l.position.clone())})
const rest=new V(0,.91,0),upright=new T.Quaternion(),center=new V(),way=new V(),sole=new V(),shoulderAt=new V(),turned=new T.Quaternion(),delta=new V()
// B1810: turn: which way the push goes, in radians right of the figure's own front (0 forward, π backward), with
// directed. shot: the knees give way and the body sinks where it stands, instead of being thrown. ground(x,z): the
// height there in the figure's own frame (0 where it stands), so a body lies over a kerb. was: stance().
// B1809: rolls: how many times the body, once down, rolls over itself towards the figure's front (one who jumped out of
// a car, lying across its way). soft: the share of the push, for one who goes with it.
export function tumble(since=0,directed=false,{turn=0,shot=false,ground=null,was=null,rolls=0,soft=1,place=null}={}){
  // The fall timestamp travels in snapshots. Sample only at creation so a
  // spectator joining halfway through reconstructs exactly the same motion.
  let seed=Math.floor(since)>>>0
  function draw(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  // B2328: by the compiled physics once that is here; a roll out of a car stays the drawn one.
  if(falls.phys&&!rolls)return fallOf(falls.phys,draw,directed,{turn,shot,ground,was,soft,place})
  const angle=(draw()-.5)*(directed?.6:2*Math.PI)+turn
  const dx=Math.sin(angle),dz=-Math.cos(angle),force=(3.7+draw()*1.25)*(shot?.42:soft)
  const launch=shot?0:.4+draw()*.9
  const impulse=(x,y,z,along,across,vy,r)=>
    joint(x,y,z,dx*along-dz*across,vy,dz*along+dx*across,r)
  const nodes=[],links=[],back=ground&&Math.cos(angle)<.3?.06:0 // on the back or side it is thicker (a hood, a bag)
  function joint(x,y,z,vx,vy,vz,r){
    const p=new V(x,y,z)
    nodes.push({p,last:p.clone().sub(delta.set(vx,vy,vz).multiplyScalar(1/60)),r,g:0,gx:x,gz:z})
    return p
  }
  const link=(a,b)=>links.push([a,b,a.distanceTo(b)])
  const hip=impulse(0,.91,0,shot?.15:.38,0,launch,.2+back),head=impulse(0,1.81,0,force,0,launch,.24+back)
  link(hip,head)
  // Shot, both knees buckle, or by the seed one first, so the body goes down over that side.
  const first=shot?Math.floor(draw()*3)-1:0
  const limbs=[-1,1].map(side=>{
    const knee=shot?joint(side*.116,.495,0,side*.35,-.3,-(first===-side?1.1:2.6)-draw()*.5,.12):impulse(side*.116,.495,0,.4+draw(),side*.55,launch*.6,.12)
    const foot=shot?joint(side*.116,.1,0,side*.1,0,.5+draw()*.4,.1):impulse(side*.116,.1,0,-1-draw()-(back?1.6:0),side*.45,launch+draw(),.1)
    const shoulder=impulse(side*.268,1.455,0,force*.67,0,launch,.13)
    const elbow=impulse(side*.268,1.145,0,shot?draw()*.6:1+draw(),side*(shot?.7:1.6),launch,.105)
    const hand=impulse(side*.268,.8,-.065,draw()*(shot?1:3),side*(shot?.5+draw():2+draw()*2),shot?0:1+draw()*2,.11)
    link(hip,knee);link(knee,foot)
    link(hip,shoulder);link(head,shoulder);link(shoulder,elbow);link(elbow,hand)
    return {knee,foot,shoulder,elbow,hand}
  })
  link(limbs[0].shoulder,limbs[1].shoulder)
  const heel=nodes.filter(n=>limbs.some(l=>l.foot===n.p)),palm=nodes.filter(n=>limbs.some(l=>l.hand===n.p))
  let frame=0
  function step(){
    // B1810: a shoe on its side or toes takes more room than on its sole: given to the foot as the body comes down, or the
    // drawn body would hop up off its toes at the end.
    if(ground)for(const n of heel)n.r=.1+.13*Math.max(0,Math.min(1,(.75-hip.y+nodes[0].g)/.4))
    for(const n of nodes){
      const {p,last,r}=n
      delta.copy(p).sub(last).multiplyScalar(.99)
      if(p.y<=r+n.g+.001)delta.multiplyScalar(.62)
      last.copy(p);p.add(delta);p.y-=(shot?10:14)/3600
      // The ground is asked again only once a joint has moved on 8 cm.
      if(ground&&Math.abs(p.x-n.gx)+Math.abs(p.z-n.gz)>.08){n.g=ground(p.x,p.z);n.gx=p.x;n.gz=p.z}
    }
    // B1809: for the roll the arms are drawn in to the body and the legs stretched out in line with it.
    if(rolls&&frame>8){
      way.copy(head).sub(hip).normalize()
      for(const {p,last} of nodes){
        delta.copy(p).sub(hip)
        const along=delta.dot(way),down=limbs.some(l=>l.foot===p)?-.7:limbs.some(l=>l.knee===p)?-.34:along
        delta.addScaledVector(way,-along)
        const out=delta.length(),k=out>.24?-.12*(1-.24/out):0
        delta.multiplyScalar(k).addScaledVector(way,.12*Math.min(0,down-along))
        p.add(delta);last.add(delta)
      }
    }
    for(let i=0;i<6;i++){
      for(const [a,b,length] of links){
        delta.copy(b).sub(a)
        delta.multiplyScalar(.5*(1-length/Math.max(.0001,delta.length())))
        a.add(delta);b.sub(delta)
      }
      for(const {p,r,g} of nodes)p.y=Math.max(r+g,p.y)
    }
  }
  function orient(o,axis,from,to,recover,parent){
    way.copy(to).sub(from).normalize()
    if(parent)way.applyQuaternion(turned.copy(parent).invert())
    o.quaternion.setFromUnitVectors(axis,way).slerp(upright,recover)
  }
  // B1809: round the line from the hip to the head, .2 m up, lifted by whatever part of the body would be in the ground.
  // under: the share of the lift below that a body on its side does not need.
  let under=0
  const line=new V(),pivot=new V()
  function rollOver(model,age){
    const f=Math.max(0,Math.min(1,(age-.32)/.78)),on=f>0&&f<1
    under=on?Math.min(1,f/.15,(1-f)/.15):0
    line.copy(head).sub(hip).setY(0).normalize()
    // Towards the figure's front (-z), whichever side the head lies to.
    model.quaternion.setFromAxisAngle(line,on?(line.x<0?1:-1)*2*Math.PI*rolls*(1-(1-f)**1.6):0)
    pivot.copy(hip).setY(.2)
    model.position.copy(pivot).sub(way.copy(pivot).applyQuaternion(model.quaternion))
    let low=0
    if(on)for(const {p,r} of nodes)low=Math.min(low,way.copy(p).applyQuaternion(model.quaternion).y+model.position.y-r)
    model.position.y-=low
  }
  const world=new T.Quaternion()
  return (model,age)=>{
    while(frame<Math.min(78,Math.floor(age*60))){step();frame++}
    const {body,legs,shins,arms,forearms}=model.userData.joints
    const recover=T.MathUtils.smoothstep(age,1.1,1.65),before=was?1-T.MathUtils.smoothstep(age,0,.16):0
    center.copy(hip).lerp(rest,recover)
    orient(body,up,hip,head,recover)
    if(before)body.quaternion.slerp(was.turns[0],before)
    body.position.copy(center).sub(way.copy(rest).applyQuaternion(body.quaternion))
    if(before)body.position.lerp(was.body,before)
    // The shoe and fist extend past the simulated ankle and wrist. Test the
    // rendered endpoints too, including during the blend back to standing.
    let lift=0
    for(let i=0;i<2;i++){
      const {knee,foot,elbow,hand}=limbs[i],leg=legs[i],shin=shins[i],arm=arms[i],fore=forearms[i],stay=1-recover
      leg.position.copy(center);leg.position.x+=(i?1:-1)*.116
      orient(leg,down,hip,knee,recover);orient(shin,down,knee,foot,recover,leg.quaternion)
      if(before){leg.position.lerp(was.legs[i],before);leg.quaternion.slerp(was.turns[1+i],before);shin.quaternion.slerp(was.turns[3+i],before)}
      for(let z=-.24;z<.2;z+=.37){
        sole.set(0,-.49,z).applyQuaternion(shin.quaternion).add(shin.position).applyQuaternion(leg.quaternion).add(leg.position)
        lift=Math.max(lift,heel[i].g*stay-sole.y)
      }
      shoulderAt.copy(arm.position).applyQuaternion(body.quaternion).add(body.position)
      orient(arm,down,shoulderAt,elbow,recover,body.quaternion)
      if(before)arm.quaternion.slerp(was.turns[5+i],before)
      world.copy(body.quaternion).multiply(arm.quaternion)
      orient(fore,down,elbow,hand,recover,world)
      if(before)fore.quaternion.slerp(was.turns[7+i],before)
      sole.set(0,-.342,-.065).applyQuaternion(fore.quaternion).add(fore.position).applyQuaternion(world).add(shoulderAt)
      lift=Math.max(lift,palm[i].g*stay+.08-sole.y)
    }
    if(rolls){rollOver(model,age);lift*=1-under}
    body.position.y+=lift
    for(const leg of legs)leg.position.y+=lift
  }
}
// Keyboard movement as a unit vector, so a diagonal is no faster than straight ahead.
export function stride(forward,side){
  const run=Math.hypot(forward,side)
  return run?[forward/run,side/run]:[0,0]
}
