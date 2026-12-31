// B2184: the tables people play at in their homes, for every game that has one (billiards.mjs, home-poker.mjs): one game for each table, by the home
// (p.home, server/msg/homelock.mjs) and the thing's key (use-rules.js keyOf), from the first who opens it until nobody sits at it. In memory: a restart of
// the server ends the games. Messages, under the game's own name (field):
//   {hello:true,was:[ids]}   the page is in: every table of the home and one's own count; `was`: its connections before, whose seats are its own
//   {k,o:{…}}                k the table, o as in the game's act()
// Answers: {k,t} to everybody in the home when a table changes, each as they may see it, {all,wins} to a hello, {k,no} to who asked for what cannot be.
//
// game, pure functions over a table t with t.seats [{key,id,name,gone}] and t.done (somebody has just won): empty(), act(t,who,o,now,rand) -> {ok,why},
// tick(t,now,rand) and leave(t,key,now,rand) -> has it changed, view(t,key), idle(t), GRACE ms.
import {parse} from '../public/plugins/home/use-rules.js'

export function homeTables(w,{field,use,game,most,full,book,won,refuse,extra,rand=Math.random,fault=()=>{}}){
  const homes=new Map() // tag -> Map k -> t
  const near=tag=>[...w.peers].filter(([,q])=>q.home===tag),keyFor=p=>p.uid||'p'+p.id,seatOf=(t,key)=>t.seats.find(q=>q.key===key)
  const to=(s,o)=>w.send(s,{[field]:o}),shown=(t,p)=>game.view(t,keyFor(p))
  function show(tag,k,t){
    if(t.done){t.done=false;for(const q of won(t)){book.won(q.uid,t);for(const [s,p] of near(tag))if(p.id===q.id)to(s,{wins:book.of(q.uid)})}}
    for(const [s,p] of near(tag))to(s,{k,t:shown(t,p)})
    if(game.idle(t)){const all=homes.get(tag);all?.delete(k);if(!all?.size)homes.delete(tag)}
  }
  return {
    hello(p,s,was){
      const all=homes.get(p.home),mine=keyFor(p),old=Array.isArray(was)&&was.length<7?was:[]
      if(all)for(const [k,t] of all){
        // Back under a new connection: at once where the page names its old one, else when that is no longer here.
        const q=seatOf(t,mine);if(q?.id===p.id)q.gone=0;if(!q||q.id===p.id||!old.includes(q.id)&&near(p.home).some(([,o])=>o.id===q.id))continue
        q.id=p.id;q.gone=0;t.rev++;show(p.home,k,t)
      }
      to(s,{all:all?[...all].map(([k,t])=>[k,shown(t,p)]):[],wins:book.of(p.uid)})
    },
    ask(p,s,m,now){
      const tag=p.home,{k,o}=m;if(!tag||parse(k)?.use!==use)return
      let all=homes.get(tag),t=all?.get(k);const who=keyFor(p),seat=t&&seatOf(t,who)
      if(seat&&seat.id!==p.id)return // another page of the same player
      if(extra?.({p,s,m,t,seat,now,others:()=>near(tag).filter(([,q])=>q!==p),to}))return
      if(!t){if(!o?.open)return;const no=refuse?.(p);if(no)return to(s,{k,no});if(all?.size>=most)return to(s,{k,no:full});t=game.empty()}
      const r=game.act(t,{key:who,id:p.id,name:p.name},o,now,rand)
      if(r.why)return to(s,{k,no:r.why,t:shown(t,p)})
      if(!r.ok)return
      const q=seatOf(t,who);if(q)q.uid=p.uid
      if(!all)homes.set(tag,all=new Map());all.set(k,t);show(tag,k,t)
    },
    // p is out of the home. A lost connection: the seat waits a little, the clock of the turn does not. Its door, or put out by the owner: up from the
    // table at once, and no win for who stays: nobody wins by locking the door.
    left(p,tag,now=Date.now()){
      const here=[...w.peers.values()].includes(p)
      for(const [k,t] of [...homes.get(tag)||[]]){const q=seatOf(t,keyFor(p));if(!q||q.id!==p.id)continue;if(!here){q.gone=now;t.rev++;show(tag,k,t);continue}game.leave(t,q.key,now,rand);t.done=false;show(tag,k,t)}
    },
    // A lost connection's seat waits here.
    holds:(p,tag)=>[...homes.get(tag)?.values()||[]].some(t=>seatOf(t,keyFor(p))?.gone),
    // The owner has changed the furniture: a table that is not there any more has no game.
    changed(tag,keys){const all=homes.get(tag);if(all)for(const [k,t] of [...all])if(!keys.has(k)){Object.assign(t,game.empty(),{rev:t.rev+1});show(tag,k,t)}},
    tick(now){
      for(const [tag,all] of homes)for(const [k,t] of all)try{
        let did=false;for(const q of [...t.seats])if(q.gone&&now-q.gone>game.GRACE)did=game.leave(t,q.key,now,rand)||did
        if(game.tick(t,now,rand)||did)show(tag,k,t)
      }catch(e){fault(e);all.delete(k)}
    },
    games:tag=>homes.get(tag),get size(){return homes.size}
  }
}
// The field of a message, for server/msg.
export const homeField=(field,cost=()=>1)=>({
  [field](m,{s,p,now,c,w}){
    const o=m[field],games=w.homeGames?.[field]
    if(!o||typeof o!=='object'||!games||!p.home)return
    c.credits-=cost(o)
    if(o.hello===true)return games.hello(p,s,o.was)
    games.ask(p,s,o,now)
  }
})
