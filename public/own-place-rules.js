// B2069: where a helicopter or a boat of one's own is brought: the nearest free pad or open flat ground, the nearest quay or
// shore one can step aboard from. Pure: the page says what the ground is (own-craft.js place()), tests give a made-up one.
// env: known(x,z) whether the ground there is loaded; water(x,z) whether a hull may lie there; ground(x,z) its height;
//      stand(x,z,wade) the height one stands at there, or null (wade: up to the chest in the water too); clear(x,z,r) nothing solid, no road, no tree within r metres;
//      busy [{x,z,r}] what else lies or stands there (other craft, moored boats).
import {boats,hull} from './boat-rules.js'

const free=(env,x,z,r)=>!(env.busy||[]).some(b=>Math.hypot(b.x-x,b.z-z)<b.r+r)
export const flatness=.6 // metres between the highest and the lowest point under a helicopter
// Whether a helicopter with the rotor radius size may stand at x, z.
export function openGround(x,z,size,env){
  if(!env.known(x,z)||!free(env,x,z,size))return false
  let lo=Infinity,hi=-Infinity
  for(let i=0;i<9;i++){
    const a=i*Math.PI/4,r=i<8?size:0,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r
    if(!env.known(u,v)||env.water(u,v))return false
    const y=env.ground(u,v);lo=Math.min(lo,y);hi=Math.max(hi,y)
    if(hi-lo>flatness)return false
  }
  return env.clear(x,z,size+1)
}
// The nearest place for a helicopter: {x,z,a,d,pad?} or null. pads: [{x,z,a,name}], those with nothing on them.
export function landingFor(from,size,env,{pads=[],most=200}={}){
  const pad=pads.map(q=>({...q,d:Math.hypot(q.x-from.x,q.z-from.z)})).filter(q=>q.d<=most&&q.d>3&&free(env,q.x,q.z,size)).sort((a,b)=>a.d-b.d)[0]
  const a0=from.a||0
  for(let r=size+5;r<=Math.min(most,pad?pad.d:most);r+=4){
    // In front of the player first, then to both sides.
    for(let i=0,n=Math.ceil(Math.PI*r/5);i<=n;i++)for(const s of i&&i<n?[1,-1]:[1]){
      const a=a0+s*i*Math.PI/n,x=from.x-Math.sin(a)*r,z=from.z-Math.cos(a)*r
      if(openGround(x,z,size,env))return {x,z,a:a0,d:r}
    }
  }
  return pad?{x:pad.x,z:pad.z,a:pad.a||0,d:pad.d,pad:pad.name}:null
}

export const stepUp=2.6,stepDown=1.6 // how much higher or lower than the deck the shore may be
// Where one steps ashore from the boat b {type,x,z,a}, whose deck is at y: beside it, else off the bow or the stern.
export function stepFrom(b,y,env){
  const {length:L,beam:B}=boats[b.type],fx=-Math.sin(b.a),fz=-Math.cos(b.a)
  const at=(along,side,wade)=>{
    const x=b.x+fx*along-fz*side,z=b.z+fz*along+fx*side,h=env.stand(x,z,wade)
    return h==null||h-y>stepUp||y-h>stepDown?null:{x,z,y:h,a:Math.atan2(b.x-x,b.z-z)+Math.PI}
  }
  // Dry ground first; at a flat shore, where the boat cannot come so near, one wades.
  for(const wade of [false,true])for(let out=.5;out<=3.5;out+=.5){
    for(const f of [0,.15,-.15,.3,-.3,.42,-.42])for(const s of [1,-1]){const q=at(f*L,s*(B/2+out),wade);if(q)return q}
    for(const s of [1,-1]){const q=at(s*(L/2+out),0,wade);if(q)return q}
  }
  return null
}
// The hull with a little water round it.
export function lies(type,x,z,a,water,room=.35){
  const {length:L,beam:B}=boats[type],fx=-Math.sin(a),fz=-Math.cos(a)
  if(!hull(type,x,z,a).every(([u,v])=>water(u,v)))return false
  for(const l of [-1,-.5,0,.5,1])for(const s of [-1,0,1]){
    const along=l*(L/2+room),side=s*(B/2+room)
    if(!water(x+fx*along-fz*side,z+fz*along+fx*side))return false
  }
  return true
}
export const openWater=70 // metres a boat must be able to go some way: no garden pond
export function roomy(x,z,env,far=openWater){
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;let r=5
    // What is not loaded yet beyond the water counts as more of it.
    while(r<=far){const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;if(env.known(u,v)&&!env.water(u,v))break;r+=5}
    if(r>far)return true
  }
  return false
}
// Metres of water before the bow, the hull's whole width, up to `ahead`; what is not loaded yet counts as water.
export const ahead=40
export function clearAhead(type,x,z,a,{water,known}){
  const {length:L,beam:B}=boats[type],fx=-Math.sin(a),fz=-Math.cos(a)
  for(let r=L/2;r<=ahead;r+=1.5)for(const s of [-.7,0,.7]){const u=x+fx*r-fz*s*B,v=z+fz*r+fx*s*B;if(known(u,v)&&!water(u,v))return r-L/2}
  return ahead
}
// The nearest place for a boat: {x,z,a,d,step} or null; d to where one steps aboard. deck(x,z): the deck's height afloat there.
export function berthFor(from,type,env,{most=400,rays=240,step=4}={}){
  const {beam:B}=boats[type],was=Array.from({length:rays},()=>env.water(from.x,from.z)),dead=new Uint8Array(rays)
  let best=null
  const rate=(sx,sz)=>{
    // Which way the water is at this point of the shore.
    let nx=0,nz=0
    for(let i=0;i<16;i++){const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a);for(const r of [1.5,3.5])if(env.water(sx+c*r,sz+s*r)){nx+=c;nz+=s}}
    const l=Math.hypot(nx,nz);if(l<1)return
    nx/=l;nz/=l
    for(let k=.5;k<=3.3;k+=.4){
      const a=Math.atan2(nz,-nx) // the shore lies to one side
      // Along the shore, or turned out from it: the way ahead must be free, so that the first gas does not run it aground.
      let q=null
      for(const h of [a,a+Math.PI,a-.5,a+Math.PI+.5,a-1,a+Math.PI+1,Math.atan2(-nx,-nz)]){
        if(q?.run>=ahead)break
        const off=B/2+k+(boats[type].length-B)/2*Math.max(0,-Math.sin(h)*nx-Math.cos(h)*nz),x=sx+nx*off,z=sz+nz*off
        if(!lies(type,x,z,h,env.water)||!free(env,x,z,boats[type].length/2))continue
        const run=clearAhead(type,x,z,h,env);if(q&&run<=q.run)continue
        const at=stepFrom({type,x,z,a:h},env.deck(x,z),env);if(at)q={x,z,h,run,at}
      }
      if(!q)continue
      const d=Math.hypot(q.at.x-from.x,q.at.z-from.z)
      if(best&&best.d<=d||Math.hypot(q.x-from.x,q.z-from.z)>most)return
      if(q.run>=12&&roomy(q.x,q.z,env))best={x:q.x,z:q.z,a:q.h,d,step:q.at,run:q.run}
      return
    }
  }
  for(let r=step;r<=most+step;r+=step){
    if(best&&r>best.d+12)break
    let some=false
    for(let i=0;i<rays;i++){
      if(dead[i])continue
      const a=i*2*Math.PI/rays,c=Math.cos(a),s=Math.sin(a),x=from.x+c*r,z=from.z+s*r
      if(!env.known(x,z)){dead[i]=1;continue}
      some=true
      const wet=env.water(x,z)
      if(wet===was[i])continue
      was[i]=wet
      let lo=r-step,hi=r
      for(let k=0;k<5;k++){const m=(lo+hi)/2;if(env.water(from.x+c*m,from.z+s*m)===wet)hi=m;else lo=m}
      rate(from.x+c*(lo+hi)/2,from.z+s*(lo+hi)/2)
    }
    if(!some)break
  }
  return best
}
// Which way: 'kirdes' for the place q seen from p (north is -z).
const sides=['põhjas','kirdes','idas','kagus','lõunas','edelas','läänes','loodes']
export const bearing=(p,q)=>sides[Math.round(Math.atan2(q.x-p.x,p.z-q.z)/(Math.PI/4)+8)%8]
export const farText=m=>m<950?Math.max(5,Math.round(m/5)*5)+' m':(m/1000).toLocaleString('et-EE',{maximumFractionDigits:m<9950?1:0})+' km'
export const nearestOf=(p,list)=>list.reduce((a,q)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);return !a||d<a.d?{...q,d}:a},null)
// How far one is from a boat's side (0 on it).
export function fromHull(b,x,z){
  const {length:L,beam:B}=boats[b.type],dx=x-b.x,dz=z-b.z,fx=-Math.sin(b.a),fz=-Math.cos(b.a)
  return Math.hypot(Math.max(0,Math.abs(dx*fx+dz*fz)-L/2),Math.max(0,Math.abs(-dx*fz+dz*fx)-B/2))
}
