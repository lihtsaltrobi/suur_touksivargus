// B2276: the way along the roads from one point to another, for the pilots of dev/island-check.mjs: the same road lines the page gets
// (server/geo.mjs), joined where they share a point, the quickest of them. Gives [[x, z], …] down the middle of the road.
process.env.OFFLINE??='1'
import {wayIn} from '../public/island-work-rules.js'
const {data}=await import('../server/geo.mjs')
const kept=new Map(),key=([x,z])=>x.toFixed(1)+','+z.toFixed(1)
async function tile(i,j){
  const k=i+','+j;if(kept.has(k))return kept.get(k)
  const t=await data('tile',i,j).catch(()=>null),nodes=new Map(),add=(a,b,v)=>{const q=nodes.get(key(a))||nodes.set(key(a),[]).get(key(a));q.push([b,v])}
  for(const w of t?.ways||[]){
    if(w.width<3.5||w.surface==='grass'||w.passage)continue
    const v=w.surface==='dirt'||w.surface==='ground'?3:w.surface&&!/asphalt|concrete/.test(w.surface)?8:w.width<5?9:w.name?19:13
    for(let n=1;n<w.line.length;n++){add(w.line[n-1],w.line[n],v);if(!w.oneway)add(w.line[n],w.line[n-1],v)}
  }
  kept.set(k,nodes);return nodes
}
const around=async(x,z)=>{const out=[];for(const i of new Set([Math.round((x-40)/300),Math.round((x+40)/300)]))for(const j of new Set([Math.round((z-40)/300),Math.round((z+40)/300)]))out.push(await tile(i,j));return out}
async function nearest(q,r=400){
  let best=null,d=r;for(let i=Math.round(q.x/300)-1;i<=Math.round(q.x/300)+1;i++)for(let j=Math.round(q.z/300)-1;j<=Math.round(q.z/300)+1;j++)for(const [k] of await tile(i,j)){const [x,z]=k.split(',').map(Number),m=Math.hypot(x-q.x,z-q.z);if(m<d){d=m;best=[x,z]}}
  return best
}
export async function way(from,to,most=Infinity){ // most: crossings looked at before it gives up
  const a=await nearest(from),b=await nearest(to);if(!a||!b)return null
  const end=key(b),cost=new Map([[key(a),0]]),back=new Map(),done=new Set(),heap=[[0,a]]
  const push=q=>{let i=heap.push(q)-1;while(i){const u=(i-1)>>1;if(heap[u][0]<=q[0])break;heap[i]=heap[u];i=u}heap[i]=q}
  const pop=()=>{const top=heap[0],q=heap.pop();if(heap.length){let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=q[0])break;heap[i]=heap[c];i=c}heap[i]=q}return top}
  const lineTo=q=>{const line=[q];for(let n=key(q);back.has(n);){const o=back.get(n);line.push(o);n=key(o)}return line.reverse()};let close=Infinity,last=null
  while(heap.length){
    const [,q]=pop(),k=key(q);if(done.has(k))continue;done.add(k);if(done.size>most)break;const m=Math.hypot(q[0]-b[0],q[1]-b[1]);if(m<close){close=m;last=q}
    if(k===end)return lineTo(q)
    for(const t of await around(...q))for(const [o,v] of t.get(k)||[]){
      const c=cost.get(k)+Math.hypot(o[0]-q[0],o[1]-q[1])/v,n=key(o);if(c>=(cost.get(n)??Infinity))continue
      cost.set(n,c);back.set(n,q);push([c+Math.hypot(o[0]-b[0],o[1]-b[1])/19,o])
    }
  }
  return last&&close<300?lineTo(last):null // no road goes all the way (a castle in a park): as near as one comes
}
// On foot from the road to who asks, by the ground kept free for it (island-work-rules.js wayIn): [{x, z}, …].
export const entry=async at=>wayIn(at,(await data('tile',Math.round(at.x/300),Math.round(at.z/300)).catch(()=>null))?.ways||[]).map(([x,z])=>({x,z})).reverse()
export const long=line=>line.reduce((s,q,i)=>i?s+Math.hypot(q[0]-line[i-1][0],q[1]-line[i-1][1]):0,0)
// The same line moved to the right of who goes along it, as one drives.
export const rightOf=(line,m=1.6)=>line.map((q,i)=>{const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [q[0]-(b[1]-a[1])/l*m,q[1]+(b[0]-a[0])/l*m]})
