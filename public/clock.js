export const dayMs=8*60*1000

// The first player opens the shared world at noon. Each real second advances three city minutes.
export function cityMinutes(now,epoch){
  return (720+Math.max(0,now-(epoch??now))*1440/dayMs)%1440
}

export function daylightAt(minutes){
  // Smoothstep from 04:00 to 08:00 and back from 16:00 to 20:00.
  const t=Math.max(0,Math.min(1,(480-Math.abs(minutes-720))/240))
  return t*t*(3-2*t)
}

export function clockText(minutes){
  const pair=n=>String(Math.floor(n)).padStart(2,'0')
  return pair(minutes/60)+':'+pair(minutes%60)
}