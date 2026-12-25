// B1622: a browser's progress per identity (server/progress.mjs, public/progress.js). After its identity (who, which
// also sends {progress:{v,migrated}}) a tab sends
//   {progress:{seq,set:{key:value}}}                          a change; answered {progress:{ack:seq,refused?}}
//   {progress:{migrate:{key:value},first?,last?}}             the one-time move of what its browser kept, in parts
// The identity's other tabs get a change as {progress:{set}}, and the whole progress after a move.
import {log} from '../log.mjs'
import {tookassaLate} from './tookassa.mjs'

export const progressField={
  progress(m,{s,p,now,c,w}){
    const o=m.progress,{progress:store}=w
    if(!o||typeof o!=='object'||!store)return
    c.credits-=1
    if(!p.uid||p.stale===2)return // who comes first; B2008: a page with an old state
    if(o.migrate&&typeof o.migrate==='object'){
      c.credits-=1
      if(o.first===true)c.move={conflict:0,refused:[]}
      if(!c.move)return // a part without its first: a reconnect cut the move, the next connection starts it again
      const r=store.move(p.uid,o.migrate,now,o.last===true)
      c.move.conflict+=r.conflict;c.move.refused.push(...r.refused)
      if(o.last!==true)return
      const {conflict,refused}=c.move;c.move=null
      // Moved already (another tab, or a page from before that wrote here): the server's copy stays.
      if(conflict)log('info','progress-conflict',{keys:conflict})
      const view=store.view(p.uid,now)
      tookassaLate(w,p.uid,now) // B1698: whoever was fired before
      w.send(s,{progress:{...view,...refused.length&&{refused:refused.slice(0,40)}}})
      if(!conflict)for(const [t,q] of w.peers)if(t!==s&&q.uid===p.uid)w.send(t,{progress:view})
      return
    }
    if(o.set&&typeof o.set==='object'){
      c.credits-=1
      const r=store.set(p.uid,o.set,now)
      w.send(s,{progress:{...Number.isSafeInteger(o.seq)&&{ack:o.seq},...r.refused.length&&{refused:r.refused.slice(0,40)}}})
      if(Object.keys(r.stored).length)for(const [t,q] of w.peers)if(t!==s&&q.uid===p.uid)w.send(t,{progress:{set:r.stored}})
    }
  }
}
