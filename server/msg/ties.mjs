// B2121: {suhted:{view:true}} asks how one stands with the groups of public/ties-rules.js, {suhted:{kaklus:'polva'|'voru'|'peace'}} says whose side
// one took in the brawl on the road. Every page of an identity hears {suhted:{group:{n, why, d, at}}} when something changes.
export const ties={
  suhted(m,{s,p,now,c,w}){
    const o=m.suhted;if(!o||typeof o!=='object'||!p?.uid||!w.ties||now<(c.nextTies||0))return
    c.nextTies=now+300
    if(typeof o.kaklus==='string'){if(p.room==='city'&&!p.dead)w.ties.brawl(p.uid,o.kaklus,now);return}
    if(w.testState&&Array.isArray(o.test))for(const [k,a,n] of o.test.slice(0,20))for(let i=0;i<Math.min(50,n||1);i++)w.ties.act(p.uid,k,a,now)
    w.send(s,{suhted:w.ties.view(p.uid,now)})
  }
}
export const tiesHello=(w,s,p,now)=>{if(w.ties&&p.uid)w.send(s,{suhted:w.ties.view(p.uid,now)})}
export function tiesTick(w,now){const l=w.ties.tick();if(l.length)for(const [s,p] of w.peers)if(l.includes(p.uid))w.send(s,{suhted:w.ties.view(p.uid,now)})}
