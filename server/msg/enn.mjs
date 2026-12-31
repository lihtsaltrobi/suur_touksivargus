// B1590: {taara:{give:n}} hands Pudeli-Enn n empties (server/rep.mjs, public/enn-rules.js). The server decides from its
// own copy of the player (in the city, next to Enn's place on the shared clock), the identity's cooldown and the
// day's count; whatever else the packet says (a rep, a place) counts for nothing. The answer goes to the sender, the
// new rep to the same identity's other tabs. The rep itself comes with the identity (social.mjs who).
export const taara={
  taara(m,{s,p,now,c,w}){
    const o=m.taara,{reps}=w
    if(!o||typeof o!=='object'||o.give===undefined||!reps||!p.uid)return
    if(now<(c.nextTaara||0))return
    c.nextTaara=now+1000
    const r=reps.give(p,o.give,now)
    if(r.error)return w.send(s,{taara:{...r.state,error:r.error}})
    w.fame?.act(p.uid,'taara',now) // B2118
    w.send(s,{taara:{...r.state,d:r.d,n:o.give}})
    for(const [t,q] of w.peers)if(t!==s&&q.uid===p.uid)w.send(t,{taara:r.state})
  }
}
