// B1635: the view clock of the town (traffic, pedestrians, buses, trams). Slow motion (slowmo.js) runs the
// frame at G.slow, and the town's timetable must slow alike; but every player has to see the same cars,
// so after the moment the view clock catches the server clock up again, smoothly. lag: seconds the view is
// behind the server. A frame of real seconds at speed slow adds real*(1-slow); at full speed the view runs
// up to 1+most times as fast until the lag is gone, slowing down as it closes (never under 1+least).
export const most=.5,least=.1,cap=5,gain=1.5
export function follow(lag,real,slow=1){
  if(!(real>0))return lag
  if(slow<1)return Math.min(cap,lag+real*(1-Math.max(0,slow)))
  if(!(lag>0))return 0
  const rate=Math.min(most,Math.max(least,lag*gain))
  return Math.max(0,lag-real*rate)
}
// B1982: the server clock at the moment of this frame (ms). wall: the server clock read just now, late: how long after the
// frame's own time stamp (the screen's beat, evenly spaced) that was, by: what the stamp has moved on by since the last frame, at.
// Read as it stands the clock is whole milliseconds and comes later or sooner in the frame, so a tram beside the player moved
// 14, 19 or 16 ms' worth in frames all shown 16.7 ms apart. It goes on by the stamp and drifts after the clock; far off it is set.
export function steady(at,by,wall,late){
  const true_=wall-late
  if(at===null||!(by>=0))return true_
  const next=at+by,off=true_-next
  return Math.abs(off)>60?true_:next+off*.05
}
// B1921: the part of the lag a passenger's seat adds (s) on its way to what it should be: a fifth of real time at most, so
// getting in or out never makes the town jump.
export const beside=(now,want,real)=>now+Math.max(-real*.2,Math.min(real*.2,want-now))
