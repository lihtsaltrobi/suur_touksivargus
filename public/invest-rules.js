// B1569: the phone's Börs. Pure rules shared by the browser, the server (server/invest.mjs) and the tests: what a trade of
// shares costs and brings (the firms: firms.js, their prices: server/market.mjs), and the players' own coins on a bonding
// curve, where the creator's dump takes what the buyers paid in. Money is whole euros; coin counts are whole coins.
// B2029: the fee of a trade is 0.5% of its value or €1, whichever is larger, never both. Money moves in whole euros, so what
// a buy takes is rounded up and what a sale brings is rounded down, once, after the fee. Counted in 1/200 cents: exact.
export const feeLeast=100 // cents
// free: so many of the shares go without the fee (a sale in the week before a lower dividend, server/invest.mjs).
export function trade(cents,n,free=0){
  if(!(n>0))return {value:0,fee:0,cost:0,gain:0}
  const value=cents*n,f=free>=n?0:Math.max(feeLeast*200,cents*(n-free)) // the fee in 1/200 cents
  return {value,fee:f/200,cost:Math.ceil((value*200+f)/20000),gain:Math.max(0,Math.floor((value*200-f)/20000))} // cents, cents, euros, euros
}
// How a trade was made as the book keeps it: 'market', or 'market:40' when 40 of its shares were free of the fee.
export const howOf=how=>{const [way,free]=how.split(':');return {way,free:+free||0}}
export const tradeCost=(cents,n)=>trade(cents,n).cost
export const tradeGain=(cents,n)=>trade(cents,n).gain
// B2037: the price of a trade (dealPrice, cents a share) is not the firm's price on the page (cents) but a little worse for the
// one who trades: a buy pays half of the gap more, a sale brings half of it less, and a trade moves the price itself by
// fullMove for as many shares as one may hold, in proportion, so it pays half of its own move too. The move is the same up and down
// and the same in one trade as in many small ones, so there and back brings nothing. A move wears off by half in moveHalf
// (server/market.mjs). Rounded to whole cents against the one who trades. Only + - * / here: the page and the server get the same.
export const gaps={rahulik:.002,keskmine:.003,heitlik:.004},fullMove=.01,moveHalf=30*60000,moveMost=.05
export const moveOf=(f,n)=>fullMove*n/f.most
const tidy=v=>Math.round(v*1e6)/1e6
export function dealPrice(f,side,cents,n){
  const z=moveOf(f,n),g=gaps[f.temper]/2
  return side==='buy'?Math.ceil(tidy(cents*(1+g)*(1+z/2+z*z/6))):Math.max(1,Math.floor(tidy(cents*(1-g)*(1-z/2+z*z/6))))
}
// Orders that wait: 'buy' at a price or lower, 'sell' at a price or higher, 'stop': sell when the price has fallen to it. And
// alerts, a word on the phone when a price gets there. So many of each at once for one player.
export const kinds=['buy','sell','stop'],mostOrders=10,mostAlerts=10,mostCents=1e6
export const validCents=c=>Number.isSafeInteger(c)&&c>0&&c<=mostCents
// "11", "11,5" or "11.50" in euros as cents; 0 when it is no price.
export function centsIn(text){
  const m=/^\s*€?\s*(\d{1,5})(?:[.,](\d{1,2}))?\s*$/.exec(String(text)),c=m?+m[1]*100+ +(m[2]||'').padEnd(2,'0'):0
  return validCents(c)?c:0
}
// What a player's book of one firm (server/invest-book.mjs, all in cents) says at a price: the value of the shares, the profit of those
// still held (open) and of those sold (sold), the dividends, and all three together, which is every trade added up and the value.
export function tally(b,cents){
  const value=b.qty*cents,open=value-b.cost,sold=b.got-(b.spent-b.cost)
  return {value,cost:b.cost,open,sold,divi:b.divi,total:open+sold+b.divi}
}
export const addUp=list=>list.reduce((s,t)=>{for(const k in s)s[k]+=t[k];return s},{value:0,cost:0,open:0,sold:0,divi:0,total:0})
// The app sends the price it showed (B2035), and the trade is at that price for this long after the next one came, so the total
// by the button is what moves. After a sudden change it does not hold (server/market.mjs).
export const quoteFor=30000
// B2028: the most shares of the firm `euros` buy at this price, when one may still have `room` more.
export function affordable(f,cents,euros,room){
  let lo=0,hi=Math.max(0,room)
  while(lo<hi){const m=Math.ceil((lo+hi)/2);if(tradeCost(dealPrice(f,'buy',cents,m),m)<=euros)lo=m;else hi=m-1}
  return lo
}
// Cents as euros and cents: €12,90.
export const exact=c=>(c<0?'−':'')+'€'+(Math.abs(c)/100).toLocaleString('et-EE',{minimumFractionDigits:2,maximumFractionDigits:2})
// The coins. The creator pays `make` and holds the premine; the price is base plus slope per coin bought
// beyond the premine, so it rises with every buy and never falls under base. A sale is paid from the pool,
// the euros buyers paid in, and never beyond it: a creator who dumps the premine empties it.
// pump.share (B2248): the buyers an advert brings pay this part of its price into the pool.
export const coin={make:200,premine:100000,base:.01,slope:.01/10000,most:2000000,pump:{min:20,max:500,share:.9,minutes:10}}
export const dumpAt=coin.premine/2 // selling this many of one's own coin at once is a dump: it closes the coin and everyone is told
export const newest=30 // the coins on the list: the newest, and those one holds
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
