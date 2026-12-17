// B1082: petting an animal. The player turns to it, goes down on one knee, strokes its back a few times
// and gets up. Pure maths for petting.js and acts.js, so node tests can check them. Metres, seconds, radians.
export const length=3.1,near=.35
const upper=.31,fore=.37 // shoulder to elbow, elbow to palm (art.js person)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const smooth=(t,a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)}

// How far into the pose the figure is: down in the first half second, up in the last.
export const down=age=>smooth(age,0,.5)*(1-smooth(age,length-.5,length-.05))
// The hand: how far it has left the body (0–1), where it is along the back (0 the neck, 1 the rump) and how
// high over the fur. It glides back over the fur, then returns through the air.
export function hand(age){
  const out=smooth(age,.3,.7)*(1-smooth(age,length-.75,length-.3)),s=((age-.6)/.62%1+1)%1
  return s<.66?{out,along:smooth(s,0,.66),lift:0}:{out,along:1-smooth(s,.66,1),lift:.09*Math.sin((s-.66)/.34*Math.PI)}
}
// The strip of the back that is stroked, on an animal at x,y,z with yaw a (facing -sin a, -cos a), for a
// hand that comes from q: the near half when the player is at its head or tail.
export function strip({x,y,z,a,back,long},q){
  const s=Math.sin(a),c=Math.cos(a),from=clamp((q.x-x)*s+(q.z-z)*c,-.2*long,.2*long)
  const at=o=>({x:x+o*s,y:y+back,z:z+o*c})
  return [at(from-.16*long),at(from+.16*long)]
}
// Where the player stands to reach it: on their own side of the animal, clear of its body.
export function standoff({x,z,a,long,wide},q){
  let dx=q.x-x,dz=q.z-z;const d=Math.hypot(dx,dz)||1
  if(d<.01){dx=Math.cos(a);dz=-Math.sin(a)}else{dx/=d;dz/=d}
  const along=Math.abs(dx*Math.sin(a)+dz*Math.cos(a)),gap=.5+along*long*.72+(1-along)*wide/2
  return {x:x+dx*gap,z:z+dz*gap,a:Math.atan2(dx,dz)}
}
// How far the torso leans to a back of this height.
export const lean=back=>clamp(1-back,.22,.72)
// The right arm's joints that put the palm at v, measured from the shoulder in the torso's frame. The arm
// turns by x after z (three.js order XYZ) and the elbow bends forward; a far point is only reached for.
export function reach(v){
  const far=Math.hypot(v.x,v.y,v.z)||1e-6,d=clamp(far,.12,upper+fore-.005),k=d/far
  const x=v.x*k,y=v.y*k,z=v.z*k
  const bend=Math.PI-Math.acos(clamp((upper*upper+fore*fore-d*d)/(2*upper*fore),-1,1))
  const straight=upper+fore*Math.cos(bend),off=fore*Math.sin(bend)
  const tilt=Math.asin(clamp(x/straight,-1,1))
  return {x:Math.atan2(-z,-y)-Math.atan2(off,Math.cos(tilt)*straight),z:tilt,bend}
}
// The palm those joints give, for the tests.
export function palm({x,z,bend}){
  const k=upper+fore*Math.cos(bend),u=Math.sin(z)*k,v=-Math.cos(z)*k,w=-fore*Math.sin(bend)
  return {x:u,y:v*Math.cos(x)-w*Math.sin(x),z:v*Math.sin(x)+w*Math.cos(x)}
}
// A petting event from another player, at the synced time now (seconds). It names the animal by its tile
// and number there and says how long that animal had stood still by its last step and until when it does now.
export const validPet=(e,now)=>!!e&&(e.kind==='cat'||e.kind==='dog')&&[e.x,e.y,e.z,e.a,e.held,e.last].every(Number.isFinite)&&
  e.held>=0&&e.until>now-1&&e.until<now+length+2&&Math.abs(e.last-now)<5&&typeof e.id==='string'
// The pause that puts the copy in this game, which took its last step at the given time, where theirs is.
export const pause=(e,last)=>Math.max(0,e.held+last-e.last)
