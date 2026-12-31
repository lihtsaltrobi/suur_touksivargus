// fall-core.js: how somebody falls, worked out by the compiled physics (phys.js): a body of nine parts with joints that bend only as far as
// one's own do, on the ground, the kerbs and the stairs there, against the walls there (B2328). physics.js tumble() gives over to it when it is
// loaded; both have the same face, (model,age) => the pose. The same seed gives the same fall on every page.
import {kinds} from './phys.js'
import {landOf} from './phys-land.js'

export const falls={phys:null} // set by topple.js once it is loaded
export const limits={frames:114,open:16,near:.5} // frames of 1/60 s till everybody lies still; how many worlds stay open; m of ground round it as it begins
const DOWN=1.1,HIP=.91,KNEE=.495,SHOULDER=1.455,ELBOW=1.145,WIDE=.116,BROAD=.268
// A figure has no ankle: standing, the shin has a heel only, or the flat of the shoe would hold it up. On the way down the toe grows out, so that who
// lies on the front lies on the toes.
const shin=(s,toe)=>[kinds.many,toe?2:1, 0,0,0,0,0,0,1,kinds.capsule,.18*s,.07*s, ...toe?[0,-.2*s,-(.03+.16*toe)*s,0,0,0,1,kinds.ball,.05*s]:[]]
// The parts as somebody stands: where the middle is, kg, the shape. side: -1 left, 1 right.
const parts=[
  {at:[0,1.2,0],kg:46,shape:s=>[kinds.many,3, 0,.12*s,0,0,0,0,1,kinds.box,.17*s,.17*s,.115*s, 0,-.2*s,0,0,0,0,1,kinds.box,.15*s,.1*s,.11*s, 0,.48*s,0,0,0,0,1,kinds.ball,.125*s]},
  ...[-1,1].flatMap(side=>[
    {at:[side*WIDE,.7,0],kg:9,shape:s=>[kinds.capsule,.12*s,.08*s]},
    {at:[side*WIDE,.25,0],kg:5,shape:s=>shin(s,0)},
    {at:[side*BROAD,1.3,0],kg:3,shape:s=>[kinds.capsule,.1*s,.055*s]},
    {at:[side*BROAD,.97,0],kg:2.4,shape:s=>[kinds.capsule,.12*s,.05*s]}
  ])
]
const TORSO=0,part=(side,k)=>1+side*4+k,THIGH=0,SHIN=1,ARM=2,FORE=3
const turn=(q,x,y,z)=>{
  const [a,b,c,w]=q,X=2*(b*z-c*y),Y=2*(c*x-a*z),Z=2*(a*y-b*x)
  return [x+w*X+b*Z-c*Y,y+w*Y+c*X-a*Z,z+w*Z+a*Y-b*X]
}
const times=([a,b,c,d],[e,f,g,h])=>[d*e+a*h+b*g-c*f,d*f-a*g+b*h+c*e,d*g+a*f-b*e+c*h,d*h-a*e-b*f-c*g]
const back=([a,b,c,d])=>[-a,-b,-c,d]
const open=[] // the falls whose world is still there, oldest first

// top, low: each part's speed at its upper and its lower end, in the figure's frame [x,y,z], from the seed (physics.js). place: where it lies:
// {x,y,z,a,scale,height(x,z,y),walls,rubAt}, or without one {height(x,z)} in the figure's own frame.
// Answers {frame, at(i): the middle and the turn of part i in the figure's frame, to(frame): goes on until then}.
export function body(phys,speeds,{x=0,y=0,z=0,a=0,scale=1,height=()=>0,walls=[],rubAt=null}={},{limp=false}={}){
  let world=phys.world()
  const land=landOf(world,{height,walls,rubAt}),yaw=[0,Math.sin(a/2),0,Math.cos(a/2)],ids=[],rows=parts.map(p=>[...p.at,0,0,0,1])
  const held=[],out=(v,s=1)=>turn(yaw,v[0]*s,v[1]*s,v[2]*s)
  const ground=(px,pz,r=limits.near)=>{for(const _ of land.round(px,pz,r));}
  ground(x,z)
  parts.forEach((p,i)=>{
    const [top,low]=speeds[i],c=out(p.at,scale),long=(i===TORSO?.9:.4)*scale,v=out(top.map((t,k)=>(t+low[k])/2)),d=top.map((t,k)=>(t-low[k])/long)
    ids[i]=world.body({shape:world.shape(p.shape(scale)),kg:p.kg,at:[x+c[0],y+c[1]+.015,z+c[2]],q:yaw,v,w:out([d[2],0,-d[0]]),rub:i%4===2?.9:.7,bounce:0,slow:.1,calm:1.5,roll:0,centred:true,jointed:true})
  })
  const on=(i,X,Y,Z=0)=>[(X-parts[i].at[0])*scale,(Y-parts[i].at[1])*scale,(Z-parts[i].at[2])*scale]
  // Muscles: one who is shot goes slack in the knees while the back still holds; one who is thrown tenses.
  const m=limp?{hip:[22,5,.5],knee:[25,7,-1.3],arm:[1,2.5,0]}:{hip:[14,7,0],knee:[10,5,-.2],arm:[7,5,.3]}
  ;[-1,1].forEach((side,n)=>{
    const [th,sh,ar,fo]=[THIGH,SHIN,ARM,FORE].map(k=>part(n,k)),limb=(i,j,X,Y,...r)=>held.push(world.limb(ids[i],ids[j],on(i,X,Y),on(j,X,Y),...r))
    limb(TORSO,th,side*WIDE,HIP,-.5,2,.5,.6,...m.hip);limb(th,sh,side*WIDE,KNEE,-2.3,.03,0,0,...m.knee)
    held.push(world.joint(ids[TORSO],ids[ar],on(TORSO,side*BROAD,SHOULDER),on(ar,side*BROAD,SHOULDER),4,m.arm[0],m.arm[1]));limb(ar,fo,side*BROAD,ELBOW,-.03,2.4,0,0,...m.arm)
  })
  const unyaw=back(yaw)
  const row=(id,px,py,pz,...q)=>{const i=ids.indexOf(id);if(i>=0)rows[i]=[...turn(unyaw,(px-x)/scale,(py-y)/scale,(pz-z)/scale),...times(unyaw,q.slice(0,4))]}
  let toe=0
  const own={
    frame:0,rows,
    to(frame){
      frame=Math.min(limits.frames,frame)
      while(world&&own.frame<frame){
        // It gives up: every muscle goes slack, and what still slides or rolls comes to rest.
        if(own.frame===48){for(const id of ids)world.damp(id,1.5,3);for(const j of held)world.muscles(j,0,limp?1:2)}
        world.step(1,row);own.frame++
        while(toe<3&&rows[TORSO][1]<.95-toe*.2){toe++;const s=world.shape(shin(scale,toe/3));world.reshape(ids[2],s);world.reshape(ids[6],s)}
        if(own.frame%6===0){const c=out(rows[TORSO],scale);ground(x+c[0],z+c[2],1)}
        if(own.frame===limits.frames)own.end()
      }
      return own
    },
    end(){world?.free();world=null;const i=open.indexOf(own);if(i>=0)open.splice(i,1)}
  }
  // Whoever is taken away in mid-fall never comes to an end by itself: the oldest is brought to it.
  open.push(own);if(open.length>limits.open)open[0].to(limits.frames)
  return own
}

const smooth=(x,a,b)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)}
// The end of a shoe and of a fist as drawn, on the shin and the forearm: none of them may be in the ground.
const ends=[[SHIN,[0,-.235,-.24]],[SHIN,[0,-.235,.13]],[FORE,[0,-.16,-.065]]]
// physics.js tumble() with the same draws from the seed: the speeds a shot, a blow or a car gives each part, and the pose at an age.
export function fallOf(phys,draw,directed,{turn:way=0,shot=false,ground=null,was=null,soft=1,place=null}={}){
  const angle=(draw()-.5)*(directed?.6:2*Math.PI)+way,dx=Math.sin(angle),dz=-Math.cos(angle)
  const force=(3.7+draw()*1.25)*(shot?.42:soft),up=shot?0:.4+draw()*.9
  const push=(along,across,y)=>[dx*along-dz*across,y,dz*along+dx*across]
  const hip=push(shot?.15:.38,0,up),head=push(force,0,up),speeds=[[head,hip]]
  // Shot, both knees buckle, or by the seed one first, so the body goes down over that side.
  const first=shot?Math.floor(draw()*3)-1:0
  for(const side of [-1,1]){
    const knee=shot?[side*.35,-.3,-(first===-side?1.1:2.6)-draw()*.5]:push(.4+draw(),side*.55,up*.6)
    const foot=shot?[side*.1,0,.5+draw()*.4]:push(-1-draw()-(ground&&Math.cos(angle)<.3?1.6:0),side*.45,up+draw())
    const shoulder=push(force*.67,0,up),elbow=push(shot?draw()*.6:1+draw(),side*(shot?.7:1.6),up)
    const hand=push(draw()*(shot?1:3),side*(shot?.5+draw():2+draw()*2),shot?0:1+draw()*2)
    speeds.push([hip,knee],[knee,foot],[shoulder,elbow],[elbow,hand])
  }
  const own=body(phys,speeds,place||{height:ground||undefined},{limp:shot})
  // Its own height: where it lies the place's y is 0, as with the ground of tumble().
  const low=place?(x,z)=>{const s=place.scale||1,c=Math.cos(place.a),n=Math.sin(place.a);return (place.height(place.x+(x*c+z*n)*s,place.z+(z*c-x*n)*s,place.y+.6)-place.y)/s}:ground||(()=>0)
  const set=(o,q,from,k,rise)=>{o.quaternion.set(...q);if(from)o.quaternion.slerp(from,k);if(rise)o.quaternion.slerp(still,rise)}
  const still={x:0,y:0,z:0,w:1,_x:0,_y:0,_z:0,_w:1}
  // As tumble()'s: from 1.1 s to 1.65 s it gets up again, and whoever stays down is asked for at 1.1 for good: then it goes on by the clock till it lies
  // still, or lies so at once for a page that comes later.
  let held=null
  function pose(model,age){
    if(Math.abs(age-DOWN)<1e-9){if(!own.frame)own.to(limits.frames);else own.to(DOWN*60+(performance.now()-(held??=performance.now()))*.06)}
    else own.to(Math.floor(age*60+1e-6))
    const {body:trunk,legs,shins,arms,forearms}=model.userData.joints,rise=smooth(age,DOWN,1.65),k=was?1-smooth(age,0,.16):0
    const at=i=>own.rows[i],q=i=>at(i).slice(3),stay=1-rise
    let lift=0
    // Up from the ground of what is drawn beyond the parts.
    for(const n of [0,1])for(const [part_,e] of ends){const r=at(part(n,part_)),v=turn(r.slice(3),...e);lift=Math.max(lift,low(r[0]+v[0],r[2]+v[2])+.012-r[1]-v[1])}
    lift*=stay*Math.min(1,age/.2)
    const t=at(TORSO),tq=q(TORSO),rest=(X,Y,Z)=>{const v=turn(tq,X,Y-1.2,Z);return [t[0]+v[0],t[1]+v[1],t[2]+v[2]]}
    const put=(o,p,X,Y,from)=>{o.position.set(p[0]*stay+X*rise,(p[1]+lift)*stay+Y*rise,p[2]*stay);if(k)o.position.lerp(from,k)}
    set(trunk,tq,was?.turns[0],k,rise)
    // The trunk hangs on its foot, which goes round with it.
    put(trunk,rest(0,0,0),0,0,was?.body)
    for(const n of [0,1]){
      const side=n*2-1,th=q(part(n,THIGH)),ar=q(part(n,ARM))
      put(legs[n],rest(side*WIDE,HIP,0),side*WIDE,HIP,was?.legs[n])
      set(legs[n],th,was?.turns[1+n],k,rise);set(shins[n],times(back(th),q(part(n,SHIN))),was?.turns[3+n],k,rise)
      set(arms[n],times(back(tq),ar),was?.turns[5+n],k,rise);set(forearms[n],times(back(ar),q(part(n,FORE))),was?.turns[7+n],k,rise)
    }
  }
  pose.own=own;pose.ends=limits.frames/60
  return pose
}
