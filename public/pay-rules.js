// B2039: paying where a card terminal stands (shops and kiosks, the market, the taxi, the ferry, the bus and the train,
// Maakler Mõnus): by card the euros leave the bank account (the server's, through purse.js), by cash the pocket. stats.card
// is there in the game (purse.js wallet); without it (the tests, a page without a server) everything is cash.
// Fines, smuggling, robberies and the like stay cash: they do not call these.
const key='maksan'
let way=null
const read=()=>{try{return globalThis.localStorage?.getItem(key)}catch{return null}}
// The way the player pays: 'card' unless chosen otherwise (kept in this browser).
export const payWay=()=>way??=read()==='cash'?'cash':'card'
export const byCard=()=>payWay()==='card'
export function setPayWay(w){way=w==='cash'?'cash':'card';try{globalThis.localStorage?.setItem(key,way)}catch{};return way}
export const payLabel=()=>byCard()?'💳 kaart':'💵 sularaha'
// What the player can pay with now: the card's account or the pocket, whichever holds more.
export const funds=stats=>Math.max(Math.floor(stats.money)||0,stats.card?.left()||0)
// Pays n euros: by card when that is the way and the account covers it, else from the pocket. Returns 'card', 'cash',
// or '' when neither covers it (nothing moved). n 0 is paid.
export function pay(stats,n,why='card'){
  if(!(n>0))return n===0?'cash':''
  if(stats.card?.pays(n,why))return 'card'
  if(stats.money>=n){stats.money-=n;return 'cash'}
  return ''
}
// The receipt's mark of a card payment.
export const paid=how=>how==='card'?' · 💳':''
