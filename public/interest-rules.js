// B2247: what money earns while it waits, in one table for every bank and every term. Pure rules for the page, the server and
// the tests; bank-rules.js keeps the account.
//
// steps: the money of one player, account and deposits together, fills the steps from the first one up, and each step has its own
// interest, in % a day: [up to so many euros, %]. The more there is, the less the next euro brings. There is no most.
export const steps=[[2000,1],[10000,.5],[100000,.2],[1e6,.03],[1e7,.01],[Infinity,.001]]
// What part of the table's interest money brings by where it waits (a deposit gives most) and in which bank (its fees differ too).
export const places=[{hours:0,part:.4},{hours:1,part:.5},{hours:6,part:.7},{hours:24,part:1}]
export const parts={kalev:.8,toomas:.6,veski:1}
export const placeOf=hours=>places.find(p=>p.hours===hours)
// The risk deposit: for a day, not to be broken off. bad: how many times in a hundred a part (lose, %) of it is lost; times: what
// it brings on average, in the interest of a safe deposit of the same money. All three stand on the page before one confirms.
export const riskHours=24,riskLeast=100
export const risks=[{id:'tasane',name:'Ettevaatlik',bad:10,lose:5,times:1.25},{id:'julge',name:'Julge',bad:30,lose:20,times:1.5}]
export const riskOf=id=>risks.find(r=>r.id===id)

// Euros that fill the steps: `use` has as many numbers as there are steps. A step's place is used once: what running deposits
// have filled (taken) is not there for the next one or the account.
export const none=()=>steps.map(()=>0)
export function fill(taken,n){
  let from=0
  return steps.map(([to],i)=>{const room=Math.max(0,to-from-taken[i]),k=Math.min(room,n);from=to;n-=k;return k})
}
export const add=(a,b)=>a.map((v,i)=>v+b[i])
export const perDay=use=>use.reduce((s,n,i)=>s+n*steps[i][1]/100,0) // euros a day at the full table
// n euros taken out of a filling, from the last step down.
export function less(use,n){const out=[...use];for(let i=out.length-1;i>=0&&n>0;i--){const k=Math.min(out[i],n);out[i]-=k;n-=k}return out}
export const validUse=u=>Array.isArray(u)&&u.length===steps.length&&u.every(n=>Number.isFinite(n)&&n>=0)

// What a risk deposit of this filling pays above the stake when it goes well, and what is lost when it does not: euros with
// fractions. mean: on average, the same as the interest of a safe deposit `times` over.
export function riskSums(use,n,bank,r){
  const mean=perDay(use)*parts[bank]*r.times*riskHours/24,lose=n*r.lose/100,p=r.bad/100
  return {mean,lose,win:(mean+p*lose)/(1-p)}
}
