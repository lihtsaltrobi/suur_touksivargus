// B1963: node tools/tidy-oldtown.mjs [in.json.gz] [out.json.gz] gives the packed old town (server/oldtown.json.gz) whole roofs:
// oldtown-roofs.mjs says how. tools/pack-oldtown.mjs does the same to what it packs; this one is for a file packed before that
// (the raw one is in git: git show a7f633fb:server/oldtown.json.gz). Tidying a tidy file again changes little, but use the raw one.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {covers,kinds,spires,unpack,frontTone,roofTone} from '../public/oldtown-rules.js'
import {packFar,NARROW} from '../public/oldtown-far-rules.js'
import {DATUM} from '../public/skyline-rules.js'
import {ARCH,arched,lining,runs,under} from './oldtown-arches.mjs'
import {roofed,shell,surface,inside,at,areaOf,outline,RULES} from './oldtown-roofs.mjs'

// The mapped paths by the houses whose plan is taken from their roof (tools/oldtown-ways.mjs writes them).
export const mapped=()=>JSON.parse(readFileSync(new URL('./oldtown-ways.json',import.meta.url),'utf8')).ways
const ringOf=f=>Array.from({length:f.length/2},(_,i)=>[f[i*2]/10,f[i*2+1]/10])
const triangles=r=>Array.from({length:r.length/10},(_,i)=>[0,1,2].map(k=>r.slice(i*10+1+k*3,i*10+4+k*3).map(v=>v/10)))
// Heights to the centimetre, places to the millimetre: rounded to a decimetre, a slope bent at every corner.
const mm=v=>Math.round(v*100)/100,cm=v=>Math.round(v*100)/10
// The roof of a neighbour of house o at a point (from o's own middle, over its floor), or undefined.
const nextOf=(all,o)=>(u,v)=>{
  let y;const x=u+o.x,z=v+o.z
  for(const q of all){
    if(q===o||Math.abs(q.x-x)>q.r||Math.abs(q.z-z)>q.r||!q.plans.some(l=>inside(l,x-q.x,z-q.z)))continue
    const t=q.top(x-q.x,z-q.z);if(t!==undefined)y=Math.max(y??-Infinity,t+q.floor-o.floor)
  }
  return y
}
// tiles: the packed file's {tile: [house, …]}. Changes the houses' walls, gables and roofs in place. Returns what it did.
// ways: [{width, line}] in world metres: where one runs through a house whose plan is new here, the house has an arch over it.
export function tidy(tiles,ways=mapped()){
  const redrawn=[],flat=l=>(areaOf([l])>0?l:[...l].reverse()).flatMap(p=>p.map(v=>Math.round(v*10)))
  const all=Object.entries(tiles).flatMap(([tile,l])=>l.filter(h=>h[3]!==null).map(h=>[tile,h])).map(([tile,h])=>{
    const [kind,,x,floor,z,lines,holes,,,roofs]=h,tris=triangles(roofs)
    let plans=lines.map((f,i)=>[ringOf(f),...(holes[i]||[]).map(ringOf)])
    const planned=plans.reduce((s,p)=>s+Math.abs(areaOf([p[0]]))-p.slice(1).reduce((s,l)=>s+Math.abs(areaOf([l])),0),0)
    const covered=tris.reduce((s,[p,q,r])=>s+Math.abs((q[0]-p[0])*(r[2]-p[2])-(r[0]-p[0])*(q[2]-p[2]))/2,0)
    let arches=null
    if(covered>planned*1.25&&covered>planned+15){ // the packed plan is a yard, not the house: take it from the roof
      const xs=tris.flat().map(p=>p[0]),zs=tris.flat().map(p=>p[2]),corners=[];for(let i=0;i<h[7].length;i+=7)if(h[7][i+4]<5||h[7][i+6])corners.push([h[7][i]/10,h[7][i+1]/10],[h[7][i+2]/10,h[7][i+3]/10])
      const loops=outline(surface(tris),[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],corners),sign=Math.sign(areaOf([loops[0]]))
      plans=loops.filter(l=>areaOf([l])*sign>0).map(l=>[l,...loops.filter(o=>areaOf([o])*sign<0&&inside([l],...o[0]))])
      plans=plans.map(p=>p.map((l,i)=>areaOf([l])>0===!i?l:[...l].reverse()))
      const near=ways.map(w=>({width:w.width,line:w.line.map(([u,v])=>[u-x,v-z])}));arches=plans.map(p=>arched(p,near))
      // It begins at a corner in the tile that holds the house.
      const left=arches.flatMap(a=>a.plans),home=p=>p[0].findIndex(c=>[c[0]+x,c[1]+z].map(v=>Math.round(v/300)).join()===tile)
      left.sort((p,q)=>(home(p)<0)-(home(q)<0));for(const p of left){const k=home(p);if(k>0)p[0]=[...p[0].slice(k),...p[0].slice(0,k)]}
      h[5]=left.map(p=>flat(p[0]));h[6]=left.map(p=>p.slice(1).map(flat));h.whole=plans // (not packed: for far())
      redrawn.push([x|0,z|0,planned|0,covered|0]);if(!arches.some(a=>a.open.length))arches=null
    }
    const o={h,x,z,floor,plans,arches,r:Math.max(...plans.flat(2).map(p=>Math.hypot(...p))),top:surface(tris)}
    const m=plans.map(p=>roofed(p,tris))
    // The towers of the wall are round and pointed: they stay as they are; its gatehouses and passages are houses.
    // So does what no few slopes describe (the domes of Nevski).
    if(kind!==kinds.fort&&m.every(o=>o.error<2.5)||kind===kinds.fort&&h[9].every((v,i)=>i%10%3!==2||i%10===0||v<160)&&m.every(o=>o.error<.35))o.models=m
    if(o.models)o.top=(u,v)=>{for(const m of o.models)for(const p of m.parts)if(inside(p.loops,u,v))return at(p.plane,u,v)}
    return o
  })
  let count=0
  for(const o of all){
    const {h}=o,over=nextOf(all,o)
    if(!o.models){ // a wall tower keeps its own shape; its fire walls go down to the neighbours' new roofs
      const w=h[7];for(let i=0;i<w.length;i+=7)if(w[i+6]){const [a,b,c,d]=w.slice(i,i+4).map(v=>v/10),l=Math.hypot(c-a,d-b)||1,n=[(d-b)/l,(a-c)/l];let low=w[i+4]/10;for(const t of [.1,.5,.9])for(const s of [.4,-.4]){const y=over(a+(c-a)*t+n[0]*s,b+(d-b)*t+n[1]*s);if(y!==undefined)low=Math.min(low,y-.3)}w[i+4]=Math.max(0,cm(low))}
      continue
    }
    const area=[0,0,0,0];triangles(h[9]).forEach(([p,q,r],i)=>area[h[9][i*10]]+=Math.abs((q[0]-p[0])*(r[2]-p[2])-(r[0]-p[0])*(q[2]-p[2])))
    const main=[0,1,2].reduce((a,b)=>area[b]>area[a]?b:a,0),walls=[],gables=[],roofs=[]
    const low=Math.min(...o.models.flatMap(m=>m.parts.flatMap(p=>p.loops.flat().map(q=>at(p.plane,...q)))))
    // A church tower ends where its spire is turned on it (oldtown-rules.js).
    const caps=spires.filter(s=>s.cut&&Math.hypot(s.x-o.x,s.z-o.z)<o.r+20),top=(x,y,z)=>caps.reduce((y,s)=>Math.hypot(x+o.x-s.x,z+o.z-s.z)<s.clear?Math.min(y,s.cut):y,y)
    const wall=(a,b,l,t,blind)=>walls.push(mm(a[0]*10),mm(a[1]*10),mm(b[0]*10),mm(b[1]*10),cm(l),cm(Math.min(top(a[0],t,a[1]),top(b[0],t,b[1]))),blind)
    const open=(x,z)=>o.arches.some(a=>under(a,x,z))
    if(o.arches)for(const a of o.arches){
      const {sides,ceiling}=lining(a);for(const [p,q] of sides)wall(p,q,0,ARCH.high,1)
      for(const t of ceiling)roofs.push(covers.flat,...t.flatMap(([x,z])=>[mm(x*10),ARCH.high*10,mm(z*10)]))
    }
    o.models.forEach(m=>shell(m,over,{
      wall(a,b,l,t,blind){
        if(!o.arches||l>=ARCH.high)return wall(a,b,l,t,blind)
        const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/L*.12,-(b[0]-a[0])/L*.12],at=k=>a.map((v,c)=>v+(b[c]-v)*k)
        for(const [s,e,free] of runs(a,b,(x,z)=>open(x-n[0],z-n[1])||open(x+n[0],z+n[1])))if(!free)wall(at(s),at(e),l,t,blind);else if(t>ARCH.high+.2)wall(at(s),at(e),ARCH.high,t,blind)
      },
      step:(...t)=>roofs.push(main,...t.flatMap(([x,y,z])=>[mm(x*10),mm(top(x,y,z)*10),mm(z*10)])),
      gable:(...t)=>gables.push(...t.flatMap(([x,y,z])=>[mm(x*10),mm(top(x,y,z)*10),mm(z*10)])),
      roof:(flat,...t)=>roofs.push(flat?covers.flat:main,...t.flatMap(([x,y,z])=>[mm(x*10),mm(top(x,y,z)*10),mm(z*10)]))}))
    h[7]=walls;h[8]=gables;h[9]=roofs;o.low=low;count++
  }
  return {count,replanned:redrawn,errors:all.filter(o=>o.models).map(o=>[o.models[0].error,o.x|0,o.z|0,o.models[0].parts.length])}
}
// The same houses for far off (public/oldtown-far.bin, oldtown-far-rules.js): a plan without its small corners, only the big slopes.
const COARSE={...RULES,grid:.75,cut:60,share:.06,small:25,most:6}
export function far(tiles){
  const off=(p,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v||1)));return Math.hypot(p[0]-a[0]-t*u,p[1]-a[1]-t*v)}
  const plain=l=>{l=[...l];for(;l.length>4;){let k=-1,least=1.7;l.forEach((p,i)=>{const d=off(p,l.at(i-1),l[(i+1)%l.length]);if(d<least){least=d;k=i}});if(k<0)break;l.splice(k,1)}return l}
  const all=Object.values(tiles).flat().filter(h=>h[3]!==null).map(h=>{
    const u=unpack(h),tris=triangles(h[9]),plans=(h.whole??h[5].map((f,i)=>[ringOf(f),...(h[6][i]||[]).map(ringOf)])).map(p=>p.filter((l,i)=>!i||Math.abs(areaOf([l]))>40).map(plain)).filter(p=>Math.abs(areaOf([p[0]]))>12)
    // A slim tall tower stays the pointed box it is in skyline.bin.
    if(!plans.length||h[0]===kinds.fort&&u.top>=NARROW)return null
    const top=surface(tris),models=plans.map(p=>roofed(p,tris,COARSE))
    return {h,u,x:u.x,z:u.z,floor:u.floor,plans,models,r:Math.max(...plans.flat(2).map(p=>Math.hypot(...p))),top:(x,z)=>{for(const m of models)for(const p of m.parts)if(inside(p.loops,x,z))return at(p.plane,x,z)}}
  }).filter(Boolean)
  return packFar(all.map(o=>{
    const over=nextOf(all,o),walls=[],roofs=[],area=[0,0,0,0]
    triangles(o.h[9]).forEach(([p,q,r],i)=>area[o.h[9][i*10]]+=Math.abs((q[0]-p[0])*(r[2]-p[2])-(r[0]-p[0])*(q[2]-p[2])))
    const main=[0,1,2].reduce((a,b)=>area[b]>area[a]?b:a,0),put={
      wall(a,b,l,h){if(h-l>.6){this.gable([a[0],l,a[1]],[b[0],l,b[1]],[b[0],h,b[1]]);this.gable([a[0],l,a[1]],[b[0],h,b[1]],[a[0],h,a[1]])}},
      step(p,q,r){const u=q.map((v,k)=>v-p[k]),v=r.map((v,k)=>v-p[k]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>=4)roofs.push([[p,q,r],false])},
      gable(p,q,r){
        const u=q.map((v,k)=>v-p[k]),v=r.map((v,k)=>v-p[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
        if(Math.hypot(...n)<4)return // a sliver nobody sees from there
        walls.push(n[0]*this.out[0]+n[2]*this.out[1]>0?[p,q,r]:[p,r,q])
      },
      roof(flat,p,q,r){const up=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]);if(Math.abs(up)>.8)roofs.push([up>0?[p,q,r]:[p,r,q],flat&&Math.abs(up)>50])}
    }
    for(const m of o.models)shell(m,over,put)
    return {x:o.x,z:o.z,y:o.floor-DATUM,wall:frontTone(o.u),roof:roofTone(o.u,main),kind:o.h[0],walls,roofs}
  }))
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const file=new URL('../server/oldtown.json.gz',import.meta.url),[src=file,out=file]=process.argv.slice(2)
  const data=JSON.parse(gunzipSync(readFileSync(src))),sum=(i,n)=>Object.values(data.tiles).flat().reduce((s,h)=>s+h[i].length/n,0),say=()=>`${sum(7,7)} walls, ${sum(8,9)} gable and ${sum(9,10)} roof triangles`
  const was=say(),{count,errors,replanned}=tidy(data.tiles),bytes=gzipSync(JSON.stringify(data),{level:9});writeFileSync(out,bytes)
  const {bytes:raw,triangles:n}=far(data.tiles),small=gzipSync(raw,{level:9});writeFileSync(new URL('../public/oldtown-far.bin',import.meta.url),small);console.log(`far off: ${n} triangles, ${small.length} bytes`)
  console.log(`${count} houses: ${was} -> ${say()}, ${bytes.length} bytes; a roof is on the average ${(errors.reduce((s,e)=>s+e[0],0)/errors.length).toFixed(2)} m off the survey`)
  console.log(replanned.length+' plans taken from the roof: '+replanned.map(p=>p.join(' ')).join(', '))
  console.log(errors.sort((a,b)=>b[0]-a[0]).slice(0,8).map(e=>e.join(' ')).join('\n'))
}
