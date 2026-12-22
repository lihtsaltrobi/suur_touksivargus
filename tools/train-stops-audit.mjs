// B1840: every stop of every Vikerrong train as the game has it: how far the nearest door is from the platform, how many
// doors are at it, whether they open on its side, the gap between the cars and the edge, and whether the way there keeps
// to the rails: its sharpest turn, its longest piece without a mapped rail within a metre. Then the trains that stand on
// one platform track at the same time.
//   node tools/train-stops-audit.mjs [trains.json]
import {readFileSync} from 'node:fs'
import {lines} from '../public/transit.js'
import {stations,measure,meetings,continuity} from '../server/train-stops.mjs'
const routes=lines(JSON.parse(readFileSync(process.argv[2]||new URL('../server/trains.json',import.meta.url))).routes)
let bad=0
const m=v=>v===Infinity?'   -':v.toFixed(2)
for(const r of routes){
  const c=continuity(r);console.log(`${r.ref} ${r.names[0]} → ${r.to}`)
  r.names.forEach((name,i)=>{
    const q=measure(r,i,stations.find(s=>s.label===name)),wrong=!q.at||!q.right||q.least<.05||q.least>.25||c[i].kink>20||c[i].gap>0;if(wrong)bad++
    console.log(' ',name.padEnd(11),'door',m(q.away).padStart(6),'m  doors at the platform',String(q.at).padStart(2)+'/'+q.doors.length,q.right?' right side':' WRONG SIDE',' edge gap',m(q.least).padStart(6),' way here: turn',c[i].kink.toFixed(1).padStart(5)+'°','off the rails',c[i].gap.toFixed(0).padStart(4),'m',wrong?' !':'')
  })
}
const both=meetings(routes);console.log(both.length?'on one platform track at the same time:':'no two trains on one platform track at the same time')
for(const q of both)console.log(' ',q.station,'·',q.a,'·',q.b,'·',q.seconds,'s')
console.log(bad?bad+' stops are not right':'all stops are right');process.exitCode=bad?1:0
