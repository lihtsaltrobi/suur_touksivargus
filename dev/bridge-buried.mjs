// B1939: road bridges the drawn ground stands over, in all of Estonia, by the kind of deck they have, and the room between
// each and the streets (4 m and wider) and railways that cross under it.
//   node dev/bridge-ends.mjs --json ends.json; node dev/bridge-buried.mjs ends.json [--top 25] [--json out.json] [--against old.json]
import {readFileSync,writeFileSync} from 'node:fs'
import {pageTile} from './page-tile.mjs'
import {crossed} from '../server/bridge-levels.mjs'
import {carrier} from '../public/grades.js'
import {deck,road,terrain,railHeight} from '../public/streets.js'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]},top=+opt('top',25)
const {joints,breaks}=JSON.parse(readFileSync(argv[0])),todo=[...new Set([...joints,...breaks].map(p=>Math.round(p.x/300)+','+Math.round(p.z/300)))]
const out=[],rooms={}
for(const key of todo){
  const [i,j]=key.split(',').map(Number),t=await pageTile(i,j).catch(()=>null)
  if(!t)continue
  const here=(x,z)=>Math.round(x/300)===i&&Math.round(z/300)===j,H=(w,x,z)=>deck(t,x,z,w)??road(t,x,z)??terrain(t,x,z)
  for(const w of t.ways)if(w.bridge&&w.width>=4&&!w.passage){
    let bad=0,n=0,most=0,where
    for(let k=1;k<w.line.length;k++){
      const [p,q]=[w.line[k-1],w.line[k]],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=(q[1]-p[1])/l,nz=-(q[0]-p[0])/l
      for(let s=0;s<=l;s+=1)for(let o=.3-w.width/2;o<=w.width/2;o+=1){
        const x=p[0]+(q[0]-p[0])*s/l+nx*o,z=p[1]+(q[1]-p[1])*s/l+nz*o
        if(!here(x,z))continue
        const gap=terrain(t,x,z)-H(w,x,z);n++
        if(gap>.08){bad++;if(gap>most){most=gap;where=[x,z]}}
      }
    }
    const g=carrier(t.grades,w)
    if(bad)out.push({most:+most.toFixed(2),bad,n,at:where.map(c=>+c.toFixed(1)),name:w.name,kind:g?g.default?'default':g.ramp?'ramp':'measured':'plain'})
    const add=(line,h,what)=>{for(const [x,z] of crossed(w.line,line))if(here(x,z))rooms[what+x.toFixed(0)+','+z.toFixed(0)]=+(H(w,x,z)-h(x,z)).toFixed(2)}
    for(const o of t.ways)if(!o.bridge&&!o.passage&&o.width>=4&&!o.line.some(p=>w.line.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<.6)))add(o.line,(x,z)=>H(o,x,z),'s')
    for(const l of t.rails||[])add(l.line||l,(x,z)=>railHeight(t,x,z)??terrain(t,x,z),'r')
  }
}
console.log('bridges with ground over them',out.length,'samples',out.reduce((s,o)=>s+o.bad,0),'over .3 m',out.filter(o=>o.most>.3).length)
for(const k of ['plain','default','measured','ramp']){const l=out.filter(o=>o.kind===k);if(l.length)console.log(' ',k,l.length,'over .3 m',l.filter(o=>o.most>.3).length)}
for(const o of out.sort((a,b)=>b.most-a.most).slice(0,top))console.log(' ',o.most,o.kind,o.bad+'/'+o.n,o.at.join(),o.name||'')
for(const [c,what] of [['s','streets'],['r','railways']]){
  const l=Object.entries(rooms).filter(e=>e[0][0]===c),n=m=>l.filter(e=>e[1]<m).length
  console.log(`${what} under them: ${l.length}, less than 4.5 m of room ${n(4.5)}, less than 3 m ${n(3)}, less than 1 m ${n(1)}`)
}
if(opt('against',null)){
  const old=JSON.parse(readFileSync(opt('against'))).rooms,l=Object.entries(rooms).filter(([k,v])=>old[k]!==undefined&&Math.abs(v-old[k])>.05)
  console.log(`room changed at ${l.length}: more ${l.filter(([k,v])=>v>old[k]).length}, less ${l.filter(([k,v])=>v<old[k]).length}`)
  console.log('  '+l.filter(([k,v])=>v<old[k]).sort((a,b)=>a[1]-old[a[0]]-b[1]+old[b[0]]).slice(0,top).map(([k,v])=>`${old[k]} -> ${v} ${k}`).join(' · '))
}
if(opt('json',null))writeFileSync(opt('json'),JSON.stringify({buried:out,rooms}))
process.exit(0)
