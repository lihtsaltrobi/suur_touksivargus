// B2206: {cow:{near:{id,x,z,a,h}}} (a sleeping cow the sender is close to; said again every two seconds), {cow:{push:{…the same}}} and, on a test
// or DEBUG server, {cow:{wish:{night,luck,depth}}}. server/cows.mjs judges. Answers: {cow:{act}} and {cow:{view:[act]}} to all in the city and at
// joining, {cow:{go}} to who is near a chasing cow, {cow:{error}} to the sender alone. What one did goes into the animals' book
// (server/nature.mjs keeps it beside the sightings, public/cow-tip.js shows it there).
export const notes={over:'lehm:ümber',both:'lehm:kahekesi',nudge:'lehm:müks'}
export function cowSay(w,list,now){
  for(const o of list){
    if(o.all)w.inRoom('city',{cow:{act:o.all}},false)
    else if(o.near)w.some([...w.peers].filter(([,q])=>q.room==='city'&&Math.hypot(q.x-o.near.x,q.z-o.near.z)<250).map(([s])=>s),{cow:{go:o.act}})
    else if(o.seen)for(const p of o.seen){if(p.uid)w.sightings?.see(p.uid,'beast',notes[o.kind],now)}
    else if(o.to){const s=[...w.peers].find(([,q])=>q===o.to)?.[0];if(s)w.send(s,{cow:{error:o.error}})}
  }
}
export const cowTick=(w,now)=>{if(w.cows?.busy)cowSay(w,w.cows.tick(now),now)}
export const cows={
  cow(m,{s,p,now,c,w}){
    const o=m.cow
    if(!o||typeof o!=='object'||!w.cows)return
    if(o.view===true){if(now<(c.nextCowView||0))return;c.nextCowView=now+1000;return w.send(s,{cow:{view:w.cows.view(now)}})}
    if(o.wish&&typeof o.wish==='object')return w.cows.wish(o.wish)
    if(w.leaps?.calm(c.leap,now))return
    if(o.near){if(now<(c.nextCowNear||0))return;c.nextCowNear=now+400;return w.cows.near(p,o.near,now)}
    if(o.push){if(now<(c.nextCow||0))return;c.nextCow=now+500;cowSay(w,w.cows.push(p,o.push,now),now)}
  }
}
