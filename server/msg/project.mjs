// B2090: the shared big projects (server/project.mjs). Everybody hears {project:{sites, now}} when they join and when something has changed: what
// stands on the two plots, without a word of who put in how much. {project:{view:true}} answers with {project:{sites, mine, now}}: one's own part, its
// money and who is in it. {project:{op, key, …}}: put {kind,n,run,name?,card?} · vote {kind,vote,i} · visit {kind} · ribbon {kind} · take {n};
// key: the page's own mark of the act. The answer goes to the sender with did or error, the new state also to the identity's other tabs and the
// purse to every tab.
import {tell} from './money.mjs'

const show=(w,p,now,more)=>({project:{sites:w.projects.sites(now),mine:w.projects.mine(p.uid,now),now,...more}})
// What is new goes to everybody once, whoever or whatever brought it about.
export function projectTick(w,now){
  const f=w.projects,rev=f.tick(now);if(rev===w.projectRev)return
  w.projectRev=rev;w.all({project:{sites:f.sites(now),now}})
}
export const projectView=(w,now)=>w.projects?[{project:{sites:w.projects.sites(now),now}}]:[]
export const projectField={
  project(m,{s,p,now,c,w}){
    const o=m.project
    if(!o||typeof o!=='object'||!w.projects||!p.uid)return
    const slot=o.view===true?'nextProjectLook':'nextProject'
    if(now<(c[slot]||0))return o.op&&w.send(s,{project:{error:'Oota hetk'}})
    c[slot]=now+100
    if(o.view===true)return w.send(s,show(w,p,now))
    if(o.hurry&&w.testState&&Number.isFinite(o.hurry)){w.projects.hurry(Math.min(4e9,Math.max(0,o.hurry)));projectTick(w,now);return w.send(s,show(w,p,now))}
    if(typeof o.op!=='string')return
    const r=w.projects.act(p.uid,p,o.op,o,o.key,now)
    if(r.money)tell(w,p.uid,r.money)
    projectTick(w,now)
    w.send(s,show(w,p,now,{did:r.did,error:r.error,kind:r.kind,n:r.n}))
    if(r.did)for(const [t,q] of w.peers)if(t!==s&&q.uid===p.uid)w.send(t,show(w,q,now))
  }
}
