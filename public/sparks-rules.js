// B1297: sparks where a vehicle's metal meets a wall, a lamp post or another vehicle. Pure, for sparks.js and the tests.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// How much metal scrapes: cars and the heavy ones fully, a motorbike or a quad nearly, the light ones a little.
export const metal=type=>({Moto:.9,Quad:.9,Sidecar:1,Bolt:.6,Cargo:.45,Bike:.4,Skate:.3,Solo:.3}[type]??1)
// Sparks from one hit, by the speed into the solid and along it (m/s, crash.js split). A tap or a slow brush gives none.
export const most=48
export function burst({normal=0,along=0},type){
  const n=Math.round(clamp((normal-1.5)*3+(along-3)*1.1,0,most)*metal(type))
  return n>=3?n:0
}
// A long scrape hits the wall every frame: the sparks come out of a store that fills at rate a second up to most,
// so one crash throws a full burst and a scrape a steady stream.
export const rate=90
export const refill=(store,dt)=>Math.min(most,store+rate*dt)
// A spark leaves the contact: off the wall, on along the way the vehicle slides, a little to the side and up.
// h: lastHit with y (contact height) and floor (the ground); rand() in 0..1.
export function launch(h,rand){
  const dot=h.ux*h.nx+h.uz*h.nz,tl=Math.hypot(h.ux-dot*h.nx,h.uz-dot*h.nz)||1
  const tx=(h.ux-dot*h.nx)/tl,tz=(h.uz-dot*h.nz)/tl,slide=clamp(h.along/(h.along+h.normal+1e-6))
  const off=.35+.9*rand(),on=.25+1.4*slide*rand(),side=(rand()*2-1)*.55,up=.45+1.1*rand()
  const dx=h.nx*off+tx*on-h.nz*side,dz=h.nz*off+tz*on+h.nx*side,l=Math.hypot(dx,up,dz)
  const s=2.5+4.5*rand()+Math.min(5,.18*h.normal+.2*h.along)
  return {x:h.x+h.nx*.2,y:h.y,z:h.z+h.nz*.2,vx:dx/l*s,vy:up/l*s,vz:dz/l*s,age:0,life:.35+.55*rand(),floor:h.floor}
}
// Falls, slows in the air, bounces low off the ground and cools faster for it.
export const gravity=9.8
export function step(s,dt){
  s.age+=dt
  const d=Math.exp(-.6*dt)
  s.vx*=d;s.vz*=d;s.vy=s.vy*d-gravity*dt
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt
  if(s.y<s.floor){s.y=s.floor;s.vy=-s.vy*.35;s.vx*=.6;s.vz*=.6;s.age+=s.life*.12}
  return s.age<s.life
}
// Its colour as it cools, r g b in 0..1: white-yellow, orange, then a dull red that fades out.
export function heat(t){
  t=clamp(t)
  const fade=1-clamp((t-.65)/.35)
  return [1*fade,(t<.4?.95-.45*t/.4:.5-.35*(t-.4)/.6)*fade,(t<.25?.7-2.4*t:.1*(1-t))*fade].map(v=>+clamp(v).toFixed(3))
}
// The streak: how far it goes in about 1/30 s, 5 to 45 cm.
export const streak=v=>clamp(v*.035,.05,.45)
// Others are told about a burst of at least this many sparks, at most four times a second.
export const told=6,gap=.25
