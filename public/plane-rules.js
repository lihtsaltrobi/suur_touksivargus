// B1395: the little plane the player flies, "Pääsuke P-1" (a fictional make). Pure rules for rolling, flying and
// landing, shared by the game, the server and the tests.
export const hangar={x:3786,z:2266,a:-Math.PI/2} // its stand at the airport, north of the pier
export const plane={most:44,lift:21,stall:17,gas:.55,push:5.2,drag:.1,brake:6,turn:.72,bank:.8,nose:.34,ceiling:170,
  soft:3.6,hard:7.5,tilt:.5,bump:9,wing:4.6}
// B1572: the jet at Ämari (camps-rules.js), "Kiirkajakas K-9": faster, and it needs more speed to lift and to stay up.
export const jet={...plane,most:68,lift:26,stall:21,push:7.5,gas:.7,turn:.85,ceiling:260,wing:4.7}
// The planes' stands: the shared city state key, where it stands, its make, its handling and its snapshot mark k.
export const hangars=[{key:'plane',...hangar,name:'Pääsuke P-1',spec:plane,k:1},{key:'plane2',x:-29560,z:20225,a:-.963,name:'Kiirkajakas K-9',spec:jet,k:2}]
const defaults=plane,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),ease=(from,to,k)=>from+(to-from)*(1-Math.exp(-k))
export const craft=at=>({x:at.x,y:at.y??0,z:at.z,a:at.a??0,speed:0,vy:0,power:0,pitch:0,roll:0,landed:true})

// One step. input {gas, turn, rise} in -1…1: gas opens and closes the throttle and brakes on the ground, turn 1 is to
// the left, rise lifts the nose. ground(x,z) is the floor under the plane, blocked(x,y,z) whether something solid is
// there, wet(x,z) whether that floor is water. Returns 'crash', 'bump', 'land', 'lift' or ''.
export function stepPlane(h,{gas=0,turn=0,rise=0},dt,ground,blocked,wet=()=>false,plane=defaults){
  h.power=clamp(h.power+gas*plane.gas*dt,0,1)
  const want=h.power*plane.most,floor=ground(h.x,h.z)
  // It gathers speed briskly, and loses it slowly in the air and quickly under the brakes.
  h.speed+=want>h.speed?Math.min(plane.push*(1-h.speed/plane.most*.6),(want-h.speed)*1.2)*dt:(want-h.speed)*(h.landed?.45:plane.drag)*dt
  if(h.landed){
    if(gas<0)h.speed=Math.max(0,h.speed-plane.brake*dt)
    h.a+=turn*dt*.95*Math.min(1,h.speed/5)*(1-.55*Math.min(1,h.speed/plane.lift))
    h.pitch=ease(h.pitch,h.speed>plane.lift*.8&&rise>0?.12:0,dt*4);h.roll=ease(h.roll,0,dt*6);h.vy=0
    if(h.speed>=plane.lift&&rise>0){h.landed=false;h.vy=1.2;h.y=floor;return 'lift'}
  }else{
    h.roll=ease(h.roll,turn*plane.bank,dt*2.4)
    h.a+=h.roll/plane.bank*plane.turn*dt
    h.pitch=ease(h.pitch,rise*plane.nose,dt*1.8)
    h.speed=Math.max(0,h.speed-Math.sin(h.pitch)*9*dt)
    // Below the stall speed the wings carry less and less, whatever the stick says.
    const weak=clamp((plane.lift-h.speed)/(plane.lift-plane.stall),0,1),high=h.y-floor
    let climb=h.speed*Math.sin(h.pitch)-weak*9
    climb=Math.min(climb,(plane.ceiling-high)*.6)
    // Close to the ground the air holds it up, so that the nose can stay down all the way to a soft landing. Too slow,
    // it comes down hard.
    climb=Math.max(climb,-(1.6+high*.55)*(1+weak*2.6))
    h.vy=ease(h.vy,climb,dt*3)
  }
  const dx=-Math.sin(h.a)*h.speed*dt,dz=-Math.cos(h.a)*h.speed*dt
  if(blocked(h.x+dx,h.y,h.z+dz)){
    if(!h.landed||h.speed>plane.bump)return 'crash'
    h.speed=0;h.power=0;return 'bump'
  }
  h.x+=dx;h.z+=dz
  const next=ground(h.x,h.z)
  if(h.landed){
    // Over an edge it rolls off into the air.
    if(next<h.y-1.2&&h.speed>3){h.landed=false;h.vy=0}
    else{h.y=next;return wet(h.x,h.z)?'crash':''}
  }
  h.y+=h.vy*dt
  if(h.y>next)return ''
  h.y=next
  const down=-h.vy
  if(down>plane.hard||Math.abs(h.roll)>plane.tilt||wet(h.x,h.z))return 'crash'
  if(down<=plane.soft){Object.assign(h,{landed:true,vy:0});return 'land'}
  h.vy=down*.35;h.speed*=.8;return 'bump'
}
export const canLeave=h=>!!h?.landed&&h.speed<1.5
// How far the ground needed for a start reaches, in metres, at full power.
export function run(spec=plane){
  const h=craft({x:0,z:0});let t=0
  while(h.landed&&t<60){stepPlane(h,{gas:1,rise:h.speed>=spec.lift?1:0},1/60,()=>0,()=>false,()=>false,spec);t+=1/60}
  return -h.z
}
