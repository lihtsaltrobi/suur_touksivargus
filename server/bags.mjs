// B1917: the bags of dead players (public/bag-rules.js), kept by the server alone. At a death part of the cash leaves the
// purse and is held for its owner (money.mjs held: the same table and rule as the poker chips, so a server that dies
// gives it back), and part of the loose rounds and grenades leaves the gear record. One taker gets it, in one
// transaction; what the taker may not have, and a bag nobody took, goes back to the owner, online or not.
// The node process handles one packet at a time and a bag leaves the book with its payment, so it pays once.
import {randomBytes} from 'node:crypto'
import {log} from './log.mjs'
import {bag,cashIn,thingsIn,none,empty,without,withThings,leaves,mayTake} from '../public/bag-rules.js'

export const GAME='bag',BEAT=60000,STALE=300000
const HOUR=3600e3

// money: server/money.mjs store; gear: server/gear.mjs keeper, or null (GEAR_SERVER=off: bags hold cash only).
export function bagKeeper({money,gear=null,host=randomBytes(6).toString('hex')}){
  const bags=new Map()   // id -> {id, owner (uid), name, x, y, z, at, until, n, things}
  const lost=new Map()   // owner -> [{id, at}]: bags others took or may still take
  const looted=new Map() // looter -> [{at, n}]
  const fallen=new Map() // uid -> when it last died
  let beat=0
  const claims=(skip,more)=>{
    const m=new Map()
    for(const b of [...bags.values(),...more?[more]:[]])if(b!==skip&&b.n)m.set(b.owner,(m.get(b.owner)||0)+b.n)
    return m
  }
  const recent=(map,key,now)=>{const l=(map.get(key)||[]).filter(q=>now-q.at<HOUR);if(l.length)map.set(key,l);else map.delete(key);return l}
  // Puts things into an identity's gear; returns what found room.
  function give(c,uid,t,now){
    let got=none()
    // The bag is already gone and its cash paid: a gear file that cannot be written must not stop the answers.
    try{if(!empty(t)&&!gear?.alter(c,uid,g=>{const r=withThings(g,t);got=r.got;return r.gear},now))got=none()}
    catch(e){got=none();log('error','bag-gear',{error:String(e?.message||e).slice(0,160)})}
    return got
  }
  // The bag b is over: pay euros of it to the looter (if any), the rest to its owner. Throws with nothing changed.
  function settle(b,looter,pay,now){
    const moves=[]
    if(pay)moves.push({who:looter,d:pay,why:'bag-loot'})
    if(b.n>pay)moves.push({who:b.owner,d:b.n-pay,why:'bag-back'})
    const r=b.n?money.held(GAME,host,claims(b),moves,now):{states:new Map()}
    if(r.error)throw Error('bag: '+r.error)
    bags.delete(b.id)
    return r.states
  }
  const forget=b=>{const l=(lost.get(b.owner)||[]).filter(q=>q.id!==b.id);if(l.length)lost.set(b.owner,l);else lost.delete(b.owner)}
  const me={
    get size(){return bags.size},
    list:()=>[...bags.values()],
    rested:()=>fallen.clear(), // a test server: the next death counts at once
    // p died just now; c is its connection's state. Returns {bag, states} or null when nothing is left behind.
    fall(p,c,now){
      if(!p.uid)return null
      const again=now-(fallen.get(p.uid)??-Infinity)<bag.rest
      fallen.set(p.uid,now)
      if(again||!leaves(p))return null
      if([...bags.values()].filter(b=>b.owner===p.uid).length>=bag.open)return null
      const st=money.state(p.uid,now)
      if(!st)return null
      const times=recent(lost,p.uid,now).length
      const n=cashIn(st.cash,st.bank.loan?.owed,times),things=thingsIn(gear&&(c?.gear?.most||c?.gear?.base),times)
      if(!n&&empty(things))return null
      const b={id:randomBytes(6).toString('hex'),owner:p.uid,name:p.name||'',x:p.x,y:p.y,z:p.z,at:now,until:now+bag.life,n,things}
      let states=new Map()
      if(n){
        const r=money.held(GAME,host,claims(null,b),[{who:p.uid,d:-n,why:'bag-left'}],now)
        if(r.error)return null
        states=r.states
      }
      if(!empty(things))gear.alter(c,p.uid,g=>without(g,things),now)
      bags.set(b.id,b);lost.set(p.uid,[...lost.get(p.uid)||[],{id:b.id,at:now}])
      return {bag:b,states}
    },
    // p opens a bag. {error} or {bag, own, n, things (what p got), back: {n, things} | null (what went to the owner), states}.
    // ownerConn: the state of a connection of the owner, or null when offline.
    take(p,c,id,now,ownerConn=()=>null){
      const b=bags.get(id)
      if(!b||now>=b.until)return {error:'gone'}
      const own=p.uid===b.owner,why=mayTake(p,b,own)
      if(!p.uid||why!=='ok')return {error:p.uid?why:'purse'}
      if(own){
        const states=settle(b,null,0,now);forget(b)
        return {bag:b,own,n:b.n,things:give(c,p.uid,b.things,now),back:null,states}
      }
      const had=recent(looted,p.uid,now),room=Math.max(0,bag.hour-had.reduce((s,q)=>s+q.n,0)),pay=Math.min(b.n,room)
      const g=gear?.of(c,p.uid,now),fits=g?withThings(g,b.things).got:none()
      if(!pay&&empty(fits))return {error:'full'}
      const states=settle(b,p.uid,pay,now)
      if(pay)looted.set(p.uid,[...had,{at:now,n:pay}])
      const got=give(c,p.uid,b.things,now)
      const over={rounds:b.things.rounds.map((n,i)=>n-got.rounds[i]),grenades:b.things.grenades-got.grenades,bombs:b.things.bombs-got.bombs}
      const back=b.n>pay||!empty(over)?{n:b.n-pay,things:give(ownerConn(b.owner),b.owner,over,now)}:null
      return {bag:b,own,n:pay,things:got,back,states}
    },
    // Bags whose time is over go back to their owners: [{bag, n, things, states}].
    tick(now,ownerConn=()=>null,all=false){
      const out=[]
      for(const b of [...bags.values()])if(all||now>=b.until){
        let states
        try{states=settle(b,null,0,now)}catch(e){log('error','bag-home',{error:String(e?.message||e).slice(0,160)});continue} // tried again next time
        forget(b)
        out.push({bag:b,n:b.n,things:give(ownerConn(b.owner),b.owner,b.things,now),states})
      }
      if(now-beat>BEAT){
        beat=now
        if(bags.size)money.held(GAME,host,claims(),[],now)
        for(const [k,t] of fallen)if(now-t>bag.rest)fallen.delete(k)
        for(const m of [lost,looted])for(const k of [...m.keys()])recent(m,k,now)
      }
      return out
    },
    // The server stops: everything back.
    close(now,ownerConn){return me.tick(now,ownerConn,true)}
  }
  return me
}
// Cash held by a server that stopped without giving it back: [{who, chips, state}].
export const recover=(money,now)=>money.unheld(GAME,now-STALE,now,'bag-back')
