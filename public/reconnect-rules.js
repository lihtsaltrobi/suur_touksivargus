// B1374: how long a dropped socket waits before trying again. The window doubles with each failed try
// (0.5–3 s, 1–6 s, 2–12 s … up to 15–30 s) and the wait is anywhere in it, so a deploy's hundred
// clients come back spread over seconds, not in one burst.
export const reconnect={lo:500,hi:3000,maxLo:15000,maxHi:30000}
export function retryDelay(fails,rand=Math.random()){
  const n=2**Math.min(Math.max(fails|0,0),10)
  const lo=Math.min(reconnect.lo*n,reconnect.maxLo),hi=Math.min(reconnect.hi*n,reconnect.maxHi)
  return lo+rand*(hi-lo)
}
// 1012 is "service restart": the server is going away for an update and says so before it closes.
export const restarting=(code,bye)=>code===1012||bye==='update'
