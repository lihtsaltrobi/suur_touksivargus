// B896, B1942: the city run, now in Hirvepark. Pure rules for the page (run.js) and the server (server/city-run.mjs),
// which keeps the starts, follows every runner's own positions, times the run and holds the record's trace (the ghost).
// Times are milliseconds unless named otherwise, distances metres.

// The loop goes on the park's own footways, with no street inside. Twice it splits: the short way has more hurdles, the
// long one is smooth and has a drink. via: the corners from the gate before to this one, one list for each way.
const P=(x,z)=>({x,z})
export const start=P(100,542.1)
export const course=[
  {ways:[[P(111.7,542.5),P(151.9,527.5)]]},
  {ways:[[P(176.1,513.9),P(195.3,505.9)]]},
  {fork:['OTSETEE · 3 tõket','RINGTEE · jook'],ways:[[P(210.7,506.8),P(218.1,507.9),P(232.8,509.9)],[P(202.6,491.3),P(207.5,481.3),P(213.1,473.4),P(221,466.6),P(234,463.1)]]},
  {ways:[[P(240.2,513.2),P(241.9,507.6),P(245.8,500.9),P(250.3,495.3),P(254.8,491.9)],[P(242,465.3),P(250,468.5),P(253.4,474.1),P(255.2,480.7),P(254.8,491.9)]]},
  {ways:[[P(256,496.3),P(259.5,506.3),P(261.3,520.8),P(259.8,533)]]},
  {ways:[[P(251.9,543.2),P(237.8,546.7),P(224.8,551.3),P(210.7,559.2)]]},
  {ways:[[P(175.6,569.6),P(166,570.8),P(156.3,572.1)]]},
  {fork:['TÕKKED · 2','JOOK · sile tee'],ways:[[P(107.1,582.6)],[P(140.1,543.3)]]},
  {ways:[[P(100.8,580.5),P(97.3,570.5),P(92.1,559.4)],[P(120.9,549.1),P(92.1,559.4)]]},
  {ways:[[P(87.9,541.6),start]]}
]
export const gates=course.length
// The places that pass gate i: one, or either of two where the way splits.
export const spotsOf=i=>[...new Set(course[i].ways.map(w=>w.at(-1)))].filter((q,k,a)=>a.findIndex(o=>o.x===q.x&&o.z===q.z)===k)
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// The whole way with way 0 or 1 at both forks.
export function pathOf(way){const l=[start];for(const g of course)l.push(...(g.ways[way]||g.ways[0]));return l}
const measure=l=>l.reduce((s,q,i)=>i?s+gap(l[i-1],q):0,0)
export const lengths=[0,1].map(w=>Math.round(measure(pathOf(w))))
export const reach=5,gather=12

// ---- Hurdles and drinks. A hurdle: x, z, the way over it (dx,dz), the gate it stands before and the way of the fork.
const between=(a,b,f)=>{const n=gap(a,b);return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,dx:(b.x-a.x)/n,dz:(b.z-a.z)/n}}
const put=(gate,way,i,f)=>{const l=course[gate].ways[way],from=i?l[i-1]:gate?spotsOf(gate-1).length>1?course[gate-1].ways[way].at(-1):spotsOf(gate-1)[0]:start;return {...between(from,l[i],f),gate,way}}
export const hurdles=[put(1,0,0,.55),put(2,0,0,.6),put(2,0,2,.4),put(3,0,3,.5),put(5,0,2,.5),put(7,0,0,.3),put(7,0,0,.7)]
export const drinks=[put(3,1,0,.1),put(4,0,2,.6),put(8,1,0,.5)]
export const hurdle={half:2,beside:9,high:.75,clear:.55,penalty:2000} // round it instead of over it: two seconds more
export const drink={reach:1.7,wind:35}

// ---- One runner. next: the gate ahead; met: the hurdles behind (bits); round: how many were gone round.
export const fresh=()=>({next:0,met:0,round:0,off:false})
const near=(a,b,q)=>{const u=b.x-a.x,v=b.z-a.z,f=Math.max(0,Math.min(1,((q.x-a.x)*u+(q.z-a.z)*v)/(u*u+v*v||1)));return Math.hypot(a.x+u*f-q.x,a.z+v*f-q.z)}
// The runner went from a to b: moves the run on. Returns {gate: a gate was passed, hurdle: {i, round}|null}.
export function advance(r,a,b){
  const out={gate:false,hurdle:null}
  if(r.next>=gates)return out
  for(const [i,h] of hurdles.entries()){
    if(h.gate!==r.next||r.met>>i&1)continue
    const s0=(a.x-h.x)*h.dx+(a.z-h.z)*h.dz,s1=(b.x-h.x)*h.dx+(b.z-h.z)*h.dz
    if(!(s0<0&&s1>=0))continue
    const f=s0/(s0-s1),side=Math.abs((a.x+(b.x-a.x)*f-h.x)*h.dz-(a.z+(b.z-a.z)*f-h.z)*h.dx)
    if(side>hurdle.beside)continue
    const round=side>hurdle.half
    r.met|=1<<i;if(round)r.round++
    out.hurdle={i,round}
  }
  if(spotsOf(r.next).some(q=>near(a,b,q)<=(r.next===gates-1?3:reach))){
    r.next++;out.gate=true
  }
  return out
}
// Behind the line of the arch: who stands ahead of it at the signal has to come back first.
const ahead=between(start,course[0].ways[0][0],0)
export const behind=q=>(q.x-start.x)*ahead.dx+(q.z-start.z)*ahead.dz<=.4&&gap(q,start)<=gather
// How far along the track in metres, by the short way (a longer way of a fork is scaled to it), so two on different ways
// compare too. Just past a gate, before its middle, it still counts up to it.
const legs=course.map((c,i)=>c.ways.map((way,k)=>{const from=!i?start:course[i-1].ways[k]?.at(-1)||course[i-1].ways[0].at(-1);return [from,...way]}))
const bases=legs.reduce((l,ways)=>[...l,l.at(-1)+measure(ways[0])],[0])
export const total=bases.at(-1)
export function progress(r,q){
  if(r.next>=gates)return total
  let best=null
  for(const l of legs[r.next]){
    let s=0
    for(let i=1;i<l.length;i++){
      const [a,b]=[l[i-1],l[i]],n=gap(a,b),f=Math.max(0,Math.min(1,((q.x-a.x)*(b.x-a.x)+(q.z-a.z)*(b.z-a.z))/n/n)),off=Math.hypot(a.x+(b.x-a.x)*f-q.x,a.z+(b.z-a.z)*f-q.z)
      if(!best||off<best.off-.01)best={off,s:s+n*f||-Math.min(reach,off),len:measure(l)}
      s+=n
    }
  }
  return Math.max(0,bases[r.next]+best.s/best.len*(bases[r.next+1]-bases[r.next]))
}

// ---- Breath: sprinting uses it, jogging gives it back, an empty one slows the sprint until it is back at `again`.
export const wind={full:100,sprint:7.5,jog:10,still:14,spent:5,again:45,slow:.5,clean:6}
export function breathe(s,dt,{sprint,moving}){
  const rate=!moving?wind.still:!sprint?wind.jog:s.out?wind.spent:-wind.sprint
  s.wind=Math.max(0,Math.min(wind.full,s.wind+rate*dt))
  if(s.wind<=0)s.out=true
  else if(s.wind>=wind.again)s.out=false
  return s
}
export const freshBreath=()=>({wind:wind.full,out:false,tail:0})
// A clean jump: some breath back and a tailwind for a moment.
export const tail={pace:1.2,time:1600}
export const stumble=1650
export const paceOf=(s,sprint,now)=>(s.out&&sprint?wind.slow:1)*(now<s.tail?tail.pace:1)

// ---- Starts: ten seconds after the first one signs up. Each who joins gets time to line up, but nobody waits longer
// than `most`; whoever comes later, also in the middle of a run, gets a start of their own.
export const waits={first:10e3,join:8e3,most:25e3,shut:3e3}
export const open=(heat,now)=>!!heat&&heat.at-now>=waits.shut&&(heat.at-now>=waits.join||heat.opened+waits.most-now>=waits.join)
export const joined=(heat,now)=>Math.max(heat.at,Math.min(heat.opened+waits.most,now+waits.join))
export const slowest=5*60e3

// ---- What the server believes. top: faster than anyone can run here (a sprint with the tailwind is 9.6 m/s).
export const top=10.5
const shortest=i=>{const to=spotsOf(i),from=i?spotsOf(i-1):[start];return Math.min(...to.flatMap(a=>from.map(b=>gap(a,b))))}
export const soonest=i=>Math.max(0,shortest(i)-2*reach)/top*1000
export const tooFar=(a,b,ms)=>gap(a,b)>6+Math.max(0,ms)/1000*14
export const least=(measure(pathOf(0))-gates*reach)/top*1000

// ---- The trace of a run, small: dm and hundredths of a second, each sample as the step from the one before.
export const trace={every:240,most:500,bytes:9000}
export function pack(list){
  const out=[];let l=[0,0,0,0]
  for(const [t,x,y,z] of list){const q=[Math.round(t/10),Math.round(x*10),Math.round(y*10),Math.round(z*10)];out.push(...q.map((v,i)=>v-l[i]));l=q}
  return out
}
export function unpack(a){
  const out=[],l=[0,0,0,0]
  for(let i=0;i+3<a.length;i+=4){for(let k=0;k<4;k++)l[k]+=a[i+k];out.push([l[0]*10,l[1]/10,l[2]/10,l[3]/10])}
  return out
}
export function validTrace(a){
  if(!Array.isArray(a)||a.length<40||a.length%4||a.length>trace.most*4||!a.every(Number.isInteger)||JSON.stringify(a).length>trace.bytes)return false
  const l=unpack(a)
  return l.every((q,i)=>!i||q[0]>l[i-1][0]&&!tooFar(P(l[i-1][1],l[i-1][3]),P(q[1],q[3]),q[0]-l[i-1][0]))&&gap(P(l.at(-1)[1],l.at(-1)[3]),start)<8
}
// The pace runner for a board without a record: the smooth way at an even pace, over the two hurdles that stand on it.
export const pacer={name:'Tempo-Toivo',speed:6.3}
export function pacerTrace(){
  const l=pathOf(1),total=measure(l),out=[]
  for(let t=0;;t+=200){
    const d=Math.min(total,pacer.speed*t/1000);let left=d,i=1
    while(i<l.length-1&&left>gap(l[i-1],l[i])){left-=gap(l[i-1],l[i]);i++}
    const f=Math.min(1,left/gap(l[i-1],l[i])),x=l[i-1].x+(l[i].x-l[i-1].x)*f,z=l[i-1].z+(l[i].z-l[i-1].z)*f
    const h=Math.min(...hurdles.filter(h=>!h.way&&![2,3,7].includes(h.gate)).map(h=>gap(h,{x,z})))
    out.push([t,x,h<2.4?1.2*(1-(h/2.4)**2):0,z]) // y: over the ground
    if(d>=total)return out
  }
}
// A ghost to run against: where it is at a time, and when it was as far as someone is now.
export function ghostOf(list){
  const r=fresh(),marks=[[0,0]]
  for(let i=1;i<list.length;i++){
    const a=P(list[i-1][1],list[i-1][3]),b=P(list[i][1],list[i][3])
    advance(r,a,b);const v=progress(r,b);if(v>marks.at(-1)[1])marks.push([list[i][0],v])
  }
  const mix=(l,k,v,row)=>{let i=1;while(i<l.length-1&&l[i][k]<v)i++;const a=l[i-1],b=l[i],f=Math.max(0,Math.min(1,(v-a[k])/(b[k]-a[k]||1)));return row.map(c=>a[c]+(b[c]-a[c])*f)}
  return {
    time:list.at(-1)[0],
    at(t){const [x,y,z]=mix(list,0,t,[1,2,3]),[u,,w]=mix(list,0,t+150,[1,2,3]);return {x,y,z,dx:u-x,dz:w-z}},
    when:v=>mix(marks,1,v,[0])[0]
  }
}

export const timeText=ms=>{const t=Math.round(ms/100);return Math.floor(t/600)+':'+String(Math.floor(t/10)%60).padStart(2,'0')+','+t%10}
// A difference as a runner reads it: −1,4 s is ahead.
export const gapText=ms=>(ms<0?'−':'+')+(Math.abs(Math.round(ms/100))/10).toFixed(1).replace('.',',')+' s'
// The order of one start: finished by time, then by gates passed.
export const ranking=l=>l.filter(q=>!q.out).sort((a,b)=>(a.time||Infinity)-(b.time||Infinity)||b.next-a.next||a.id-b.id)
