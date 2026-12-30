// B1927: every end of Estonia's road bridges and measured decks: how high the step is where the street goes on, by the
// heights the page draws the streets at (streets.js on()) and one drives on. Joints: a point two car ways share, one of
// them a bridge or on a measured deck. Breaks: a step inside one way, where a deck lets go of it. Each on the middle of
// the street and by both its edges. --streets writes the height of every car street, bridge and path in those tiles every
// 5 m; --against reads such a file from another version and tells what moved. Plain node; asks Maa-amet for the ground.
// node dev/bridge-ends.mjs [--towns | --measured] [--box i0,j0,i1,j1] [--top 20] [--json out.json] [--streets out.json] [--against old.json]
// --measured: only the tiles a measured deck of server/grades.json or bridge-decks.json touches
import {readFileSync,writeFileSync} from 'node:fs'
import {archiveTiles,ruralTiles,measuredLines,closeCaches} from '../server/geo.mjs'
import {carrier,abutment} from '../public/grades.js'
import {datum,deck,road,terrain} from '../public/streets.js'
import {pageTile} from './page-tile.mjs'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const box=opt('box',null)?.split(',').map(Number),top=+opt('top',20),tiles=new Set(),tileOf=(x,z)=>Math.round(x/300)+','+Math.round(z/300)
const car=w=>w.width>=4&&!w.passage&&w.line?.length>1,least=.03
for await(const [i,j,t] of archiveTiles(argv.includes('--towns')?[]:ruralTiles()))if((!box||i>=box[0]&&i<=box[2]&&j>=box[1]&&j<=box[3])&&t.ways?.some(w=>car(w)&&w.bridge))tiles.add(i+','+j)
if(argv.includes('--measured')){
  const near=new Set(measuredLines.filter(g=>g.kind==='deck'&&g.width>=5).flatMap(g=>g.line.map(p=>tileOf(...p))))
  tiles.clear();for(const k of near)tiles.add(k)
}
const joints=[],breaks=[],streets={},todo=[...tiles],total=todo.length
let left=0,dry=0
async function one(key){
  const t=await pageTile(...key.split(',').map(Number))
  if(!t){dry++;return}
  const H=(w,x,z)=>deck(t,x,z,w)??road(t,x,z)??terrain(t,x,z),on=(w,x,z)=>t.grades.length?carrier(t.grades,w)??abutment(t.grades,w,x,z):null
  const ways=t.ways.filter(car),at=new Map()
  for(const w of ways)w.line.forEach((p,k)=>{if(tileOf(...p)!==key)return;const q=p.map(v=>v.toFixed(1)).join();if(!at.has(q))at.set(q,{p,l:[]});if(!at.get(q).l.some(o=>o.w===w))at.get(q).l.push({w,k})})
  for(const {p,l} of at.values()){
    if(l.length<2||!l.some(({w})=>w.bridge||on(w,...p)))continue
    // Past the joint by a hand's breadth on each way, where its own height holds.
    const h=l.map(({w,k})=>{const q=w.line[k+1]||w.line[k-1],d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return H(w,p[0]+(q[0]-p[0])*.02/d,p[1]+(q[1]-p[1])*.02/d)})
    const hi=Math.max(...h),lo=Math.min(...h)
    joints.push({x:p[0],z:p[1],step:hi-lo,name:l.map(o=>o.w.name).find(Boolean)||'',measured:l.some(({w})=>{const g=on(w,...p);return g&&!g.default}),over:l.some(({w})=>w.bridge&&!on(w,...p))})
  }
  for(const w of ways){
    let s=0
    for(let k=1;k<w.line.length;k++){
      const [a,b]=[w.line[k-1],w.line[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/.5)||1,ux=(b[0]-a[0])/(l||1),uz=(b[1]-a[1])/(l||1)
      if(!t.grades.length&&!w.bridge)continue
      for(const o of [0,w.width/2-.3,.3-w.width/2]){
        const f=d=>H(w,a[0]+ux*d-uz*o,a[1]+uz*d+ux*o)
        let last=f(.01)
        for(let e=1;e<=n;e++){
          let c=.01+(l-.02)*(e-1)/n,d=.01+(l-.02)*e/n,p=last,q=last=f(d)
          if(Math.abs(q-p)<least)continue
          while(d-c>.004){const m=(c+d)/2,h=f(m);if(Math.abs(h-p)>Math.abs(q-h)){d=m;q=h}else{c=m;p=h}}
          const x=a[0]+ux*c-uz*o,z=a[1]+uz*c+ux*o
          if(Math.abs(q-p)>least&&tileOf(x,z)===key&&!breaks.some(r=>r.edge===!!o&&Math.hypot(r.x-x,r.z-z)<6&&(r.step=Math.max(r.step,Math.abs(q-p)))))breaks.push({x,z,step:Math.abs(q-p),name:w.name||'',edge:!!o})
        }
      }
      s+=l
    }
  }
  if(opt('streets',null)||opt('against',null))for(const w of t.ways)if(!w.passage&&w.line?.length>1)for(let k=1,s=0;k<w.line.length;k++){
    const [a,b]=[w.line[k-1],w.line[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1])
    for(let e=Math.ceil(s/5)*5-s;e<l;e+=5){const x=a[0]+(b[0]-a[0])*e/l,z=a[1]+(b[1]-a[1])*e/l;if(tileOf(x,z)===key)streets[(w.bridge?'b':w.width<4?'p':'s')+x.toFixed(1)+','+z.toFixed(1)]=+(H(w,x,z)+datum).toFixed(2)}
    s+=l
  }
}
await Promise.all(Array.from({length:4},async()=>{for(let k;k=todo.pop();){await one(k).catch(e=>{dry++;console.warn(k,e.message)});if(++left%200===0)console.error(left+' of '+total+' tiles')}}))
const say=(what,l)=>{
  const bad=l.filter(q=>q.step>least)
  console.log(`${what}: ${l.length}, a step over 3 cm ${bad.length}, over 10 cm ${l.filter(q=>q.step>.1).length}, over 30 cm ${l.filter(q=>q.step>.3).length}, over 1 m ${l.filter(q=>q.step>1).length}`)
  if(bad.length)console.log('  '+bad.sort((a,b)=>b.step-a.step).slice(0,top).map(q=>`${q.step.toFixed(2)} ${q.x.toFixed(0)},${q.z.toFixed(0)} ${q.name}`).join(' · '))
}
say('ends on measured decks',joints.filter(q=>q.measured));say('ends of other road bridges',joints.filter(q=>!q.measured));say('steps inside a street',breaks)
console.log(`${total} tiles, ${dry} without ground`)
if(opt('json',null))writeFileSync(opt('json'),JSON.stringify({joints,breaks}))
if(opt('streets',null))writeFileSync(opt('streets'),JSON.stringify(streets))
if(opt('against',null)){
  const old=JSON.parse(readFileSync(opt('against'))),moved=[]
  for(const [k,h] of Object.entries(streets))if(old[k]!==undefined&&Math.abs(h-old[k])>.02)moved.push([k,h-old[k]])
  for(const [c,what] of [['s','streets'],['b','bridges'],['p','paths']]){
    const l=moved.filter(m=>m[0][0]===c).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])),all=Object.keys(streets).filter(k=>k[0]===c).length
    console.log(`${what} moved: ${l.length*5} of ${all*5} m (up ${l.filter(m=>m[1]>0).length*5}, down ${l.filter(m=>m[1]<0).length*5}; over .1 m ${l.filter(m=>Math.abs(m[1])>.1).length*5}, over .5 m ${l.filter(m=>Math.abs(m[1])>.5).length*5}, over 2 m ${l.filter(m=>Math.abs(m[1])>2).length*5})`)
    if(l.length)console.log('  '+l.filter((m,n)=>!l.slice(0,n).some(q=>{const [a,b]=q[0].slice(1).split(','),[x,z]=m[0].slice(1).split(',');return Math.hypot(a-x,b-z)<150})).slice(0,top).map(m=>`${m[1]>0?'+':''}${m[1].toFixed(2)} ${m[0].slice(1)}`).join(' · '))
  }
}
closeCaches();process.exit(0)
