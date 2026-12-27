// B1982: a tumble played while it is worked out: 7 to 40 ms at once in the picture of the hit were a stutter. In every picture
// each one under way gets some steps (topple-rules.js settling()), some ten times as many as its seconds need, and what it moves
// goes by the part of its way that is known. Pure: the page's part is topple.js.
import {settling,sample,pose} from './topple-rules.js'

// A later one may meet what an earlier one has sent off: it asks where that is, and keeps this far (s) behind it.
const LAG=.02
// The shared way has few poses and is up to half a metre off the tumble between them: from the time t the body goes from
// where it is to the shared way's next pose, no nearer than this (s), and by that way to its end.
const JOIN=.12,at=pose()
export function joined(trace,rows,t){
  if(t<=0)return rows
  if(t>=rows.at(-1)[0])return rows
  sample({rows:trace,end:Infinity},t,at)
  const rest=rows.filter((r,i)=>r[0]>t+JOIN||i===rows.length-1)
  return [...trace.filter(r=>r[0]<t),[t,...at.p,...at.q,at.air,0],...rest]
}
// begin(b,at): the body b started to move; b.live is its way from the time `at`, still growing. end(moved): all is over, each
// has its `code`, and its live way ends as every other page plays it.
export function tumbles({most=1.5,clock=()=>performance.now()}={}){
  const jobs=[]
  const sent=job=>{
    let any=false
    for(const b of job.bodies)if(b.woke&&!b.begun){b.begun=any=true;b.live={rows:b.trace,end:Infinity};job.begin?.(b,job.at)}
    return any
  }
  const behind=()=>{let best=jobs[0],least=Infinity;for(let i=0;i<jobs.length;i++){const k=jobs[i].at+jobs[i].t+i*LAG;if(k<least){least=k;best=jobs[i]}}return best}
  return {
    jobs,
    start(bodies,env,at,{begin,end}={}){
      const job={bodies,steps:settling(bodies,env),at,t:0,n:0,ms:0,begin,end}
      if(job.steps.next().done)return end?.([],job)
      jobs.push(job);sent(job)
    },
    // One picture's share, at the time t of the clock of `at`. It ends early where something new begins or all is over: those have work of their own.
    run(t){
      const from=clock();let now=from
      while(jobs.length){
        const job=behind(),{done,value}=job.steps.next(),was=now
        now=clock();job.ms+=now-was
        if(done){
          jobs.splice(jobs.indexOf(job),1)
          for(const b of value.moved)if(b.live){b.live.rows=joined(b.trace,b.way.rows,t-job.at);b.live.end=b.way.end}
          job.end?.(value.moved,job);break
        }
        job.t=value;job.n++
        if(sent(job)||now-from>=most)break
      }
      return now-from
    }
  }
}
