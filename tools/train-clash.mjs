// B1875: the whole network second by second over one full cycle of the timetable: every two trains, of either kind, that
// are on one piece of track or pass through each other. node tools/train-clash.mjs [trains.json]
import {readFileSync} from 'node:fs'
import {lines} from '../public/transit.js'
import {stops as stations} from '../public/rail-stops.js'
import {clashes,hour} from '../server/train-clash.mjs'
const routes=lines(JSON.parse(readFileSync(process.argv[2]||new URL('../server/trains.json',import.meta.url))).routes)
const list=clashes(routes)
for(const q of list){
  const [d,s]=stations.map(s=>[Math.hypot(s.x-q.x,s.z-q.z),s.label]).sort((a,b)=>a[0]-b[0])[0]
  console.log(' ',q.a,'·',q.b,'·',d<400?s:(d/1000).toFixed(1)+' km from '+s,'·',q.seconds,'s from',q.from,q.moving?'':'(both standing)')
}
console.log(list.length?list.length+' places where two trains meet on one track':'no two trains meet on one track in '+hour+' s');process.exitCode=list.length?1:0
