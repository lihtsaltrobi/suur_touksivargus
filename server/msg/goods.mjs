// B2255: the market of goods (server/goods.mjs). {kaup:{view:true}} answers with {kaup:{view}}. {kaup:{op, key, …}}: buy {g,n,at,most} · sell
// {g,n,least} · offer {g,n,cents,at} · wish {g,n,cents,at} · cancel {n} · carry {g,n,at,from} · bring {k,n} · keep {g,on}; key: the page's own mark of
// the act. {kaup:{part:euros, key}}: a part taken off a car in Kapajev's box, kept instead of its pay. {kaup:{seen:n}}: the news up to n are read.
// The answer goes to the sender with did or error and the key; whoever the act has touched gets the purse and their own view at once if they are in
// the game, else the news wait for them (goodsNews, when a purse says hello).
import {tell} from './money.mjs'
import {middle} from '../../public/kapajev-rules.js'
import {caps} from '../../public/earn-rules.js'

const show=(w,s,uid,now,more)=>w.send(s,{kaup:{view:w.goods.view(uid,now),...more}})
function news(w,uid,now,skip){for(const [t,q] of w.peers)if(t!==skip&&q.uid===uid)show(w,t,uid,now)}
export function goodsNews(w,s,uid){const b=w.goods?.brief(uid);if(b&&(b.keep.length||b.fresh))w.send(s,{kaup:b})}
export function goodsTick(w,now){for(const {who,state} of w.goods.tick(now)){tell(w,who,state);news(w,who,now)}}
export const goodsField={
  kaup(m,{s,p,now,c,w}){
    const o=m.kaup,store=w.goods
    if(!o||typeof o!=='object'||!store||!p.uid)return
    if(o.view===true){if(now<(c.nextGoodsLook||0))return;c.nextGoodsLook=now+300;return show(w,s,p.uid,now)}
    if(o.seen!==undefined)return store.seen(p.uid,o.seen)
    if(w.testState&&Array.isArray(o.give)&&typeof o.give[0]==='string'&&Number.isSafeInteger(o.give[1])){store.give(p.uid,o.give[0],o.give[1]);return show(w,s,p.uid,now)}
    if(now<(c.nextGoods||0))return o.op&&w.send(s,{kaup:{error:'Oota hetk',key:o.key}})
    c.nextGoods=now+100
    if(o.part!==undefined){
      if(typeof o.key!=='string'||!/^[\w-]{8,40}$/.test(o.key))return
      const there=p.room==='city'&&Math.hypot(p.x-middle.x,p.z-middle.z)<=15&&Number.isSafeInteger(o.part)&&o.part>0&&o.part<=caps.kapajev.each,n=there?store.take(p.uid,'osa',o.part,now,'kapajev',o.key):null
      return w.send(s,{kaup:{part:o.key,...n===null?{no:true}:{n}}})
    }
    if(typeof o.op!=='string')return
    const {state,others,ok,...r}=store.act(p.uid,o.op,o,o.key,now);void ok
    tell(w,p.uid,state);show(w,s,p.uid,now,{...r,key:o.key});if(!r.did)return
    news(w,p.uid,now,s);for(const q of others||[]){tell(w,q.who,q.state);news(w,q.who,now)}
  }
}
