// B2136: who stands talking with a player stands there on the pages of the others near by too. Their pages left it on its usual
// way, so a car another page leads stopped there before an empty zebra. The word goes along with the cars' (shared-cars.js): the
// page of the player who talks tells when the walker stopped, how far it steps aside or walks on first, how late it was there
// already, and until when it stays. Pure, for talk.js, shared-cars-rules.js and the tests.

// TOLD: s between two words on one who still stands; LOST: s after the last one it walks on by itself; EASING: s at most on the
// way to where the other page has it; UNSEEN: m from the player beyond which it is put there at once.
export const TOLD=2,LOST=6,EASING=4,UNSEEN=60

// A walker held at `now`: [i, j, seed, ms since it stopped, step back and way on in 1/100 s, its lateness in 1/100 s, pace in tenths,
// ms it still stays (-1: until further word)].
export function row(id,h,late,now){
  const [x,z,seed]=id.split(',').map(Number)
  return [Math.round(x/300),Math.round(z/300),seed,Math.round((now-h.since)*1000),Math.round(h.back*100),Math.round((h.side||0)*100),Math.round(late*100),Math.round(h.rate*10),
    h.until===Infinity?-1:Math.max(0,Math.round((h.until-now)*1000))]
}
// t: s, when it was sent.
export const read=(r,t)=>({id:[r[0]*300,r[1]*300,r[2]].join(','),since:t-r[3]/1000,back:r[4]/100,side:r[5]/100,late:r[6]/100,rate:r[7]/10,until:r[8]<0?Infinity:t+r[8]/1000})
const whole=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi
// Made anew for the others, null when it is no such row or from streets not near the sender (x, z).
export const clean=(r,x,z)=>Array.isArray(r)&&r.length===9&&whole(r[0],-3000,3000)&&whole(r[1],-3000,3000)&&Math.hypot(r[0]*300-x,r[1]*300-z)<=1500&&
  whole(r[2],0,9999)&&whole(r[3],0,36e5)&&whole(r[4],-3000,3000)&&whole(r[5],-3000,3000)&&whole(r[6],-36e4,36e4)&&whole(r[7],1,20)&&whole(r[8],-1,60000)?[...r]:null

// How far behind the shared clock (s) a held walker is.
export const behind=(h,now)=>now-h.since+h.back*Math.min(1,(now-h.since)/(h.ease||.6))
