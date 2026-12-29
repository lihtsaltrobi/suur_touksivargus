// B2080: what roulette takes in the long run, played by the server's own rules (server/casino-roulette.mjs) with its own chance:
//   node dev/casino-roulette-sim.mjs [rounds, a million by default]
// First one euro on one place of every kind in every round, then the well-known betting systems within the table's limits. tests/casino-roulette.test.mjs
// runs the same with a chance that repeats.
import {pathToFileURL} from 'node:url'
import {randomInt} from 'node:crypto'
import {spots,spotOf,pays} from '../public/roulette-rules.js'
import {roulette} from '../server/casino-roulette.mjs'
import {limits,lossOf} from '../public/casino-rules.js'

const {min,max}=limits.bet.rulett
export const kinds=[...new Set(spots.map(s=>s.kind))]
// {kind: what one euro loses}: a place of each kind changes every round.
export function byKind(rounds,pick){
  const lists=kinds.map(k=>spots.filter(s=>s.kind===k)),back=kinds.map(()=>0)
  for(let i=0;i<rounds;i++){const n=pick(37);for(let k=0;k<lists.length;k++)back[k]+=pays(n,lists[k][i%lists[k].length].id,1)}
  return Object.fromEntries(kinds.map((k,i)=>[k,1-back[i]/rounds]))
}
const cap=n=>Math.max(min,Math.min(max,n))
// Each: start(), and next(state, won) -> state; state.n is the stake. All on red.
export const systems={
  'sama panus':{start:()=>({n:5}),next:s=>s},
  'kahekordistaja (martingale)':{start:()=>({n:5}),next:(s,won)=>({n:won?5:cap(s.n*2)})},
  'd’Alembert':{start:()=>({n:5}),next:(s,won)=>({n:cap(Math.max(5,s.n+(won?-5:5)))})},
  'Fibonacci':{start:()=>({n:5,i:0}),next:(s,won)=>{const i=won?Math.max(0,s.i-2):s.i+1;let a=1,b=1;for(let k=0;k<i&&a<1e6;k++)[a,b]=[b,a+b];return {i,n:cap(5*a)}}},
  'Paroli':{start:()=>({n:5,w:0}),next:(s,won)=>won&&s.w<3?{n:cap(s.n*2),w:s.w+1}:{n:5,w:0}},
  'Labouchere':{start:()=>({n:10,l:[5,5,5,5]}),next:(s,won)=>{let l=won?s.l.slice(1,-1):[...s.l,s.n];if(!l.length||l.length>60)l=[5,5,5,5];return {l,n:cap(l.length>1?l[0]+l.at(-1):l[0])}}}
}
// The whole of it: {staked, result} over so many rounds with a purse without end.
export function longRun(system,rounds,pick,on='red'){
  let s=system.start(),staked=0,result=0
  for(let i=0;i<rounds;i++){const back=pays(pick(37),on,s.n);staked+=s.n;result+=back-s.n;s=system.next(s,back>0)}
  return {staked,result}
}
// Evenings of one player: 200 rounds at most, till the purse or the day's loss is gone. {mean result, share of evenings that end above}.
export function evenings(system,count,pick,purse=1000){
  let sum=0,up=0;const most=lossOf(purse)
  for(let e=0;e<count;e++){let s=system.start(),have=0;for(let i=0;i<200;i++){const n=Math.min(s.n,most+have);if(n<min)break;const back=pays(pick(37),'red',n);have+=back-n;s=system.next(s,back>0)}sum+=have;if(have>0)up++}
  return {mean:sum/count,up:up/count}
}
// The same through the game itself: bets laid, closed and paid by the base.
export function throughGame(rounds,pick){
  let g=roulette.fresh(),staked=0,back=0,now=1e6;const seats=new Map([[0,1]])
  for(let i=0;i<rounds;i++){
    const s=spots[i%spots.length],a=roulette.ask(g,{seat:0,key:1,what:{bet:{on:s.id,n:5}},now,pick,seats}),b=roulette.ask(a.g,{seat:0,key:1,what:{ready:true},now,pick,seats})
    staked-=a.moves[0].d;for(const m of b.moves)back+=m.d;if(b.g.st!=='show')throw Error('not paid at once');now+=60000;g=roulette.tick(b.g,{now,pick,seats}).g
  }
  return 1-back/staked
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const rounds=+process.argv[2]||1e6,pick=n=>randomInt(n),pc=x=>(x*100).toFixed(2)+' %'
  console.log('Maja osa '+rounds+' ringis, igale liigile 1 € (täpselt '+pc(1/37)+'):');for(const [k,v] of Object.entries(byKind(rounds,pick)))console.log('  '+k.padEnd(8),pc(v),' paneb '+spotOf(spots.find(s=>s.kind===k).id).n.length+' numbrit')
  console.log('Läbi mängu enda, '+rounds/5+' ringi üle kõigi kohtade:',pc(throughGame(rounds/5,pick)))
  console.log('Süsteemid punasel, '+rounds+' ringi; õhtu: kuni 200 ringi, päeva piir '+lossOf(1000)+' €')
  for(const [name,s] of Object.entries(systems)){const {staked,result}=longRun(s,rounds,pick),e=evenings(s,20000,pick);console.log('  '+name.padEnd(28),'panustest kaob',pc(-result/staked).padStart(7),' · õhtu keskmine',e.mean.toFixed(1),'€ · plussis',pc(e.up),'õhtutest')}
}
