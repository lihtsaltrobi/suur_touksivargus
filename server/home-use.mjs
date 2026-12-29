// B2077: what the people in one home do with its things (public/plugins/home/use-rules.js), kept here for everybody in it: one
// state for each home's tag (p.home, server/msg/homelock.mjs), from the first who does something until the last is gone. Nothing
// of it is saved and none of it touches money, health or what anybody owns.
//   {homeuse:{hello:true}}            the page is in: it gets the state, and the owner's cups for a trophy shelf
//   {homeuse:{take:{k,n}}} {free:true} {set:{k,v}} {poke:k} {dart:{x,y}}
// Answers to everybody in the home: {homeuse:{s: the state}} and {homeuse:{poke}}; to the one who asked alone {homeuse:{no: why}}.
import {act,empty,gone,prune,keysOf,idle,mostCups} from '../public/plugins/home/use-rules.js'
import {games} from '../public/scores-rules.js'

const pokeEvery=800 // ms
export function homeUse(w){
  const homes=new Map(),poked=new WeakMap() // tag -> state; who -> when
  const near=tag=>[...w.peers].filter(([,q])=>q.home===tag)
  const tell=(tag,o)=>{for(const [s] of near(tag))w.send(s,{homeuse:o})}
  const show=tag=>tell(tag,{s:homes.get(tag)||empty()})
  function cups(uid){
    if(!uid||!w.scores)return []
    const out=[]
    for(const g of Object.keys(games)){const m=w.scores.view(g,uid).mine;if(m)out.push({g,v:m.value,r:m.rank})}
    return out.sort((a,b)=>a.r-b.r).slice(0,mostCups)
  }
  return {
    // owner: the identity whose home it is, undefined in one that is for sale.
    hello(p,s,owner){
      if(p.home)w.send(s,{homeuse:{s:homes.get(p.home)||empty(),cups:cups(owner)}})
    },
    ask(p,s,o,now){
      const tag=p.home;if(!tag)return
      const state=homes.get(tag)||empty(),r=act(state,p,o,now)
      if(r.poke){ // one at a time from each: it is a line on everybody's screen
        if(now-(poked.get(p)??-9e9)<pokeEvery)return
        poked.set(p,now);return tell(tag,{poke:r.poke})
      }
      if(r.why)return w.send(s,{homeuse:{no:r.why,s:state}})
      if(!r.ok)return
      if(idle(state))homes.delete(tag);else homes.set(tag,state)
      show(tag)
    },
    // p is out of the home tag (its door, another room, a lost connection): p.home is already gone.
    left(p,tag){
      const state=homes.get(tag);if(!state)return
      if(!near(tag).some(([,q])=>q!==p)){homes.delete(tag);return}
      if(gone(state,p.id))show(tag)
    },
    // The owner has changed the furniture.
    changed(tag,layout){const state=homes.get(tag);if(state&&prune(state,keysOf(layout)))show(tag)},
    state:tag=>homes.get(tag),get size(){return homes.size}
  }
}
