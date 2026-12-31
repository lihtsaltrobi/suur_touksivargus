// B1982: a tumble played while it is worked out: 7 to 40 ms at once in the picture of the hit were a stutter. In every picture
// each one under way gets some steps (topple-rules.js settling()), some ten times as many as its seconds need, and what it moves
// goes by the part of its way that is known. Pure: the page's part is topple.js.
import {settling,sample,pose,note,limits} from './topple-rules.js'

// A later one may meet what an earlier one has sent off: it asks where that is, and keeps this far (s) behind it.
const LAG=.02
// The shared way has few poses and is up to half a metre off the tumble between them: from the time t the body goes from
// where it is to the shared way's next pose, no nearer than this (s), and by that way to its end.
const JOIN=.22,at=pose()
export function joined(trace,rows,t){
  if(t<=0)return rows
  if(t>=rows.at(-1)[0])return rows
  sample({rows:trace,end:Infinity},t,at)
  const rest=rows.filter((r,i)=>r[0]>t+JOIN||i===rows.length-1)
  return [...trace.filter(r=>r[0]<t),[t,...at.p,...at.q,at.air,0],...rest]
}
// B2327: the page that sees a blow tells the others of it at once, and they reckon by themselves till its word of the whole way comes (told):
// from there on they go over to that one.
export const adopt=(way,told,t)=>({rows:joined(way.rows,told.rows,t),end:told.end})
// begin(b,at): the body b started to move; b.live is its way from the time `at`, still growing. end(moved): all is over, each
// has its `code`, and its live way ends as every other page plays it.
// B2327: with the compiled physics blows that follow each other (a car through a row of cones) go on in one world, where all of them meet:
// a new one joins a tumble that began at most JOINS ago. So that it can, a tumble keeps step with the game until QUIET after the last blow,
// and only then runs ahead to its end, which the others are waiting for.
export const JOINS=.6,QUIET=.25
export const same=(a,b)=>keyOf(a)===keyOf(b)
const keyOf=b=>b.own||b.ref?.ride?.id||b.ref||b
export function tumbles({most=1.5,urgent=4,clock=()=>performance.now()}={}){
  const jobs=[]
  const sent=job=>{
    let any=false
    for(const b of job.bodies)if(b.woke&&!b.begun){b.begun=any=true;b.live={rows:b.trace,end:Infinity};(job.calls.find(c=>c.moving?.includes(b))||job.calls[0]).begin?.(b,job.at+(b.t0||0))}
    return any
  }
  const waits=(job,t)=>!!job.env.phys&&!job.env.over&&t-job.last<QUIET&&job.t>=t-job.at+.02 // a step ahead of the picture
  const behind=t=>{let best=null,least=Infinity;for(let i=0;i<jobs.length;i++){if(waits(jobs[i],t))continue;const k=jobs[i].at+jobs[i].t+i*LAG;if(k<least){least=k;best=jobs[i]}}return best}
  return {
    jobs,
    // not: what stood there before it was struck and is none of these bodies.
    start(bodies,env,at,{begin,end,not=null}={}){
      const call={begin,end,moving:bodies.filter(b=>b.moving)},on=env.phys&&jobs.find(j=>j.env.phys&&!j.env.over&&at-j.at<JOINS&&j.t<=at-j.at+.05&&j.bodies.some(b=>Math.hypot(b.p[0]-bodies[0].p[0],b.p[2]-bodies[0].p[2])<limits.reach))
      if(on){
        // Struck again, it goes on from here; its first way is told no more.
        on.bodies.splice(0,on.bodies.length,...on.bodies.filter(o=>{if(o.ref!==not&&!call.moving.some(b=>same(b,o)))return true;if(o.begun)on.gone.push(o);return false}))
        for(const b of bodies)if(b.moving||!on.bodies.some(o=>same(o,b))&&b.ref!==not){b.t0=on.t;note(b,0);on.bodies.push(b)}
        const has=new Set(on.env.walls||=[]);for(const b of env.walls||[])if(!has.has(b))on.env.walls.push(b)
        on.calls.push(call);on.last=at;sent(on);return
      }
      const job={bodies,env,steps:settling(bodies,env),at,last:at,t:0,n:0,ms:0,calls:[call],gone:[]}
      if(job.steps.next().done)return end?.([],job)
      jobs.push(job);sent(job)
    },
    // One picture's share, at the time t of the clock of `at`. It ends early where something new begins or all is over: those have work of their own.
    // share: what it may take (ms) when the picture has that much to spare; the others wait for the end of it.
    run(t,share=most){
      const from=clock();let now=from
      while(jobs.length){
        const job=behind(t);if(!job)break
        const {done,value}=job.steps.next(),was=now
        now=clock();job.ms+=now-was
        if(done){
          jobs.splice(jobs.indexOf(job),1)
          for(const b of value.moved)if(b.live){b.live.rows=joined(b.trace,b.way.rows,t-job.at-(b.t0||0));b.live.end=b.way.end}
          // Each blow tells of what it struck; the first one of whatever else was knocked over by them.
          const all=[...job.gone,...value.moved],struck=new Set(job.calls.flatMap(c=>c.moving))
          job.calls.forEach((c,i)=>c.end?.(all.filter(b=>c.moving.includes(b)||!i&&!struck.has(b)),job));break
        }
        job.t=value;job.n++
        // One that has fallen behind the game may take longer: it would stand still in the air.
        if(sent(job)||now-from>=(job.t<t-job.at+.03?urgent:job.env.phys&&t-job.last>=QUIET?share:most))break
      }
      return now-from
    }
  }
}
