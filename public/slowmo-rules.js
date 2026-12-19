// B1171 (M103): short slow-motion moments on your own screen: a hard crash, a blast close by, being knocked out.
// Pure rules for slowmo.js and the tests. Times are real seconds; a scale is how fast the game runs (1 = as usual).
export const moments={
  crash:{least:14,scale:.3,hold:.45}, // the blow in m/s at a wall or a car, as rides.js measures it (14 ≈ 50 km/h)
  blast:{within:12,scale:.35,hold:.35}, // metres from the player
  down:{scale:.25,hold:.7} // knocked out or killed
}
export const ramp={in:.1,out:.4}
export const rest=20 // seconds from one moment to the next
// The hit effects setting (hitfx.js) decides: off has none, the modest one only goes down to half speed and is shorter.
// None either for a player who asked the browser for less motion, or in a minigame.
export function moment(kind,value,{level='modest',reduced=false,game=false,since=Infinity}={}){
  const m=moments[kind]
  if(!m||level==='off'||reduced||game||since<rest)return null
  if(kind==='crash'&&!(value>=m.least))return null
  if(kind==='blast'&&!(value<=m.within))return null
  return level==='strong'?{kind,scale:m.scale,hold:m.hold}:{kind,scale:Math.max(.5,m.scale),hold:+(m.hold*.6).toFixed(3)}
}
const smooth=x=>x*x*(3-2*x)
// How fast the game runs t seconds into a moment: down to its scale over ramp.in, held, back to 1 over ramp.out.
export function speed(m,t){
  if(!m||!(t>=0))return 1
  if(t<ramp.in)return 1-(1-m.scale)*smooth(t/ramp.in)
  if(t<ramp.in+m.hold)return m.scale
  const k=(t-ramp.in-m.hold)/ramp.out
  return k>=1?1:m.scale+(1-m.scale)*smooth(k)
}
export const length=m=>ramp.in+m.hold+ramp.out
// B1636: a hit-stop (hitfx.js) all but stops the game for its few milliseconds instead of skipping the drawing,
// which let the game run on unseen and the picture jump 60 ms ahead afterwards. held: its speed.
export const held=.05
// The speed of the next frame: the moment's, or the hit-stop's while left (real seconds of it) is still to run.
export const frameSpeed=(m,t,left=0)=>Math.min(speed(m,t),left>0?held:1)
// The look of it, added after the colour grade (grading.js): the colours drain as the game slows, back as it speeds up.
export function look(s){
  const k=Math.min(1,Math.max(0,(1-s)/.75))
  return k<.02?'':`saturate(${(1-.5*k).toFixed(2)}) contrast(${(1+.08*k).toFixed(3)})`
}
