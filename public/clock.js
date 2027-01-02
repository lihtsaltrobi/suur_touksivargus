// A city day lasts 45 real minutes and is the same for everyone, because it
// counts from one fixed moment that the server hands out as epoch.
export const dayMs=45*60*1000
// B1085: noon of the first city day, fixed, so deploys and empty hours never turn the clock back
// (it used to count from whoever connected first to a fresh or empty server).
export const cityEpoch=Date.UTC(2026,0,1)

// Each real second advances 0.53 city minutes from noon at epoch.
export function cityMinutes(now,epoch=cityEpoch){
  return (720+Math.max(0,now-(epoch??now))*1440/dayMs)%1440
}

// B1416: seconds into the shared weather cycle. The debug tools (dev/debug.js) may pin them so pictures compare.
export const pinned={seconds:null}
export const citySeconds=(now,epoch)=>pinned.seconds??Math.max(0,now-(epoch??cityEpoch))/1000

export function daylightAt(minutes){
  // Full daylight from 06:00 to 20:00, dawn from 04:00 and dusk until 22:00,
  // so the night is a quarter of the day: about eleven real minutes.
  const t=Math.max(0,Math.min(1,(540-Math.abs(minutes-780))/120))
  return t*t*(3-2*t)
}

export const sunPower=day=>.23+(.05+.95*day)*3.35

// B1206: the bodies in the sky, each a unit vector from the eye with north at -z and east at +x, below 0 under the
// horizon. The sun rises in the east, stands 56° high in the south at 13:00 and goes down in the north-west; it is on
// the horizon at 21:00 and 05:00, where the daylight is half and the sky at its reddest. The moon goes round opposite
// it: up in the east at 18:00, highest in the south at 01:00, down in the west at 08:00.
const whole=1440,turn=2*Math.PI/whole,ramp=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
const from=(minutes,middle)=>((minutes-middle)%whole+whole*1.5)%whole-whole/2 // -720..720 minutes from the middle
const point=(h,up)=>({x:-Math.sin(h)*Math.cos(up),y:Math.sin(up),z:Math.cos(h)*Math.cos(up)})
const sunHeight=m=>.42+.55*(1+Math.cos(m*turn))/2-.66*ramp((Math.abs(m)-270)/290)
export const sunDisc=minutes=>{const m=from(minutes,780);return point(m*turn,sunHeight(m))}
export const moonDisc=minutes=>{const h=from(minutes,60)*turn;return point(h,.12+.5*Math.cos(h))}
// Where the light comes from: the sun's disc by day and the moon's by night, so a shadow lies away from what is seen in
// the sky. Never lower than `lowest` (11.5°): a shadow is then five times as long as what casts it, and the maps hold no
// longer ones (shadow-rules.js sunBox). The sun is that low from 20:15 to 05:45. At 21:45 and 04:15 the light passes from
// the one to the other; lightShare is 0 there, so nobody sees the shadows turn.
export const lowest=.2,handover=525
export function sunWay(minutes){
  const m=from(minutes,780)
  return Math.abs(m)<handover?point(m*turn,Math.max(lowest,sunHeight(m))):moonDisc(minutes)
}
// The minigames' rooms keep the light they were made for: the old slow circle, never under 24°.
export const roomWay=minutes=>{const h=from(minutes,780)*turn;return point(h,.42+.55*(1+Math.cos(h))/2)}
export const lightShare=minutes=>ramp(Math.abs(Math.abs(from(minutes,780))-handover)/14)
export const moonlit=minutes=>Math.abs(from(minutes,780))>=handover
// The moon's phase by the city day, over eight days from a little over half through full to half again: the angle of
// the sun's light on it, 0 when full. It changes at noon.
export const moonPhase=(now,epoch=cityEpoch)=>+((((Math.floor((now-epoch)/dayMs)%8+8)%8-3.5)*.4).toFixed(2))
// B2432: how much of its disc is lit, 0 to 1, and its light on the town as a share of the middling moon's: a full one throws nearly twice the half one's.
export const moonShare=phase=>(1+Math.cos(phase))/2
export const phaseLight=phase=>.25+1.15*moonShare(phase)**1.5

// B2261: rob: every timetable is told in the city's time, as the clock on the screen, never in the real one. s: server
// seconds. The time of day then, and a while as "45 min", "2 h 05 min" or "3 p 4 h" (days).
export const cityTime=s=>clockText(cityMinutes(s*1000))
export const cityMin=s=>Math.max(0,Math.round(s*1000*1440/dayMs))
export function citySpan(s){
  const m=cityMin(s),h=Math.floor(m/60)
  return h>=24?Math.floor(h/24)+' p '+h%24+' h':h?h+' h '+String(m%60).padStart(2,'0')+' min':m+' min'
}

export function clockText(minutes){
  const pair=n=>String(Math.floor(n)).padStart(2,'0')
  return pair(minutes/60)+':'+pair(minutes%60)
}
