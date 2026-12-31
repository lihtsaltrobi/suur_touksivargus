// B2332: how a boat lies on the water: the swell under its hull, the bow that rises as it gathers way, the lean in a turn. Only how it is
// drawn: where it goes is boat-rules.js stepBoat. Every page works it out from where the boat is seen to go, so nothing is sent. Pure.
const TAU=Math.PI*2,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
// rise: how far (radians) the bow comes up at the most; lean: into the turn at the hardest, below 0 out of it, as a heavy hull does;
// quick: how fast it answers (rad/s); a light boat jumps on the waves, a heavy one goes through them.
export const hulls={
  kala:{rise:.055,lean:-.09,quick:3.2},
  jaht:{rise:.075,lean:.1,quick:3.8},
  purje:{rise:.02,lean:-.05,quick:2.8},
  rib:{rise:.15,lean:.24,quick:6},
  kaater:{rise:.13,lean:.22,quick:4.6}
}
// The swell: three trains of waves that go with the wind, long ones first: length (m), share of the height, how far off the wind they run.
const trains=[[19,.5,0],[11,.33,.6],[6.5,.17,-.8]].map(([long,share,off])=>({k:TAU/long,w:Math.sqrt(9.81*TAU/long),share,c:Math.cos(off),s:Math.sin(off)}))
// How high (m) over and under the calm level it goes at a wind of `power` (G.wind, 0 to about 2): the drawn sea is level, so not much.
export const swell=power=>.035+.085*clamp(power,0,2)
// The water's height at x,z over the calm level at t seconds; way: the unit vector {x,z} the wind blows to.
export function seaAt(x,z,t,power,way){
  let h=0
  for(const {k,w,share,c,s} of trains)h+=share*Math.sin(k*(x*(way.x*c-way.z*s)+z*(way.x*s+way.z*c))-w*t)
  return h*swell(power)
}
// The bow comes up over the hill of its own wave at a third of the top speed, and goes down again as it planes.
export const hump=share=>{const u=Math.abs(share)/.32;return u*Math.exp(1-u)}
export const afloat=()=>({y:0,pitch:0,roll:0,vy:0,vp:0,vr:0,x:NaN,z:0,a:0,v:0,turn:0,gain:0})
const turned=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
// One frame of the boat at x,z facing a. s: afloat(), kept between frames; its y, pitch and roll are the answer (three.js rotation x and z of
// one that looks at −z). boat: boat-rules.js boats[type].
export function float(s,type,boat,x,z,a,t,dt,power,way){
  if(!(dt>0))return s
  const far=Math.hypot(x-s.x,z-s.z)
  if(!(far<Math.max(8,60*dt))){Object.assign(s,afloat(),{x,z,a})}
  else{
    const v=(-(x-s.x)*Math.sin(a)-(z-s.z)*Math.cos(a))/dt,w=turned(a,s.a)/dt,k=1-Math.exp(-dt*6),was=s.v
    s.v+=(v-s.v)*k;s.turn+=(w-s.turn)*k;s.gain+=((s.v-was)/dt-s.gain)*k;s.x=x;s.z=z;s.a=a
  }
  const q=hulls[type]||hulls.kala,sin=Math.sin(a),cos=Math.cos(a),L=boat.length*.4,B=boat.beam*.45
  const bow=seaAt(x-sin*L,z-cos*L,t,power,way),stern=seaAt(x+sin*L,z+cos*L,t,power,way),right=seaAt(x+cos*B,z-sin*B,t,power,way),left=seaAt(x-cos*B,z+sin*B,t,power,way)
  const share=s.v/boat.speed,Y=(bow+stern+right+left)/4,P=Math.atan2(bow-stern,2*L)+(s.v>0?q.rise*hump(share):0)+clamp(s.gain,-6,6)*.008,R=Math.atan2(right-left,2*B)+q.lean*clamp(s.turn*share/boat.turn,-1,1)
  // Springs, in steps of a sixtieth at the most.
  for(let left_=Math.min(dt,.2);left_>1e-6;){
    const h=Math.min(left_,1/60),k=q.quick*q.quick,d=2*.45*q.quick;left_-=h
    s.vy+=((Y-s.y)*k-s.vy*d)*h;s.y+=s.vy*h
    s.vp+=((P-s.pitch)*k-s.vp*d)*h;s.pitch+=s.vp*h
    s.vr+=((R-s.roll)*k-s.vr*d)*h;s.roll+=s.vr*h
  }
  return s
}
