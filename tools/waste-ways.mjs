// B2108: the streets a waste firm's lorries use between its yard, its customers and the tip (public/waste-firm-places.js), as a small net of
// corners and stretches: public/waste-ways.js. The ways are the game's own, one-way streets kept.
//   node tools/waste-ways.mjs                                    writes public/waste-ways.js
//   node tools/waste-ways.mjs --check --url http://127.0.0.1:PORT   looks at every customer's bins and the yard in the built tiles
import {writeFileSync,existsSync} from 'node:fs'
const out=new URL('../public/waste-ways.js',import.meta.url),args=process.argv.slice(2)
if(!existsSync(out))writeFileSync(out,'export const nodes=[],edges=[],ends={}\n')
const P=await import('../public/waste-firm-places.js'),{archiveWays}=await import('../server/geo.mjs'),{graph,plan}=await import('../public/taxi.js')
if(args.includes('--check')){
  const {taken,lorryRoom}=await import('./waste-places.mjs'),{build}=await import('./tile-world.mjs'),from=args[args.indexOf('--url')+1],kept=new Map()
  const tile=async(x,z)=>{const k=Math.round(x/300)+','+Math.round(z/300);if(!kept.has(k)){kept.set(k,(await build(...k.split(',').map(Number),{from}))?.t);if(kept.size>4)kept.delete(kept.keys().next().value)}return kept.get(k)}
  let bad=0;const say=(p,t)=>{bad++;console.log(p+': '+t)}
  for(const p of P.places){
    const t=await tile(p.x,p.z),free=side=>Array.from({length:p.bins},(_,j)=>P.binAt({...p,side},j)).map(q=>taken(t,q.x,q.z,.36)),l=lorryRoom(t,p.lorry.x,p.lorry.z,p.lorry.a),now=free(p.side)
    if(now.some(Boolean))say(p.id,'kastide kohal on '+now.join('|')+(free(-p.side).some(Boolean)?', teisel pool samuti':', teine pool on vaba'));if(l)say(p.id,'veoki kohal on '+l)
  }
  for(let u=-14;u<=14;u+=2)for(let v=-16;v<=16;v+=2){const q=P.inYard(u,v),t=await tile(q.x,q.z),k=taken(t,q.x,q.z,.5);if(k)say('õu',u+','+v+' '+k)}
  console.log(P.places.length+' klienti'+(bad?'':', kõik vaba'));process.exit(bad?1:0)
}
const all=[];for(let i=18;i<=30;i++)for(let j=-6;j<=8;j++)for(const w of await archiveWays(i,j).catch(()=>[]))if(w.width>=3.5&&!w.foot&&!w.bike&&!w.tunnel&&!/^(track|path)$/.test(w.kind||''))all.push(w)
const g=graph(all,3.5),spots={yard:P.gate,tip:P.inYard?(await import('../public/waste-rules.js')).at(P.tip,0,13):null,...Object.fromEntries(P.places.map(p=>[p.id,p.lorry]))}
const key=p=>p[0].toFixed(1)+','+p[1].toFixed(1),links=new Map(),pts=new Map(),ends={}
const link=(a,b)=>{const p=key(a),q=key(b);if(p===q)return;pts.set(p,a);pts.set(q,b);if(!links.has(p))links.set(p,new Map());links.get(p).set(q,Math.hypot(a[0]-b[0],a[1]-b[1]))}
const {nearest}=await import('../public/taxi.js'),stand={}
for(const [k,q] of Object.entries(spots)){const n=nearest(g,q.x,q.z);console.log(k,'tänavani',Math.hypot((n.x??n.p?.[0])-q.x,(n.z??n.p?.[1])-q.z).toFixed(1))}
for(const [a,p] of Object.entries(spots))for(const [b,q] of Object.entries(spots))if(a!==b){
  const w=plan(g,p,q);if(!w){console.log(a,b,'teed ei ole');continue}
  // Every way of one place begins and ends at the same point of its street.
  stand[a]??=w.points[0];stand[b]??=w.points.at(-1);const line=[stand[a],...w.points.slice(1,-1),stand[b]]
  for(let i=1;i<line.length;i++)link(line[i-1],line[i])
}
for(const k in stand)ends[k]=key(stand[k])
// Points where nothing branches belong to the stretch.
const into=new Map();for(const [a,m] of links)for(const b of m.keys()){if(!into.has(b))into.set(b,new Set());into.get(b).add(a)}
const fixed=k=>{if(Object.values(ends).includes(k))return true;const near=new Set([...links.get(k)?.keys()||[],...into.get(k)||[]]);return near.size!==2}
const corner=[...pts.keys()].filter(fixed),index=new Map(corner.map((k,i)=>[k,i])),r1=v=>Math.round(v*10)/10,edges=[]
const slim=(l,tol=.35)=>{if(l.length<3)return l;const [a,b]=[l[0],l.at(-1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;let k=0,far=0;for(let i=1;i<l.length-1;i++){const o=Math.abs((l[i][0]-a[0])*(b[1]-a[1])-(l[i][1]-a[1])*(b[0]-a[0]))/d;if(o>far){far=o;k=i}}return far<tol?[a,b]:[...slim(l.slice(0,k+1),tol).slice(0,-1),...slim(l.slice(k),tol)]}
for(const a of corner)for(const [first,m0] of links.get(a)||[]){
  let was=a,k=first,m=m0;const line=[pts.get(a),pts.get(k)]
  while(!index.has(k)){const on=[...links.get(k)||[]].find(([q])=>q!==was);if(!on){k=null;break}m+=on[1];was=k;k=on[0];line.push(pts.get(k))}
  if(k!=null&&k!==a){const mid=slim(line).slice(1,-1).map(p=>p.map(r1));edges.push([index.get(a),index.get(k),Math.round(m),mid])}
}
// A stretch one may drive both ways is written once.
const kept=[];for(const e of edges){const back=kept.find(q=>q[0]===e[1]&&q[1]===e[0]&&q[2]===e[2]&&!q[4]&&JSON.stringify(q[3])===JSON.stringify([...e[3]].reverse()));if(back)back[4]=1;else kept.push(e)}
writeFileSync(out,`// B2108: made by tools/waste-ways.mjs from the game's own streets. nodes: corners [x, z]; edges: [from, to, metres, points between, 1 where one may drive it back as well]; ends: where
// a place's ways begin.
export const nodes=${JSON.stringify(corner.map(k=>pts.get(k).map(r1)))}
export const edges=${JSON.stringify(kept).replace(/\],\[(\d+,\d+,\d+)/g,'],\n[$1')}
export const ends=${JSON.stringify(Object.fromEntries(Object.entries(ends).map(([k,v])=>[k,index.get(v)])))}
`)
console.log(corner.length+' nurka, '+kept.length+' lõiku')
