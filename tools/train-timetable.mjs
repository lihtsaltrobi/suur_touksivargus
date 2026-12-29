// B1875: the timetable of the Vikerrong trains: when each line leaves, how long it waits at a station and how fast it
// runs each leg, searched until no two trains are on one track at the same time (server/train-clash.mjs): on a single
// line the trains of the two directions meet where there is a second track. The same result on every run.
import {lines,timetable} from '../public/transit.js'
import {shared,overlap,every} from '../server/train-clash.mjs'

// Of each stretch two lines share its both ends and every `by`th point between.
function thinned(p,by){
  let n=0
  return p.filter((q,k)=>{const from=!k||q[0]-p[k-1][0]>15,to=k===p.length-1||p[k+1][0]-q[0]>15;n=from?0:n+1;return to||n%by===0})
}
// routes: the two ways of a line come one after the other. brief: the names of the stops where a train waits no longer
// than people need, the others are where trains may wait for each other.
// B2160: with the halts there is far more to choose. Each line first gets a timetable in which its own two ways meet well,
// then all of them are fitted together, from the best so far with other random numbers (firsts), until no trains meet.
// Most of the search looks at the shared points thinned out (`thin` of them apart), and at every other one where trains
// turned out to meet all the same; the end of it at all of them.
export function settle(routes,{alone=60000,rounds=300000,last=20000,thin=12,spare=8,firsts=[7,11,19,23,31,43],brief=new Set(),log=console.log}={}){
  const list=lines(routes);let seed=1
  if(list.some((r,i)=>i%2&&(every(r)!==every(list[i-1])||r.ref!==list[i-1].ref)))throw Error('the two ways of a line come one after the other')
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)]
  const pairs=[];list.forEach((a,i)=>{for(let j=0;j<i;j++){const p=shared(a,list[j]);if(p.length)pairs.push({i,j,all:p,few:thinned(p,thin),p,cost:0,weight:thin})}})
  // Free choices cost a little, so the trains run as fast and wait as short as the meetings let them.
  const own=r=>(timetable(r).arrive.at(-1)-r.base)*.2
  for(const r of list){r.base=timetable(r).arrive.at(-1);r.least=r.waits}
  const score=q=>q.cost=5*(q.p===q.all?1:q.weight)*overlap(list[q.i],list[q.j],q.p,spare)
  const keep=()=>list.map(r=>[r.offset,r.waits.slice(),r.tops.slice()])
  const put=saved=>saved.forEach(([offset,waits,tops],i)=>Object.assign(list[i],{offset,waits:waits.slice(),tops:tops.slice(),plan:null}))
  // Changes the lines `who` at random, looking at the pairs `at`, ever more choosy as the heat goes from hot to cold, and
  // leaves them as they were best. Returns what that costs.
  function search(who,at,rounds,hot,cold=.1){
    let total=0,best,saved=keep();for(const q of at)total+=score(q);for(const i of who)total+=list[i].own=own(list[i]);best=total
    for(let n=0;n<rounds;n++){
      const heat=hot*(cold/hot)**(n/rounds),i=pick(who),r=list[i],what=rnd()
      // Both ways of a line go on by as much: their own meetings stay where they are, those with other lines change.
      const moved=what<.2?[i,i^1]:[i],was=moved.map(k=>[list[k].offset,list[k].waits,list[k].tops,list[k].own])
      if(what<.45){const H=every(r),by=Math.round((rnd()-.5)*(rnd()<.2?H:200));for(const k of moved)list[k].offset=(list[k].offset+by+H)%H}
      else if(what<.75&&r.waits.length>2){const k=1+Math.floor(rnd()*(r.waits.length-2));r.waits=r.waits.slice();r.waits[k]=r.least[k]+pick(brief.has(r.names[k])?[0,0,0,0,10,20]:[0,0,0,10,20,35,50,65,80,110,140,200,260])}
      else{r.tops=r.tops.slice();r.tops[Math.floor(rnd()*r.tops.length)]=pick([33,33,32,31,30,29,28,27,26,25,24,23,22])}
      let next=total;for(const k of moved){const q=list[k];q.plan=null;next-=q.own;next+=q.own=own(q)}
      const mine=at.filter(q=>moved.includes(q.i)||moved.includes(q.j)),old=mine.map(q=>q.cost)
      for(const [k,q] of mine.entries())next+=score(q)-old[k]
      if(next<=total||rnd()<Math.exp((total-next)/heat)){total=next;if(total<best-1e-6){best=total;saved=keep()}}
      else{moved.forEach((k,n)=>{[list[k].offset,list[k].waits,list[k].tops,list[k].own]=was[n];list[k].plan=null});mine.forEach((q,k)=>{q.cost=old[k]})}
    }
    put(saved);return best
  }
  // The points left out where trains meet, from now on looked at.
  const watch=at=>{for(const q of at){const has=new Set(q.few);for(const k of q.all)if(!has.has(k)&&overlap(list[q.i],list[q.j],[k],spare)>0)q.few.push(k)}}
  const together=at=>at.reduce((s,q)=>s+overlap(list[q.i],list[q.j],q.all),0),everyone=list.map((_,i)=>i),look=k=>{for(const q of pairs)q.p=q[k]}
  log('  tracks shared by',pairs.length,'pairs of lines, seconds together before:',Math.round(together(pairs)))
  look('few')
  for(let i=0;i<list.length;i+=2){
    const at=pairs.filter(q=>q.j===i&&q.i===i+1);let cost=0
    for(const first of firsts){seed=first;cost=search([i,i+1],at,alone,first===firsts[0]?300:60);if(!together(at))break;watch(at)}
    log('  '+list[i].ref+' alone:',Math.round(together(at)),'s together, costs',Math.round(cost))
  }
  let found=null
  for(const first of firsts){
    seed=first;look('few');search(everyone,pairs,rounds,60);watch(pairs);search(everyone,pairs,rounds>>2,10);look('all');const cost=search(everyone,pairs,last,.1),meet=together(pairs)
    log('  from',first+':',Math.round(meet),'s together, costs',Math.round(cost))
    if(!found||cost<found.cost)found={meet,cost,saved:keep()}
    put(found.saved);if(!found.meet)break
  }
  found.saved.forEach(([offset,waits,tops],i)=>Object.assign(routes[i][5],{offset,waits,tops}))
  for(const q of pairs){const s=overlap(list[q.i],list[q.j],q.all);if(s>0)log('  still together:',list[q.i].ref,'→',list[q.i].to,'·',list[q.j].ref,'→',list[q.j].to,Math.round(s),'s')}
}
