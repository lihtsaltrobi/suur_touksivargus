// B1627: the victim's answer to a punch or blast the server holds (server/health.mjs, HEALTH_SERVER=on), and a test
// server's look at the health counters and one player's server health (tests/health.test.mjs).
export const healthField={
  ward(m,{p,now,c,w}){
    if(!w.health||!m.ward||typeof m.ward!=='object')return
    c.credits-=1
    w.health.guard(()=>w.health.answer(p,m.ward,now))
  },
  health(m,{s,w}){
    const t=m.health?.test
    if(!w.testClock||!t)return
    if(t==='counts')w.send(s,{health:{counts:w.health?.counts||null}})
    else if(Number.isSafeInteger(t.id)){
      const q=[...w.peers.values()].find(q=>q.id===t.id)
      w.send(s,{health:{of:t.id,...q&&w.health?w.health.hp(q):{}}})
    }
  },
}
