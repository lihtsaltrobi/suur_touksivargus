// B2118: the reputation (server/fame.mjs). {maine:{view:true}} answers the sender with theirs, {maine:{did:'careful'}} says one
// of the few small deeds only a page sees (fame-rules.js said); numbers a page sends count for nothing. Whenever an
// identity's reputation changes every page of it hears {maine:{s,log,why}} (fameTick).
export const maine={
  maine(m,{s,p,now,c,w}){
    const o=m.maine
    if(!o||typeof o!=='object'||!p?.uid||!w.fame||now<(c.nextMaine||0))return
    c.nextMaine=now+300
    if(typeof o.did==='string'){if(p.room==='city'&&!p.dead)w.fame.say(p.uid,o.did,now);return}
    // A DEBUG or test server only: deeds for pictures and checks.
    if(w.testState&&o.test&&typeof o.test==='object'){for(const [k,n] of Object.entries(o.test).slice(0,40))for(let i=0;i<Math.min(200,n);i++)w.fame.act(p.uid,k,now)}
    w.send(s,{maine:w.fame.view(p.uid,now)})
  }
}
export function fameHello(w,s,p,now){if(w.fame&&p.uid)w.send(s,{maine:w.fame.view(p.uid,now)})}
export function fameTick(w,now){
  const changed=w.fame.tick(now)
  if(changed.size)for(const [s,p] of w.peers)if(p.uid&&changed.has(p.uid))w.send(s,{maine:w.fame.view(p.uid,now)})
}
