// B1260: raindrops hitting the ground and roofs around the camera (splash.js). Each drop leaves a small ring that
// widens and fades and throws up a few droplets. Pure, no three.js.
export const life=.32,radius=8,most=300,droplets=3
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))

// Drops landing per second within reach: more in a downpour, fewer on a slower device (quality level 0 to 4).
export const rate=(rain,level=0)=>rain>.02?600*clamp(rain)*[1,.85,.7,.55,.4][clamp(level,0,4)|0]:0
// A place within reach, as many per square metre near the eye as far away; four in five in front of the eye, within
// 70 degrees of the way it looks (heading: the angle of that way, as Math.atan2(z, x)), where they are seen.
export function spot(rand,cx,cz,heading=null,r=radius){
  const d=r*Math.sqrt(rand()),a=heading!=null&&rand()<.8?heading+(rand()*2-1)*1.22:rand()*Math.PI*2
  return {x:cx+Math.cos(a)*d,z:cz+Math.sin(a)*d}
}
// Where it lands: on the roof or canopy over the spot if there is one, otherwise the ground.
export const surface=(ground,top)=>top>ground+.15?top:ground
// The ring at age seconds: its radius in metres and how bright it still is.
export function ring(age){
  const t=clamp(age/life)
  return {r:.03+.17*(1-(1-t)**2),a:(1-t)**1.5}
}
// A droplet thrown up by the hit: up 0.8 to 1.3 m/s and out 0.3 to 0.6 m/s, falling back under gravity.
export function droplet(rand){
  const a=rand()*Math.PI*2,out=.3+.3*rand()
  return {vx:Math.cos(a)*out,vz:Math.sin(a)*out,vy:.8+.5*rand()}
}
export function fly(d,age){
  const y=d.vy*age-4.9*age*age
  return y<0?null:{x:d.vx*age,y,z:d.vz*age}
}
// How bright the splashes look: the rain's own fade (rain.material.opacity, which falls to 0 under a roof and
// indoors) and the light of the hour, so they do not glow at night.
export const shine=(opacity,day)=>clamp(opacity/.65)*(.3+.7*clamp(day))
