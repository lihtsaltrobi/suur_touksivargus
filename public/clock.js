// A city day lasts 45 real minutes and is the same for everyone, because it
// counts from the moment the server opened the shared world.
export const dayMs=45*60*1000

// The first player opens the shared world at noon. Each real second advances 0.53 city minutes.
export function cityMinutes(now,epoch){
  return (720+Math.max(0,now-(epoch??now))*1440/dayMs)%1440
}

export function daylightAt(minutes){
  // Full daylight from 06:00 to 20:00, dawn from 04:00 and dusk until 22:00,
  // so the night is a quarter of the day: about eleven real minutes.
  const t=Math.max(0,Math.min(1,(540-Math.abs(minutes-780))/120))
  return t*t*(3-2*t)
}

export function clockText(minutes){
  const pair=n=>String(Math.floor(n)).padStart(2,'0')
  return pair(minutes/60)+':'+pair(minutes%60)
}