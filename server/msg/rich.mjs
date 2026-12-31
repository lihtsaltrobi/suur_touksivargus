// B2227: the list of the rich (server/rich.mjs). {rikkad:{page:n}} | {rikkad:{write:'a story'}} ('' brings the paper's own back). The sender
// hears {rikkad:{…a page}}.
export const richField={
  rikkad(m,{s,p,now,c,w}){
    const o=m.rikkad
    if(!o||typeof o!=='object'||!w.rich||!p.uid||p.stale)return
    // A test server: the round now, and with true a new issue.
    if(w.testState&&(o.test===true||o.test==='round')){if(o.test===true)w.rich.turn();w.rich.all(now)}
    if(typeof o.write==='string'){
      if(now<(c.nextStory||0))return w.send(s,{rikkad:{error:'Toimetaja alles loeb. Proovi mõne sekundi pärast.'}})
      c.nextStory=now+3000;w.rich.write(p.uid,o.write,now)
    }else if(now<(c.nextRich||0))return
    c.nextRich=now+150
    const on=new Set([...w.peers.values()].filter(q=>q.uid&&!q.stale).map(q=>q.uid))
    w.send(s,{rikkad:{...w.rich.view(p.uid,Number.isSafeInteger(o.page)?o.page:0,who=>on.has(who)),...typeof o.write==='string'&&{written:true}}})
  }
}
