// B2324: the smugglers' markets in the real towns: go there oneself, buy where it is cheap, drive, sell where it is dear. Pure rules for
// the server (server/turg.mjs), the page and the tests. The goods are those of the challenge (kohver-rules.js): made up, a name, a price
// and a size. The prices are one for everybody: what is bought gets dearer and what is sold gets cheaper there for the next hours.
import {goods as made,roll} from './kohver-rules.js'
import {searchBy,robBy} from './fame-effects.js' // B2119
export const real={udu:2,kiir:5,kuu:11,sinine:16,peegel:26,vaikus:44,kuld:78} // euros for one, on an ordinary day
export const goods=Object.fromEntries(Object.keys(real).map(g=>[g,{name:made[g].name,size:made[g].size,base:real[g]}]))
export const G=Object.keys(goods)
// far: a town of its own; its prices wander further from the rest than those of the city's own districts.
export const markets={
  kopli:{name:'Kopli',at:'Koplis'},lasna:{name:'Lasnamäe',at:'Lasnamäel'},nomme:{name:'Nõmme',at:'Nõmmel'},oismae:{name:'Õismäe',at:'Õismäel'},maardu:{name:'Maardu',at:'Maardus'},keila:{name:'Keila',at:'Keilas'},
  haapsalu:{name:'Haapsalu',at:'Haapsalus',far:true},rakvere:{name:'Rakvere',at:'Rakveres',far:true},narva:{name:'Narva',at:'Narvas',far:true},tartu:{name:'Tartu',at:'Tartus',far:true},
  viljandi:{name:'Viljandi',at:'Viljandis',far:true},parnu:{name:'Pärnu',at:'Pärnus',far:true},valga:{name:'Valga',at:'Valgas',far:true},voru:{name:'Võru',at:'Võrus',far:true}
}
export const M=Object.keys(markets)
export const HOUR=36e5,SLOT=3*HOUR,EVENT=2*HOUR,HALF=50*60e3 // how often the prices turn, how long a raid or a ship lasts, and how soon a push is half gone
export const SPREAD=.05,PUSH=.01
export const rooms={taskud:{name:'Taskud',room:10,cost:0},kott:{name:'Seljakott',room:26,cost:350},kohver:{name:'Kahe põhjaga kohver',room:44,cost:1800}},trunk=50
export const WAVE=25 // seconds a driver has to pull over
export const REACH=4.5,HIDE=60 // how near the seller one must stand; what the hiding place in Kopli holds
export const slotOf=now=>Math.floor(now/SLOT),eventSlot=now=>Math.floor(now/EVENT)
export function eventOf(seed,k,m,g){const r=roll(seed,'t',k,m,g);return r<.012?'reid':r>.988?'laev':''}
const taste=(seed,m,g)=>1+(markets[m].far?.45:.32)*(roll(seed,'taste',m,g)*2-1)
const wave=(seed,k,m,g)=>1+(markets[m].far?.2:.16)*(roll(seed,'w',k,m,g)*2-1)
// What one costs at the middle, before anybody's push.
export function middle(seed,now,m,g){
  const k=slotOf(now),f=now/SLOT-k,s=f*f*(3-2*f),e=eventOf(seed,eventSlot(now),m,g)
  return real[g]*taste(seed,m,g)*(wave(seed,k,m,g)*(1-s)+wave(seed,k+1,m,g)*s)*(e==='reid'?1.9:e==='laev'?.55:1)
}
export const fade=(push,ms)=>{const v=push*Math.pow(.5,Math.max(0,ms)/HALF);return Math.abs(v)<.002?0:v}
const step=g=>PUSH*(goods[g].size>1?1.5:1)
// n of a good in whole euros, each one a little dearer (buying) or cheaper (selling) than the one before; push: how far the market is
// pushed already. Buying and selling back at once always loses.
export function sum(mid,push,g,n,buy){
  const a=step(g),r=Math.exp(buy?a:-a),first=mid*Math.exp(push)*(buy?1+SPREAD:1-SPREAD)*Math.exp(buy?a/2:-a/2),all=first*(1-Math.pow(r,n))/(1-r)
  return buy?Math.ceil(all-1e-9):Math.floor(all+1e-9)
}
export const pushed=(push,g,n,buy)=>Math.max(-2.5,Math.min(2.5,push+(buy?n:-n)*step(g)))
export const one=(mid,push,g,buy)=>sum(mid,push,g,1,buy)
// How many can be had for the money and the room.
export function most(mid,push,g,cash,room){let n=0;const lim=Math.floor(room/goods[g].size);while(n<lim&&n<200&&sum(mid,push,g,n+1,true)<=cash)n++;return n}
export const size=bag=>G.reduce((n,g)=>n+(bag[g]?.n||0)*goods[g].size,0)
export const paid=bag=>G.reduce((n,g)=>n+(bag[g]?.paid||0),0)
export const usual=bag=>G.reduce((n,g)=>n+(bag[g]?.n||0)*real[g],0)
// Taken out of a heap of goods bought at different prices: its part of what was paid.
export function take(bag,g,n){const q=bag[g];if(!q||n<=0)return 0;const k=Math.min(n,q.n),p=Math.round(q.paid*k/q.n);q.n-=k;q.paid-=p;if(!q.n)delete bag[g];return p}
export function put(bag,g,n,p){const q=bag[g]||={n:0,paid:0};q.n+=n;q.paid+=p}
// The way: after so many metres on the road with goods the next meeting is due; the more goods, the sooner. Never in the first 2 km, and
// each one further off than the one before (n: how many there were with these goods), so that a drive over the country is no gauntlet.
export const wayTo=(r,bag,n=0)=>2000+Math.round((5000+r*62000)*(1-.35*Math.min(1,usual(bag)/2500))*(1+n*2.5))
export const meetings={politsei:['naita','viska','jookse'],roovel:['anna','jookse'],konkurent:['maksa','kohku']}
// s: the reputation (B2119): the police stop a respected one less, robbers and rivals leave a known one of the underworld alone.
export function pickMeeting(r,bag,s=null){
  const cop=(.5+.15*Math.min(1,usual(bag)/2500))*searchBy(s),rob=(.85-(.5+.15*Math.min(1,usual(bag)/2500)))*robBy(s),rival=.15*robBy(s)
  r*=cop+rob+rival;return r<cop?'politsei':r<cop+rob?'roovel':'konkurent'
}
export const share=(bag,part)=>Math.max(1,Math.round(usual(bag)*part))
// How a meeting ends: r a die 0…1. {end, lose: the part of the goods that goes, fine: euros, wanted: the police are after one}
export function ending(k,how,r,bag){
  if(k==='politsei')return how==='viska'?{end:'visatud',lose:1}:how==='jookse'?{end:'jooksid',wanted:true}:r<.7?{end:'ei-leidnud'}:{end:'vahele',lose:.35,fine:20+share(bag,.1)}
  if(k==='roovel')return how==='anna'?{end:'andsid',lose:.1}:r<.6?{end:'paasesid'}:{end:'kaotasid',lose:.25}
  return how==='maksa'?{end:'makstud',fine:share(bag,.07)}:r<.5?{end:'kohkus'}:{end:'kaotasid',lose:.2}
}
export function rumour(seed,now){
  const k=eventSlot(now),real_=[];for(let d=0;d<=2;d++)for(const m of M)for(const g of G){const e=eventOf(seed,k+d,m,g);if(e)real_.push({m,g,e,k:k+d})}
  const out=[];for(let i=0;i<3;i++){const r=(...q)=>roll(seed,'r',k,i,...q);out.push(real_.length&&r(0)<.67?real_[Math.floor(r(1)*real_.length)]:{m:M[Math.floor(r(2)*M.length)],g:G[Math.floor(r(3)*G.length)],e:r(4)<.5?'reid':'laev',k:k+Math.floor(r(5)*3)})}
  return out.filter((q,i)=>out.findIndex(o=>o.m===q.m&&o.g===q.g)===i)
}
