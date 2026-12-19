// B1242 (M177): tyre marks from a slide and brake marks from a hard stop, as each surface takes them, fading with
// time and washed off by rain. Pure rules for skids.js and the tests.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))

// How many strips the one instanced mesh holds, how far apart a wheel lays them (m), how far from the camera other
// cars still mark (m) and the distance that counts as fully spent when a strip must be reused (m).
export const most=600,spacing=.4,near=90,drop=160
// Never more opaque than this, so where two marks cross they make 1-(1-a)² ≈ .84 and not a black blot.
export const darkest=.6

// The look of a mark on each surface (surface-rules.js under()): colour, width in metres, opacity at its
// strongest, seconds it lasts on a dry day, how hard a slide or stop must be (0 to 1) before it shows, and the share
// of the asphalt's grip a car has there (road-surface.js grip; off the road motion.js offRoad), so a stop as hard
// as that ground allows still counts as a hard one.
// asphalt and a deck: black rubber. wet: the water keeps the rubber off, lighter and gone sooner. slush: a rut
// through it down to the dark wet road. snow: pressed snow, greyer and wider than the fresh round it. Off the road
// the tyres tear a brown groove.
export const looks={
  asphalt:{color:0x121212,width:.22,alpha:.55,life:210,min:0,grip:1},
  floor:{color:0x151515,width:.22,alpha:.5,life:210,min:0,grip:1},
  cobbles:{color:0x1b1b1b,width:.2,alpha:.36,life:150,min:.1,grip:.85},
  wet:{color:0x1f2124,width:.2,alpha:.36,life:75,min:.5,grip:1},
  slush:{color:0x30353c,width:.3,alpha:.6,life:300,min:0,grip:1},
  snow:{color:0x7e8a9a,width:.32,alpha:.6,life:360,min:0,grip:.69},
  ice:{color:0xdfe7ee,width:.16,alpha:.25,life:120,min:.3,grip:1},
  gravel:{color:0x5b4631,width:.26,alpha:.5,life:240,min:0,grip:.72},
  dirt:{color:0x46331f,width:.27,alpha:.55,life:270,min:0,grip:.65},
  grass:{color:0x4a3a20,width:.28,alpha:.55,life:270,min:0,grip:.69},
}
// The surface kind under a wheel (surface.js surfaceAt) and how wet the road is (grip-rules.js wetness, 0..1):
// a hard road still wet after the rain marks as a wet one.
export function kindOf(surface,wet=0){
  const k=looks[surface]?surface:'asphalt'
  return (k==='asphalt'||k==='floor')&&wet>.35?'wet':k
}

// Brake marks, 0 to 1: a stop hard for the grip the road gives (decel in m/s², grip the share of the dry grip that
// is left, grip-rules.js hold) from a good speed (m/s). An ABS stop on a dry road is about 9 m/s², so from 60 km/h it
// marks clearly and from 30 km/h only faintly; a locked wheel without ABS slows as hard and marks the same way.
export function braking(decel,speed,grip=1){
  const v=Math.abs(speed)
  if(v<3||!(decel>0))return 0
  return clamp((decel/Math.max(.3,grip)-6.5)/3)*clamp((v-5)/12)
}
// Slide marks under the rear wheels, 0 to 1, from how hard the tyres slide (motion.js p.skid): from .35 as before
// (B767), faint at first and full at .8.
export const sliding=skid=>.45+.55*clamp((skid-.35)/.45)

// Which wheels mark and how strongly, as [front, rear], 0 for none: a hard stop marks all four, a slide the rear
// two, and both at once mark the rear ones as the stronger says. speed in m/s. was: whether the [front, rear]
// wheels marked the frame before; a mark goes on a little under where it started, so a slide on the edge leaves
// one streak and not a dotted line. min: the surface's own threshold (looks).
export function marks({skid=0,decel=0,speed=0,grip=1},was=[false,false],min=0){
  if(Math.abs(speed)<3)return [0,0]
  const keep=on=>on?.75:1,brake=braking(decel,speed,grip)
  const stop=brake>=Math.max(.15,min)*keep(was[0])?brake:0
  const slide=skid>=.35*keep(was[1])&&sliding(skid)>=min*keep(was[1])?sliding(skid):0
  return [stop,Math.max(stop,slide)]
}
// The opacity of a strip of a given strength on a surface kind. In a stop the rear wheels run in the front ones'
// lines, so each of the four lays the share that two together make the mark's own: 1-(1-a')² = a.
export function alphaOf(kind,strength,four=false){
  const a=Math.min(darkest,(looks[kind]||looks.asphalt).alpha*(.45+.55*clamp(strength)))
  return four?1-Math.sqrt(1-a):a
}

// Another player's car is known only by where it is drawn: its speed along and across its nose (m/s) and how fast
// it slows (m/s²). Sliding across its nose reads as a skid on the same scale as the driver's own p.skid.
export function fromTrack({along=0,side=0,slowing=0}){
  const s=Math.abs(side)
  return {skid:s>1.2?.35+.65*clamp((s-1.2)/3.4):0,decel:slowing,speed:Math.hypot(along,side)}
}
// How fast another car slows, from one frame's change of its speed (m/s² this frame) and the smoothed value: a
// single frame where a drawn car stalls or jumps counts for little, a stop held for half a second fully.
export const slowed=(slowing,now,dt)=>slowing+(Math.max(-14,Math.min(14,now))-slowing)*(dt>0?1-Math.exp(-5*dt):0)
// The traffic only ever stops hard in an emergency: brake marks from a stop of 8 m/s² or more, never slides.
export function traffic(slowing,speed,min=0){
  const b=slowing>=8?braking(slowing,speed):0
  return b>=Math.max(.15,min)?[b,b]:[0,0]
}

// Rain washes the marks off and falling snow covers them: how many times faster they age than on a dry day.
// rain 0..1 as in weather.js today.rain (the snowfall too in winter).
export const wash=(rain=0,snowing=false)=>1+(snowing?3:5)*clamp(rain)
// How much of a mark is left at an age (s on the mark clock) for its life: whole for the first part, then fading
// to nothing. The shader in skids.js does the same with `kept`.
export const kept=.3
export const fade=(age,life)=>clamp((life-age)/(life*(1-kept)))
// How spent a strip is, 0 fresh and near to 1 or more: gone, old for its life, or far off. When the mesh is full
// the most spent strip is reused, so the far and the old go first.
export const spent=(age,life,d)=>Math.max(age/life,d/drop)
// The slot for a new strip: the next unused one while there are, then the most spent. score(i) is spent() of slot i.
export function slot(used,cap,score){
  if(used<cap)return used
  let best=0,worst=-Infinity
  for(let i=0;i<cap;i++){const s=score(i);if(s>worst){worst=s;best=i}}
  return best
}
