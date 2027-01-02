// B2439: the comparisons that are no minigame (the rich, the streets known, the investors, the week's mental arithmetic), in the shape of a minigame's
// board ({top:[{name,value,you?}], mine:{value,rank}|null, n}), so that the phone's Edetabelid shows them all in one place. Each keeps its own rules
// and its own app; here they are only read. And who a player knows: the crew, the party and whoever is in the game now.
import {board,tidyName} from '../public/scores-rules.js'

const row=(name,value,you)=>({name:tidyName(name),value,...you&&{you:true}})
const made={
  rich({rich},who){
    const v=rich?.view(who,0);if(!v?.at)return null
    const m=v.mine
    return {n:v.count,top:v.rows.filter(r=>r.n>0).slice(0,board.size).map(r=>row(r.name,r.sum,r.me)),mine:m&&m.n>0?{value:m.sum,rank:m.n}:null}
  },
  streets({explorer},who,now){
    const v=explorer?.board(who,-1,false,now);if(!v)return null
    return {top:v.top.map(r=>row(r.name,r.n,r.you)),mine:v.mine?{value:v.mine.n,rank:v.mine.rank}:null}
  },
  invest({bourse},who){
    const v=bourse?.more?.board?.(who);if(!v)return null
    return {n:v.of,top:v.top.slice(0,board.size).map(r=>row(r.name,r.part*100,r.me)),mine:v.on?{value:v.part*100,rank:v.place}:null}
  },
  math({contest},who,now){
    const v=contest?.table?.(who,now);if(!v)return null
    return {n:v.n,top:v.top.slice(0,board.size).map(r=>row(r.name,r.score,r.you)),mine:v.mine}
  }
}
export const others=Object.keys(made)
// One of them as `who` sees it, {} where it cannot be had: a store that fails does not take the others with it.
export function other(w,k,who,now){
  if(!Object.hasOwn(made,k))return {}
  let b=null;try{b=made[k](w,who,now)}catch(e){console.error('board '+k+':',e.message)}
  return b?{game:k,...b}:{}
}
// All at a glance, as scores.mjs all().
export function glance(w,who,now){
  const o={}
  for(const k of others){const b=other(w,k,who,now);if(b.top?.length)o[k]={n:b.n??b.top.length,first:b.top[0],...b.mine&&{mine:b.mine}}}
  return o
}
export function known(w,p){
  const s=new Set([p.uid]),crew=w.crews?.mine?.(p.uid)?.crew
  if(crew!=null)for(const m of w.crews.members(crew))s.add(m.who)
  for(const u of w.parties?.of(p.uid)?.members?.keys()||[])s.add(u)
  for(const q of w.peers?.values()||[])if(q.uid&&!q.stale)s.add(q.uid)
  return [...s].slice(0,400)
}
