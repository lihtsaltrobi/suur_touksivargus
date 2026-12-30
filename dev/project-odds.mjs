// B2090: what comes of the big projects (public/project-rules.js) by their choices: node dev/project-odds.mjs
// back: of what was put in, on the average; loss: how many in a hundred give back less; day: euros a day for whoever had all of it.
import {kinds,facts,oddsOf,allPicks,lastsOf} from '../public/project-rules.js'
const per=n=>(n/100).toFixed(1)+' %'
for(const k of Object.values(kinds)){
  const f=facts(k.id),keys=[...k.stages.map(g=>g.id),'rent','sale'],day=o=>Math.round((o.mean-10000)/10000*k.goal/lastsOf(k)),line=(n,o)=>console.log('  '+n.padEnd(34),'back',per(o.mean).padEnd(8),'loss',(o.lose*100).toFixed(0).padStart(3),'  worst',per(o.worst).padEnd(7),'best',per(o.best).padEnd(8),'day €'+day(o))
  console.log(k.name+' · €'+k.goal+' · up to '+lastsOf(k)+' days · the worst of all '+per(f.worst));line('careful',f.safe);line('bold in everything',f.bold);line('bold, looked over each day',oddsOf(k.id,allPicks(k.id).at(-1),1))
  for(const g of keys)line('only '+g+' bold',oddsOf(k.id,{[g]:1}))
}
