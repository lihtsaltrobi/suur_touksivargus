// Jõusaal (B863, B1940): the rules of a series of sets, kept free of Three.js and the DOM. The page plays a set with them
// and the server (server/gym.mjs) plays the same keys again from its own seed, so both come to the same result: time goes
// in whole steps of 10 ms and only plain arithmetic is used (no sine, which may differ between browsers).
//   lift    hold F and let go while the bar is in the green at the top; too long and it drops
//   balance A and D keep the bar level while the legs do the work; a bar that tips over ends the set
//   hands   A or D, whichever hand is next, as its weight reaches the line
//   beat    F on every step of the belt, which speeds up under way
// Every clean set puts weight on and raises the tempo.
export const STEP=10,PASS=50,LEVELS=20
const LONGEST=6000,MOST=300
// at: the station in room metres, a: the way the player faces there; game: its shared board (scores-rules.js).
export const machines=[
  {id:'squat',name:'Kükk',kind:'balance',unit:'kg',base:60,plus:10,at:[-4.5,-4.6],a:0,game:'gym-squat',how:'A ja D hoiavad kangi otse'},
  {id:'bench',name:'Rinnalt surumine',kind:'lift',unit:'kg',base:40,plus:10,at:[0,-4.2],a:0,game:'gym-bench',how:'Hoia F, lase lahti rohelisel'},
  {id:'curl',name:'Biitsepsikõverdus',kind:'hands',unit:'kg',base:8,plus:2,at:[4.5,-4.6],a:0,game:'gym-curl',how:'A vasak, D parem käsi: joone peal'},
  {id:'run',name:'Jooksulint',kind:'beat',unit:'km/h',base:8,plus:1,at:[5,2.2],a:Math.PI/2,game:'gym-run',how:'F iga sammu ajal'}
]
export const load=(i,level)=>machines[i].base+machines[i].plus*level
export const loadText=(i,level)=>load(i,level)+' '+machines[i].unit
export const tempo=level=>1+.13*level
// What goes on the board: the weight, and behind the comma how clean the set was, so of two equal weights the cleaner one
// stands higher (scores-rules.js shows both).
export const worth=(i,level,accuracy)=>load(i,level)+accuracy/1000

function dice(seed){
  let a=seed>>>0
  return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
// The set the server asks for: all that chance decides, from the seed.
export function plan(i,level,seed){
  const kind=machines[i].kind,r=dice(seed),f=tempo(level)
  // The bar comes up at another speed every time, but a set as a whole is no slower than the one before.
  if(kind==='lift'){
    const slow=[.74,.84,.94,1.06,1.16,1.26].map(v=>[v+.05*(r()-.5),r()]).sort((a,b)=>a[1]-b[1])
    return {reps:slow.map(([v])=>1/(150/f*v)),low:.74+Math.min(.14,.02*level),rest:Math.round(40/f),patience:250}
  }
  if(kind==='balance'){
    const gusts=[];let t=60,way=r()<.5?-1:1
    while(t<LONGEST){gusts.push([t,way*(.3+.35*r())*f*f]);t+=Math.round((70+60*r())/f);way=r()<.7?-way:way}
    return {gusts,length:Math.round(1200/(1+.05*level)),from:100,tip:1.3*f*f,push:2.8*f*f,zone:Math.max(.18,.3-.01*level)}
  }
  const notes=[];let t=(kind==='beat'?105:125)+40*r()/f
  const n=kind==='beat'?22:14
  // From the fourth set on three pairs come close together, somewhere in the set.
  const quick=new Set();while(level>=3&&quick.size<3)quick.add(1+Math.floor(r()*(n-2)))
  let belt=1
  for(let q=0;q<n;q++){
    notes.push({t:Math.round(t),side:kind==='beat'?0:r()<.5?1:2})
    if(q>2&&notes[q].side&&notes[q].side===notes[q-1].side&&notes[q-1].side===notes[q-2].side)notes[q].side=3-notes[q].side
    if(q%3===0)belt=q%6?2-belt:.8+.4*r() // the belt changes its mind every few steps, so no run is like the last
    t+=kind==='beat'?60/f*(1-.12*q/n)*belt:88/f*(quick.has(q)?.5:1)
  }
  // Never so wide that tapping blindly at a high tempo would hit.
  return {notes,window:Math.round(kind==='beat'?Math.min(15-level*.8,12/f):Math.min(20-1.2*level,17/f)*(level<2?1:.95))}
}
// ---- One set. n: the step it is at; ev: the keys so far as [step, key, step, key…], which is all the server gets.
export const keys={fDown:1,fUp:2,aDown:3,aUp:4,dDown:5,dUp:6}
export function start(i,level,seed){
  return {i,level,seed,kind:machines[i].kind,plan:plan(i,level,seed),n:0,ev:[],good:0,bad:0,last:'',at:0,over:false,fell:false,
    p:0,hold:null,free:0,x:0,v:0,a:false,d:false,gust:0,inside:0,seen:0}
}
const mark=(s,ok,why)=>{ok?s.good++:s.bad++;s.last=why;s.at=s.n}
export const fill=s=>s.hold==null?0:(s.n-s.hold)*s.plan.reps[s.p]
function rep(s,why){
  mark(s,why==='good',why);s.hold=null;s.p++;s.free=s.n+s.plan.rest
  if(s.p>=s.plan.reps.length)s.over=true
}
function tick(s){
  s.n++
  const {plan:q,n}=s
  if(s.kind==='lift'){
    if(s.hold!=null){if(fill(s)>1)rep(s,'drop')}
    else if(n-s.free>q.patience)rep(s,'late')
  }else if(s.kind==='balance'){
    while(s.gust<q.gusts.length-1&&q.gusts[s.gust+1][0]<=n)s.gust++
    const g=q.gusts[s.gust],wind=g[0]<=n?g[1]:0
    s.v+=(q.tip*s.x+wind+q.push*(s.d-s.a)-.9*s.v)*.01;s.x+=s.v*.01
    if(n>q.from){s.seen++;if(s.x<q.zone&&s.x>-q.zone)s.inside++}
    if(s.x>=1||s.x<=-1){s.fell=true;s.over=true;s.last='tip';s.at=n}
    else if(n>=q.length)s.over=true
  }else{
    while(s.p<q.notes.length&&n>q.notes[s.p].t+q.window){s.p++;mark(s,false,'late')}
    if(s.p>=q.notes.length)s.over=true
  }
  if(n>=LONGEST)s.over=true
}
export function advance(s,to){while(s.n<to&&!s.over)tick(s);return s}
// A key at the step the set is at.
export function input(s,key){
  if(s.over||s.ev.length>=MOST*2)return ''
  s.ev.push(s.n,key)
  if(s.kind==='balance'){
    if(key===keys.aDown)s.a=true;else if(key===keys.aUp)s.a=false
    else if(key===keys.dDown)s.d=true;else if(key===keys.dUp)s.d=false
    return ''
  }
  if(s.kind==='lift'){
    if(key===keys.fDown&&s.hold==null&&s.n>=s.free)s.hold=s.n
    else if(key===keys.fUp&&s.hold!=null){
      const f=fill(s)
      if(f<.08)s.hold=null // only touched
      else rep(s,f<s.plan.low?'short':'good')
    }
    return s.last
  }
  const side=s.kind==='beat'?key===keys.fDown?0:null:key===keys.aDown?1:key===keys.dDown?2:null
  if(side===null)return ''
  const note=s.plan.notes[s.p],off=note.t-s.n,near=off<=s.plan.window&&-off<=s.plan.window
  if(near){s.p++;mark(s,note.side===side,note.side===side?'good':'hand');if(s.p>=s.plan.notes.length)s.over=true}
  else mark(s,false,'miss')
  return s.last
}
export function result(s){
  const accuracy=s.kind==='balance'?s.seen?Math.round(100*s.inside/s.seen):0:s.good+s.bad?Math.round(100*s.good/(s.good+s.bad)):0
  return {i:s.i,level:s.level,accuracy,fell:s.fell,pass:s.over&&!s.fell&&accuracy>=PASS,steps:s.n}
}
// The whole set again from its keys; null for a list no page could have made.
export function replay(i,level,seed,ev){
  if(!Array.isArray(ev)||ev.length%2||ev.length>MOST*2)return null
  const s=start(i,level,seed)
  for(let q=0;q<ev.length;q+=2){
    const [n,key]=[ev[q],ev[q+1]]
    if(!Number.isInteger(n)||n<s.n||n>LONGEST||!Number.isInteger(key)||key<1||key>6)return null
    advance(s,n)
    if(s.over)return null // a key after the end
    input(s,key)
  }
  return result(advance(s,LONGEST))
}
// How far the set is, 0..1, for the bar at the top.
export const share=s=>s.kind==='balance'?s.n/s.plan.length:s.p/(s.plan.reps||s.plan.notes).length
