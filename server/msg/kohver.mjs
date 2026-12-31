// B2117: {kohver:{look: true | start: 'week'|'practice' | in: 'week'|'practice', act: a move of kohver-rules.js}}. The answer is always
// {kohver:{me: everything the page may know, did…, error}}, to the one who asked. Only names and results of the week go to others.
import {tidyName} from '../../public/scores-rules.js'
export const kohver={
  kohver(m,{s,p,now,c,w}){
    const o=m.kohver,k=w.kohver;if(!o||typeof o!=='object'||!k||!p.uid)return
    c.kohver=Math.min(15,(c.kohver??15)+(now-(c.kohverAt||now))/120);c.kohverAt=now;if(c.kohver<1)return;c.kohver--
    const name=tidyName(p.name),say=(r={})=>w.send(s,{kohver:{...r,me:k.view(p.uid,now)}})
    if(o.look===true)return say()
    if(o.start==='week'||o.start==='practice')return say(k.start(p.uid,name,o.start==='practice',now))
    if((o.in!=='week'&&o.in!=='practice')||!o.act||typeof o.act!=='object')return
    const r=k.act(p.uid,name,o.in==='practice',o.act,now)
    if(r.score>0&&w.scores){const b=w.scores.put('kohver',p.uid,p.name,r.score,now);if(b?.first){r.table=true;w.all({scores:{firsts:w.scores.firsts()}})}}
    say(r)
  }
}
