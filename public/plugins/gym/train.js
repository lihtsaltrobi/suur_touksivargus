// Jõusaal (B863): the workout rules, kept free of Three.js and the DOM so tests can run them.
// A lift is hold-to-lift: hold F until the bar sits in the green zone, then let go. Holding
// too long drops the weight. The treadmill is rhythm: tap F on each beat of the belt.
export const SECONDS=15,ZONE=[.75,1],TAP=.15
// at: the station in room metres, a: the way the player faces there.
export const exercises=[
  {id:'squat',name:'Kükk',kind:'lift',speed:.9,min:6,at:[-4.5,-4.6],a:0},
  {id:'bench',name:'Rinnalt surumine',kind:'lift',speed:.75,min:5,at:[0,-4.2],a:0},
  {id:'curl',name:'Biitsepsikõverdus',kind:'lift',speed:1.1,min:7,at:[4.5,-4.6],a:0},
  {id:'run',name:'Jooksulint',kind:'beat',beat:.6,min:14,at:[5,2.2],a:Math.PI/2}
]
export const start=(i,t)=>({i,t0:t,end:t+SECONDS,reps:0,misses:0,hold:null,taps:[],last:''})
const ex=s=>exercises[s.i]
export const fill=(s,t)=>s.hold==null?0:(t-s.hold)*ex(s).speed
export const judgeLift=f=>f<ZONE[0]?'short':f>ZONE[1]?'drop':'good'
// The beat nearest to t and how far off the tap was, in seconds from the start.
export function judgeTap(at,beat){
  const n=Math.round(at/beat)
  return {n,ok:n>0&&Math.abs(at-n*beat)<=TAP}
}
const tally=(s,ok,why)=>{ok?s.reps++:s.misses++;s.last=why;return why}
export function press(s,t){
  if(t>=s.end)return ''
  if(ex(s).kind==='beat'){
    // One rep a beat: a second tap on the same beat is a stumble.
    const {n,ok}=judgeTap(t-s.t0,ex(s).beat),fresh=!s.taps.includes(n)
    if(ok&&fresh)s.taps.push(n)
    return tally(s,ok&&fresh,ok&&fresh?'good':'miss')
  }
  if(s.hold==null)s.hold=t
  return ''
}
export function release(s,t){
  if(s.hold==null||ex(s).kind!=='lift')return ''
  const why=judgeLift(fill(s,t));s.hold=null
  return tally(s,why==='good',why)
}
// Called every frame: a lift held past full drops, and the clock runs out.
export function step(s,t){
  if(s.hold!=null&&fill(s,t)>ZONE[1])release(s,t)
  if(s.hold!=null&&t>=s.end)s.hold=null
  return t>=s.end
}
export const progress=(s,t)=>Math.min(1,Math.max(0,(t-s.t0)/SECONDS))
export function result(s){
  const {reps,misses}=s,tries=reps+misses
  return {name:ex(s).name,reps,misses,seconds:SECONDS,accuracy:tries?Math.round(100*reps/tries):0,min:ex(s).min,done:reps>=ex(s).min}
}
