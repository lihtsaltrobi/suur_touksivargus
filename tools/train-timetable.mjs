// B1875: the timetable of the Vikerrong trains: when each line leaves, how long it waits at a station and how fast it
// runs each leg, searched until no two trains are on one track at the same time (server/train-clash.mjs): on a single
// line the trains of the two directions meet where there is a second track. The same result on every run.
import {lines,timetable} from '../public/transit.js'
import {shared,overlap,hour} from '../server/train-clash.mjs'

export function settle(routes,{rounds=150000,spare=8,log=console.log}={}){
  const list=lines(routes);let seed=7
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)]
  const pairs=[];list.forEach((a,i)=>{for(let j=0;j<i;j++){const p=shared(a,list[j]);if(p.length)pairs.push({i,j,p,cost:0})}})
  // Free choices cost a little, so the trains run as fast and wait as short as the meetings let them.
  const own=r=>(timetable(r).arrive.at(-1)-r.base)*.05
  for(const r of list)r.base=timetable(r).arrive.at(-1)
  const score=q=>q.cost=5*overlap(list[q.i],list[q.j],q.p,spare)
  let total=0;for(const q of pairs)total+=score(q);for(const r of list)total+=r.own=own(r)
  log('  tracks shared by',pairs.length,'pairs of lines, seconds together before:',Math.round(total))
  const keep=()=>list.map(r=>[r.offset,r.waits.slice(),r.tops.slice()]);let best=total,saved=keep()
  for(let n=0;n<rounds;n++){
    const heat=300*(.1/300)**(n/rounds),i=Math.floor(rnd()*list.length),r=list[i],was=[r.offset,r.waits,r.tops,r.own],what=rnd()
    if(what<.45)r.offset=(r.offset+Math.round((rnd()-.5)*(rnd()<.2?hour:200))+hour)%hour
    else if(what<.7&&r.waits.length>2){r.waits=r.waits.slice();r.waits[1+Math.floor(rnd()*(r.waits.length-2))]=pick([40,40,50,60,75,90,105,120,150,180])}
    else{r.tops=r.tops.slice();r.tops[Math.floor(rnd()*r.tops.length)]=pick([33,33,32,31,30,29,28,27,26,25,24,23,22])}
    r.plan=null;r.own=own(r)
    const mine=pairs.filter(q=>q.i===i||q.j===i),old=mine.map(q=>q.cost);let next=total-was[3]+r.own
    for(const [k,q] of mine.entries())next+=score(q)-old[k]
    if(next<=total||rnd()<Math.exp((total-next)/heat)){total=next;if(total<best-1e-6){best=total;saved=keep()}}
    else{[r.offset,r.waits,r.tops,r.own]=was;r.plan=null;mine.forEach((q,k)=>{q.cost=old[k]})}
  }
  saved.forEach(([offset,waits,tops],i)=>{Object.assign(list[i],{offset,waits,tops,plan:null});Object.assign(routes[i][5],{offset,waits,tops})})
  for(const q of pairs){const s=overlap(list[q.i],list[q.j],q.p);if(s>0)log('  still together:',list[q.i].ref,'→',list[q.i].to,'·',list[q.j].ref,'→',list[q.j].to,Math.round(s),'s')}
  log('  what is left (delays only when no line is named above):',Math.round(best))
}
