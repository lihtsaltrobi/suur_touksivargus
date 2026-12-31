// B1628: a page's crime report or arrest ({crime:{k,how}}, {crime:{arrest:true}}: B1629 keeps the latter for shadow,
// off and pages from before) for the wanted level the server keeps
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
    // B1629: with ARREST_SERVER=on a capable page's arrest is the server's own ({arrest}, server/arrest.mjs); its
    // {crime:{arrest:true}} ends nothing.
    if(o.saw!==undefined){if(w.wanted)w.wanted.guard(()=>w.wanted.saw(p,o.saw,o.by,now));return} // B2122: what was seen of them
    if(o.arrest===true&&w.arrests&&!w.arrests.mayClear(p))return
    if(o.arrest===true&&p.uid&&w.turg?.caught(p.uid))w.send(s,{turg:{did:'vastus',end:'vahele'}}) // B2324: smuggled goods go with the arrest
    if(w.wanted)w.wanted.guard(()=>w.wanted.crime(p,o,now))
  },
}
