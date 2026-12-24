// B1941: {blocks:{join:true} | {key:'F'|'E'} | {fell:true} | {again:true} | {leave:true}}: the match of Klotsisõda
// (server/blocks.mjs). The answers: {blocks:{state|bot|news|done|best,streak|say}}. A page from before B1941 never asks:
// it keeps its old arena in the room's own state (server/minigames.mjs).
export const blocksField={
  blocks(m,{p,now,c,w}){
    const o=m.blocks,k=w.klotsid
    if(!o||typeof o!=='object'||!k)return
    if(o.leave===true)return k.leave(p,now)
    if(p.room!=='blocks')return
    if(o.join===true){
      if(now<(c.nextBlocks||0))return
      c.nextBlocks=now+500;return k.join(p,now)
    }
    k.act(p,o,now)
  }
}
