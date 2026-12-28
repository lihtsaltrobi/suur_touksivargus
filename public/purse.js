// B1496: cash (stats.money) and the bank account live on the server per player identity
// (server/money.mjs), not in this tab: closing the browser keeps them, and two tabs of one identity
// share one purse. Every feature keeps reading and writing stats.money; the setter turns each write
// into a delta (writes in one task are added up first), shown at once and sent in order with a tab
// sequence number. The server answers with the cash, the account and the last seq it applied (ack):
// what is shown is that cash plus the changes still on their way. A debit the server refuses (another
// tab spent the money first) or an earning over its caps is dropped from the view. Bank moves are
// server operations (bank()). Without a server (offline) the purse works locally from the start sum.
import {fresh,revive} from './bank-rules.js'
import {bindEarn} from './earn.js'
import {byCard} from './pay-rules.js'

export const start=250
import {afterKnockout,feeOf} from './knockout-rules.js'
export {knockoutFee} from './knockout-rules.js' // B1656, B1697: the server takes it at a respawn, below the start sum not
const tabId=()=>{
  try{return [...crypto.getRandomValues(new Uint8Array(12))].map(b=>'abcdefghijklmnopqrstuvwxyz0123456789-_'[b%38]).join('')}
  catch{return Math.random().toString(36).slice(2,14).padEnd(12,'x')}
}
const notes={short:'Raha ei jätku · makse jäi tegemata',earn:'Server ei kinnitanud teenitud raha',card:'Kaart ei läinud läbi · kontol pole piisavalt raha'}

// One purse. link: {send(o), online()}; notice(text) shows a refusal.
export function makePurse({tab=tabId(),later=queueMicrotask,wait=setTimeout}={}){
  let confirmed=start,unsent=0,pending=[],seq=0,ready=false,rev=-1,account=fresh(),queued=false
  let link=null,notice=()=>{},legacy=()=>null,onHello=()=>{}
  const waiters=new Map()
  const raw=()=>confirmed+unsent+pending.reduce((n,e)=>n+(e.card?0:e.d||0),0)
  const cash=()=>Math.max(0,raw())
  const wire=e=>e.bank?{seq:e.seq,bank:e.bank}:e.respawn?{seq:e.seq,respawn:true}:(o=>e.card?{...o,card:true}:o)({seq:e.seq,d:e.d,why:e.why,clamp:e.clamp||undefined})
  // B2039: card payments on their way leave the account, not the pocket.
  const carded=()=>pending.reduce((n,e)=>n+(e.card?e.d:0),0)
  function out(e){if(ready&&link?.online())link.send({money:wire(e)})}
  function push(e){e.seq=++seq;pending.push(e);out(e);return e}
  function flush(){
    if(!unsent)return
    const d=unsent;unsent=0
    push({d,why:'game'})
  }
  const me={
    tab,
    get ready(){return ready},
    get cash(){return cash()},
    get pending(){return pending.length+(unsent?1:0)},
    account:()=>({...account}),
    onDun:null,
    // stats.money = v: the difference to what is shown becomes one change.
    set(v){
      v=Math.round(+v)
      if(!Number.isFinite(v))return
      const d=v-cash()
      if(!d)return
      unsent+=d
      if(!queued){queued=true;later(()=>{queued=false;flush()})}
    },
    // A change with its own reason. clamp: a fine or a knockout takes what there is if it is short.
    change(d,why='game',clamp=false){
      if(!Number.isSafeInteger(d)||!d)return
      flush();push({d,why,clamp})
    },
    take:(n,why)=>me.change(-n,why,true),
    // B1656: a respawn after a knockout. The server takes the fee, below the starting sum not (B1697);
    // without a server the purse does the same here.
    respawn(cover=''){ // B1698: with health insurance no fee; the server looks at its own record
      flush()
      if(ready&&link?.online()){push({respawn:true});return}
      confirmed=afterKnockout(confirmed,feeOf(cover))
    },
    // B1615: a payment that waits for the server's word, for what must not come before the money is gone (a courier's
    // delivery, foodapp.js). Resolves {ok, text}. Without a connection it is taken at once, as stats.money is; a server
    // that does not answer in time leaves it on its way, so it counts as paid.
    pay(n,why='game'){
      if(!Number.isSafeInteger(n)||n<=0)return Promise.resolve({ok:false,text:'?'})
      if(cash()<n)return Promise.resolve({ok:false,text:notes.short})
      flush()
      const e=push({d:-n,why})
      if(!ready||!link?.online())return Promise.resolve({ok:true,text:''})
      return new Promise(resolve=>{
        waiters.set(e.seq,r=>resolve(r.ok?r:{ok:false,text:notes.short}))
        wait(()=>{if(waiters.delete(e.seq))resolve({ok:true,text:'',late:true})},8000)
      })
    },
    // B2039: what a card can pay now: the account's balance less the card payments on their way; 0 without an account
    // or a connection (the server keeps the account).
    cardLeft(){return account.bank&&ready&&link?.online()?Math.max(0,account.balance+carded()):0},
    // A card payment of n euros from the account, shown at once; false when the account does not cover it. The server
    // may still refuse it (another tab paid first): then a notice says so and the purchase stays (as with the cash).
    card(n,why='card'){
      if(!Number.isSafeInteger(n)||n<=0||me.cardLeft()<n)return false
      flush();push({d:-n,why,card:true})
      return true
    },
    // A bank operation ({deposit:n}, {withdraw:n} or {choose:id}); resolves {ok,text} from the server.
    bank(op){
      if(!ready||!link?.online())return Promise.resolve({ok:false,text:'Pank vajab ühendust serveriga'})
      flush()
      const e=push({bank:op})
      return new Promise(resolve=>{
        waiters.set(e.seq,resolve)
        wait(()=>{if(waiters.delete(e.seq))resolve({ok:false,text:'Pank ei vasta · proovi uuesti'})},8000)
      })
    },
    // The server's word: state, ack and maybe the result of one change.
    receive(m){
      if(!m||typeof m!=='object')return
      if(!m.hello&&Number.isSafeInteger(m.rev)&&m.rev<rev)return
      if(Number.isSafeInteger(m.rev))rev=m.rev
      if(Number.isSafeInteger(m.cash))confirmed=m.cash
      if(m.bank)account=revive(m.bank)
      if(Number.isSafeInteger(m.ack))pending=pending.filter(e=>e.seq>m.ack)
      if(m.hello){ready=true;for(const e of pending)out(e);onHello(m)}
      if(m.dun&&typeof m.dun==='object')me.onDun?.(m.dun) // B1596: Võlakotkas OÜ's visit (inkasso.js)
      const r=m.result
      if(r&&Number.isSafeInteger(r.seq)){
        const fn=waiters.get(r.seq)
        if(fn){waiters.delete(r.seq);fn({ok:!!r.ok,text:String(r.text||'')})}
        else if(!r.ok&&notes[r.why])notice(notes[r.why])
      }
    },
    // net.js: a new connection has its identity; say hello (once more after every reconnect).
    hello(){
      ready=false
      link?.send({money:{hello:{tab,legacy:legacy()||undefined}}})
    },
    bind(l,{notice:n,legacy:g,hello:h}={}){link=l;if(n)notice=n;if(g)legacy=g;if(h)onHello=h}
  }
  return me
}

// The game's purse, and stats.money as a view of it.
export const purse=makePurse()
export function wallet(stats,p=purse){
  Object.defineProperty(stats,'money',{get:()=>p.cash,set:v=>p.set(v),enumerable:true,configurable:true})
  // B2039: the card where there is a terminal (pay-rules.js), when the player pays by card.
  Object.defineProperty(stats,'card',{value:{left:()=>byCard()?p.cardLeft():0,pays:(n,why)=>byCard()&&p.card(n,why)},enumerable:false,configurable:true})
  bindEarn(stats,(n,why)=>p.change(n,why)) // B1624: earn() sends its reason along
  return stats
}

// What this browser kept before B1496, carried to a new identity once (server/money.mjs legacyOf caps it):
// the bank accounts of every name played here (localStorage 'pank') and the cash of a resumed tab.
let carried=0
export const carry=n=>{if(Number.isSafeInteger(n)&&n>0)carried=n}
export function legacy(storage=globalThis.localStorage,name=''){
  let all={}
  try{all=JSON.parse(storage.getItem('pank')||'{}')||{}}catch{}
  const accounts=Object.entries(all).map(([k,v])=>[k,revive(v)]).filter(([,a])=>a.balance>0)
  if(!accounts.length&&!carried)return null
  const mine=accounts.find(([k])=>k===name)?.[1]||accounts.sort((u,v)=>v[1].balance-u[1].balance)[0]?.[1]
  return {cash:carried,balance:accounts.reduce((n,[,a])=>n+a.balance,0),bank:mine?.bank||'',cheat:accounts.some(([,a])=>a.cheat)}
}
// After the server has the purse, the old copies go: nothing about money stays in this browser.
export function forget(storage=globalThis.localStorage){
  carried=0
  try{storage.removeItem('pank')}catch{}
  try{globalThis.sessionStorage?.removeItem('pank-kood')}catch{}
}
// main.js: connect the purse to the socket.
export function bindNet(net,{notice,name=()=>''}){
  purse.bind({send:o=>net.send(o),online:()=>net.online},{notice,legacy:()=>legacy(globalThis.localStorage,name()),hello:()=>forget()})
  net.onWho=()=>purse.hello()
  net.onMoney=m=>purse.receive(m)
}
