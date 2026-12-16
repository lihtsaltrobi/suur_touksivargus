// The first player opens the shared world at noon. One game minute lasts 250 ms.
export function cityMinutes(now,epoch){
  return (720+Math.max(0,now-(epoch??now))/250)%1440
}

export function daylightAt(minutes){
  return Math.max(.05,Math.min(1,1.8*Math.cos((minutes-720)*Math.PI/720)))
}

export function clockText(minutes){
  const pair=n=>String(Math.floor(n)).padStart(2,'0')
  return pair(minutes/60)+':'+pair(minutes%60)
}