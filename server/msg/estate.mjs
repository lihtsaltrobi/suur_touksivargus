// B1559: Maakler Mõnus's homes (server/estate.mjs). {estate:{view:true, legacy?, layouts?}} answers the sender with
// the identity's homes and their furniture (legacy: the deeds this browser kept before, taken once);
// {estate:{buy:'<id>'}} buys at the agency's desk (the room 'maakler'), the price taken from the purse here;
// with style and total (B2076) furnished in that style, or 'tuhi': empty;
// {estate:{save:{id, layout}}} keeps a home's furniture, from inside the home. Answers and errors go to the
// sender; what was saved also to everybody who is in that home (B2068, homelock.mjs); a purchase also reaches the identity's other tabs, and every tab's purse.
import {tell} from './money.mjs'
import {boughtHome} from './showing.mjs'
import {homeChanged} from './homelock.mjs'
import {savedPieces,tellPieces} from './pieces.mjs'
import {posted} from '../../public/plugins/home/layout.js'

const room='maakler'
export const estate={
  estate(m,{s,p,now,c,w}){
    const o=m.estate,{homes}=w
    if(!o||typeof o!=='object'||!homes||!p.uid)return
    if(now<(c.nextEstate||0))return
    c.nextEstate=now+120
    const view=()=>homes.view(p.uid)
    if(o.view===true){
      const took=Array.isArray(o.legacy)?homes.adopt(p.uid,o.legacy.filter(id=>typeof id==='string'&&id.length<=40),o.layouts,now):[]
      return w.send(s,{estate:{...view(),adopted:took.length?took:undefined}})
    }
    if(typeof o.buy==='string'){
      if(o.buy.length>40)return
      if(p.room!==room)return w.send(s,{estate:{...view(),id:o.buy,error:'Osta Maakler Mõnuse kontoris või vaatamisel'}})
      const r=homes.buy(p.uid,o.buy,now,o.card===true,typeof o.style==='string'?{style:o.style,total:o.total}:null)
      if(r.error)return w.send(s,{estate:{...view(),id:o.buy,error:r.error}})
      tell(w,p.uid,r.money)
      if(r.pieces)tellPieces(w,p,s,{},now)
      const v={estate:{...view(),bought:r.id}}
      for(const [t,q] of w.peers)if(q.uid===p.uid)w.send(t,v)
      boughtHome(w,p,r.id) // B2071: bought while it was shown
      return
    }
    if(o.save&&typeof o.save==='object'&&typeof o.save.id==='string'){
      if(p.room!==room)return w.send(s,{estate:{op:'save',id:o.save.id,error:'Mine enne koju'}})
      if(w.rents?.tenant(p.uid,o.save.id,now))return w.send(s,{estate:{...view(),op:'save',id:o.save.id,error:'Siin elab üürnik'}}) // B2089
      const r=homes.save(p.uid,o.save.id,o.save.layout,now)
      savedPieces(w,{s,p,c,now},o.save.id,r,()=>homes.view(p.uid).layouts[o.save.id]) // B2075
      if(!r.error)homeChanged(w,p,o.save.id,posted(r.layout)) // B2068: those inside see it at once
      w.send(s,{estate:{op:'save',id:o.save.id,error:r.error}})
    }
  }
}
