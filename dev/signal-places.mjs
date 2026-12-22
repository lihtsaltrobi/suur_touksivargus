// B1767: counts the traffic light poles of a tile's junctions that stand on a carriageway, and those doubled (the same
// kind and way within 4 m), as jams-rules.js places them and after signal-places-rules.js settle().
// node dev/signal-places.mjs [tiles as i,j;i,j]
import {data} from '../server/geo.mjs'
import {network} from '../public/traffic.js'
import {unpack} from '../public/rounds.js'
import {stopLines} from '../public/jams-rules.js'
import {plan} from '../public/crossings-rules.js'
import {asphalt,kerbs} from '../public/streets.js'
import {settle} from '../public/signal-places-rules.js'

const tiles=(process.argv[2]||'2,-1;3,-1;3,0;4,0;4,-1;-2,4;-2,5;-3,4;-3,5;2,4;1,4;5,0;12,5;13,6;-1,2;0,2').split(';').map(s=>s.split(',').map(Number))
const items=l=>[...new Set(l)].flatMap(s=>[...s.arms.filter(a=>a.pole&&!a.off).map(a=>({kind:'car',...a.pole})),...(s.walks||[]).map(h=>({kind:'walk',...h}))])
const sum={}
for(const [i,j] of tiles){
  const t=await data('tile',i,j);t.x=i*300;t.z=j*300;t.beyond=t.beyond.map(unpack)
  const own=(x,z)=>Math.round(x/300)===i&&Math.round(z/300)===j,all=[...t.ways,...t.reach],under=asphalt(all)
  const lit=stopLines(network([...all,...t.beyond]),(x,z)=>Math.abs(x-t.x)<200&&Math.abs(z-t.z)<200),mine=lit.filter(s=>own(s.x,s.z))
  const c=plan(kerbs(t).zebras,lit,own,under)
  const count=when=>{
    const l=items([...mine,...c.lights]),o=sum[when]??={car:0,walk:0,road:0,twin:0,dark:0}
    for(const p of l){
      o[p.kind]++
      if(under(p.x,p.z,{bridge:p.over},0))o.road++
      if(l.some(q=>q!==p&&q.kind===p.kind&&Math.hypot(q.x-p.x,q.z-p.z)<4&&Math.cos(q.a-p.a)>.7))o.twin++
    }
    // Ways in whose drivers see no light within 25 m of their line.
    for(const s of [...mine,...c.lights])for(const a of s.arms)if(!items([...lit,...c.lights]).some(q=>q.kind==='car'&&Math.cos(q.a-a.pole.a)>.6&&Math.hypot(q.x-a.line.x,q.z-a.line.z)<25))o.dark++
  }
  count('before');settle([...lit,...c.lights],under,c.walks);count('after')
}
console.log('tiles',tiles.length);console.table(sum)
process.exit(0)
