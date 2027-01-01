// topple-core.js: B2327: a tumble of topple-rules.js worked out by the compiled physics (phys.js) in a world of its own: the things near the blow,
// the ground and the houses as they come near them (phys-land.js). Every thing has its shape, weight and what it is made of, and all push each other.
// The way of each is noted as before, sent as before and played by every page as before. Pure.
import {kinds,STEP} from './phys.js'
import {landOf} from './phys-land.js'
import {limits,note,here,spinFrom,groundOf,sample,matrix} from './topple-rules.js'

const was={p:[0,0,0],q:[0,0,0,1],done:false,hit:0},shapes=new WeakMap(),near=.6,still=[0,0]
// A ride that stands on its stand, and what it takes to tip it over that: the blow's turn against the lift of its weight.
const onStand=b=>b.stand>0&&!b.flies&&1-2*(b.q[0]**2+b.q[2]**2)>.95
function gives(b,by,j){
  if(!b.free)return j*j/2000/by.mass>=b.holds
  const high=b.half[1],turn=j*by.mass/(b.mass+by.mass)
  return (turn*high)**2/2/(b.mass*high*high*1.33)>b.mass*9.81*(Math.hypot(high,b.stand)-high)
}
// One picture's steps: answers how far it is (s) after each step, and at the end {steps, time, ground}.
// More may join while it goes on (topple-steps.js): what is new in `bodies` has no id yet, its t0 is when it came; what is no longer there is dropped.
export function* fallen(phys,bodies,{height,walls,rubAt,cache,water=null,drift=null,state={}}){
  const world=phys.world(),first=bodies.find(b=>b.moving),ground=groundOf(height,first.p[1]+.5)
  try{
    const land=landOf(world,{height,walls,rubAt,cache}),ids=[],groups=new Map(),hull=b=>{
      let s=shapes.get(b.points);if(!s)shapes.set(b.points,s=[kinds.hull,b.points.length,...b.points.flat()])
      return world.shape(s)
    }
    const group=b=>{if(!b.group)return 0;if(!groups.has(b.group))groups.set(b.group,groups.size%31+1);return groups.get(b.group)}
    // Put into the world: one that moves or that any push moves, or one that stands fast (bolted, or on a way of its own) until a blow frees it.
    const put=(b,led,asleep=false)=>{
      if(b.shape===undefined)b.shape=hull(b)
      if(b.id!==undefined){ids[b.id]=undefined;world.drop(b.id)}
      b.led=led
      b.id=world.body({shape:b.shape,kg:b.mass,at:b.p,q:b.q,v:b.v,w:b.w,rub:b.rub,bounce:b.bounce,slow:.02,calm:.4,fast:!led&&!asleep,asleep,led,tells:true,holds:b.mass*60,roll:0,centred:true,group:group(b)})
      ids[b.id]=b;b.sea=undefined
      if(!led)wets(b,0)
    }
    // B2357: the water under it, if there is any: what lies or swims there asleep has it too, for when something wakes it. The surface drifts with
    // the wind (drift), less and less, so that all comes to rest.
    const wets=(b,late)=>{
      const w=water?.(b.p[0],b.p[2]);if(!w&&!b.sea)return
      const on=Math.max(0,1-late/3),[dx,dz]=drift||still
      world.water(b.id,w?.level,b.mass/b.dense,dx*on,dz*on);b.sea=!!w&&b.p[1]-b.r<w.level
    }
    const own=(b,t)=>t-(b.t0||0) // how long since it came
    const wake=(b,t)=>{b.air=false;note(b,own(b,t));b.moving=b.woke=true;b.ended=0;b.still=0}
    for(const b of bodies){if(!b.moving&&b.way)here(b,0);note(b,0)}
    let t=0,steps=0,came=0
    function* enter(){
      for(const b of ids)if(b&&!bodies.includes(b)){ids[b.id]=undefined;world.drop(b.id);b.id=undefined}
      for(const b of [...bodies])if(b.id===undefined){
        if(b.moving)for(const _ of land.round(b.p[0],b.p[2],b.r+near))yield t
        b.footed=b.moving
        b.flies=!!b.way&&!b.moving&&b.way.end>b.since
        put(b,!b.moving&&(b.flies||!b.free||onStand(b)),!b.moving)
        if(b.moving)came=Math.max(came,b.t0||0)
      }
    }
    yield* enter()
    yield 0
    // Whether it touches the ground with three of its points, or lies on another one, which cannot be told here: then its height over the ground says so.
    const stands=b=>{
      let on=0;matrix(b.q,b.m)
      for(const [x,y,z] of b.points){const m=b.m,h=b.p[1]+m[3]*x+m[4]*y+m[5]*z-ground(b.p[0]+m[0]*x+m[1]*y+m[2]*z,b.p[2]+m[6]*x+m[7]*y+m[8]*z).h;if(h<.04&&++on>2)return true}
      return false
    }
    const freed=[]
    const row=(id,x,y,z,qx,qy,qz,qw,vx,vy,vz,wx,wy,wz)=>{
      const b=ids[id];if(!b||b.led)return
      const fell=(vy-b.v[1])/STEP
      // One that only settles by a hair where it stands has not moved.
      if(!b.moving&&(Math.hypot(vx,vz)>.35||Math.hypot(x-b.from[0],z-b.from[1])>.03||Math.abs(qx*b.q[0]+qy*b.q[1]+qz*b.q[2]+qw*b.q[3])<.9995))wake(b,Math.max(0,t-STEP))
      b.p[0]=x;b.p[1]=y;b.p[2]=z;b.q[0]=qx;b.q[1]=qy;b.q[2]=qz;b.q[3]=qw
      b.v[0]=vx;b.v[1]=vy;b.v[2]=vz;b.w[0]=wx;b.w[1]=wy;b.w[2]=wz
      b.air=fell<-8.5 // only its weight pulls at it: it flies
    }
    const blow=(a,b,j,x,y,z)=>{
      const A=ids[a],B=ids[b]
      for(const [o,other] of [[A,B],[B,A]]){
        if(!o)continue
        const v=j/o.mass;if(v>1.2)o.hit=Math.max(o.hit,v)
        // The hardest one, and from which side of it as it lay (rides.js: the dents).
        if(v>1.2&&v>(o.worst||0)){const X=x-o.p[0],Y=y-o.p[1],Z=z-o.p[2],m=matrix(o.q,o.m)||o.m;o.worst=v;o.side=[m[0]*X+m[3]*Y+m[6]*Z,m[2]*X+m[5]*Y+m[8]*Z]}
        // What is bolted down holds until the blow is stronger than its bolts.
        if(o.led&&other&&!other.led&&(o.flies||gives(o,other,j)))freed.push([o,other,j])
      }
    }
    while(t-came<limits.time&&t<limits.long||t<limits.long&&bodies.some(b=>b.moving&&(b.v[1]<-.15||b.sea))){ // what still falls over then may lie down
      yield* enter()
      for(const b of bodies){
        if(b.id===undefined)continue
        // What sleeps gets its ground when something comes near it: most of what stands about is never reached.
        if(!b.footed&&bodies.some(o=>o.moving&&Math.hypot(o.p[0]-b.p[0],o.p[2]-b.p[2])<o.r+b.r+1+Math.hypot(o.v[0],o.v[2])*.12)){
          b.footed=true;for(const _ of land.round(b.p[0],b.p[2],b.r+near))yield t
        }
        if(b.flies){
          here(b,own(b,t)+STEP);world.put(b.id,b.p,b.q)
          if(b.way.end<=b.since+own(b,t)){b.flies=false;b.v.fill(0);b.w.fill(0);b.moving||put(b,!b.free||onStand(b),b.free)} // its own way is over: it lies there
        }else if(b.moving)for(const _ of land.round(b.p[0]+b.v[0]*STEP*2,b.p[2]+b.v[2]*STEP*2,b.r+near))yield t
      }
      world.step(1,row);t+=STEP;steps++;world.hits(blow)
      for(const [b,by,j] of freed.splice(0)){
        if(!b.led)continue
        if(b.flies){b.flies=false;const h=b.way.end>b.since+own(b,t)?.02:0;if(h){sample(b.way,b.since+own(b,t)-h,was);for(let i=0;i<3;i++)b.v[i]=(b.p[i]-was.p[i])/h;spinFrom(was.q,b.q,h,b.w)}}
        // It leaves along the line from the one that met it. That one was thrown back as by a wall: what a free body would not have
        // given it, it gets again.
        const x=b.p[0]-by.p[0],z=b.p[2]-by.p[2],l=Math.hypot(x,z)||1,v=Math.min(j/(b.mass+by.mass),limits.speed),k=v*by.mass/l
        wake(b,t);b.v[0]+=x/l*v;b.v[2]+=z/l*v;put(b,false);if(by.id!==undefined)world.push(by.id,[x*k,0,z*k],by.p)
      }
      let any=false
      for(const b of bodies){
        if(!b.moving||b.id===undefined)continue
        // On a street it would slide on for long: what lies about brakes it more the farther it has gone, and all ends in time.
        const gone=Math.hypot(b.p[0]-b.from[0],b.p[2]-b.from[1])/b.reach,late=own(b,t)>limits.calm&&steps%6===0&&(b.sea&&b.dense<1000||stands(b))?own(b,t)-limits.calm:0 // not what still tips over or goes to the bottom
        if(steps%6===0&&water)wets(b,own(b,t))
        if(steps%6===0&&(gone>.3||own(b,t)>limits.calm))world.damp(b.id,.02+Math.max(0,gone-.3)**2*9+late*1.6,.4+late*2+gone)
        b.still=b.v[0]**2+b.v[1]**2+b.v[2]**2<.012&&b.w[0]**2+b.w[1]**2+b.w[2]**2<.05?b.still+(stands(b)?STEP:b.sea?STEP/2:STEP/5):0 // on two points it still tips over, slowly
        if(b.still<.25)any=true
        if(b.still<.3)note(b,own(b,t))
        b.ended=t
      }
      yield t
      if(!any&&!bodies.some(b=>b.id===undefined&&b.moving))break
    }
    state.over=true
    for(const b of bodies)if(b.woke){if(b.still>=.25)b.moving=false;matrix(b.q,b.m)}
    return {steps,time:t,ground}
  }finally{world.free();for(const b of bodies)b.id=b.shape=undefined}
}
