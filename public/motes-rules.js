// B1266: dust motes floating in the air around the camera. Pure, for motes.js and the tests. They are seen where light
// catches them: in the low sun of the evening and morning most when the eye looks towards it (light scattered
// forwards), at night in the light of a street lamp close by, indoors a little all the time. None while it rains or
// snows: the drops and flakes take over. B1712: none in the high sun of the day, where a still frame showed them as
// white dead pixels across the sky.
import {fixed4} from './round.js' // B1982
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// How many float in the box around the camera: more indoors, fewer on a slower device (quality level 0..4).
export const outdoors=110,inside=160,half=7,rise=2.5
export const count=({indoors=false,level=0,rain=0})=>rain>.05&&!indoors?0:Math.round((indoors?inside:outdoors)*[1,.85,.7,.55,.4][clamp(level,0,4)])
// A new mote somewhere in the box; rand() in 0..1.
export function seed(rand,cx=0,cy=0,cz=0){
  return {x:cx+(rand()*2-1)*half,y:cy+(rand()*2-1)*rise,z:cz+(rand()*2-1)*half,phase:rand()*6.283,spin:.6+rand()*1.8,
    sway:.03+rand()*.05,size:rand()}
}
// Back into the box from the other side when the camera moves away, so there are always as many around it.
export const wrap=(v,c,h)=>v-c>h?v-2*h:c-v>h?v+2*h:v
// Drifts with a share of the wind, sways slowly and settles a little; t in seconds.
export function drift(m,dt,t,wind=[0,0]){
  m.x+=(wind[0]*.12+Math.sin(t*.37+m.phase)*m.sway)*dt
  m.z+=(wind[1]*.12+Math.cos(t*.29+m.phase*1.3)*m.sway)*dt
  m.y+=(Math.sin(t*.23+m.phase*.7)*m.sway*.6-.006)*dt
}
// A flat speck turning in the air glints now and then.
export const glint=(m,t)=>.3+.7*(.5+.5*Math.sin(t*m.spin+m.phase))**3
// Sunlight on it: day 0..1, cloud 0..1, toSun the cosine between the line from the eye to the mote and the sun, low
// 0..1 how low and golden the sun is (light-rules.js golden): 0 about noon.
export const sunlit=(day,cloud,toSun,low=1)=>day*clamp(low)*(1-.85*clamp(cloud))*(.1+1.6*clamp(toSun)**3)
// A street lamp's light on it: a cone widening down from the lamp head (across: metres from the lamp's axis, below:
// metres under the head), dimmer further from the bulb.
export const reach=below=>1.2+.8*Math.max(0,below)
export const lamplit=(across,below,level)=>below<-.3?0:level*clamp(1-across/reach(below))**1.5/(1+(Math.sqrt(across*across+below*below)/6)**2)
// Under the nearest lit lamps (at most two within reach of the camera) a few more float in the cone of light, where
// dust shows best at night: the box spreads them too thin to catch it. lamp: [x, y of the head, z].
// glow: in the dark around them they stand out more than the same light in the box by day.
export const perLamp=36,lampsNear=2,lampReach=14,glow=2.4
export function seedCone(rand,[x,y,z]){
  const m=seed(rand),below=.6+rand()*3.6,r=reach(below)*.8*Math.sqrt(rand()),a=rand()*6.283
  return Object.assign(m,{x:x+Math.cos(a)*r,y:y-below,z:z+Math.sin(a)*r})
}
export const inCone=(m,[x,y,z])=>{const below=y-m.y;return below>.4&&below<4.4&&Math.hypot(m.x-x,m.z-z)<reach(below)*.9}
// Those fade only right in front of the eye and far from it.
export const sight=(m,cx,cy,cz)=>{const d=Math.hypot(m.x-cx,m.y-cy,m.z-cz);return clamp((d-.35)/.8)*clamp((lampReach+2-d)/4)}
// Faded near the edges of the box and right in front of the eye, so none pop in or fill the view.
export const fade=(m,cx,cy,cz)=>{
  const edge=clamp((half-Math.max(Math.abs(m.x-cx),Math.abs(m.z-cz)))/1.5)*clamp((rise-Math.abs(m.y-cy))/.8)
  const x=m.x-cx,y=m.y-cy,z=m.z-cz
  return edge*clamp((Math.sqrt(x*x+y*y+z*z)-.35)/.8)
}
// How bright it shows (added light): glint times the light on it, at most a soft speck.
export const shine=(glints,light,faded)=>fixed4(Math.min(.9,.55*glints*light)*faded)
