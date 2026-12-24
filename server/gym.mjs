// B1940: the judge of the gym (public/plugins/gym/train.js). The server gives every set its chance (a seed) and plays the
// keys the page sends again by the same rules: a clean set may be followed by a heavier one or racked, and only a racked
// one goes on the shared board. A page never names a weight, an accuracy or a record.
import * as T from '../public/plugins/gym/train.js'

export const READY=1500 // ms from the server's word to the first step of a set, as the page counts it down
const early=700,choose=20000,late=60000

// tell(p,obj) to one player; put(p,game,value,now) puts a value on the shared board and returns its view; view(p,game) that
// board for a player; others(p) the players in the gym but p; seed() a new chance.
export function gymKeeper({tell,put=()=>({}),view=()=>({}),others=()=>[],seed=()=>Math.floor(Math.random()*0x7fffffff)}){
  const mine=new Map()
  let serial=0
  const boards=p=>({boards:T.machines.map(m=>{const v=view(p,m.game),top=v.top?.[0];return {top:top?{name:top.name,value:top.value}:null,mine:v.mine?.value??null}})})
  function next(p,r,now){
    Object.assign(r,{id:++serial,seed:seed(),state:'set',at:now})
    tell(p,{set:{id:r.id,i:r.i,level:r.level,seed:r.seed}})
  }
  function rack(p,r,now){
    mine.delete(p)
    const m=T.machines[r.i],value=T.worth(r.i,r.level,r.accuracy),before=view(p,m.game).mine?.value??null,v=put(p,m.game,value,now)
    tell(p,{racked:{i:r.i,level:r.level,accuracy:r.accuracy,value,before,record:!!v.record,first:!!v.first}})
    if(!v.record)return
    for(const q of [p,...others(p)])tell(q,boards(q))
    for(const q of others(p))tell(q,{cheer:{name:p.name,i:r.i,value,first:!!v.first}})
  }
  return {
    of:p=>mine.get(p)||null,
    look:p=>tell(p,boards(p)),
    begin(p,i,now){
      if(p.room!=='gym'||!Object.hasOwn(T.machines,i))return
      this.leave(p,now)
      for(const [q,r] of mine)if(r.i===i&&q!==p)return tell(p,{busy:q.name||'Keegi'})
      const r={i,level:0,accuracy:0};mine.set(p,r);next(p,r,now)
    },
    done(p,id,ev,now){
      const r=mine.get(p)
      if(!r||r.state!=='set'||r.id!==id)return
      const got=T.replay(r.i,r.level,r.seed,ev),spent=now-r.at
      // Nobody finishes a set before its steps have gone by, and nobody works one out at leisure.
      if(!got||spent<got.steps*T.STEP+READY-early||spent>got.steps*T.STEP+READY+15000){
        mine.delete(p);return tell(p,{judged:{id,no:true}})
      }
      if(got.pass){r.accuracy=got.accuracy;r.state='choice';r.at=now}else mine.delete(p)
      tell(p,{judged:{id,pass:got.pass,accuracy:got.accuracy}})
      if(got.pass&&r.level>=T.LEVELS-1)rack(p,r,now)
    },
    more(p,id,now){
      const r=mine.get(p)
      if(r?.state==='choice'&&r.id===id){r.level++;next(p,r,now)}
    },
    rack(p,id,now){const r=mine.get(p);if(r?.state==='choice'&&r.id===id)rack(p,r,now)},
    // Whoever goes away after a clean set has racked it; a set left in the middle is lost.
    leave(p,now){const r=mine.get(p);if(!r)return;if(r.state==='choice')rack(p,r,now);else mine.delete(p)},
    tick(now){
      for(const [p,r] of [...mine])if(p.room!=='gym'||now-r.at>(r.state==='choice'?choose:late))this.leave(p,now)
    }
  }
}
