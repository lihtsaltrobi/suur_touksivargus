// B1295, B1296, B1263: tyre smoke, dust, snow and water thrown up by wheels and feet. Pure rules for puffs.js.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// life in seconds, size in metres at birth and at the end, alpha at its strongest, up and back as the speed of
// a new puff (back as a share of the vehicle's), fall in m/s² and drag per second. Colours are daylight ones.
// wind: the puff drifts with the wind (B1300); glow: it gives its own light and is as bright at night;
// night (B1783): how much of its colour it keeps in the dark at least, the street's and its own lamps in it.
export const kinds={
  smoke:{life:1.7,size:[.55,3],alpha:.5,up:.9,back:.06,fall:-.25,drag:1.6,color:0xe9ebee,wind:true},
  dust:{life:1.3,size:[.45,2.4],alpha:.42,up:.8,back:.12,fall:.1,drag:1.7,color:0xb49a74,wind:true},
  // B2265: what a dry unpaved road gives: paler, wider and longer in the air than off a field.
  haze:{life:2.4,size:[.7,4],alpha:.66,up:1.1,back:.2,fall:.03,drag:1.4,color:0xcbbb9b,wind:true},
  // B1717: what a kerb, a landing and a crash knock out of a paved street: grey, not earth.
  grit:{life:1.15,size:[.4,2],alpha:.46,up:.85,back:.12,fall:.3,drag:1.8,color:0xa39f97,wind:true},
  snow:{life:1,size:[.35,1.8],alpha:.7,up:1.5,back:.14,fall:2.2,drag:1.5,color:0xf4f8ff},
  // B2432: the fine snow a car's wake lifts off a winter road and whirls round; curl: turns a second.
  powder:{life:1.5,size:[.45,2.5],alpha:.3,up:.9,back:.3,fall:.35,drag:1.2,color:0xf1f6ff,wind:true,curl:2.6},
  spray:{life:.62,size:[.25,1.3],alpha:.5,up:1.9,back:.2,fall:5.5,drag:1.1,color:0xcfdbe6},
  slush:{life:.6,size:[.22,1],alpha:.55,up:2,back:.2,fall:7,drag:1,color:0x9aa0a8},
  mud:{life:.65,size:[.2,.9],alpha:.6,up:1.7,back:.18,fall:6.5,drag:1.1,color:0x5e4a36},
  // B1300: a damaged engine steams, then smokes; a wreck burns and its smoke climbs dark and thick.
  steam:{life:2.2,size:[.25,1.5],alpha:.3,up:.6,back:0,fall:-.3,drag:1.3,color:0xe2e4e6,wind:true,night:.32},
  fume:{life:2.8,size:[.5,2.3],alpha:.8,up:.7,back:0,fall:-.45,drag:1.1,color:0x8f8d92,wind:true,night:.55},
  soot:{life:3.1,size:[.6,4.4],alpha:.62,up:1.3,back:0,fall:-.7,drag:.9,color:0x2c2a2d,wind:true},
  // B2188: out of the pipe of an old car. loose: how far apart the puffs begin and drift, 1 for the others.
  exhaust:{life:1.9,size:[.2,1.05],alpha:.66,up:.3,back:.1,fall:-.24,drag:1.4,color:0x7b8aa5,wind:true,night:.35,loose:.3},
  // B1937: the glitter behind Santa's sleigh.
  gleam:{life:1.1,size:[.07,.15],alpha:.95,up:.55,back:0,fall:.5,drag:1.2,color:0xffd873,glow:true},
  flame:{life:.5,size:[.6,.95],alpha:.95,up:1.7,back:0,fall:-2.2,drag:2,color:0xff9a35,wind:true,glow:true},
}
// What the wheels throw up, as [kind, puffs a second from each rear wheel]. skid 0..1, speed in m/s, road
// true on a carriageway, snow true in winter, rain 0..1 as in weather.js. loose: a gravel or dirt road
// (road-surface.js, B1411), dusty when dry and muddy when wet, like the ground off the road. pull (B1717): how hard it
// speeds up or brakes, m/s²: the tyres then tear more of the water off a wet road.
// B2265: dust: how much of it the kind of road gives (gravel-rules.js KINDS). The answer is one list, written over by the next call.
const thrown=[],pairs=Object.fromEntries(Object.keys(kinds).map(k=>[k,[k,0]]))
const of=(kind,rate)=>{const q=pairs[kind];q[1]=rate;return q}
// How big the puffs behind a car on a dry unpaved road are, from a walking pace to 80 km/h.
export const plume=v=>.7+.55*clamp((Math.abs(v)-5)/17)
export function wheels({skid=0,speed=0,road=true,snow=false,rain=0,loose=false,pull=0,dust=1}){
  if(loose)road=false
  const v=Math.abs(speed),out=thrown;out.length=0
  if(v<1.5)return out
  const slide=clamp((skid-.35)/.45)
  if(road){
    // Water keeps the rubber cool: a wet road sprays instead of smoking.
    const wet=snow?0:clamp((rain-.08)/.3)
    if(slide>0&&wet<.6)out.push(of('smoke',(10+16*slide)*(1-wet)))
    if(v>6&&snow)out.push(of('slush',clamp((v-5)/13)*22+slide*8),of('powder',clamp((v-3)/10)*12))
    else if(v>5&&wet>0)out.push(of('spray',wet*(4+clamp((v-5)/18)*18)*(1+clamp((Math.abs(pull)-2)/6))))
  }else if(snow)out.push(of('snow',clamp((v-1.5)/9)*24+slide*10))
  else if(rain<.15)out.push(of('dust',(clamp((v-2.5)/9)*18+slide*8)*(loose?1.7*dust:1)))
  else if(loose&&v>4)out.push(of('mud',clamp((rain-.1)/.3)*(4+clamp((v-4)/14)*14)+slide*6))
  let n=0;for(let i=0;i<out.length;i++)if(out[i][1]>.5)out[n++]=out[i]
  out.length=n
  return out
}
// Running feet: one small puff a step on soft ground, when the road is not under them.
export const foot=({sprint,road,snow,rain=0})=>!sprint||road?null:snow?'snow':rain<.15?'dust':null
export const stride=1.15

// B1717: a wheel that meets a kerb or comes down after a leap knocks dust, water or snow loose, once. s keeps the height
// y and the climb vy of the last frame; the answer is how hard it was, 0..1. A slope, also a steep one, is no jolt: only
// a step the road's own climb and its bends (BEND, metres up per metre along) do not explain. s.fall is the fastest it
// came down in the fall that now ends (the frame of the landing itself is only part fall).
const BEND=.22,STEP=.06
// up (B1996): it is in the air now; the frame it no longer is, it has come down, on whatever slope.
export function jolt(s,y,speed,dt,up=false){
  if(!(dt>0)||s.y==null||Math.abs(y-s.y)>1){s.y=y;s.vy=s.fall=0;s.up=up;return 0}
  const flew=s.up&&!up,was=s.vy||0,step=y-s.y-was*dt,v=Math.abs(speed),vy=(y-s.y)/dt
  s.y=y;s.vy=vy;s.up=up
  const fall=s.fall=Math.min(s.fall||0,vy)
  if(vy>-1)s.fall=0
  if(v<3||dt>.12||up)return 0
  if(flew){s.vy=s.fall=0;return clamp((-fall-.5)/5)}
  if(fall<-Math.max(2.5,BEND*v))return vy>-1?clamp((-fall-1.5)/6):0
  return Math.abs(step)>Math.max(STEP,BEND*v*dt)&&Math.abs(was)<2.5?clamp((v-1)/12)*clamp(Math.abs(step)/.14):0
}
// What a jolt knocks loose, as [kind, puffs in all, size]: dust off a dry street, water off a wet one.
export function knocked(hard,{snow=false,rain=0,road=true}={}){
  if(hard<.15)return null
  const kind=snow?road?'slush':'snow':rain>=.15?'spray':road?'grit':'dust'
  return [kind,Math.round(3+9*hard),.55+.45*hard]
}

// How hard another player's car slides, from how it moves: across its nose, or stopping harder than a car
// with rolling wheels does. side and speed in m/s, slowing in m/s².
export const sliding=(side,speed,slowing)=>Math.hypot(side,speed)<3?0:clamp(Math.max((Math.abs(side)-1.2)/3.4,(slowing-8.5)/6))

// B1982: how much of its speed a kind keeps in dt is worked out once for all its puffs of a picture, not for each.
for(const k of Object.values(kinds)){k.dt=NaN;k.kept=.5}
export function step(q,dt){
  // B1300: across the ground a puff settles to the wind it was born in (wx, wz; none for most).
  const k=kinds[q.kind];if(k.dt!==dt){k.dt=dt;k.kept=Math.exp(-k.drag*dt)}
  const drag=k.kept,wx=q.wx||0,wz=q.wz||0
  q.age+=dt;q.vx=wx+(q.vx-wx)*drag;q.vz=wz+(q.vz-wz)*drag;q.vy=q.vy*(k.fall>1?1:drag)-k.fall*dt
  if(k.curl&&q.turn){const a=k.curl*q.turn*dt*(1-q.age/q.life),c=Math.cos(a),s=Math.sin(a),x=q.vx-wx,z=q.vz-wz;q.vx=wx+x*c-z*s;q.vz=wz+x*s+z*c}
  q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt
  if(q.y<q.floor){q.y=q.floor;q.vy=0}
  return q.age<q.life
}
// Size and strength over a puff's life: it opens quickly and fades out to nothing.
export function look(q,out=[0,0]){
  const k=kinds[q.kind],t=clamp(q.age/q.life)
  out[0]=(k.size[0]+(k.size[1]-k.size[0])*Math.sqrt(t))*q.scale;out[1]=k.alpha*clamp(t/.08)*(1-t)**1.3;return out
}
export const far=75
// B2188: the pipe of a worn car (car-wear-rules.js): puffs a second as it idles, sets off and drives on. pull: how fast it slows down, m/s²
// (below 0: it speeds up). fumes: the nearest so many within near metres of the camera smoke, with so many puffs in all.
export const fumes={cars:4,near:32,puffs:36}
export function pipe(speed,pull=0){
  const v=Math.abs(speed)
  if(v<9&&pull<-.7)return 11*(1-v/12)
  return v<.6?5:0
}
// Fewer puffs from far away and on slow devices.
export const share=(d,slow)=>clamp(1.25-d/far)*(slow?.45:1)
