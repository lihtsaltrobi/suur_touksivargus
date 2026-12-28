import {leans} from './cycle-rules.js'
import {banking,bankOfYaw,rollToward,pullOf} from './cycle-lean-rules.js'
import {skids,skid as rear,over,slipAfter,heard,lost} from './cycle-skid-rules.js' // B1997
// Shared by the game and the multiplayer relay. Distances are in metres.
// Cars, vans, SUVs and the sports car also carry a simplified driving model:
// mass in kg, peak engine power in kW, cg the height of the centre of mass,
// front the share of the weight on the front axle at rest, grip the tyre
// friction coefficient, rear how much more the rear tyres hold than the front (else rearGrip; B1997), drive the driven
// axle and gears the forward gears.
// lock is the largest road-wheel steer angle in degrees (B742).
export const vehicles={
  Bolt:{speed:11,r:.32,length:.42,accel:3.5,wheelbase:1.1,label:'Ride Bolt'},
  // B1393: a bicycle, a skateboard and a one-wheeled electric board.
  Bike:{speed:9.5,r:.32,length:.56,accel:2.4,wheelbase:1.06,label:'Sõida jalgrattaga'},
  // B1448: a cargo bike is long, slow to start and to lean over (its roll: cycle-lean-rules.js) and takes a
  // bend wide (side: the sideways pull in m/s² it stands); a quad bike does not lean, and its knobbly
  // tyres (knobs) give away little on a wet or icy road.
  Cargo:{speed:7.4,r:.38,length:.98,accel:1.5,wheelbase:1.94,lock:38,brake:7,side:4.6,label:'Sõida kastirattaga'},
  Quad:{speed:22,r:.58,length:.46,accel:5.2,wheelbase:1.28,lock:30,brake:9,knobs:true,label:'Sõida ATV-ga'},
  Skate:{speed:7,r:.28,length:.2,accel:2.4,wheelbase:.85,label:'Sõida rulaga'},
  Solo:{speed:8.5,r:.28,length:.2,accel:3,wheelbase:.85,label:'Sõida ühe rattaga laual'},
  Moto:{speed:50,r:.42,length:.74,accel:9,wheelbase:1.5,label:'Ride motorbike'},
  // B954, B1450: a car tops out near 160 km/h, the van at 144 and the sports car near 260, so every one
  // of them can break the 50, 90 and 110 limits (speeding.js); more power keeps 0-100 km/h near real times.
  Van:{speed:40,r:1,length:1.41,wheelbase:3,lock:30,mass:2300,power:120,cg:.95,front:.52,grip:.9,drive:'rear',gears:5,brake:9,label:'Drive van'},
  Car:{speed:45,r:.95,length:1.27,wheelbase:2.7,lock:35,mass:1300,power:105,cg:.55,front:.58,grip:1.05,drive:'front',gears:5,brake:10.5,label:'Drive car'},
  Sport:{speed:72,r:.95,length:1.3,wheelbase:2.62,lock:34,mass:1350,power:420,cg:.45,front:.47,grip:1.3,rear:1.22,drive:'rear',gears:6,brake:13,spin:true,label:'Sõida Orkaaniga'},
  // B1459: the rear-engined coupé and the quick tall car of the made-up make Põrsas (porsas-art.js): 250 and 230 km/h.
  Coupe:{speed:69,r:.95,length:1.28,wheelbase:2.3,lock:35,mass:1480,power:340,cg:.47,front:.43,grip:1.12,rear:1.28,drive:'rear',gears:6,brake:12.6,spin:true,label:'Sõida Põrsaga'},
  Crossover:{speed:64,r:1,length:1.38,wheelbase:2.76,lock:34,mass:2050,power:265,cg:.7,front:.53,grip:1.02,drive:'all',gears:6,brake:11,offRoad:.75,label:'Sõida Põrsa maasturiga'},
  SUV:{speed:43.5,r:1,length:1.35,wheelbase:2.86,lock:34,mass:2000,power:150,cg:.8,front:.55,grip:.95,drive:'all',gears:5,brake:9.5,offRoad:.85,label:'Drive SUV'},
  Estate:{speed:44,r:.95,length:1.4,wheelbase:2.78,lock:34,mass:1500,power:115,cg:.55,front:.57,grip:.95,drive:'front',gears:5,brake:10,label:'Drive estate'},
  // B1487: Andrus's black mid-90s boxy estate and the silver low sedan of 1998–2005 by the Varbola school court.
  Wagon:{speed:43,r:.95,length:1.42,wheelbase:2.58,lock:34,mass:1560,power:110,cg:.56,front:.58,grip:.95,drive:'front',gears:5,brake:10,label:'Sõida kombiga'},
  Saloon:{speed:55,r:.95,length:1.3,wheelbase:2.72,lock:35,mass:1420,power:170,cg:.5,front:.5,grip:1.08,rear:1.2,drive:'rear',gears:5,brake:11.5,spin:true,label:'Sõida sedaaniga'},
  // B1884: the big rear-driven saloon that slides (228 km/h), the square one of the eighties (139 km/h, soft and slow) and the
  // moped car: 45 km/h and no more, eight kilowatts for 480 kg, so geared that it still climbs a steep street.
  Pemm:{speed:64,r:.95,length:1.44,wheelbase:2.84,lock:36,mass:1620,power:225,cg:.5,front:.5,grip:1.04,rear:1.13,drive:'rear',gears:6,brake:11.5,spin:true,label:'Sõida Memmega'},
  Laada:{speed:39,r:.85,length:1.26,wheelbase:2.42,lock:34,mass:1060,power:55,cg:.58,front:.54,grip:.84,rear:1.1,drive:'rear',gears:5,brake:8.6,label:'Sõida Higuliga'},
  Aiksamm:{speed:12.5,r:.74,length:.7,wheelbase:1.86,lock:38,mass:480,power:7.5,cg:.55,front:.6,grip:.82,drive:'front',gears:4,brake:7.6,label:'Sõida Aiakäruga'},
  // B1884, round 2: the long all-wheel-driven estate (220 km/h, holds its line), the hybrid crossover (173 km/h, calm) and the
  // electric saloon (223 km/h): one gear, and full pull from rest. motor: the speed (m/s) up to which its motor pulls evenly.
  Aukude:{speed:61,r:.95,length:1.44,wheelbase:2.8,lock:35,mass:1780,power:206,cg:.5,front:.55,grip:1.12,drive:'all',gears:6,brake:12,offRoad:.6,label:'Sõida Õudiga'},
  Toidujota:{speed:48,r:.98,length:1.34,wheelbase:2.7,lock:35,mass:1700,power:135,cg:.68,front:.57,grip:.97,drive:'all',gears:6,brake:10.2,offRoad:.75,label:'Sõida Raevuga'},
  Tosla:{speed:62,r:.95,length:1.4,wheelbase:2.84,lock:35,mass:1830,power:235,motor:19.5,cg:.4,front:.48,grip:1.08,drive:'all',gears:1,brake:12,label:'Sõida Tossutaga'},
  // B1884, round 3: the pickup (158 km/h, slow off the line, hardly minds grass or a slope) and the great limousine (250 km/h:
  // heavy, strong and soft). The sports car (Sport) is the made-up supercar now and drives as before.
  Hiiluks:{speed:44,r:1,length:1.49,wheelbase:2.96,lock:35,mass:2080,power:118,cg:.8,front:.55,grip:.92,drive:'all',gears:6,brake:9.3,offRoad:.95,label:'Sõida Hiirelõksuga'},
  Fantoom:{speed:69.5,r:1,length:1.6,wheelbase:3.3,lock:42,mass:2680,power:415,cg:.62,front:.5,grip:.98,drive:'rear',gears:6,brake:10.8,label:'Sõida Fantoomiga'},
  // B1396: lorries, held to 90 km/h, and a bulldozer. A trailer (trucks-rules.js) only follows.
  Truck:{speed:25,r:1.25,length:2.85,wheelbase:5,lock:42,mass:9000,power:210,cg:1.1,front:.42,grip:.82,drive:'rear',gears:6,brake:5,offRoad:.5,label:'Sõida kaubaautoga'},
  Rig:{speed:25,r:1.25,length:1.8,wheelbase:3.8,lock:42,mass:15000,power:330,cg:1.1,front:.4,grip:.8,drive:'rear',gears:6,brake:4.6,offRoad:.45,label:'Sõida rekkaga'},
  Timber:{speed:25,r:1.25,length:3.4,wheelbase:5.6,lock:42,mass:17000,power:360,cg:1.15,front:.38,grip:.82,drive:'rear',gears:6,brake:4.6,offRoad:.65,label:'Sõida metsaveoautoga'},
  Dozer:{speed:3.2,r:1.45,length:1.25,wheelbase:2.2,lock:50,mass:19000,power:140,cg:.9,front:.5,grip:1,drive:'all',gears:3,brake:8,offRoad:1,label:'Sõida buldooseriga'},
  // B1572: the tank of the military camps (camps-rules.js): slow, very heavy, turns on its tracks with a wide lock.
  Tank:{speed:8.5,r:1.7,length:1.8,wheelbase:3.4,lock:55,mass:42000,power:1100,cg:1,front:.5,grip:1.15,drive:'all',gears:4,brake:9,offRoad:1,label:'Sõida tankiga'},
  // B1563: the farm tractor (farm-machines-rules.js): slow and heavy, all four wheels driven, at home on a field. Less
  // with an implement hitched (farm-machines.js caps it).
  Tractor:{speed:6.5,r:1.05,length:.95,wheelbase:2.35,lock:42,mass:5200,power:48,cg:1.05,front:.4,grip:1,drive:'all',gears:4,brake:7,offRoad:1,label:'Sõida traktoriga'}
}
// Vehicles face local -Z. Limit the visual pitch at cliffs and unloaded tile seams.
export function roadPitch(type,x,z,yaw,height){
  const span=vehicles[type]?.wheelbase
  if(!span)return 0
  const dx=Math.sin(yaw)*span/2,dz=Math.cos(yaw)*span/2
  const rise=height(x-dx,z-dz)-height(x+dx,z+dz)
  return Number.isFinite(rise)?Math.max(-.5,Math.min(.5,Math.atan2(rise,span))):0
}
import {tyreEffect} from './tyres.js'
import {aids} from './driving-aids-rules.js'
import {knocks,shaking,shimmy} from './wear-handling-rules.js'
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
// Full lock in radians; two-wheelers keep their old 0.57 rad bar.
export const lockAngle=spec=>(spec.lock||32.7)*Math.PI/180
const G=9.81
// surface is 1 on a road; off it (grass, sand, verges) the top speed and
// the acceleration drop and rolling drag grows.
export const offRoad=.55
// Tyre slip angle in radians where the side force peaks, and what is left far past it.
export const peakSlip=.14
const slideGrip=.76
// The rear tyres hold a little more than the front so cars understeer gently at the limit.
// catchUp bends the way of a sliding car towards its nose. B1997: by no more than `bend` of the grip, from a little at the
// limit to the most in a wide slide: it used to grow with the speed, so a car in a bend pulled 1.3 g and a sports car 2.
const rearGrip=1.14,catchUp=3.5,bend=[.08,.18]
// B2133: the nose never turns faster than the way can bend: `most` times what the grip allows. What the tyres
// would turn it beyond that is left out, aids() firm of it; a turn a wall or a knock gave it stays. Without it the car threw its nose 50 to 300 % too far into a bend, hung across it and whipped back.
// hold: that share of the grip bends the way just under the limit, from 50 to 80 km/h on, since the cars no longer reach the
// wide slide that held them there: so they corner as hard as before. Not the sports cars, the electric one and the lorries.
const firm={most:1.1,hold:.05,from:14,full:8}
// Side force over the load, normalised: linear up to the peak slip, then falling.
export function tyre(slip){
  const x=Math.abs(slip)/peakSlip
  return Math.sign(slip)*(x<=1?x:1-(1-slideGrip)*Math.min(1,(x-1)/3))
}
// Normalised engine torque against rpm (0 at rest, 1 at the limiter) and its
// scale: power is torque times rpm, and peaks at the limiter.
const torque=x=>.6+.8*x-.5*x*x
const peakPower=torque(1)
// Road speed at the limiter in each gear; the top gear ends at the top speed.
export function gearing(spec){
  const ratio=spec.gears>5?.72:.68
  return Array.from({length:spec.gears},(_,i)=>spec.speed*ratio**(spec.gears-1-i))
}
const idle=.18,reverseTop=7,shiftTime=.15
// Speed in m/s up to which the throttle still pulls with the wheel hard over.
export const turnPace=5
function held(drive,steer,u,ahead,cruise){
  const hard=clamp((Math.abs(steer||0)-.3)/.5,0,1)*clamp(u-turnPace,0,1)
  return ahead&&drive>cruise?drive-(drive-cruise)*hard:drive
}
export const step=1/120
// B1144, B1145: the driving aids the player chose (driving-aids.js sets the level; driving-aids-rules.js says what it does).
export const aid={level:'normal'}

// The single-track ("bicycle") model: one tyre per axle, slip angles, a
// friction circle per axle, load moving between the axles under acceleration,
// yaw inertia, an engine with an automatic gearbox and a rear handbrake.
// p.speed stays the forward speed along the nose; p.side is the sideways speed
// (positive towards increasing heading), p.yaw the yaw rate, p.drift how far
// the rear axle slides out, p.skid how hard the tyres are sliding (0 to 1).
function car(p,throttle,steer,brake,dt,grade,surface,hold){
  const spec=vehicles[p.ride],m=spec.mass,back=spec.rear||rearGrip,L=spec.wheelbase
  const a=L*(1-spec.front),b=L*spec.front,Iz=m*a*b*1.1
  const mu=spec.grip*(.3+.7*surface)*hold
  // B872: flat tyres cut speed and power, drag, and grip on their corner.
  const flat=tyreEffect(p.tyres||0),muF=mu*(flat.grip[0]+flat.grip[1])/2,muR=mu*(flat.grip[2]+flat.grip[3])/2
  const limit=spec.speed*(1-(p.wear||0)*.24)*surface*flat.speed
  // B1150: the knocks it has taken bend the track, shake the front and weaken the brakes and the engine.
  const hurt=knocks(p.wear)
  const gears=gearing(spec),power=spec.power*1000*(p.turbo?1.35:1)*(.4+.6*surface)*flat.power*(hurt?hurt.power:1)
  const input=clamp(steer,-1,1),hand=!!brake,full=lockAngle(spec)
  let vx=p.speed||0,vy=p.side||0,r=p.yaw||0,ax=p.ax||0,turn=0,skid=0,X=0,Y=0
  let gear=p.gear?clamp(p.gear,-1,spec.gears):1,shift=p.shift||0
  // Jumping in at speed (a race start, a cheat) picks the right gear at once.
  if(!p.gear)while(gear<spec.gears&&Math.abs(vx)>gears[gear-1]*.9)gear++
  if(p.wear>=3){
    Object.assign(p,{speed:0,side:0,yaw:0,ax:0,drift:0,skid:0,rpm:0,move:[0,0]})
    return 0
  }
  const n=Math.ceil(dt/step-1e-9),h=dt/n,old=.8**(h/step) // B1997: the weight shifts at the same pace at any step
  for(let i=0;i<n;i++){
    const u=Math.abs(vx),dir=vx<0?-1:1
    p.steer=(p.steer||0)+(input-(p.steer||0))*(1-Math.exp(-9*h))
    // The wheel turns less at speed, to about where the front tyres peak.
    const lock=Math.min(full,peakSlip+L*mu*G/Math.max(1,u*u))
    // A little automatic countersteer catches a slide unless the handbrake is on.
    const rearSlip=Math.atan2(-(vy-b*r),Math.max(u,1))
    const assist=hand?0:clamp(rearSlip*.5,-.25,.25)*(u>5?1:0)
    // A flat tyre drags its corner back, which pulls the car to that side, and
    // its flattened tread wobbles the nose once per wheel turn.
    let bias=0
    if(flat.n){
      p.wobble=((p.wobble||0)+u*h/.36)%(2*Math.PI)
      bias=(flat.pull+flat.wobble*Math.sin(p.wobble))*Math.min(1,u/4)*dir
    }
    if(hurt){
      p.shimmy=((p.shimmy||0)+h*2*Math.PI*shimmy)%(2*Math.PI)
      bias+=hurt.pull*Math.min(1,u/4)*dir+hurt.shake*Math.sin(p.shimmy)*shaking(u)
    }
    const delta=clamp(p.steer*lock-assist*dir+bias,-full-.03,full+.03)
    // Gearbox: shift up near the limiter, down when the engine would lug.
    const reverse=throttle<0&&vx<.5||vx<-.5&&throttle<=0
    if(reverse)gear=-1
    else if(gear<1)gear=1
    if(gear>0&&shift<=0){
      if(gear<spec.gears&&u/gears[gear-1]>.95){gear++;shift=shiftTime}
      else if(gear>1&&u/gears[gear-2]<.7){gear--;shift=shiftTime*.5}
    }
    shift-=h
    const top=gear<0?reverseTop:gears[gear-1]
    const rev=Math.max(idle,u/top)
    // Engine force at the wheels: power over the gear's speed, cut by the
    // governor near the speed limit, by the wear and by the surface.
    const want=gear<0?Math.max(0,-throttle):Math.max(0,throttle)
    const cap=gear<0?Math.min(6,limit*.42):limit
    const governor=clamp((cap-u)/(cap*.015),0,1)
    // An electric motor (motor, B1884) has no revs to climb: an even pull up to that speed, its full power above it.
    const pull=spec.motor?power/Math.max(u,spec.motor):power/peakPower*torque(Math.min(1,rev))/top
    let drive=shift>0?0:want*pull*governor*(gear<0?-1:1)
    // B742: with the wheel hard over the engine only pulls up to a turning
    // pace, then just holds the speed, so W+A turns round in a street.
    drive=held(drive,p.steer,u,gear>0,(.015+(1-surface)*.12+flat.drag)*m*G+.45*u*u)
    const A=aids(aid.level,!!spec.spin&&gear>0,!!spec.spin) // B1144, B1145
    // Foot brake when the throttle opposes the motion, handbrake on the brake key.
    const footBrake=throttle*vx<0&&u>.2
    const stopping=footBrake||hand&&u<5
    const locked=hand&&u>=5
    let brakeF=0,brakeR=0
    if(stopping){
      const weak=A.brake*(hurt?hurt.brake:1)
      brakeF=-dir*spec.brake*m*.65*weak;brakeR=-dir*spec.brake*m*.35*weak;drive=0
    }else if(locked){
      brakeF=-dir*spec.brake*m*.65*Math.max(0,1-Math.abs(input)*1.5);drive=0
    }
    // Resistance: rolling, air, engine braking off the throttle, more off the road.
    const roll=(.015+(1-surface)*.12+flat.drag)*m*G+.45*u*u+(want||gear<0?0:m*(.35+.5*Math.min(1,rev)))
    let resist=-dir*roll
    if(u>cap+.05)resist-=dir*m*Math.min(6,(u-cap)/h)
    if(!stopping&&!locked&&u>.2)resist-=m*G*clamp(grade,-.4,.4)
    // Load on each axle, moved towards the rear under acceleration.
    const transfer=m*ax*spec.cg/L
    const Ff=clamp(m*G*spec.front-transfer,.15*m*G,.85*m*G),Fr=m*G-Ff
    let driveF=spec.drive==='rear'?0:spec.drive==='all'?drive*.45:drive,driveR=drive-driveF
    // Traction control keeps the driven wheels just below wheelspin, except
    // in the sports car, which can spin its rear wheels a little and slide.
    const tc=A.tc
    driveF=clamp(driveF,-tc*muF*Ff,tc*muF*Ff);driveR=clamp(driveR,-tc*muR*Fr*back,tc*muR*Fr*back)
    // Wheel-plane velocities and slip angles.
    const cos=Math.cos(delta),sin=Math.sin(delta),vyf=vy+a*r,vyr=vy-b*r
    const longF=vx*cos+vyf*sin,latF=-vx*sin+vyf*cos
    const slipF=Math.atan2(latF,Math.max(Math.abs(longF),1)),slipR=Math.atan2(vyr,Math.max(u,1))
    // Friction circle: longitudinal force first, the side force gets what is left.
    function axle(load,fx,slip,mu){
      const max=mu*load
      let fy=-max*tyre(slip),spin=0
      if(Math.abs(fx)>max){const over=Math.abs(fx)/max-1;spin=Math.min(1,over*4);fx=Math.sign(fx)*max*.9;fy*=Math.max(.35,1-3*over)}
      else fy=Math.sign(fy)*Math.min(Math.abs(fy),Math.sqrt(max*max-fx*fx))
      return [fx,fy,Math.max(spin,clamp(Math.abs(slip)/peakSlip-1,0,1))]
    }
    // B1144: strong aids hold the foot brake just inside the grip (ABS); with the aids off a hard brake locks the
    // front wheels, which then slide straight on instead of steering.
    if(stopping&&A.abs){brakeF=clamp(brakeF,-.9*muF*Ff,.9*muF*Ff);brakeR=clamp(brakeR,-.9*muR*Fr*back,.9*muR*Fr*back)}
    let [fxf,fyf,sf]=axle(Ff,driveF+brakeF,slipF,muF)
    if(stopping&&A.lock&&Math.abs(brakeF)>muF*Ff){fyf*=.15;sf=1}
    let fxr,fyr,sr
    if(locked){
      // A locked rear axle slides: its whole friction force opposes its sliding velocity.
      const v=Math.hypot(vx,vyr),k=muR*.55*Fr/Math.max(v,.5)
      fxr=-vx*k;fyr=-vyr*k;sr=clamp(v/6,0,1)
    }else[fxr,fyr,sr]=axle(Fr*back,driveR+brakeR,slipR,muR)
    const Fx=fxf*cos-fyf*sin+fxr+resist,Fy=fxf*sin+fyf*cos+fyr
    const before=vx
    // Below walking pace, and when reversing, the tyres just roll where they
    // point: the kinematic bicycle (Ackermann) model, turn radius
    // R = L / tan(delta) and yaw rate r = v / R = v tan(delta) / L. Above it
    // the tyre slip model takes over smoothly.
    // B742: a reversing car turning hard has sideways speed at its centre,
    // so test the rear axle's, or full lock in reverse spun it on the spot.
    // B956: with a wall at its side (physics.js drive() sets touch) the nose slides on it, so the tyres do not only roll.
    const k=p.touch>0&&vx>=0?1:vx<-.5&&Math.abs(vy-b*r)<1.5?0:clamp((Math.hypot(vx,vy)-3)/2,0,1)
    let nvx=vx+h*(Fx/m+vy*r)
    let nvy=vy+h*(Fy/m-vx*r),nr=r+h*(a*fyf*cos+a*fxf*sin-b*fyr)/Iz
    if(k<1){
      const kr=nvx*Math.tan(delta)/L
      nr=k*nr+(1-k)*kr;nvy=k*nvy+(1-k)*b*kr
    }
    // Once the handbrake is let go, the slide bends the car's path towards
    // its nose rather than snapping the nose back, so a handbrake turn turns.
    // Stability control also pulls the yaw rate towards what the wheel asks
    // for, within grip; the sports car gets a looser one.
    if(!hand&&Math.abs(rearSlip)>peakSlip){
      const asked=clamp(vx*Math.tan(delta)/L,-mu*G/Math.max(u,1),mu*G/Math.max(u,1))
      const most=(bend[0]+bend[1]*clamp((Math.abs(rearSlip)/peakSlip-1.2)/2,0,1))*A.catch*mu*G
      nvy-=h*k*clamp(catchUp*A.catch*mu*(vy-b*r),-most,most);nr-=h*k*A.yaw*(r-asked)
    }
    if(!hand&&A.firm&&!(p.touch>0)){
      if(!spec.spin&&!spec.motor&&m<5000&&Math.abs(rearSlip)<=peakSlip){
        const near=clamp((Math.abs(rearSlip)/peakSlip-.6)/.4,0,1)*clamp((u-firm.from)/firm.full,0,1)
        nvy-=h*k*clamp(catchUp*mu*(vy-b*r),-1,1)*near*firm.hold*mu*G
      }
      const can=firm.most*mu*G/Math.max(u,1),goal=clamp(vx*Math.tan(clamp(p.steer*lock+bias,-full,full))/L,-can,can)
      const more=nr-r,past=nr-goal
      if(more*nr>0&&past*nr>0)nr-=Math.sign(nr)*Math.min(Math.abs(more),Math.abs(past))*k*Math.min(1,u/8)*A.firm
    }
    // Past about 35 degrees of slide a stabiliser eases the spin, so a
    // handbrake turn stays a drift unless it is held for long.
    // B1997: without the hand brake it starts at 14, so lifting off or braking in a bend steps out but does not spin.
    const over=hand?Math.abs(rearSlip)-.6:(Math.abs(rearSlip)-.25)*1.5
    if(over>0&&nr*rearSlip>0)nr-=Math.sign(nr)*Math.min(Math.abs(nr),h*over*k*A.stab)
    // Brakes and drag stop the car but never push it backwards.
    if(!(drive*nvx>0)&&before*nvx<=0||!drive&&Math.abs(nvx)<.05&&!(resist*dir>0))nvx=0
    if(nvx===0&&!drive&&Math.abs(nvy)<.3){nvy=0;nr=0}
    ax=clamp((nvx-vx)/h,-15,15)*(1-old)+ax*old
    vx=nvx;vy=nvy;r=nr;turn+=r*h
    // The path over this frame, in the frame of the heading it started with.
    const c=Math.cos(turn),sn=Math.sin(turn)
    X+=(vx*c-vy*sn)*h;Y+=(vx*sn+vy*c)*h
    skid=Math.max(skid,u>4?Math.max(sf,sr):0)
    p.rpm=spec.motor?Math.min(1,u/gears[0]):Math.min(1.02,gear<0?rev:shift>0?(p.rpm||idle)*.97:u<gears[0]*.25?Math.max(rev,idle+.3*want):rev)
  }
  vx=clamp(vx,-Math.min(6,limit*.42)-1,Math.max(limit,Math.abs(vx)))
  Object.assign(p,{speed:vx,side:vy,yaw:r,ax,gear,shift,skid,move:[X,Y],
    drift:Math.abs(vx)<.5?0:Math.atan2(-(vy-b*r),Math.abs(vx))})
  return turn
}

// hold: the share of the dry grip that a wet road leaves (grip-rules.js, B1146).
export function controls(p,throttle,steer,brake,dt,grade=0,surface=1,hold=1){
  const spec=vehicles[p.ride]
  if(spec.mass)return car(p,throttle,steer,brake,dt,grade,surface,hold)
  // B1113 (M031): the two-wheelers, boards and quads take the same steps of at most 1/120 s as the cars, so a slow
  // frame turns and speeds them as far as several quick ones.
  if(dt>step+1e-9){
    const n=Math.ceil(dt/step-1e-9),h=dt/n;let turn=0,X=0,Y=0,slid=false
    for(let i=0;i<n;i++){
      const c=Math.cos(turn),s=Math.sin(turn)
      turn+=controls(p,throttle,steer,brake,h,grade,surface,hold)
      const x=p.move?p.move[0]:p.speed*h,y=p.move?p.move[1]:0
      slid||=!!p.move;X+=x*c-y*s;Y+=x*s+y*c
    }
    if(slid)p.move=[X,Y] // B1997: a skidding one goes where it slides, not where it points
    return turn
  }
  if(spec.knobs)hold=1-(1-hold)*.4
  const was=p.slip||0
  let v=was?Math.sign(p.speed||1)*Math.hypot(p.speed,p.side||0):p.speed||0
  const limit=spec.speed*(1-(p.wear||0)*.24)*surface*(p.power??1) // B1028: an empty scooter crawls
  const braking=brake||throttle*v<0
  if(braking||!throttle){
    const drag=(braking?(spec.brake||10)*hold*(1-rear.drag*Math.min(1,Math.abs(was)/.4)):1.1+.003*v*v)*(2-surface)
    v=Math.sign(v)*Math.max(0,Math.abs(v)-dt*drag)
  }else{
    v+=held(1,p.steer,Math.abs(v),true,0)*throttle*spec.accel*(p.turbo?1.35:1)*surface*dt*(1-.48*Math.abs(v)/limit)
    if(Math.abs(v)>limit)v=Math.sign(v)*Math.max(limit,Math.abs(v)-dt*6)
  }
  if(!braking&&Math.abs(v)>.2)v-=9.81*dt*clamp(grade,-.4,.4)
  p.speed=p.wear>=3?0:clamp(v,-Math.min(6,limit*.42),Math.max(limit,Math.abs(v)))
  // Smooth the handlebar, then limit lateral acceleration in tight turns.
  p.steer=(p.steer||0)+(clamp(steer,-1,1)-(p.steer||0))*(1-Math.exp(-9*dt))
  p.side=p.yaw=p.drift=0;p.move=null
  // Kinematic bicycle: yaw rate = v tan(delta) / wheelbase, capped by grip below.
  const yaw=p.speed*Math.tan(p.steer*lockAngle(spec))/spec.wheelbase
  const grip=(spec.side||8)*hold/Math.max(1,Math.abs(p.speed))
  let turn
  if(leans(p.ride)){
    // Bank into the turn, then derive curvature from the lateral acceleration. B1151: the bank is v·yaw/g, as steep
    // as the kind allows, and rolls in and back up over its own time (cycle-lean-rules.js).
    p.lean=rollToward(p.ride,p.lean,bankOfYaw(p.ride,p.speed,clamp(yaw,-grip,grip)),dt)
    const limit=Math.min(grip,Math.abs(p.speed)*Math.tan(lockAngle(spec))/spec.wheelbase)
    turn=Math.abs(p.speed)<.1?0:clamp(pullOf(p.lean)/p.speed,-limit,limit)*dt
  }else{
    turn=clamp(yaw,-grip,grip)
    // B1151: a kick scooter turns as it steers, and its rider banks with the bend it takes.
    if(banking(p.ride))p.lean=rollToward(p.ride,p.lean,bankOfYaw(p.ride,p.speed,turn),dt)
    turn*=dt
  }
  if(!skids(p.ride)||p.wear>=3){p.slip=0;return turn}
  // B1997: the rear wheel steps out (cycle-skid-rules.js).
  const go=p.speed,side=spec.side||8,hand=!!brake&&go>rear.from
  let b=was
  if(b||go>rear.from&&(hand||hold<rear.loose[0]))
    b=slipAfter(was,{v:Math.max(0,go),bars:p.steer,hand,gas:braking?0:Math.max(0,throttle),hold,more:over(Math.min(side,Math.abs(go*yaw)),braking?0:Math.max(0,throttle)*Math.min(5,spec.accel),side,hold)},dt)
  p.slip=b
  if(hand)p.skid=heard(b,go,true)
  else if(p.skid)p.skid=0
  if(!b&&!was)return turn
  // The nose swings by what the slide grows; as it comes back, the way bends after the nose for a part of it, as far as the road holds.
  const less=was*b>=0&&Math.abs(b)<Math.abs(was)?was-b:0,path=clamp(less*rear.bend,-grip*dt,grip*dt)
  p.skid=heard(b,go,hand)
  p.speed=go*Math.cos(b);p.side=-go*Math.sin(b);p.drift=b
  // Slid along the way in the middle of the step, seen from the nose at its start.
  const at=turn/2-was
  p.move=[go*Math.cos(at)*dt,go*Math.sin(at)*dt]
  if(lost(b,go))p.spill=go
  return turn+path+b-was
}
// Diameter in metres of the circle the vehicle's centre drives with W and A
// held from rest (or kept at a steady speed), measured over its second lap.
export function turningCircle(ride,speed=0,steer=1,dt=1/60){
  const p={ride,speed},box=[1e9,-1e9,1e9,-1e9]
  let x=0,z=0,a=0
  for(let i=0;i<60/dt&&Math.abs(a)<4*Math.PI;i++){
    const turn=controls(p,speed&&Math.abs(p.speed)>=Math.abs(speed)?0:Math.sign(speed)||1,steer,false,dt)
    const [X,Y]=p.move||[p.speed*dt,0]
    x+=-Math.sin(a)*X-Math.cos(a)*Y;z+=-Math.cos(a)*X+Math.sin(a)*Y;a+=turn
    if(Math.abs(a)>2*Math.PI){box[0]=Math.min(box[0],x);box[1]=Math.max(box[1],x);box[2]=Math.min(box[2],z);box[3]=Math.max(box[3],z)}
  }
  return (box[1]-box[0]+box[3]-box[2])/2
}
// Test a person against the leading cap of the vehicle. Ignore different
// floors and contacts moving away. A glancing impact transfers less momentum.
export function contact(car,person,tolerance=0){
  if(!Object.hasOwn(vehicles,car.ride)||!Number.isFinite(car.speed)||Math.abs(car.speed)<.2)return
  if(Math.abs(car.y-person.y)>1.45)return
  const spec=vehicles[car.ride],dir=Math.sign(car.speed)
  const dx=-Math.sin(car.a)*dir,dz=-Math.cos(car.a)*dir
  const x=person.x-car.x,z=person.z-car.z
  const along=x*dx+z*dz-spec.length,side=x*dz-z*dx
  const r=spec.r+.32
  if(along<-.1||Math.abs(side)>r||Math.hypot(along,side)>r+tolerance)return
  const strength=Math.min(Math.abs(car.speed),spec.speed)*Math.sqrt(1-(side/r)**2)
  const angle=Math.atan2(-dx,-dz)+.65*side/r
  return {angle,strength}
}
// B1811: a nudge slows the car to 2.5 m/s, and it takes 3 to knock somebody down, so a car that started beside a
// person could push on for ever. Whoever a car or van bumps again within `within` ms, and is driven at, goes down.
// last: {id,at} of the bump before, or null. Used by the page (rides.js) and the server (hits.mjs).
export const pressing={within:1500,least:1,down:3}
export function pressed(last,id,ride,strength,now){
  const on=last&&last.id===id&&now-last.at<=pressing.within&&vehicles[ride]?.mass
  return on&&strength>=pressing.least?Math.max(pressing.down,strength):strength
}
