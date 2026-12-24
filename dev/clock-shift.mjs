// B1979: another day for a server and its page, for what goes by the calendar (the Christmas market, New Year, spring fires):
// Date starts at the given moment and runs on. The server: CLOCK_AT=2027-06-23T19:00Z node --import ./dev/clock-shift.mjs
// server.mjs; the page: page.addInitScript(shiftDate,ms). Timers and performance.now() are untouched.
export function shiftDate(ms){
  const Real=Date,by=ms-Real.now(),now=()=>Real.now()+by
  class Shifted extends Real{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}
  // Date() without new gives a string, as it does without the shift.
  globalThis.Date=new Proxy(Shifted,{apply:()=>new Real(now()).toString()})
}
if(typeof process!=='undefined'&&process.env?.CLOCK_AT)shiftDate(Date.parse(process.env.CLOCK_AT))
