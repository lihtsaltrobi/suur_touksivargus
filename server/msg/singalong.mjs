// B1928: {sing:{look:1} | {start:song} | {want:0|1} | {no:1} | {id, ev:[[ms, what],…]}}: the sing-along hall
// (server/singalong.mjs). The answers: {sing:{round|hall|over|best|board|no|want}}. A test or DEBUG server takes
// {test:{show:ms}}, which brings the next show on.
import {ROOM} from '../singalong.mjs'

export const singField={
  sing(m,{p,now,c,w}){
    const o=m.sing,{singing}=w
    if(!o||typeof o!=='object'||!singing||p.room!==ROOM)return
    if(o.ev!==undefined){
      // Two or three a second while one sings.
      const next=Math.max(now,c.nextSing||0)+120;if(next>now+2500)return
      c.nextSing=next;return singing.play(p,o.id,o.ev,now)
    }
    if(o.no)return singing.refuse(p,now)
    // Each kind of question has a time of its own: a raised hand does not swallow the song asked for right after it.
    const kind=['look','start','want','test'].find(k=>k in o),asked=c.askedSing??={}
    if(!kind||now<(asked[kind]||0))return
    asked[kind]=now+150
    if(o.look)singing.look(p,now)
    else if(typeof o.start==='string')singing.start(p,o.start,now)
    else if(o.want!==undefined)singing.want(p,!!o.want)
    else if(o.test)singing.test(o.test,now)
  }
}
