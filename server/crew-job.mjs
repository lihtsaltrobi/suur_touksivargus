// B1740, B913: the crews' jobs (what each is: public/crew-jobs.js and the rules it lists): one run a crew at a time, in
// memory, so a restart lets it go and nothing is left behind. This engine owns the clock, who took part, the rest between
// two jobs and what the others near by see; what a job is made of and what a member may do is its definition's.
// tick() returns what to tell the crew.
import {jobs,common,viewOf,seenOf,validJob,words} from '../public/crew-jobs.js'
import {hideoutBy,roomOf} from '../public/crew-rules.js'

export function crewJobs(random=Math.random){
  const runs=new Map(),rest=new Map(),last=new Map() // crew id -> its run; when the next may start; 'crew kind' -> the last place
  const seers=new Map() // player id -> Map(run id -> the revision they have)
  let serial=0
  const took=s=>q=>{if(q.uid&&!s.who.includes(q.uid)&&s.who.length<common.most)s.who.push(q.uid)}
  const over=(s,result,now)=>{s.result=result;s.over=now;s.rev++}
  return {
    runs,
    view:id=>viewOf(runs.get(id))||null,
    wait:(id,now)=>Math.max(0,(rest.get(id)||0)-now),
    // near: how many of the crew stand at the hideout.
    start(id,place,near,now,kind='kast'){
      const home=hideoutBy(place),s=runs.get(id)
      if(!home)return 'home'
      if(!validJob(kind))return 'none'
      if(s&&!s.result)return 'on'
      if(this.wait(id,now))return 'wait'
      const job=jobs[kind],key=id+' '+kind,spot=job.pick(home,random(),last.get(key)),players=Math.max(1,Math.min(common.most,near))
      const r={id:++serial,kind,spot,start:now,end:now+job.len,players,who:[],result:'',over:0,rev:1,home:place,...job.begin({players,spot,now,home})}
      last.set(key,spot);rest.set(id,now+common.wait);runs.set(id,r)
      return r
    },
    // A member asks for something of the job: {do, i} or {hit: {i,k}}. 'ok' or why not.
    act(id,q,o,now){
      const s=runs.get(id)
      if(!s||s.result)return 'none'
      const why=jobs[s.kind].act(s,q,o,now)
      if(why==='ok'){s.rev++;took(s)(q)}
      return why
    },
    // q is gone from the crew or the game: true when something they held lies on the ground now.
    left(id,q){const s=runs.get(id);if(!s||s.result||!jobs[s.kind].left(s,q))return false;s.rev++;return true},
    // players: the crew's, by crew id. Out: [{id, view, shot, dropped, won: {who, d, share}}].
    tick(now,players){
      const out=[]
      for(const [id,s] of runs){
        if(s.result){if(now-s.over>common.show)runs.delete(id);continue}
        const job=jobs[s.kind],mine=players.get(id)||[]
        const end=share=>{
          if(!(share>0)||!s.who.length){over(s,'late',now);out.push({id,view:viewOf(s)});return}
          over(s,share>=1?'won':'part',now);out.push({id,run:s,won:{who:[...s.who],d:job.district(s),share}})
        }
        if(mine.length)delete s.alone
        else if(now-(s.alone??=now)>60e3){over(s,'gone',now);out.push({id,view:viewOf(s)});continue}
        let told=false
        for(const o of job.tick(s,mine,now,{home:hideoutBy(s.home),room:roomOf(s.home),took:took(s)})){
          if(o.shot){out.push({id,shot:o.shot});continue}
          s.rev++
          if(o.share!==undefined){end(o.share);break}
          if(o.dropped)out.push({id,view:viewOf(s),dropped:o.dropped});else if(!told)out.push({id,view:viewOf(s)})
          told=true
        }
        if(!s.result&&now>=s.end)end(job.late(s))
      }
      return out
    },
    // What the others near a run are told now: [{to: player id, seen: what they see, or {id, gone}}]. Nobody far from it
    // hears anything, and who is near only when it changed.
    watch(all){
      const out=[]
      if(!runs.size&&!seers.size)return out
      const live=new Set()
      for(const q of all){
        const had=seers.get(q.id);live.add(q.id)
        for(const [id,s] of runs){
          const rev=had?.get(s.id),far=q.room!=='city'||q.crew===id?Infinity:Math.min(...jobs[s.kind].places(s).map(o=>Math.hypot(o.x-q.x,o.z-q.z)))
          if(far>(rev?common.lost:common.seen)||s.result&&!rev||rev===s.rev)continue
          if(!seers.has(q.id))seers.set(q.id,new Map())
          seers.get(q.id).set(s.id,s.rev);out.push({to:q.id,seen:seenOf(s,id)})
        }
        for(const k of seers.get(q.id)?.keys()||[]){
          let on=false
          for(const [id,s] of runs)if(s.id===k&&q.crew!==id&&q.room==='city'&&jobs[s.kind].places(s).some(o=>Math.hypot(o.x-q.x,o.z-q.z)<=common.lost))on=true
          if(!on){seers.get(q.id).delete(k);out.push({to:q.id,seen:{id:k,gone:true}})}
        }
        if(seers.get(q.id)&&!seers.get(q.id).size)seers.delete(q.id)
      }
      for(const id of seers.keys())if(!live.has(id))seers.delete(id)
      return out
    },
    // Who sees the run besides its crew (their shots are drawn too).
    seersOf:id=>{const s=runs.get(id);return s?[...seers].filter(([,m])=>m.has(s.id)).map(([q])=>q):[]},
    end(id){runs.delete(id)},
    rested:id=>rest.delete(id),
    word:why=>words[why]||'',
    prune(now){for(const [id,t] of rest)if(t<now)rest.delete(id)}
  }
}
