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

// Where the light comes from, as a unit vector with north at -z and east at +x.
// The sun rises in the east, stands highest in the south at 13:00 and sets in
// the west. At night the same slow circle goes on as moonlight from the north.
export function sunWay(minutes){
  const h=(minutes-780)/1440*2*Math.PI,up=.42+.55*(1+Math.cos(h))/2
  return {x:-Math.sin(h)*Math.cos(up),y:Math.sin(up),z:Math.cos(h)*Math.cos(up)}
}

export function clockText(minutes){
  const pair=n=>String(Math.floor(n)).padStart(2,'0')
  return pair(minutes/60)+':'+pair(minutes%60)
}
