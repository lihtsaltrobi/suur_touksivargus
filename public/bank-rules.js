// B902: banks, the account and the wealth leaderboard. Pure rules shared by the
// browser, the server and the tests. Money is whole euros; a fee only removes
// money, so a deposit or a withdrawal can never raise cash + account.
import {project} from './projection.js'
import {banks as names} from './parody-names.js'

// Fictional banks with terms to compare. fee: % of a deposit; out: flat € + % of a
// withdrawal (paid from the account on top); rate: % interest per real hour on the
// first `cap` euros; limit: most cash in one withdrawal; move: % of the balance
// the bank keeps when the account moves to another bank.
const at=(lon,lat)=>{const [x,z]=project([lon,lat]);return {x,z}}
export const banks=[
  {id:'kalev',name:names.kalev,where:'Vabaduse väljak',color:'#2f6fd0',fee:0,out:[5,0],rate:.5,limit:5000,move:3,...at(24.7437,59.4338)},
  {id:'toomas',name:names.toomas,where:'Raekoja plats',color:'#b0412e',fee:1,out:[0,0],rate:.25,limit:1e9,move:1,...at(24.7452,59.4373)},
  {id:'veski',name:names.veski,where:'Telliskivi',color:'#2a9a6a',fee:2,out:[0,1],rate:2,limit:1000,move:5,...at(24.7283,59.4399)},
]
export const cap=10000,most=1e9,lag=24 // interest stops counting after a day away
export const bankOf=id=>banks.find(b=>b.id===id)
const whole=v=>Number.isSafeInteger(v)&&v>=0&&v<=most
export const fresh=()=>({bank:'',balance:0,frac:0,at:0,cheat:false})
// An account read back from localStorage: anything out of range starts over.
export function revive(o){
  if(!o||typeof o!=='object'||!whole(o.balance))return fresh()
  return {bank:bankOf(o.bank)?o.bank:'',balance:o.balance,frac:o.frac>=0&&o.frac<1?o.frac:0,at:Number.isFinite(o.at)?o.at:0,cheat:o.cheat===true}
}
export const depositFee=(b,n)=>n>0?Math.ceil(n*b.fee/100):0
export const withdrawFee=(b,n)=>n>0?b.out[0]+Math.ceil(n*b.out[1]/100):0
// The most cash one withdrawal can give: fee included, within the bank's limit.
export function withdrawable(a){
  const b=bankOf(a.bank)
  if(!b)return 0
  let n=Math.min(b.limit,a.balance)
  while(n>0&&n+withdrawFee(b,n)>a.balance)n=Math.min(n-1,a.balance-withdrawFee(b,n))
  return Math.max(0,n)
}
const fail=text=>({ok:false,text})
// cash is stats.money. Both change together or not at all. Cash from a money
// cheat marks the account, so the "kood" marker follows the money into the bank.
export function deposit(a,stats,n,cheat=false){
  const b=bankOf(a.bank)
  if(!b)return fail('Vali enne pank')
  if(!Number.isSafeInteger(n)||n<=0)return fail('Sisesta summa')
  if(n>stats.money)return fail('Sul on ainult €'+stats.money)
  const fee=depositFee(b,n)
  if(n<=fee)return fail('Summa ei kata tasu')
  stats.money-=n;a.balance+=n-fee;if(cheat)a.cheat=true
  return {ok:true,fee,text:'Kontole €'+(n-fee)+(fee?' · tasu €'+fee:'')}
}
export function withdraw(a,stats,n){
  const b=bankOf(a.bank)
  if(!b)return fail('Vali enne pank')
  if(!Number.isSafeInteger(n)||n<=0)return fail('Sisesta summa')
  if(n>b.limit)return fail(b.name+' annab korraga kuni €'+b.limit)
  const fee=withdrawFee(b,n)
  if(n+fee>a.balance)return fail('Kontol pole €'+(n+fee)+(fee?' (koos tasuga)':''))
  a.balance-=n+fee;stats.money+=n
  if(!a.balance)a.cheat=false
  return {ok:true,fee,text:'Välja €'+n+(fee?' · tasu €'+fee:'')}
}
// Moving to another bank: the old one keeps its share. The first choice is free.
export const moveFee=(a)=>bankOf(a.bank)?Math.ceil(a.balance*bankOf(a.bank).move/100):0
export function choose(a,id){
  const b=bankOf(id)
  if(!b||a.bank===id)return fail('Juba '+(b?.name||'?'))
  const fee=moveFee(a)
  a.balance-=fee;a.bank=id
  return {ok:true,fee,text:'Pank: '+b.name+(fee?' · üleviimise tasu €'+fee:'')}
}
// Interest for the real time since the last look, on the first `cap` euros only.
// The fraction carries over, so frequent looks earn the same as rare ones.
export function accrue(a,now){
  const b=bankOf(a.bank)
  if(!b||!(a.at>0)||now<=a.at){a.at=now;return 0}
  const hours=Math.min(lag,(now-a.at)/3600e3)
  const gain=Math.min(a.balance,cap)*b.rate/100*hours+a.frac,n=Math.floor(gain)
  a.frac=gain-n;a.balance=Math.min(most,a.balance+n);a.at=now
  return n
}
// What travels to the server's leaderboard (validated there with validWealth).
export const wealthOf=(a,stats,cheat)=>({cash:Math.min(most,Math.max(0,Math.floor(stats.money)||0)),bank:a.balance,at:a.bank,cheat:!!(cheat||a.cheat)})
export function validWealth(o){
  if(!o||typeof o!=='object'||!whole(o.cash)||!whole(o.bank))return undefined
  return {cash:o.cash,bank:o.bank,at:bankOf(o.at)?o.at:'',cheat:o.cheat===true}
}
// Richest first; equal wealth by name so every client sees the same order.
export const ranking=(rows,n=10)=>[...rows].sort((u,v)=>v.cash+v.bank-(u.cash+u.bank)||(u.name<v.name?-1:u.name>v.name?1:0)).slice(0,n)
export const euro=n=>'€'+String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')
