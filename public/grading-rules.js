// B1305: a moderate colour grade over the view, by the time of day and the player's state. Pure, for grading.js
// and the tests. A grade is a saturation and a contrast for the canvas's CSS filter and a tint laid over the view
// in soft light (it shifts the hue a little and keeps light and dark where they were).
export const warm=[255,148,64],cool=[64,104,210]
const r2=x=>Math.round(x*100)/100
// day 0–1 from daylightAt (1 by day, 0 at night, ½ at dawn and dusk); health 0–100; inside: a room, no grade.
export function grade({day=1,health=100,inside=false}={}){
  if(inside)return {saturate:1,contrast:1,tint:null}
  const night=1-day,twilight=4*day*(1-day),hurt=Math.max(0,Math.min(1,(35-health)/35))
  // By day a touch more contrast, the palette's colour as it is (B1712); at night less colour; at dawn and dusk a little
  // warmer and more colourful, as before.
  const saturate=(1-.1*night+.06*twilight)*(1-.4*hurt),contrast=1.04-.02*night
  const w=.13*twilight,c=.16*night*night,alpha=Math.min(.18,w+c)
  const tint=alpha>=.005?{rgb:warm.map((x,i)=>Math.round(x+(cool[i]-x)*c/(w+c))),alpha:+alpha.toFixed(3)}:null
  return {saturate:r2(saturate),contrast:r2(contrast),tint}
}
export const filter=g=>{const s=r2(g.saturate),c=r2(g.contrast);return [s!==1&&`saturate(${s})`,c!==1&&`contrast(${c})`].filter(Boolean).join(' ')}
// Changes ease over about half a second (the step into a room, a blow that leaves the player weak); the values
// are kept unrounded, or the small steps would round away.
export function ease(now,want,dt){
  if(!now)return {...want,tint:want.tint&&{...want.tint}}
  const k=1-Math.exp(-Math.max(0,dt)/.5),go=(a,b)=>a+(b-a)*k
  const a=now.tint?.alpha||0,b=want.tint?.alpha||0,rgb=want.tint?.rgb||now.tint?.rgb
  const alpha=go(a,b),near=(x,y)=>Math.abs(x-y)<2e-3?y:x // too small to see: settle
  return {saturate:near(go(now.saturate,want.saturate),want.saturate),contrast:near(go(now.contrast,want.contrast),want.contrast),
    tint:alpha>=.005&&rgb?{rgb:rgb.map((x,i)=>near(go(now.tint?.rgb?.[i]??x,x),x)),alpha:near(alpha,b)}:null}
}
