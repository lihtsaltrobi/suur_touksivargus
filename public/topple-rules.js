// B1997: how a knocked-over thing of the street, or a parked scooter, tumbles: thrown by the blow, it bounces off the ground
// and the walls by weight and material, pushes what it meets, and comes to rest lying as it would. Pure rules for topple.js,
// things.js, rides.js and the server (it reads only the codec and the checks at the end).
//
// No physics engine: the page that saw the hit works the whole tumble out at once, a few thousandths of a second, and
// tells it to the others as a `way`: up to 14 poses in one short string. Every page, that one too, plays that string
// (sample()), so nothing is simulated or sent meanwhile and everybody sees the same end place, as with a shoved car
// (shoved-rules.js). A body that is met on the way, lying, standing loose or still flying, gets a way of its own.
//
// The method is the usual one: contact impulses at the corners with restitution and Coulomb friction, solved one after another
// a few times a step (Erin Catto, "Iterative Dynamics with Temporal Coherence", GDC 2005); own code.
import {things,hulls} from './thing-rules.js'
import {masses,density} from './mass-rules.js'
import {finish} from './build-steps.js'
import {fallen} from './topple-core.js'

const g=9.81
// rub: friction on the ground, bounce: the share of the speed that comes back off it at walking pace (less at speed, it dents).
// dense: kg/m³ of the thing with the air in it (B2357: under 1000 it floats; mass-rules.js density has the kinds that are not as their stuff).
export const stuff={metal:{rub:.5,bounce:.24,dense:4000},tin:{rub:.5,bounce:.34,dense:2500},wood:{rub:.6,bounce:.2,dense:600},glass:{rub:.5,bounce:.12,dense:2400},
  plastic:{rub:.6,bounce:.45,dense:850},card:{rub:.65,bounce:.08,dense:250},body:{rub:.62,bounce:.18,dense:1900}}
export const limits={
  time:4,       // s, the longest tumble
  long:6,       // s, for what still falls over then
  calm:2,       // s, from then on it is slowed more and more, so that it ends in time on a steep street too
  reach:22,     // m from where it was hit; a parked ride 17, as the server takes no knock over 20 (server/rides.mjs)
  ride:17,
  speed:24,     // m/s, the fastest a blow throws it
  spin:14,      // rad/s
  active:12,    // so many bodies move in one tumble; what more is met stands like a wall
  keys:14       // poses of one way
}
const step=1/120,turns=8

// ---- Shapes: the points of a body that can touch, from its middle of weight, and half its size. com: how high that lies.
const box=(hx,hy,hz)=>[[-hx,-hy,-hz],[hx,-hy,-hz],[-hx,-hy,hz],[hx,-hy,hz],[-hx,hy,-hz],[hx,hy,-hz],[-hx,hy,hz],[hx,hy,hz]]
const lifted=(points,com)=>points.map(([x,y,z])=>[x,y-com,z])
const crate=(w,h,d)=>({com:h/2,half:[w/2,h/2,d/2],points:box(w/2,h/2,d/2)})
const ring=(r,y)=>Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3)*r,y,Math.sin(i*Math.PI/3)*r])
// The loose ones and the bin as verges.js draws them, their foot at 0 and their front as the solid's a.
export const forms={
  cone:{com:.17,half:[.19,.32,.19],points:lifted([[-.2,0,-.2],[.2,0,-.2],[-.2,0,.2],[.2,0,.2],[0,.65,0]],.17)},
  box:crate(.5,.41,.42),crate:crate(.61,.42,.41),
  chair:{com:.42,half:[.22,.45,.22],points:lifted([[-.2,0,-.2],[.2,0,-.2],[-.2,0,.2],[.2,0,.2],[-.22,.47,-.22],[.22,.47,-.22],[-.22,.91,.21],[.22,.91,.21]],.42)},
  bin:{com:.42,half:[.24,.48,.24],points:[...ring(.27,-.42),...ring(.27,.54)]}
}
// The light rides as art.js draws them: both wheels low and at their far ends, the bars, a pedal, a stand or the deck, and what
// sticks out behind. A wheel is thin, so none of them stays standing for long.
const wheels=(f,r,h)=>[[-.03,0,f*.93],[.03,0,f*.93],[-.03,0,r*.93],[.03,0,r*.93],[0,h,f],[0,h,r],[0,h*2,f*.86],[0,h*2,r*.86]]
const pairs=(...l)=>l.flatMap(([x,y,z])=>[[-x,y,z],[x,y,z]])
const cycles={
  Bolt:[.4,[.12,.7,.75],[...wheels(-.76,.78,.17),...pairs([.36,1.41,-.45],[.12,.16,-.3],[.12,.16,.45])]],
  Bike:[.52,[.1,.55,.85],[...wheels(-.9,.86,.34),...pairs([.33,1.1,-.24],[.15,.2,.05],[.08,.95,.35],[.07,.76,.74])]],
  Cargo:[.5,[.24,.5,1.2],[...wheels(-1.27,1.28,.34),...pairs([.33,1.1,.18],[.25,.1,-.06],[.3,.77,-.82],[.07,.76,1.16])]],
  Moto:[.5,[.24,.6,1.05],[...wheels(-1.1,1.1,.33),...pairs([.49,1.34,-.45],[.42,1.52,-.54],[.26,.1,.08],[.06,.86,.84])]],
  Quad:[.46,[.5,.42,.95],pairs([.56,.05,-.8],[.56,.05,.83],[.5,.48,-1],[.5,.48,1],[.31,.91,-.93],[.31,.91,.96],[.4,1.15,-.25])],
  // B2276: three wheels, and the corners of the drawn body (sidecar-art.js) to within 5 cm: with fewer it lay balanced on a nose it has not.
  Sidecar:[.42,[.8,.5,1.15],[[-.47,0,-.75],[-.37,0,-.75],[-.47,0,.71],[-.37,0,.71],[.69,0,.34],[.79,0,.34],[-.86,1.12,-.29],[.48,.93,-.71],[.51,.72,1.05],[-.48,.68,1.1],[-.47,.5,-1.11],[.4,.4,-1],[.82,.37,.92],[-.64,.24,1.06],[-.77,.22,-.29],[.82,.7,.64],[.44,.97,.6],[-.45,.99,-.8],[.74,.05,.72],[-.42,.17,-1.04],[.29,.53,-1.08],[.02,1.12,-.29],[.82,.42,.19],[.6,.19,-.5],[.26,.9,.89],[-.37,.21,1.09],[.28,.68,1.14],[.61,.83,.85],[-.46,.06,-.91]]]
}
const rides={}
export function rideForm(type){
  if(rides[type])return rides[type]
  const own=cycles[type]
  if(own)return rides[type]={com:own[0],half:own[1],points:lifted(own[2],own[0]),stand:type==='Quad'||type==='Sidecar'?0:.16} // stand: m, how far out its stand holds it
  const {size:[w,l],high}=hulls[type],p=[]
  // B2329: what one sits in: on its four tyres, the body over them, and the roof, narrower and farther back in a car; a lorry is a box.
  if(high>1&&w>1.3){
    const x=w/2,z=l/2,box=high>1.95,top=box?x*.96:x*.72,sill=Math.min(.32,high*.2),com=box?high*.36:high*.34
    const at=(X,y,a,b)=>p.push([-X,y,a],[X,y,a],[-X,y,b],[X,y,b])
    at(x*.86,0,-z*.72,z*.72);at(x,sill,-z,z);at(x,high*(box?.95:.55),-z,z);at(top,high,box?-z*.96:-z*.2,z*(box?.96:.62))
    return rides[type]={com,half:[x,high/2,z],points:lifted(p,com)}
  }
  // A board on its wheels.
  for(const [y,k] of [[0,.4],[high,.46]])for(const z of [-l*k,l*k])for(const x of [-w*.42,w*.42])p.push([x,y,z])
  return rides[type]={com:high*.5,half:[w/2,high/2,l/2],points:lifted(p,high*.5)}
}
// The touching points of a drawn body: the farthest corners in 14 directions, from flat xyz `at` round the middle m.
const ways14=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],...box(1,1,1)]
export function outline(at,m,count=at.length/3){
  const best=ways14.map(()=>[-Infinity,0]),skip=Math.max(1,Math.floor(count/2500))
  for(let i=0;i<count;i+=skip){
    const x=at[i*3]-m[0],y=at[i*3+1]-m[1],z=at[i*3+2]-m[2]
    for(let k=0;k<14;k++){const d=ways14[k],s=x*d[0]+y*d[1]+z*d[2];if(s>best[k][0]+1e-4){best[k][0]=s;best[k][1]=i}}
  }
  return [...new Set(best.map(b=>b[1]))].map(i=>[at[i*3]-m[0],at[i*3+1]-m[1],at[i*3+2]-m[2]])
}

// ---- Turns as quaternions [x,y,z,w].
export const yawed=a=>[0,Math.sin(a/2),0,Math.cos(a/2)]
export const matrix=(q,m)=>{
  const [x,y,z,w]=q
  m[0]=1-2*(y*y+z*z);m[1]=2*(x*y-z*w);m[2]=2*(x*z+y*w);m[3]=2*(x*y+z*w);m[4]=1-2*(x*x+z*z);m[5]=2*(y*z-x*w);m[6]=2*(x*z-y*w);m[7]=2*(y*z+x*w);m[8]=1-2*(x*x+y*y)
}
// How far the middle of weight is above the ground a shape so turned lies on.
export function rise(points,q){
  const m=[];matrix(q,m);let low=0
  for(const [x,y,z] of points)low=Math.min(low,m[3]*x+m[4]*y+m[5]*z)
  return -low
}

// ---- A body. at: [x,y,z] of its middle of weight. free: any push moves it, else only a blow of more than `holds` kJ. way, since: the
// way it is on and how long (s). group: parts of one thing do not push each other. ref: whatever the caller needs.
export function body({kind,kg,made,form,at,q=[0,0,0,1],v=[0,0,0],w=[0,0,0],moving=false,free=true,holds=0,way=null,since=0,group=null,reach=limits.reach,ref=null}){
  const [hx,hy,hz]=form.half,{rub,bounce,dense}=stuff[made||things[kind]?.made||'body'],mass=kg??masses[kind].kg,k=mass/3
  const b={kind,mass,im:1/mass,ii:[1/(k*(hy*hy+hz*hz)),1/(k*(hx*hx+hz*hz)),1/(k*(hx*hx+hy*hy))],half:form.half,points:form.points,r:Math.max(...form.points.map(p=>Math.hypot(...p))),core:Math.min(hx,hy,hz),stand:form.stand||0,
    rub,bounce,dense:density[kind]??dense,p:[...at],q:[...q],v:[...v],w:[...w],m:[],moving,free,holds,way,since,group,reach,ref,from:[at[0],at[2]],still:0,ended:0,woke:moving,trace:[],air:true,hit:0,near:null,nx:0,nz:0}
  matrix(b.q,b.m)
  return b
}
// The blow that starts it: along the heading `angle` (0 is -z, as everywhere) at speed m/s, met `high` metres above its foot; the
// mover weighs far more. Under the middle the foot is kicked away and the top comes down towards the car, over it it falls
// ahead. luck 0…1, the same on every page.
export function strike(b,angle,speed,high,foot,luck=.5){
  const dx=-Math.sin(angle),dz=-Math.cos(angle),n=[dx,0,dz],r=[-dx*Math.min(b.half[0],b.half[2])+dz*(luck-.5)*.12,foot+high-b.p[1],-dz*Math.min(b.half[0],b.half[2])-dx*(luck-.5)*.12]
  // Off the bumper it leaves a little faster than the car comes; at speed it crumples instead.
  const v=Math.min(limits.speed,speed<8?speed:8+(speed-8)*.7),j=(1.2+.2*luck)*v/reachOf(b,r,n)
  push(b,r,[n[0]*j,0,n[2]*j],1)
  const s=Math.hypot(b.v[0],b.v[2]);if(s>limits.speed){b.v[0]*=limits.speed/s;b.v[2]*=limits.speed/s}
  b.v[1]+=Math.min(4.5,.35+speed*(.1+.12*luck)) // the bumper's slope and the foot tearing off lift it a little
  const side=(luck*7.13%1-.5)*Math.min(5,1+speed*.25);b.w[1]+=side
  capSpin(b);b.moving=b.woke=true
  return b
}
const capSpin=b=>{const w=Math.hypot(...b.w);if(w>limits.spin)for(let i=0;i<3;i++)b.w[i]*=limits.spin/w}
const turnTo=(b,x,y,z,out)=>{ // I⁻¹·(x,y,z) in the world
  const m=b.m,i=b.ii,u=(m[0]*x+m[3]*y+m[6]*z)*i[0],v=(m[1]*x+m[4]*y+m[7]*z)*i[1],w=(m[2]*x+m[5]*y+m[8]*z)*i[2]
  out[0]=m[0]*u+m[1]*v+m[2]*w;out[1]=m[3]*u+m[4]*v+m[5]*w;out[2]=m[6]*u+m[7]*v+m[8]*w
}
const tmp=[0,0,0]
// 1/mass as the point r of b feels it along n.
function reachOf(b,r,n){
  const x=r[1]*n[2]-r[2]*n[1],y=r[2]*n[0]-r[0]*n[2],z=r[0]*n[1]-r[1]*n[0]
  turnTo(b,x,y,z,tmp)
  return b.im+tmp[0]*x+tmp[1]*y+tmp[2]*z
}
function push(b,r,j,s){
  b.v[0]+=s*j[0]*b.im;b.v[1]+=s*j[1]*b.im;b.v[2]+=s*j[2]*b.im
  turnTo(b,(r[1]*j[2]-r[2]*j[1])*s,(r[2]*j[0]-r[0]*j[2])*s,(r[0]*j[1]-r[1]*j[0])*s,tmp)
  b.w[0]+=tmp[0];b.w[1]+=tmp[1];b.w[2]+=tmp[2]
}

// ---- The ground, asked once for each 30 cm: height(x,z,y) of the town is far dearer than the rest of the tumble.
export function groundOf(height,y0,cell=.3){
  const seen=new Map(),at=(i,j)=>{const k=i*1048576+j;let h=seen.get(k);if(h===undefined){h=height(i*cell,j*cell,y0);if(!Number.isFinite(h))h=y0;seen.set(k,h)}return h}
  const out={h:0,n:[0,1,0]}
  return (x,z)=>{
    const u=x/cell,v=z/cell,i=Math.floor(u),j=Math.floor(v),f=u-i,e=v-j,a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1)
    out.h=(a*(1-f)+b*f)*(1-e)+(c*(1-f)+d*f)*e
    // Of a wall of the ground (a quay, a terrace) no more than 45°.
    const sx=Math.max(-1,Math.min(1,((b-a)*(1-e)+(d-c)*e)/cell)),sz=Math.max(-1,Math.min(1,((c-a)*(1-f)+(d-b)*f)/cell)),l=1/Math.hypot(sx,1,sz)
    out.n[0]=-sx*l;out.n[1]=l;out.n[2]=-sz*l
    return out
  }
}

// ---- The tumble. bodies: those struck (moving) and those that may be met. height(x,z,y), walls: solids that may be near,
// inside(b,x,z,r) and normalAt(b,x,z) of shapes.js and crash.js. Answers the bodies that moved, each with its `way` (decoded) and
// `code` (the string), and the counts for the checks.
// B1982: settling() is the same in steps, for a page that plays it while it is worked out (topple.js): each step answers how
// far it is (s), and until its end the `trace` of a body is its way so far. Between two steps nothing is kept in the
// scratch below, so several may go on at once.
const pool=[]
export const settle=(bodies,env)=>finish(settling(bodies,env))
// B2327: phys: the compiled physics (phys.js); then it works the fall out (topple-core.js) and the rest is the same.
export function* settling(bodies,env){
  const {height,walls=[],inside,normalAt,keys=limits.keys,phys=null,rubAt=null,cache=null,water=null,drift=null}=env
  const first=bodies.find(b=>b.moving);if(!first)return {moved:[],steps:0}
  if(phys){const {steps,time,ground}=yield* fallen(phys,bodies,{height,walls,rubAt,cache,water,drift,state:env});return yield* told(bodies,ground,keys,steps,time)}
  const ground=groundOf(height,first.p[1]+.5),posts=[],fences=[]
  for(const b of walls)(!b.line&&Math.max(b.w,b.d)<.7?posts:fences).push(b)
  let t=0,active=bodies.filter(b=>b.moving).length,used=0,steps=0
  const contact=(a,b,r,s,n,rub,bounce,depth)=>{
    const c=pool[used]??={r:[0,0,0],s:[0,0,0],n:[0,0,0],f:[0,0,0]};used++
    c.a=a;c.b=b;c.j=0;c.rub=rub;c.depth=depth
    for(let i=0;i<3;i++){c.r[i]=r[i];c.s[i]=s?s[i]:0;c.n[i]=n[i];c.f[i]=0}
    c.k=reachOf(a,c.r,c.n)+(b?reachOf(b,c.s,c.n):0)
    const into=-speedOf(c)
    c.back=into>.6?into*bounce*(.35+.65*Math.exp(-into/6)):0
    if(into>1.2){a.hit=Math.max(a.hit,into);if(b)b.hit=Math.max(b.hit,into)}
  }
  const pv=(b,r,i)=>i===0?b.v[0]+b.w[1]*r[2]-b.w[2]*r[1]:i===1?b.v[1]+b.w[2]*r[0]-b.w[0]*r[2]:b.v[2]+b.w[0]*r[1]-b.w[1]*r[0]
  const speedOf=c=>{let s=0;for(let i=0;i<3;i++)s+=(pv(c.a,c.r,i)-(c.b?pv(c.b,c.s,i):0))*c.n[i];return s}
  // b, lying, standing or on a way of its own, is met by a with `into` m/s: whether it gives way.
  const wake=(a,b,into)=>{
    if(b.moving)return true
    if(into<.25||active>=limits.active||!b.free&&a.mass*into*into/2000<b.holds)return false
    if(b.way){here(b,t);const h=b.way.end>b.since+t?.02:0;if(h){sample(b.way,b.since+t-h,was);for(let i=0;i<3;i++)b.v[i]=(b.p[i]-was.p[i])/h;spinFrom(was.q,b.q,h,b.w)}}
    b.air=false;note(b,t);b.moving=b.woke=true;b.ended=0;b.still=0;active++
    return true
  }
  const r=[0,0,0],s=[0,0,0],n=[0,0,0]
  const touchGround=b=>{
    for(const [x,y,z] of b.points){
      const m=b.m;r[0]=m[0]*x+m[1]*y+m[2]*z;r[1]=m[3]*x+m[4]*y+m[5]*z;r[2]=m[6]*x+m[7]*y+m[8]*z
      const X=b.p[0]+r[0],Y=b.p[1]+r[1],Z=b.p[2]+r[2],q=ground(X,Z),d=q.h-Y
      if(d>-.004){b.held++;contact(b,null,r,null,q.n,b.grip,b.bounce,d*q.n[1])}
      if(b.near.length)for(const f of b.near)if(f.h>Y&&!(f.base>Y)&&inside(f,X,Z,.03)){
        // The wall's side is that of the point a moment ago, or of the middle.
        const px=X-pv(b,r,0)*step*2,pz=Z-pv(b,r,2)*step*2,out=!inside(f,px,pz,.03),mid=!out&&!inside(f,b.p[0],b.p[2],.03)
        if(!out&&!mid)continue
        const w=out?normalAt(f,px,pz):normalAt(f,b.p[0],b.p[2]);n[0]=w[0];n[1]=0;n[2]=w[1]
        contact(b,null,r,null,n,.35,b.bounce+.08,.012)
      }
    }
    // A post may stand between its corners.
    for(const f of b.posts)if(f.h>b.p[1]-b.core&&!(f.base>b.p[1])){
      const dx=f.x-b.p[0],dz=f.z-b.p[2],m=b.m,rad=Math.max(f.w,f.d)/2,u=m[0]*dx+m[6]*dz,v=m[1]*dx+m[7]*dz,w=m[2]*dx+m[8]*dz,l=Math.hypot(dx,dz)||1
      if(Math.abs(u)>b.half[0]+rad||Math.abs(v)>b.half[1]+rad||Math.abs(w)>b.half[2]+rad)continue
      n[0]=-dx/l;n[1]=0;n[2]=-dz/l;r[0]=dx-n[0]*-rad;r[1]=0;r[2]=dz-n[2]*-rad
      contact(b,null,r,null,n,.3,b.bounce+.08,.012)
    }
  }
  // The points of a in the box of b.
  const pierce=(a,b)=>{
    let met=false
    for(const [x,y,z] of a.points){
      const m=a.m,o=b.m;r[0]=m[0]*x+m[1]*y+m[2]*z;r[1]=m[3]*x+m[4]*y+m[5]*z;r[2]=m[6]*x+m[7]*y+m[8]*z
      for(let i=0;i<3;i++)s[i]=a.p[i]+r[i]-b.p[i]
      let best=Infinity,axis=0,sign=1
      for(let i=0;i<3;i++){const l=o[i]*s[0]+o[3+i]*s[1]+o[6+i]*s[2],d=b.half[i]-Math.abs(l);if(d<best){best=d;axis=i;sign=l<0?-1:1}}
      if(best<=0)continue
      n[0]=o[axis]*sign;n[1]=o[3+axis]*sign;n[2]=o[6+axis]*sign;met=meet(a,b,Math.min(best,.05))||met
    }
    return met
  }
  const meet=(a,b,depth)=>{
    const into=-((pv(a,r,0)-pv(b,s,0))*n[0]+(pv(a,r,1)-pv(b,s,1))*n[1]+(pv(a,r,2)-pv(b,s,2))*n[2])
    const gives=wake(a,b,into)
    contact(a,gives?b:null,r,gives?s:null,n,.3,(a.bounce+b.bounce)/2,depth);return true
  }
  const pairs=()=>{
    for(let i=0;i<bodies.length;i++)for(let k=i+1;k<bodies.length;k++){
      let a=bodies[i],b=bodies[k]
      if(!a.moving&&!b.moving||a.group&&a.group===b.group)continue
      if(!a.moving)[a,b]=[b,a]
      if(!b.moving&&b.way)here(b,t)
      const dx=a.p[0]-b.p[0],dy=a.p[1]-b.p[1],dz=a.p[2]-b.p[2],d=dx*dx+dy*dy+dz*dz,far=a.r+b.r
      if(d>far*far)continue
      const one=pierce(a,b),two=b.moving?pierce(b,a):(()=>{let met=false
        for(const [x,y,z] of b.points){
          const m=b.m,o=a.m;s[0]=m[0]*x+m[1]*y+m[2]*z;s[1]=m[3]*x+m[4]*y+m[5]*z;s[2]=m[6]*x+m[7]*y+m[8]*z
          for(let i=0;i<3;i++)r[i]=b.p[i]+s[i]-a.p[i]
          let best=Infinity,axis=0,sign=1
          for(let i=0;i<3;i++){const l=o[i]*r[0]+o[3+i]*r[1]+o[6+i]*r[2],e=a.half[i]-Math.abs(l);if(e<best){best=e;axis=i;sign=l<0?-1:1}}
          if(best<=0)continue
          n[0]=-o[axis]*sign;n[1]=-o[3+axis]*sign;n[2]=-o[6+axis]*sign;met=meet(a,b,Math.min(best,.05))||met
        }
        return met})()
      // Two edges that cross have no corner in each other: their middles never come nearer than this.
      const least=a.core+b.core
      if(!one&&!two&&d<least*least){const l=Math.sqrt(d)||1;n[0]=d?dx/l:1;n[1]=dy/l;n[2]=dz/l;for(let i=0;i<3;i++){r[i]=-n[i]*a.core;s[i]=n[i]*b.core}meet(a,b,Math.min(.05,least-l))}
    }
  }
  const around=b=>{
    b.nx=b.p[0];b.nz=b.p[2];const R=b.r+2.2,has=f=>f.line?f.minX<b.nx+R&&f.maxX>b.nx-R&&f.minZ<b.nz+R&&f.maxZ>b.nz-R:Math.hypot(f.x-b.nx,f.z-b.nz)<R+Math.hypot(f.w,f.d)/2
    b.near=fences.filter(has);b.posts=posts.filter(has)
  }
  for(const b of bodies)note(b,0)
  yield 0
  let noted=0
  const turn=()=>{
    const fast=bodies.reduce((m,b)=>b.moving?Math.max(m,b.v[0]**2+b.v[1]**2+b.v[2]**2):m,0),h=fast>100?step/2:step
    used=0
    for(const b of bodies)if(b.moving){
      b.v[1]-=g*h;b.held=0
      if(!b.near||Math.abs(b.p[0]-b.nx)+Math.abs(b.p[2]-b.nz)>1.8)around(b)
      const gone=Math.hypot(b.p[0]-b.from[0],b.p[2]-b.from[1])/b.reach
      // On a street it would slide 30 m at 50 km/h; what lies about brakes it more the farther it has gone.
      b.grip=b.rub*(1+Math.max(0,gone-.12)*4+Math.max(0,t-limits.calm)*1.5)
      touchGround(b)
    }
    pairs()
    for(let i=used>24?turns-3:turns;i--;)for(let k=0;k<used;k++){
      const c=pool[k],{a,b}=c
      const j=Math.max(-c.j,(c.back-speedOf(c))/c.k);c.j+=j
      if(j){for(let i=0;i<3;i++)tmp2[i]=c.n[i]*j;push(a,c.r,tmp2,1);if(b)push(b,c.s,tmp2,-1)}
      // Friction against the sliding along the contact, up to rub times what presses.
      let vn=0;for(let i=0;i<3;i++){slip[i]=pv(a,c.r,i)-(b?pv(b,c.s,i):0);vn+=slip[i]*c.n[i]}
      let l=0;for(let i=0;i<3;i++){slip[i]-=vn*c.n[i];l+=slip[i]**2}
      l=Math.sqrt(l);if(l<1e-6||!c.j)continue
      for(let i=0;i<3;i++)slip[i]/=l
      const f=l/(reachOf(a,c.r,slip)+(b?reachOf(b,c.s,slip):0));let sum=0
      for(let i=0;i<3;i++){old[i]=c.f[i];c.f[i]-=slip[i]*f;sum+=c.f[i]**2}
      const most=c.rub*c.j;sum=Math.sqrt(sum)
      if(sum>most)for(let i=0;i<3;i++)c.f[i]*=most/sum
      for(let i=0;i<3;i++)tmp2[i]=c.f[i]-old[i]
      push(a,c.r,tmp2,1);if(b)push(b,c.s,tmp2,-1)
    }
    for(let k=0;k<used;k++){ // what is in the ground or in another one comes out, without speed
      const {a,b,n,depth}=pool[k],d=Math.max(0,depth-.004)*.25
      if(d)for(let i=0;i<3;i++){a.p[i]+=n[i]*d*(b?.5:1);if(b)b.p[i]-=n[i]*d*.5}
      a.air=false;if(b)b.air=false
    }
    t+=h;steps++
    for(const b of bodies)if(b.moving){
      const late=Math.max(0,t-limits.calm)*2,gone=Math.hypot(b.p[0]-b.from[0],b.p[2]-b.from[1])/b.reach
      if(b.held){const k=Math.exp(-(1.1+late+3*gone)*h),l=Math.exp(-(late+3*gone*gone)*h);for(let i=0;i<3;i++){b.w[i]*=k;b.v[i]*=l}}
      else if(gone>.5)for(let i=0;i<3;i+=2)b.v[i]*=Math.exp(-3*gone*h)
      capSpin(b)
      for(let i=0;i<3;i++)b.p[i]+=b.v[i]*h
      const [x,y,z,w]=b.q,[a,c,d]=b.w,e=h/2,q=b.q
      q[0]+=e*(a*w+c*z-d*y);q[1]+=e*(c*w+d*x-a*z);q[2]+=e*(d*w+a*y-c*x);q[3]+=e*(-a*x-c*y-d*z)
      const l=1/Math.hypot(...q);for(let i=0;i<4;i++)q[i]*=l
      matrix(q,b.m)
      const slow=b.held&&b.v[0]**2+b.v[1]**2+b.v[2]**2<.012&&b.w[0]**2+b.w[1]**2+b.w[2]**2<.05
      b.still=slow?b.still+(b.held>2?h:h*.2):0 // on two points it still tips over, slowly
    }
    const sample=t-noted>=1/60-1e-9
    if(sample)noted=t
    for(const b of bodies){
      if(b.moving&&(sample||b.hit||b.still>.2)){note(b,t)}
      else if(sample&&b.way&&!b.moving&&!b.woke){here(b,t);b.air=!!was.air;note(b,t)}
      if(b.moving&&b.still>.2){b.moving=false;b.way=null;b.ended=t;active--}
    }
  }
  while(active&&t<limits.time){turn();yield t}
  return yield* told(bodies,ground,keys,steps,t)
}
// The end of each, on the ground, and its way in few poses.
function* told(bodies,ground,keys,steps,t){
  const moved=[]
  for(const b of bodies)if(b.woke){
    if(b.moving){note(b,t-(b.t0||0));b.moving=false}
    // It lies on the ground, neither in it nor over it.
    const k=b.trace.length-1,last=b.trace[k];let low=Infinity
    for(const [x,y,z] of b.points){const m=b.m,q=ground(b.p[0]+m[0]*x+m[1]*y+m[2]*z,b.p[2]+m[6]*x+m[7]*y+m[8]*z);low=Math.min(low,b.p[1]+m[3]*x+m[4]*y+m[5]*z-q.h)}
    if(low>-.2&&low<.12||b.sea&&b.dense>=1000)last[2]-=low // B2357: and what was still going down has come to the bottom
    const few=yield* shortening(b.trace,keys,t)
    b.code=encode(few,home(b));b.way=decode(b.code,home(b));moved.push(b)
  }
  return {moved,steps,time:t}
}
const tmp2=[0,0,0],slip=[0,0,0],old=[0,0,0],was={p:[0,0,0],q:[0,0,0,1],done:false,hit:0}
// The place the numbers of a way count from: where the thing stands on every page's map (ref.x, y, z), else where it began.
const home=b=>b.home?b.home:b.ref&&Number.isFinite(b.ref.x)?b.ref:{x:0,y:0,z:0}
export const here=(b,t)=>{sample(b.way,b.since+t,was);for(let i=0;i<3;i++)b.p[i]=was.p[i];for(let i=0;i<4;i++)b.q[i]=was.q[i];matrix(b.q,b.m)}
export function spinFrom(a,b,h,out){ // the turn from a to b in h seconds
  const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1,k=2*s/h
  out[0]=k*(b[0]*a[3]-b[3]*a[0]-b[1]*a[2]+b[2]*a[1]);out[1]=k*(b[1]*a[3]-b[3]*a[1]-b[2]*a[0]+b[0]*a[2]);out[2]=k*(b[2]*a[3]-b[3]*a[2]-b[0]*a[1]+b[1]*a[0])
}
// [t,x,y,z, qx,qy,qz,qw, in the air since the one before, how hard it met something]
export function note(b,t){
  const l=b.trace.at(-1),q=b.q
  if(l&&l[4]*q[0]+l[5]*q[1]+l[6]*q[2]+l[7]*q[3]<0)for(let i=0;i<4;i++)q[i]=-q[i]
  const row=[t,b.p[0],b.p[1],b.p[2],q[0],q[1],q[2],q[3],b.air?1:0,b.hit]
  if(l&&t-l[0]<1e-6)b.trace[b.trace.length-1]=row;else b.trace.push(row)
  b.air=true;b.hit=0
}

// ---- A way: the poses between which it flies (a parabola) or slides (a line), as few as keep it within `loose` of the tumble.
const mix={p:[0,0,0],q:[0,0,0,1]}
function between(a,b,t,air,out){
  const T=b[0]-a[0],f=T>1e-9?Math.max(0,Math.min(1,(t-a[0])/T)):1
  for(let i=0;i<3;i++)out.p[i]=a[1+i]+(b[1+i]-a[1+i])*f
  if(air)out.p[1]+=g/2*T*T*f*(1-f)
  let dot=a[4]*b[4]+a[5]*b[5]+a[6]*b[6]+a[7]*b[7];const sign=dot<0?-1:1;dot=Math.min(1,dot*sign)
  let u=1-f,v=f
  if(dot<.9995){const o=Math.acos(dot),s=1/Math.sin(o);u=Math.sin(u*o)*s;v=Math.sin(v*o)*s}
  const x=u*a[4]+v*sign*b[4],y=u*a[5]+v*sign*b[5],z=u*a[6]+v*sign*b[6],w=u*a[7]+v*sign*b[7],l=1/Math.hypot(x,y,z,w)
  out.q[0]=x*l;out.q[1]=y*l;out.q[2]=z*l;out.q[3]=w*l
}
export const shorten=(rows,most)=>finish(shortening(rows,most))
// From the whole way as one piece, the piece that is farthest off the tumble is cut in two where it is farthest, until all are near
// enough or there are as many poses as may be. Each piece is a flight or a slide, whichever is nearer.
function* shortening(rows,most=limits.keys,t=0){
  const n=rows.length-1,off=(i,j)=>{
    const a=rows[i],b=rows[j],turn=Math.abs(a[4]*b[4]+a[5]*b[5]+a[6]*b[6]+a[7]*b[7]),cut={i,j,air:rows[j][8],off:0,at:-1}
    if(j-i<2)return cut
    if(turn<.5){cut.off=9;cut.at=i+j>>1;return cut} // no more than 120° at once, or it would turn back the short way
    cut.off=Infinity
    for(const air of b[0]-a[0]>.06?[0,1]:[rows[j][8]]){
      let worst=0,at=-1
      for(let k=i+1;k<j&&worst<cut.off;k++){
        const c=rows[k];between(a,b,c[0],air,mix)
        const e=Math.max(Math.abs(mix.p[0]-c[1]),Math.abs(mix.p[1]-c[2]),Math.abs(mix.p[2]-c[3]),Math.sqrt(Math.max(0,1-Math.abs(mix.q[0]*c[4]+mix.q[1]*c[5]+mix.q[2]*c[6]+mix.q[3]*c[7]))/4))
        if(e>worst){worst=e;at=k}
      }
      if(worst<cut.off)Object.assign(cut,{off:worst,at,air})
    }
    return cut
  }
  if(!n)return [[...rows[0].slice(0,8),0,0]]
  const cuts=[off(0,n)];yield t
  while(cuts.length<most-1){
    let w=0;for(let k=1;k<cuts.length;k++)if(cuts[k].off>cuts[w].off)w=k
    const c=cuts[w];if(c.off<.015||c.at<0)break
    cuts.splice(w,1,off(c.i,c.at),off(c.at,c.j));yield t
  }
  const out=[[...rows[0].slice(0,8),0,0]]
  for(const {i,j,air} of cuts){
    let hit=0;for(let k=i+1;k<=j;k++)hit=Math.max(hit,k===j?rows[k][9]:rows[k][9]>2?rows[k][9]:0)
    out.push([...rows[j].slice(0,8),air,hit])
  }
  return out
}
// 18 characters a pose: t in 1/256 s, x y z in mm from the home, the turn as its three smaller parts, and a last one for the
// largest part, flight and how loud the end of it is.
const signs='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',of=new Map([...signs].map((c,i)=>[c,i]))
export const size=18
const put=(n,k)=>{let s='';for(let i=k-1;i>=0;i--)s+=signs[Math.floor(n/64**i)%64];return s},half3=64**3/2
export function encode(rows,{x,y,z}){
  let s=''
  for(const r of rows){
    const q=r.slice(4,8),big=q.reduce((m,v,i)=>Math.abs(v)>Math.abs(q[m])?i:m,0),sign=q[big]<0?-1:1
    s+=put(Math.min(4095,Math.round(r[0]*256)),2)
    for(const v of [r[1]-x,r[2]-y,r[3]-z])s+=put(Math.max(0,Math.min(half3*2-1,Math.round(v*1000)+half3)),3)
    for(let i=0;i<4;i++)if(i!==big)s+=put(Math.max(0,Math.min(4095,Math.round((q[i]*sign/Math.SQRT1_2+1)*2047.5))),2)
    s+=signs[big+(r[8]?4:0)+8*Math.min(7,Math.round((r[9]||0)*.7))]
  }
  return s
}
// {rows, end: seconds, home}, or null if it is no way.
export function decode(s,{x,y,z}){
  if(!validWay(s))return null
  const at=(i,k)=>{let n=0;for(let j=0;j<k;j++)n=n*64+of.get(s[i+j]);return n},rows=[]
  for(let i=0;i<s.length;i+=size){
    const last=of.get(s[i+17]),big=last&3,row=[at(i,2)/256,(at(i+2,3)-half3)/1000+x,(at(i+5,3)-half3)/1000+y,(at(i+8,3)-half3)/1000+z,0,0,0,0,last&4?1:0,(last>>3)/.7]
    let k=i+11,sum=0;for(let j=0;j<4;j++)if(j!==big){row[4+j]=(at(k,2)/2047.5-1)*Math.SQRT1_2;sum+=row[4+j]**2;k+=2}
    row[4+big]=Math.sqrt(Math.max(0,1-sum));rows.push(row)
  }
  return {rows,end:rows.at(-1)[0]}
}
// loose: ends of several pieces one after another, whose times mean nothing.
export function validWay(s,most=limits.keys,loose=false){
  if(typeof s!=='string'||!s.length||s.length%size||s.length>most*size)return false
  let was=-1
  for(let i=0;i<s.length;i+=size){
    for(let j=0;j<size;j++)if(!of.has(s[i+j]))return false
    const t=of.get(s[i])*64+of.get(s[i+1]);if(!loose&&(t<was||t>(limits.long+.1)*256))return false;was=t
  }
  return true
}
// Where it is `t` seconds into its way, into out {p,q,done,hit}: hit is how hard it met something since `t0`, for the sound.
export function sample(way,t,out,t0=t){
  const {rows,end}=way;let i=1;while(i<rows.length-1&&t>=rows[i][0])i++
  if(rows.length===1){for(let k=0;k<3;k++)out.p[k]=rows[0][1+k];for(let k=0;k<4;k++)out.q[k]=rows[0][4+k]}
  else between(rows[i-1],rows[i],t,rows[i][8],out)
  out.done=t>=end;out.hit=0;out.air=rows.length>1&&rows[i][8]
  if(t>t0)for(let k=1;k<rows.length;k++)if(rows[k][0]>t0&&rows[k][0]<=t)out.hit=Math.max(out.hit,rows[k][9])
  return out
}
export const pose=()=>({p:[0,0,0],q:[0,0,0,1],done:false,hit:0})
// Only the end of a way, as the room state keeps it for those who come later.
export const endOf=code=>code.slice(-size)
export const atRest=(code,home)=>{const w=decode(code,home);if(w){w.rows=[w.rows.at(-1)];w.rows[0][0]=0;w.end=0}return w}
// A parked ride that was knocked over (its entry's `fell`): when, and its way from where the entry's x,z then were (from).
export function validFell(f,o){
  if(!f||typeof f!=='object'||!Number.isFinite(f.at)||!Array.isArray(f.from)||f.from.length!==3||!f.from.every(Number.isFinite)||!validWay(f.way)||Object.keys(f).length!==3)return false
  const {rows}=decode(f.way,{x:f.from[0],y:f.from[1],z:f.from[2]}),e=rows.at(-1)
  return rows.every(r=>Math.hypot(r[1]-f.from[0],r[3]-f.from[2])<limits.reach+4&&Math.abs(r[2]-f.from[1])<40)&&(!o||Math.hypot(e[1]-o.x,e[3]-o.z)<21)
}
