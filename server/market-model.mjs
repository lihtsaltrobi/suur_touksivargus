// B2035: how the prices of the Börs move, as pure rules with the chance given from outside (rand: [0,1), from the system's
// random source in market.mjs), so tests can run years of it. A price is its firm's base times e^x. x moves by the whole
// market, the sector, the firm itself and now and then a jump with a story. Up and down weigh the same on average (the
// expected price a moment later is the price now); only far from the base (soft) a slow pull keeps it within sight.
import {every} from '../public/firms.js'
// day: how much a price usually moves in a day (one standard deviation), jumps: stories a day, jump: the usual size of one,
// quarter: the usual size of the move on results.
export const temper={rahulik:{day:.011,jumps:.15,jump:.022,quarter:.022},keskmine:{day:.02,jumps:.25,jump:.035,quarter:.035},heitlik:{day:.034,jumps:.4,jump:.055,quarter:.06}}
const market=.005,sector=.006
export const jumpMost=.16 // one story moves a price by at most this
// base: cents. revenue: thousands of euros a quarter, margin: profit of it.
export const books={KRAAN:{base:1200,revenue:9400,margin:.21,soft:[-.2,.22]},TUULEK:{base:1500,revenue:3100,margin:.12},PRAAMI:{base:2400,revenue:7200,margin:.09},TÕUKUR:{base:900,revenue:2300,margin:-.06},
  SPROTI:{base:1100,revenue:1900,margin:.11},KRINGEL:{base:800,revenue:1200,margin:.03},KAPSAS:{base:2000,revenue:21000,margin:.03},TOOMAS:{base:4000,revenue:12500,margin:.34},
  SAUNAVIHK:{base:1800,revenue:640,margin:-.35},KAJAKAS:{base:850,revenue:1500,margin:.07},VILDAK:{base:1000,revenue:8800,margin:.05},KÄNNUKÄBI:{base:2100,revenue:5600,margin:.14},
  KILUKARP:{base:800,revenue:2600,margin:.08},PITSADROON:{base:1200,revenue:900,margin:-.2},RABAMAA:{base:600,revenue:1100,margin:.1},VANARAUD:{base:500,revenue:3400,margin:.05}}
const soft=[-.6,.8],pull=.15 // of what is beyond, a day
export const bell=rand=>Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand())
// From eleven in the evening to seven in the morning (Tallinn) little happens; the Börs stays open.
export const calm=.15,isNight=hour=>hour>=23||hour<7
const awake=16+8*calm
export const pace=hour=>(isNight(hour)?calm:1)/awake // the part of a day's movement in one hour
// The change of every firm's x over `hours` of the clock's hour `hour`. xs: {id:x}.
export function drift(xs,hours,hour,rand){
  const part=pace(hour)*hours,m=bell(rand)*market,by={},out={}
  for(const f of every){
    if(xs[f.id]===undefined)continue
    const s=by[f.sector]??=bell(rand)*sector,t=temper[f.temper],own=Math.sqrt(t.day**2-market**2-sector**2)*bell(rand)
    const [lo,hi]=books[f.id].soft||soft,x=xs[f.id],back=x<lo?lo-x:x>hi?hi-x:0
    out[f.id]=(m+s+own)*Math.sqrt(part)-t.day**2/2*part+back*pull*hours/24
  }
  return out
}
// A jump of about `size`: as likely up as down and as large, so what follows a story is as open as before it.
export function jump(size,rand){
  const a=Math.min(jumpMost,size*(.5+.7*Math.abs(bell(rand))))
  return rand()<.5?a:-a
}
// What an event of the game does to a firm it is good (1) or bad (-1) for: three times in four that way, else the other way
// and three times as far (the price had counted with more).
export function react(way,size,rand){
  const a=Math.min(jumpMost/3,size*(.6+.8*rand()))
  return rand()<.75?way*a:-way*3*a
}
export const chance=(perDay,hours,hour,rand)=>rand()<perDay*pace(hour)*hours
// A quarter's figures: what was expected, what came (thousands of euros) and what the price does.
export const expected=(id,x)=>{const b=books[id],revenue=Math.round(b.revenue*Math.exp(.4*x));return {revenue,profit:Math.round(revenue*b.margin)}}
export function results(f,expect,rand){
  const z=Math.max(-2.5,Math.min(2.5,bell(rand)))
  return {revenue:Math.round(expect.revenue*(1+.03*z+.02*(rand()-.5))),profit:Math.round(expect.profit+expect.revenue*.035*z),move:z*temper[f.temper].quarter}
}
