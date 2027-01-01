// B2265: roads that are not paved (road-surface.js compacted, gravel, dirt, grass; docs/gravel.md): two wheel tracks, loose stones
// beside them, potholes and washboard. What lies where goes by the place alone, so the road's picture (winter.js, the GLSL below), the
// tyres (rides.js, motion.js), the body on its springs (lean.js) and every player's page find the same. Pure.
// The dice are whole numbers under 2^24, which a graphics card's 32-bit numbers hold exactly.
const N=289
const mod=v=>((v%N)+N)%N,perm=v=>(v*34+1)*v%N
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const dice=(i,j,k=0)=>perm(perm(perm(mod(i))+mod(j))%N+k)/N
// A smooth field 0..1 over the land, `size` metres from one height to the next.
export function field(x,z,size,k){
  const i=Math.floor(x/size),j=Math.floor(z/size);let u=x/size-i,v=z/size-j
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  const a=dice(i,j,k),b=dice(i+1,j,k),c=dice(i,j+1,k),d=dice(i+1,j+1,k)
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v
}
// gauge: metres between a car's wheels; a road wider than twice `two` has a pair of tracks each way, else one down the middle.
export const TRACK={gauge:1.5,two:3.2,way:.45,core:.2,edge:.52,wander:.3}
// Potholes: at most one in each square of `cell` metres, more where the field `bad` is high; r: its radius, deep: metres a metre of it.
export const HOLE={cell:4,bad:46,from:.4,to:.72,least:.24,more:.34,deep:.15,edge:.55}
// Washboard: ripples across the road, `wave` metres apart, where the field is high. Real ones are 0.6 to 1 m apart (docs/gravel.md).
export const WASH={size:62,from:.6,to:.76,wave:.8,high:.022}
// How each kind is: hole and wash: how much of either it has; stones: loose ones that fly and rattle; dust: how much of it.
export const KINDS={
  compacted:{hole:.4,wash:.8,stones:.6,dust:.8},
  gravel:{hole:.65,wash:1,stones:1,dust:1},
  dirt:{hole:.7,wash:0,stones:.15,dust:.8},
  grass:{hole:.25,wash:0,stones:0,dust:.15},
}
// The middle of the wheel tracks on one side, metres from the road's own middle, half metres wide.
export const lane=half=>half>TRACK.two?half*TRACK.way:0
// How much of a wheel track m metres off the middle lies in, 0..1, at x,z.
export function trackAt(m,half,x,z){
  const w=TRACK.wander*(field(x,z,9,1)-.5),d=Math.abs(Math.abs(Math.abs(m+w)-lane(half))-TRACK.gauge/2)
  return 1-smooth(TRACK.core,TRACK.edge,d)
}
export const washAt=(kind,x,z)=>KINDS[kind]?.wash?KINDS[kind].wash*smooth(WASH.from,WASH.to,field(x,z,WASH.size,2)):0
// How deep the road is worn into a hole at x,z, metres.
export function holeAt(kind,x,z){
  const own=KINDS[kind]?.hole;if(!own)return 0
  const i=Math.floor(x/HOLE.cell),j=Math.floor(z/HOLE.cell)
  if(dice(i,j,3)>=own*(.18+.82*smooth(HOLE.from,HOLE.to,field((i+.5)*HOLE.cell,(j+.5)*HOLE.cell,HOLE.bad,4))))return 0
  const r=HOLE.least+HOLE.more*dice(i,j,5),dx=x-(i+.25+.5*dice(i,j,6))*HOLE.cell,dz=z-(j+.25+.5*dice(i,j,7))*HOLE.cell
  return r*HOLE.deep*(1-smooth(HOLE.edge,1,Math.sqrt(dx*dx+dz*dz)/r))
}
// The edge of the road wanders up to this many metres in from its mapped width; size: metres from one wave to the next.
export const EDGE={size:3.2,in:.55}

// --- the tyres ---
// The share of the dry asphalt's grip on each kind, in the tracks and on what lies loose beside them, and what of it is left soaked. For the
// game's ordinary car (1.02 g on asphalt) that is 0.65 g in the tracks of a kept gravel road and 0.46 g on loose gravel. Measured: 0.48 to
// 0.52 for a passenger car braking on a gravel road (SATC 2000), tables 0.40-0.70 loose and 0.55-0.85 packed, wet loose gravel no worse than dry.
export const HOLD={compacted:[.62,.5,.9],gravel:[.57,.43,1],dirt:[.6,.48,.62],grass:[.52,.46,.65]}
// Snow driven hard in the tracks, loose beside them (real packed snow: 0.3 to 0.4).
export const SNOWY=[.33,.27]
// What washboard takes from it: the wheels hop, from a walking pace on, most from 50 km/h.
export const HOP={most:.38,from:3,full:14}
// What knobbly or wide tyres and all-wheel drive on long springs win back of what is lost, and what narrow ones lose more.
const tyres={SUV:.16,Cayenne:.1,Quad:.45,Sidecar:.22,Tractor:.6,Dozer:.8,Tank:.7,Timber:.12,Truck:.05,Sport:-.06,Porsche:-.05}
export function holdOn(kind,{track=1,wash=0,speed=0,wet=0,snow=false,ride=''}={}){
  const h=snow?SNOWY:HOLD[kind];if(!h)return 1
  let g=h[1]+(h[0]-h[1])*track
  if(!snow)g*=1-(1-h[2])*clamp(wet)
  g*=1-HOP.most*(snow?.4:1)*wash*smooth(HOP.from,HOP.full,Math.abs(speed))
  return g+(1-g)*(tyres[ride]||0)
}
// How loosely the rear hangs on, 0..1 (motion.js): a slide on stones begins sooner, goes wider and lets go gently.
export const looseOn=(kind,track=1,snow=false)=>snow||!KINDS[kind]?0:kind==='grass'?.4:.6+.4*(1-track)
// The share of its speed and pull a ride on small wheels keeps there; bicycles and boards also waver (metres of the bars' lock).
const small={Bolt:[.72,.5,.16],Bike:[.86,.72,.1],Cargo:[.82,.66,.12],Skate:[.4,.25,.2],Solo:[.62,.45,.18],Moto:[.96,.86,.05]}
export const paceOn=(ride,track=1)=>{const s=small[ride];return s?s[1]+(s[0]-s[1])*track:1}
// The stones push the bars aside as they lie, so the same for whoever rides there.
export const waver=(ride,x,z,speed,track=1)=>{const s=small[ride];return s?s[2]*(1.6-track)*smooth(1.5,6,Math.abs(speed))*(field(x,z,1.7,11)-.5)*2:0}
// How hard the road shakes the ride, as road-surface.js shake (cobbles .034): washboard most at 30 to 50 km/h; faster the wheels skim over it.
export function roughOn(shake,{track=1,wash=0,speed=0,heavy=0}={}){
  const v=Math.abs(speed),over=smooth(2,9,v)*(1-.35*smooth(14,26,v))
  return (shake*(1.5-.8*track)*Math.min(1,v/15)+.055*wash*over)*(1-.5*heavy)
}
// The body on its springs (lean.js): metres its left or right wheels are lifted at x,z, way metres along: a hole, or the ripples, drawn
// longer than they are so that a picture 60 times a second still shows them as a shake.
export function bumpAt(kind,x,z,way,speed=0){
  const wash=washAt(kind,x,z),v=Math.abs(speed)
  return (wash?wash*.02*smooth(2,9,v)*(1-.35*smooth(14,26,v))*Math.sin(way*2*Math.PI/Math.max(WASH.wave,v*.09)):0)-holeAt(kind,x,z)
}
// The deepest hole under a car's front wheels, metres: x, z its middle, a its heading.
export function holesUnder(kind,x,z,a,ahead=1.35){
  const s=Math.sin(a),c=Math.cos(a),h=TRACK.gauge/2,fx=x-s*ahead,fz=z-c*ahead
  return Math.max(holeAt(kind,fx+c*h,fz-s*h),holeAt(kind,fx-c*h,fz+s*h))
}
// How far ahead of p, in its own lane and going its way, v drives; 0 when it does not.
export function follows(p,v){
  const dx=v.x-p.x,dz=v.z-p.z,s=Math.sin(p.a),c=Math.cos(p.a),gap=-dx*s-dz*c
  return gap>0&&Math.abs(dx*c-dz*s)<2.2&&Math.cos((v.a||0)-p.a)>.8?gap:0
}
// Stones that fly up under the floor, a second.
export const stones=(kind,speed,track=1)=>(KINDS[kind]?.stones||0)*smooth(4,20,Math.abs(speed))*(3+8*(1-track))
// A stone from the wheels of the one in front: the chance a second that it cracks the windscreen of who follows, gap metres behind.
export const CHIP={near:5,far:28,from:14,most:.012}
export const chip=(kind,ahead,speed,gap)=>gap<CHIP.near||gap>CHIP.far?0:CHIP.most*(KINDS[kind]?.stones||0)*smooth(CHIP.from,28,Math.abs(ahead))*smooth(5,14,Math.abs(speed))*(1-smooth(12,CHIP.far,gap))

// --- the same for the graphics card ---
const F=v=>Number.isInteger(v)?v+'.':String(v)
export const glsl=`
      float gMod(float v){return v-289.*floor((v+.5)/289.);}
      float gPerm(float v){return gMod((v*34.+1.)*v);}
      float gDice(vec2 c,float k){return gPerm(gMod(gPerm(gPerm(gMod(c.x))+gMod(c.y))+k))/289.;}
      float gField(vec2 p,float size,float k){vec2 q=p/size,i=floor(q),f=q-i;f=f*f*(3.-2.*f);
        float a=gDice(i,k),b=gDice(i+vec2(1.,0.),k),c=gDice(i+vec2(0.,1.),k),d=gDice(i+vec2(1.,1.),k);
        return a+(b-a)*f.x+(c-a)*f.y+(a-b-c+d)*f.x*f.y;}
      // A hole: how much of it (0..1), its radius, and from its middle to here.
      vec4 gHole(vec2 p,float own){vec2 c=floor(p/${F(HOLE.cell)});
        float r=${F(HOLE.least)}+${F(HOLE.more)}*gDice(c,5.);vec2 d=p-(c+.25+.5*vec2(gDice(c,6.),gDice(c,7.)))*${F(HOLE.cell)};
        float is=step(gDice(c,3.)+1e-4,own*(.18+.82*smoothstep(${F(HOLE.from)},${F(HOLE.to)},gField((c+.5)*${F(HOLE.cell)},${F(HOLE.bad)},4.))));
        return vec4(is*(1.-smoothstep(${F(HOLE.edge)},1.,length(d)/r)),r,d);}`
export const track=`(1.-smoothstep(${F(TRACK.core)},${F(TRACK.edge)},abs(abs(abs(gM+${F(TRACK.wander)}*(gField(q,9.,1.)-.5))-(gW>${F(TRACK.two)}?gW*${F(TRACK.way)}:0.))-${F(TRACK.gauge/2)})))`
export const glslKinds=k=>['compacted','gravel','dirt','grass'].map(n=>F(KINDS[n][k])).join(',')
