// B1628: a page's crime report or arrest ({crime:{k,how}}, {crime:{arrest:true}}) for the wanted level the server keeps
// (server/wanted.mjs), and a test server's look at the counters and one player's level (tests/wanted.test.mjs), answered
// as wantedTest so a page never takes it for its level.
export const wantedField={
  crime(m,{s,p,now,w}){
    const o=m.crime
    if(!o||typeof o!=='object')return
    if(o.test){
      if(!w.testClock)return
      if(o.test==='counts')w.send(s,{wantedTest:{counts:w.wanted?.counts||null}})
      else if(Number.isSafeInteger(o.test.id)){
        const q=[...w.peers.values()].find(q=>q.id===o.test.id)
        w.send(s,{wantedTest:{of:o.test.id,...q&&w.wanted?w.wanted.level(q,now):{}}})
      }
      return
    }
    if(w.wanted)w.wanted.guard(()=>w.wanted.crime(p,o,now))
  },
}
