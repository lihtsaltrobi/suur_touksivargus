// B2238: how a chasing police car drives where people are on the road: the more dangerous the wanted one, the less it slows. At one or
// two stars it brakes and steers round them as other cars do, at three it brakes late, at four and five it hardly slows, people
// jump aside, and once in a long while somebody is run over. Pure, for police-care.js and the tests.

// brake: m/s² it reckons with; early: s before that it begins; keep: m it stands short of them; cruise: how much of its pace it keeps
// with somebody ahead in sight; round: whether it steers round who stands there; careless: how often it does not brake at all for
// one it meets.
export const manners=[null,
  {brake:4,early:.8,keep:2,cruise:.7,round:true,careless:0},
  {brake:5,early:.6,keep:1.8,cruise:.8,round:true,careless:0},
  {brake:8,early:.2,keep:1.2,cruise:1,round:true,careless:0},
  {brake:10,early:.1,keep:.9,cruise:1,round:false,careless:.03},
  {brake:10,early:.05,keep:.8,cruise:1,round:false,careless:.06}]
// SIGHT: m it looks ahead, WIDE: m to the side of its middle a person is in its way; LULL: s after it ran somebody over in which it is
// careful again; STAND: s it stands before one until it steers round; ASIDE: m to the side of them it then goes, MOST: m it leaves its line at most; SLAM: m/s² no brake does more.
export const SIGHT=30,WIDE=1.45,LULL=120,STAND=.7,ASIDE=1.75,MOST=3.2,SLAM=12,PULL=6
// A crime of violence counts as one star more.
export const danger=(wanted,violent)=>wanted>0?Math.min(5,Math.ceil(wanted/10)+(violent?1:0)):0
// The speed with the nearest one `gap` m before the bumper (Infinity: nobody), wanting to go `want`, `v` a moment ago, dt s.
export function paceBy(stars,want,v,gap,dt){
  const m=manners[stars]||manners[1];let to=want
  if(gap<Infinity){
    const free=Math.max(0,gap-m.keep),b=m.brake*m.early
    to=Math.min(want*m.cruise,Math.sqrt(b*b+2*m.brake*free)-b)
  }
  return to<v?Math.max(to,v-SLAM*dt,0):Math.min(to,v+PULL*dt)
}
// Whether it does not brake for this one: thrown once for each it meets. since: s since it last ran somebody over.
export const careless=(stars,since,roll)=>since>LULL&&roll<(manners[stars]?.careless||0)
// How far off its line it goes round one who stands r m to the right of its middle, off m off that line now: to the nearer side
// where nobody of others (their r too) and nothing else stands, null for nowhere.
export function aside(r,off,others,free){
  const to=[off+r-ASIDE,off+r+ASIDE].sort((a,b)=>Math.abs(a)-Math.abs(b))
  for(const t of to)if(Math.abs(t)<=MOST&&others.every(o=>Math.abs(o-(t-off))>=WIDE)&&free(t-off))return t
  return null
}
// Where x, z is from a car at q facing a: ahead of its bumper (half: half its length) and to the right of its middle.
export function seen(q,a,half,x,z,out){
  const dx=x-q.x,dz=z-q.z,s=Math.sin(a),c=Math.cos(a)
  out.ahead=-dx*s-dz*c-half;out.right=dx*c-dz*s;return out
}
