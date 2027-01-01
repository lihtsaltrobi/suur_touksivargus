// B2387: lays the roads on which the cars of the ferries come from and drive away to (public/ferry-roads-data.js): from the end of each harbour's own way
// ashore (ferry-harbour-data.js off) some LONG metres along the country's own roads, in the lane the town's traffic has there, and back again to where the way
// in begins. Run it again when a harbour's off or way changes: node dev/ferry-roads.mjs [--dry]
process.env.OFFLINE??='1'
import {writeFileSync} from 'node:fs'
import {yards,harbourWay} from '../public/ferry-harbour-data.js'
import {lanePath} from '../public/lane-path.js'
import {laneOffset} from '../public/traffic.js'
const {data}=await import('../server/geo.mjs')
const LONG=650,dry=process.argv.includes('--dry'),key=([x,z])=>x.toFixed(1)+','+z.toFixed(1),gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const out={}
for(const [id,y] of Object.entries(yards)){
  const nodes=new Map(),seen=new Set(),end=y.off.at(-1),add=(a,b,w,along)=>{const k=key(a);if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push({from:a,to:b,w,len:gap(a,b),along})}
  for(let i=Math.round(end[0]/300)-4;i<=Math.round(end[0]/300)+4;i++)for(let j=Math.round(end[1]/300)-4;j<=Math.round(end[1]/300)+4;j++){
    const t=await data('tile',i,j).catch(()=>null)
    for(const w of t?.ways||[]){
      if(w.width<3.4||w.passage||w.surface==='grass')continue
      for(let n=1;n<w.line.length;n++){const a=w.line[n-1],b=w.line[n],k=key(a)+'|'+key(b);if(seen.has(k)||gap(a,b)<.05)continue;seen.add(k);add(a,b,w,true);if(!w.oneway)add(b,a,w,false)}
    }
  }
  const pace=w=>w.surface&&!/asphalt|concrete|paved/.test(w.surface)?7:w.width<5?8:w.width<6.5?9:w.name?16:11
  // The places on roads near p that go the way `dir` does, the nearest first, and from there or to there.
  const joins=(p,dir)=>{const all=[];for(const l of nodes.values())for(const e of l){const ux=(e.to[0]-e.from[0])/e.len,uz=(e.to[1]-e.from[1])/e.len,f=Math.max(0,Math.min(e.len,(p[0]-e.from[0])*ux+(p[1]-e.from[1])*uz)),d=Math.hypot(e.from[0]+ux*f-p[0],e.from[1]+uz*f-p[1])+4*(1-(ux*dir[0]+uz*dir[1]));if(d<14)all.push({d,e,f})}all.sort((a,b)=>a.d-b.d);return all.filter(q=>q.d<all[0].d+6).slice(0,5)}
  const unit=(a,b)=>{const l=gap(a,b)||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
  const search=(start,back)=>{
    // By time, from the far end of the piece one joins; back: against the direction of driving.
    const into=back?(()=>{const m=new Map();for(const l of nodes.values())for(const e of l){const k=key(e.to);if(!m.has(k))m.set(k,[]);m.get(k).push(e)}return m})():nodes
    const cost=new Map([[key(back?start.e.from:start.e.to),0]]),dist=new Map(cost),via=new Map(),open=new Set(cost.keys())
    while(open.size){let k=null;for(const q of open)if(k===null||cost.get(q)<cost.get(k))k=q;open.delete(k)
      for(const e of into.get(k)||[]){const o=back?e.from:e.to,prev=via.get(k)||start.e
        const a=back?unit(e.from,e.to):unit(prev.from,prev.to),b=back?unit(prev.from,prev.to):unit(e.from,e.to);if(a[0]*b[0]+a[1]*b[1]<-.3)continue
        const n=key(o),c=cost.get(k)+e.len/pace(e.w)*(harbourWay(e.from,e.to)?3:1);if(c>=(cost.get(n)??Infinity))continue
        cost.set(n,c);dist.set(n,dist.get(k)+e.len);via.set(n,e);open.add(n)}}
    return {cost,dist,via}
  }
  const trace=(s,k,back,start)=>{const list=[];for(let n=k;s.via.has(n);){const e=s.via.get(n);list.push(e);n=key(back?e.to:e.from)}if(!back)list.reverse();return back?[...list,start.e]:[start.e,...list]}
  // Out to the quickest place LONG m off by the road from where one comes back too; a road that ends before is driven to its end.
  let best=-Infinity,to=null,go=null,come=null,away=null,back=null
  for(const g of joins(end,unit(y.off.at(-2),end))){const A=search(g,false);for(const c of joins(y.way[0],unit(y.way[0],y.way[1]))){
    const B=search(c,true)
    for(const [k,d] of A.dist){if(!B.dist.has(k))continue;const e=A.via.get(k);if(!e)continue;const far=(d,cost)=>Math.min(d,LONG)-Math.max(0,d-LONG-120)*3-cost*2;const q=far(d,A.cost.get(k))+far(B.dist.get(k),B.cost.get(k))-g.d*9-c.d*9+(e.w.width>=6?60:0);if(q>best){best=q;to=k;go=g;come=c;away=A;back=B}}
  }}
  const legs=l=>l.map(e=>({from:e.from,to:e.to,width:e.w.width,len:e.len,oneway:!!e.w.oneway,lanes:e.w.lanes||0,cycle:0,park:null}))
  const cut=(line,[x,z],head)=>{let at=0,near=Infinity;line.forEach((q,i)=>{const d=gap(q,[x,z]);if(d<near){near=d;at=i}});return head?line.slice(at+1):line.slice(0,at)}
  const dense=line=>{const l=[line[0]];for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],n=Math.ceil(gap(a,b)/12);for(let k=1;k<=n;k++)l.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,Math.min(a[2]??1,b[2]??1)])}return l}
  // Without the points a straight stretch of one pace does not need.
  const thin=l=>{const out=[l[0]];for(let i=1;i<l.length-1;i++){const a=out.at(-1),b=l[i],c=l[i+1],L=gap(a,c)||1,off=Math.abs((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/L;if(off>.06||(a[2]??1)!==(b[2]??1)||(b[2]??1)!==(c[2]??1))out.push(b)}out.push(l.at(-1));return out}
  const lane=l=>dense(lanePath(legs(l),o=>laneOffset(o,0),false,'Truck'))
  const A=trace(away,to,false,go),B=trace(back,to,true,come)
  const tell=l=>{const s=[];for(const e of l){const n=(e.w.name||'-')+' '+e.w.width+(e.w.surface?' '+e.w.surface:'')+(e.w.oneway?' 1':'');if(s.at(-1)?.[0]!==n)s.push([n,0]);s.at(-1)[1]+=e.len}return s.map(([n,m])=>n+': '+m.toFixed(0)+' m').join(' | ')}
  const go2=cut(lane(A),end,true),co2=cut(lane(B),y.way[0],false)
  const flat=l=>thin(l).map(([x,z,p])=>[+x.toFixed(1),+z.toFixed(1),+(p??1).toFixed(2)])
  out[id]={away:flat(go2),come:flat(co2)}
  const long=l=>l.reduce((s,q,i)=>i?s+gap(q,l[i-1]):0,0)
  console.log(id,'join',go.d.toFixed(1),come.d.toFixed(1),'away',long(go2).toFixed(0),'first',gap(go2[0],end).toFixed(1),'come',long(co2).toFixed(0),'last',gap(co2.at(-1),y.way[0]).toFixed(1),'slowest',Math.min(...go2.map(q=>q[2]??1)).toFixed(2),'\n  ',tell(A),'\n  ',tell(B))
}
if(!dry){
  const row=l=>'['+l.map(([x,z,p])=>p<1?'['+x+','+z+','+p+']':'['+x+','+z+']').join(',')+']'
  writeFileSync(new URL('../public/ferry-roads-data.js',import.meta.url),`// B2387: the roads the cars of the ferries come along and drive away on, [x, z, share of the speed] in metres, in the lane of the town's traffic: laid by\n// dev/ferry-roads.mjs along the ways of OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0). away: from the end of a harbour's own way ashore, come: to the\n// beginning of its way in (ferry-harbour-data.js off and way).\nexport const roads={\n${Object.entries(out).map(([k,o])=>`  "${k}":{\n    away:${row(o.away)},\n    come:${row(o.come)}}`).join(',\n')}\n}\n`)
}
process.exit(0)
