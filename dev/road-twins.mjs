// B2448: the carriageways of divided roads that lie on each other: two lines of one name side by side, whose halves of asphalt together reach over
// the distance between them, ramps aside. Where they come together at an end they have to, so nothing within JOIN metres of a common point counts.
//   node --max-old-space-size=3500 dev/road-twins.mjs [--old (the widths without server/road-sections.bin.gz)] [--json FILE] [--most 20]
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {RAMP} from '../public/road-section-rules.js'
const JOIN=40,APART=40,STEP=10
// ways: [{line, width, name}]; the stretches where one lies on its twin: {x, z, name, wide, other, gap, metres}, gap the least distance of the lines.
export function twins(ways){
  const grid=new Map(),C=40,out=[];let pairs=0
  const lot=(x,z)=>Math.floor(x/C)*1e5+Math.floor(z/C)
  ways.forEach((w,n)=>{if(!w.name||w.width<5)return;for(let k=1;k<w.line.length;k++){const [a,b]=w.line[k-1],[c,d]=w.line[k],l=Math.hypot(c-a,d-b);if(l<.1)continue;const e=[n,a,b,(c-a)/l,(d-b)/l,l],s=new Set();for(let g=0,m=Math.ceil(l/20);g<=m;g++)for(const p of [-APART,0,APART])for(const q of [-APART,0,APART])s.add(lot(a+(c-a)*g/m+p,b+(d-b)*g/m+q));for(const k of s){const l=grid.get(k);if(l)l.push(e);else grid.set(k,[e])}}})
  ways.forEach((w,n)=>{
    if(!w.name||w.width<5)return
    let all=0;const on=new Map()
    for(let k=1;k<w.line.length;k++){
      const [a,b]=w.line[k-1],[c,d]=w.line[k],l=Math.hypot(c-a,d-b);if(l<.1)continue
      const ux=(c-a)/l,uz=(d-b)/l,m=Math.ceil(l/STEP)
      for(let g=0;g<m;g++){
        const x=a+ux*l*(g+.5)/m,z=b+uz*l*(g+.5)/m;let best=null
        for(const [o,p,q,u,v,L] of grid.get(lot(x,z))||[]){
          if(o===n||ways[o].name!==w.name||Math.abs(u*ux+v*uz)<.94)continue
          const t=(x-p)*u+(z-q)*v;if(t<0||t>L)continue
          const gap=Math.abs((x-p)*v-(z-q)*u);if(gap>2.5&&gap<APART&&(!best||gap<best[0]))best=[gap,o]
        }
        if(!best)continue
        all+=l/m;const o=ways[best[1]];if((w.width+o.width)/2<=best[0]+.05)continue
        if([w.line[0],w.line.at(-1)].some(p=>Math.hypot(p[0]-x,p[1]-z)<JOIN&&o.line.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<8)))continue
        const e=on.get(best[1])||{x:Math.round(x),z:Math.round(z),name:w.name,wide:w.width,other:o.width,gap:99,metres:0};e.metres+=l/m;e.gap=Math.min(e.gap,best[0]);on.set(best[1],e)
      }
    }
    pairs+=all;for(const e of on.values())if(e.metres>=20)out.push(e)
  })
  return {metres:pairs,on:out.sort((a,b)=>b.metres-a.metres)}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const has=n=>process.argv.includes('--'+n),arg=(n,d)=>{const k=process.argv.indexOf('--'+n);return k>0?process.argv[k+1]:d}
  process.env.OFFLINE='1';if(has('old'))process.env.NO_ROAD_SECTIONS='1'
  const {archiveTiles,ruralTiles,mapWays}=await import('../server/geo.mjs'),all=new Map();let n=0
  for await(const [i,j] of archiveTiles(ruralTiles())){
    for(const w of await mapWays(i,j))if(w.width>=5&&w.name&&w.line.length>1&&w.sec!==RAMP){const k=w.line[0]+';'+w.line.at(-1)+';'+w.line.length;if(!all.has(k))all.set(k,{line:w.line,width:w.width,name:w.name,sec:w.sec||0})}
    if(++n%40000===0)console.error(n+' tiles')
  }
  const r=twins([...all.values()]),sum=r.on.reduce((s,e)=>s+e.metres,0)
  console.log((r.metres/1000).toFixed(0)+' km of carriageways with a twin; '+r.on.length+' stretches, '+(sum/1000).toFixed(1)+' km lie on it')
  for(const e of r.on.slice(0,+arg('most',20)))console.log('  '+e.x+','+e.z+'  '+Math.round(e.metres)+' m  '+e.wide+' and '+e.other+', '+e.gap.toFixed(1)+' apart  '+e.name)
  if(arg('json'))writeFileSync(arg('json'),JSON.stringify(r.on))
  process.exit()
}
