// B1940: {gym:{look:true} | {begin:machine} | {done:id,ev:[step,key,…]} | {more:id} | {rack:id} | {leave:true}}: a series
// in the gym (server/gym.mjs). The answers: {gym:{boards|set|judged|racked|cheer|busy}}. A page from before B1940 never
// asks and trains as it did, without a place on the boards.
export const gymField={
  gym(m,{p,now,c,w}){
    const o=m.gym,{gym}=w
    if(!o||typeof o!=='object'||!gym)return
    if(o.leave===true)return gym.leave(p,now)
    if(p.room!=='gym')return
    // What belongs to a set is taken once, by its number, so it needs no pause: E may follow right on the last lift.
    if(Number.isInteger(o.done)){c.credits-=3;return gym.done(p,o.done,o.ev,now)}
    if(Number.isInteger(o.more))return gym.more(p,o.more,now)
    if(Number.isInteger(o.rack))return gym.rack(p,o.rack,now)
    if(now<(c.nextGym||0))return
    c.nextGym=now+80
    if(o.look===true)return gym.look(p)
    if(Number.isInteger(o.begin))gym.begin(p,o.begin,now)
  }
}
