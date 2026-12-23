// Counts road bridges the drawn ground stands over, in all of Estonia (found in B1927, not yet solved).
//   node dev/bridge-ends.mjs --json ends.json; node dev/bridge-buried.mjs ends.json
import {pageTile} from './page-tile.mjs'
import {deck,road,terrain} from '../public/streets.js'
import {readFileSync} from 'node:fs'
const src=JSON.parse(readFileSync(process.argv[2])),pts=[]
const walk=v=>{if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object'){if(Number.isFinite(v.x)&&Number.isFinite(v.z))pts.push([v.x,v.z]);else if(Array.isArray(v.at)&&v.at.length===2&&v.at.every(Number.isFinite))pts.push(v.at);Object.values(v).forEach(walk)}}
walk(src)
const tiles=new Set(pts.map(p=>p.map(c=>Math.round(c/300)).join()));const out=[]
console.log('points',pts.length,'tiles',tiles.size)
for(const key of tiles){const [i,j]=key.split(',').map(Number);let t;try{t=await pageTile(i,j)}catch{continue}
 for(const w of t.ways)if(w.bridge&&w.width>=4&&!w.passage){let bad=0,n=0,most=0,where
  for(let k=1;k<w.line.length;k++){const [p,q]=[w.line[k-1],w.line[k]],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=(q[1]-p[1])/l,nz=-(q[0]-p[0])/l
  for(let s=0;s<=l;s+=1)for(let o=-w.width/2+.3;o<=w.width/2;o+=1){const X=p[0]+(q[0]-p[0])*s/l+nx*o,Z=p[1]+(q[1]-p[1])*s/l+nz*o;if(Math.round(X/300)!==i||Math.round(Z/300)!==j)continue
   const h=deck(t,X,Z,w)??road(t,X,Z)??terrain(t,X,Z),g=terrain(t,X,Z);n++;if(g>h+.08){bad++;if(g-h>most){most=g-h;where=[X,Z]}}}}
  if(bad)out.push({most:+most.toFixed(2),bad,n,at:where.map(c=>+c.toFixed(1)),name:w.name})}}
out.sort((a,b)=>b.bad-a.bad);console.log('bridges with ground over them',out.length,'samples',out.reduce((s,o)=>s+o.bad,0),'over .3 m',out.filter(o=>o.most>.3).length)
for(const o of out.slice(0,25))console.log(o.most,o.bad+'/'+o.n,o.at.join(),o.name||'')
process.exit(0)
