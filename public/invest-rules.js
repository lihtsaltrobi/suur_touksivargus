// B1569: the phone's Börs. Pure rules shared by the browser, the server (server/invest.mjs) and the tests.
// One share, Kraanivee AS (a made-up water company, B909), whose price everyone sees the same from the server
// clock and which pays a dividend by the hour; and the players' own coins on a bonding curve, where the
// creator's dump takes what the buyers paid in. Money is whole euros; coin counts are whole coins.
export const share={id:'KRAAN',name:'Kraanivee AS',motto:'Iga tilk on dividend'}
const hour=3600000,day=24*hour
// A fixed hash of an integer to [0,1).
const noise=n=>{let h=(n|0)^0x9e3779b9;h=Math.imul(h^h>>>16,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296}
// The share price in whole cents at server time t: a slow three-day wave, a daily one and an hourly wobble
// that eases from one hour's value to the next. The same for everyone.
export function priceCents(t){
  const h=t/hour,i=Math.floor(h),f=h-i,s=f*f*(3-2*f)
  const wobble=(noise(i)*(1-s)+noise(i+1)*s)-.5
  return Math.round(1200*(1+.18*Math.sin(2*Math.PI*t/(3*day))+.06*Math.sin(2*Math.PI*t/day+1.3)+.08*wobble))
}
export const most=1000 // shares one identity may hold
export const fee=.005 // of a trade, at least €1
export const tradeCost=(cents,n)=>Math.ceil(cents*n/100*(1+fee))+(n>0?1:0)
export const tradeGain=(cents,n)=>Math.max(0,Math.floor(cents*n/100*(1-fee))-1)
// The dividend: 0.4% of the holding's value an hour at the price of each hour, for at most a day since the last.
export const rate=.004,lag=day
export function dividend(qty,from,to){
  if(!(qty>0)||!(to>from))return 0
  let euros=0
  for(let t=Math.max(from,to-lag);t<to;t+=hour){
    const span=Math.min(hour,to-t)/hour
    euros+=qty*priceCents(t)/100*rate*span
  }
  return Math.floor(euros)
}

// The coins. The creator pays `make` and holds the premine; the price is base plus slope per coin bought
// beyond the premine, so it rises with every buy and never falls under base. A sale is paid from the pool,
// the euros buyers paid in, and never beyond it: a creator who dumps the premine empties it.
export const coin={make:200,premine:100000,base:.01,slope:.01/10000,most:2000000,pump:{min:20,max:500,share:1.2,minutes:10}}
export const coinPrice=s=>coin.base+coin.slope*Math.max(0,s-coin.premine)
// Euros for the coins between supply a and b (a<b) along the curve.
function area(a,b){
  const lo=Math.max(a,coin.premine),hi=Math.max(b,coin.premine)
  const over=hi>lo?coin.slope/2*((hi-coin.premine)**2-(lo-coin.premine)**2):0
  return coin.base*(b-a)+over
}
// What n coins cost at supply s (rounded up), and what selling n pays at supply s from a pool (rounded down).
export const buyCost=(s,n)=>Math.max(1,Math.ceil(area(s,s+n)))
export const sellPay=(s,n,pool)=>Math.max(0,Math.min(pool,Math.floor(area(Math.max(0,s-n),s))))
// How many coins `euros` buys at supply s (the largest n whose cost fits).
export function coinsFor(s,euros){
  let lo=0,hi=coin.most
  while(lo<hi){const m=Math.ceil((lo+hi)/2);if(buyCost(s,m)<=euros)lo=m;else hi=m-1}
  return lo
}
export const validName=v=>typeof v==='string'&&/^[\p{L}\p{N} '.!-]{3,20}$/u.test(v.trim())
export const validSym=v=>typeof v==='string'&&/^[A-ZÕÄÖÜ]{3,5}$/.test(v)
export const euro=v=>'€'+(Math.round(v*100)/100).toLocaleString('et-EE',{minimumFractionDigits:v<10&&v%1?2:0,maximumFractionDigits:v<1?4:2})
