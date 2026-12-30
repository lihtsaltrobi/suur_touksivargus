// B1395: the little plane the player flies, "Pääsuke P-1" (a fictional make). Pure rules for rolling, flying and
// landing, shared by the game, the server and the tests.
export const hangar={x:3786,z:2266,a:-Math.PI/2} // its stand at the airport, north of the pier
// B2151: `most` is the level speed at full power, m/s, and stays so up to THIN of the ceiling: 56 m/s is a real light
// aircraft's 200 km/h (rob: 90 km/h over the town was not a plane's). It was 44, and the air thinned from the ground up
// to a ceiling of 170 m, so little of that was left. ceiling: the streets are drawn as far as 365 m from the eye (weather.js
// clearFar), so from 400 m up nothing real is left below to fly over. flaps: how many times its drag the closed throttle held back (S)
// adds: so slippery a plane would else float for a kilometre before it is slow enough to land.
export const plane={most:56,lift:21,stall:17,gas:.55,push:5,brake:6,bank:.8,nose:.34,ceiling:400,flaps:1.5,
  soft:3.6,hard:7.5,tilt:.5,bump:9,wing:4.6}
// B1572: the jet at Ämari (camps-rules.js), "Kiirkajakas K-9": faster, and it needs more speed to lift and to stay up.
// B2151: its level speed is this one number, m/s. What limits it is not the city's loading (over the centre of Tallinn at 420
// km/h no street was missing) but tile-ahead.js: above 120 m/s `leadPoint` and `airborne` ask for nothing ahead, and its
// dive (fastest()) must stay under that. Raise those first, then this.
export const jetSpeed=100
export const jet={...plane,most:jetSpeed,lift:26,stall:21,push:7.2,gas:.7,flaps:2.5,wing:4.7}
// B2151: past OVER of the level speed the air holds back hard (a propeller plane's red line, a jet's sound barrier), so a
// dive ends at about fastest(). The server lets a pilot go that fast (server/leap.mjs).
export const THIN=.8,OVER=1.05
export const fastest=spec=>spec.most*1.2
// The planes' stands: the shared city state key, where it stands, its make, its handling and its snapshot mark k.
export const hangars=[{key:'plane',...hangar,name:'Pääsuke P-1',spec:plane,k:1},{key:'plane2',x:-29560,z:20225,a:-.963,name:'Kiirkajakas K-9',spec:jet,k:2}]
// B2152: the planes of Tallinn airport, flown too (takeplane-rules.js): the little ones, the propeller airliner, the jet and
// the freighter. Heavier: slower to answer, longer to start and stop. wingY: the wing's height over the ground; half:
// half the body's width; long: from the middle to the nose and to the tail, both of which must fit; reverse: pushed back
// this fast with S from a standstill (they stand nose to the pier); steer: how fast the nose wheel turns them; view: how far
// behind the camera is; pivot: the height they tilt about; climb: as in a real airliner the stick held back lifts the nose no
// further than this, nor so far that the wing lets go.
const heavy={...plane,climb:.3,bank:.42,nose:.2,tilt:.2,soft:4,hard:7,reverse:2.6,steer:.34,pivot:3.4}
export const frames={
  small:{...plane,most:75,lift:30,stall:23,push:4.6,nose:.3,bank:.7,wing:7.4,wingY:2.2,half:.95,long:7,reverse:2,steer:.7,view:21,pivot:1.8},
  prop:{...heavy,most:85,lift:42,stall:33,push:3.3,wing:12.8,wingY:3.9,half:1.35,long:12.6,view:36},
  jet:{...heavy,most:100,lift:58,stall:46,push:3.3,wing:16.4,wingY:2.4,half:1.95,long:17.6,view:47},
  freighter:{...heavy,most:95,lift:62,stall:49,push:2.9,wing:16.4,wingY:2.4,half:1.95,long:17.6,view:47}
}
// Their snapshot marks: 10 and the look (airport-art.js looks), which says the kind.
const kindOf=['jet','prop','jet','jet','freighter','small','small','jet']
export const airMark=look=>10+look
export const airLook=k=>Number.isInteger(k)&&k>=10&&k<10+kindOf.length?{look:k-10,kind:kindOf[k-10],spec:frames[kindOf[k-10]]}:null
export const specOf=k=>hangars.find(q=>q.k===k)?.spec||airLook(k)?.spec
const defaults=plane,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),ease=(from,to,k)=>from+(to-from)*(1-Math.exp(-k))
export const craft=at=>({x:at.x,y:at.y??0,z:at.z,a:at.a??0,speed:0,vy:0,power:0,pitch:0,roll:0,landed:true})

// One step. input {gas, turn, rise} in -1…1: gas opens and closes the throttle and brakes on the ground, turn 1 rolls
// to the left, rise lifts the nose. ground(x,z) is the floor under the plane, blocked(x,y,z) whether something solid is
// there, wet(x,z) whether that floor is water. Returns 'crash', 'bump', 'land', 'lift' or ''.
// B1880: flown like a light aircraft (rob #22536: as in Flight Simulator 2024), not on rails. The stick turns the plane
// at a rate and it keeps its attitude when let go (only a little levelling of the wings); the wings carry with the square
// of the airspeed and the angle the nose makes with the way it goes, banking takes lift away, so a turn wants the nose
// pulled up and costs speed; it turns as fast as its bank and speed make it (g·tan(bank)/v); climbing costs speed and
// diving gains it; below the stall the wing lets go and the nose drops; no cushion near the ground: a landing wants a
// flare, a low sink, the wings level and the nose not down. B2151: only near the
// ceiling does the air give out: below THIN of it a plane flies as fast as at the ground.
const G=9.81
export function stepPlane(h,{gas=0,turn=0,rise=0},dt,ground,blocked,wet=()=>false,plane=defaults){
  h.power=clamp(h.power+gas*plane.gas*dt,0,1)
  const floor=ground(h.x,h.z),high=h.y-floor,thin=clamp((1.25-high/plane.ceiling)/(1.25-THIN),0,1)
  // Thrust falls off towards the top speed and in thin air; drag grows with the square of the speed.
  const fast=h.speed/plane.most,thrust=h.power*plane.push*(1-.5*fast)*(h.landed?1:thin)
  const flaps=!h.landed&&gas<0&&h.power<.05?plane.flaps:0,drag=plane.push*.5*fast*fast*(1+flaps)+Math.max(0,fast-OVER)*60
  if(h.landed){
    // B2152: a big plane is pushed back with S, once it stood still with S let go, so that braking does not run on into it.
    if(h.speed<=0&&plane.reverse){
      if(gas>=0)h.rested=true
      h.speed=gas<0&&h.rested&&h.power<.05?Math.max(-plane.reverse,h.speed-.9*dt):Math.min(0,h.speed+(1.5+thrust)*dt)
      if(!h.speed)h.speed=gas<0?0:Math.max(0,thrust-(h.power<.05?.3:0))*dt
    }else{
      h.speed=Math.max(0,h.speed+(thrust-drag-(h.power<.05?.3:0))*dt)
      if(gas<0)h.speed=Math.max(0,h.speed-plane.brake*dt)
      if(h.speed>0)h.rested=false
    }
    h.a+=turn*dt*(plane.steer||.95)*Math.max(-1,Math.min(1,h.speed/5))*(1-.55*Math.min(1,h.speed/plane.lift))
    // Rotation: past most of the lift speed the nose comes up with the stick, and the plane flies when the wings carry it.
    h.pitch=ease(h.pitch,h.speed>plane.lift*.8&&rise>0?.16:0,dt*2.5);h.roll=ease(h.roll,0,dt*6);h.vy=0
    if(lift(h,plane,0)>1.02){h.landed=false;h.vy=.8;h.y=floor;return 'lift'}
  }else{
    // Rates, not positions: the attitude stays where the stick left it; the wings level themselves only slowly.
    h.roll=clamp(h.roll+(turn*plane.bank*1.6-h.roll*.12)*dt,-1.15,1.15)
    const path=Math.atan2(h.vy,Math.max(h.speed,1)),most=plane.climb?Math.max(h.pitch-.4*dt,Math.min(plane.climb,path+.2)):.6
    h.pitch=clamp(h.pitch+rise*plane.nose*1.3*dt,-.7,most)
    const carry=lift(h,plane,path)*(high<plane.wing?1.08:1)*thin
    // Stalled: the nose falls on its own and a wing drops a little.
    if(h.speed<plane.stall){h.pitch-=.45*dt;h.roll+=(h.roll>=0?.25:-.25)*dt}
    h.vy+=(carry*Math.cos(h.roll)-1)*G*dt
    h.vy=clamp(h.vy,-Math.max(40,h.speed),Math.max(25,h.speed*.7))
    // Along the way it goes: thrust, drag, the climb's cost, and the bank's (induced drag).
    h.speed=Math.max(0,h.speed+(thrust-drag-G*Math.sin(path)-Math.abs(Math.sin(h.roll))*plane.push*.25*fast)*dt)
    h.a+=G*Math.tan(h.roll)/Math.max(h.speed,8)*dt
  }
  const dx=-Math.sin(h.a)*h.speed*dt,dz=-Math.cos(h.a)*h.speed*dt
  if(blocked(h.x+dx,h.y,h.z+dz,h.speed<0)){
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
  // A touchdown: too fast down, a wing low, the nose dug in or water wrecks it; a soft one with the nose up lands.
  if(down>plane.hard||Math.abs(h.roll)>plane.tilt||wet(h.x,h.z)||h.pitch<-.25)return 'crash'
  if(down<=plane.soft&&h.pitch>-.06){Object.assign(h,{landed:true,vy:0,pitch:Math.max(0,h.pitch)});return 'land'}
  h.vy=down*.35;h.speed*=.8;return 'bump'
}
// B1880: how much the wings carry, as a share of the weight: with the square of the airspeed and the angle of the nose
// above the way it goes (from a zero-lift angle of −0.05): the whole weight at the lift speed with the nose 0.12 up. Past
// the critical angle (0.28) and below the stall speed the wing lets go.
export const zeroLift=-.05,trimAoa=.12,critical=.28
export function lift(h,spec,path=0){
  const aoa=h.pitch-path,slow=clamp((h.speed-spec.stall*.85)/(spec.stall*.15),0,1)
  const over=aoa>critical?clamp(1-(aoa-critical)*5,.3,1):1
  return (h.speed/spec.lift)**2*clamp((aoa-zeroLift)/(trimAoa-zeroLift),-.4,(critical-zeroLift)/(trimAoa-zeroLift))*slow*over
}
// B2151: the longest step, in seconds: a sixtieth, and never further than STRIDE metres, so that nothing a wing's width
// thick is jumped over at any speed.
export const STRIDE=.6
export const stepAt=h=>Math.min(1/60,STRIDE/Math.max(1,Math.hypot(h.speed,h.vy)))
export const canLeave=h=>!!h?.landed&&Math.abs(h.speed)<1.5
// How far the ground needed for a start reaches, in metres, at full power.
export function run(spec=plane){
  const h=craft({x:0,z:0});let t=0
  while(h.landed&&t<60){stepPlane(h,{gas:1,rise:h.speed>=spec.lift*.8?1:0},1/60,()=>0,()=>false,()=>false,spec);t+=1/60}
  return -h.z
}
