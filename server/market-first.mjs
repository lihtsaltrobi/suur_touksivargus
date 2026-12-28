// B2035: Kraanivee's price before the Börs had many firms (B1569), in cents at server time t. Used once, when a database
// first meets the firms: the new price starts from it, and the graph and the dividends not yet taken reach back over it.
const hour=3600000,day=24*hour
const noise=n=>{let h=(n|0)^0x9e3779b9;h=Math.imul(h^h>>>16,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296}
export function firstCents(t){
  const h=t/hour,i=Math.floor(h),f=h-i,s=f*f*(3-2*f)
  const wobble=(noise(i)*(1-s)+noise(i+1)*s)-.5
  return Math.round(1200*(1+.18*Math.sin(2*Math.PI*t/(3*day))+.06*Math.sin(2*Math.PI*t/day+1.3)+.08*wobble))
}
