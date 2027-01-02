// B2102: the explorer (server/explorer.mjs). A page asks {explorer:{get:true}}, {explorer:{board:k|-1,week:bool}} or
// {explorer:{wear:k|-1}} and hears {explorer:{view}}, {explorer:{board}} or, when it has found a street, {explorer:{new}}.
// The streets themselves are at /explorer/towns and /explorer/<k> (server.mjs).
import {tell as tellPurse} from './money.mjs'

const tabs=(w,uid)=>[...w.peers].filter(([,q])=>q.uid===uid)
// B2411: or the title of a county whose known places one has all taken, 'pilt:Saaremaa' (titleOf in explorer-rules.js); one of the two is worn.
export const badge=(w,uid)=>{const c=w.sights?.worn(uid),k=w.explorer?.worn(uid)??-1,name=c?'pilt:'+c:k>=0?w.explorer.map.towns[k].name:undefined;for(const [,q] of tabs(w,uid))if(name)q.badge=name;else delete q.badge}
// A connection has shown who it is: others see the badge it wears.
export function explorerHello(w,s,p){if(w.explorer||w.sights)badge(w,p.uid)}
export function explorerFound(w,p,id,now){
  const r=w.explorer.found(p.uid,p.name,id,now)
  if(!r)return
  if(r.done?.prize){const state=w.money?.adjust(p.uid,r.done.prize,now,'cash','bourse','explorer');if(state)tellPurse(w,p.uid,state);else r.done.prize=0}
  const t=w.explorer.map.towns[r.k],note={...r,town:t.name,street:t.streets[r.i][0],of:t.streets.length}
  for(const [s] of tabs(w,p.uid))w.send(s,{explorer:{new:note}})
}
export const explorerField={
  explorer(m,{s,p,now,c,w}){
    const o=m.explorer,book=w.explorer
    if(!o||typeof o!=='object'||!book||!p.uid)return
    if(now<(c.nextExplorer||0))return
    c.nextExplorer=now+120
    if(o.get===true)return void w.send(s,{explorer:{view:book.view(p.uid)}})
    if(Number.isInteger(o.board))return void w.send(s,{explorer:{board:book.board(p.uid,o.board,o.week===true,now)}})
    if(Number.isInteger(o.wear)&&book.wear(p.uid,o.wear)){if(o.wear>=0)w.sights?.wear(p.uid,'');badge(w,p.uid);w.send(s,{explorer:{view:book.view(p.uid)}})}
  }
}
