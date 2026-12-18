// B1445: how busy a street is, from the road traffic noise along it (server/noise.mjs: way.noise, the dB band of the
// day level from the national noise maps; none where there is no map). Pure, for road-art.js, rounds.js and the tests.
// Where there is no map everything stays as it was: one car a stretch of street, and the old pick at a junction.

// Cars a stretch of street starts with: a main road of 75 dB two, 70 dB mostly two, a quiet side street now and
// then one. On average over Tallinn's streets about as many as before.
export const share=n=>n==null?1:n>=75?2:n>=70?1.7:n>=65?1.3:n>=60?1:n>=55?.7:n>=50?.45:.3
// A number from 0 up to 1 for each whole number, the same for every player.
const unit=n=>{let h=Math.imul((n|0)^0x9e3779b9,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return (h>>>0)/4294967296}
export const carsOn=(noise,seed)=>{const s=share(noise);return Math.floor(s)+(unit(seed)<s%1?1:0)}
// At a junction a car goes on along the busier street more often.
export const pull=n=>n==null?1:n>=75?6:n>=70?5:n>=65?3:n>=60?2:n>=55?1.3:n>=50?.8:.5
export function choose(list,noiseOf,n){
  if(list.length<2||list.every(q=>noiseOf(q)==null))return list[n%list.length]
  const w=list.map(q=>pull(noiseOf(q)));let r=unit(n)*w.reduce((a,b)=>a+b,0)
  for(let i=0;i<list.length;i++)if((r-=w[i])<0)return list[i]
  return list.at(-1)
}
