// B2263: the main and secondary highways of Estonia (põhi- ja tugimaanteed: motorway, trunk, primary and secondary in OpenStreetMap)
// as one network of the game's own streets: the archived ways that run along those roads of server/country.json.gz.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {archiveWays,roadWays} from '../server/geo.mjs'

const size=300,near=14,cell=60
const {roads}=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url))))
export const key=([x,z])=>Math.round(x*5)+','+Math.round(z*5)
export const keyOf=(x,z)=>Math.round(x/size)+','+Math.round(z/size)
export const lengthOf=line=>line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)
const cells=new Map(),tiles=new Set()
for(const [cls,,,,...f] of roads)if(cls<3){
  let x=f[0],z=f[1]
  for(let k=2;k<f.length;k+=2){
    const u=x+f[k],v=z+f[k+1],n=Math.ceil(Math.hypot(u-x,v-z)/30)||1,piece=[x,z,u,v,cls]
    for(let e=0;e<=n;e++){
      const p=x+(u-x)*e/n,q=z+(v-z)*e/n
      for(const a of [-20,20])for(const b of [-20,20])tiles.add(keyOf(p+a,q+b))
      const c=Math.floor(p/cell)+','+Math.floor(q/cell);let l=cells.get(c);if(!l)cells.set(c,l=new Set());l.add(piece)
    }
    x=u;z=v
  }
}
export const highwayTiles=[...tiles].map(k=>k.split(',').map(Number)).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
// The class of the national road a point heading (ux,uz) lies on, or null.
function classAt(x,z,ux,uz){
  let best=near,cls=null;const i=Math.floor(x/cell),j=Math.floor(z/cell)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const [p,q,u,v,c] of cells.get(a+','+b)||[]){
    const dx=u-p,dz=v-q,l2=dx*dx+dz*dz;if(l2<1)continue
    if(Math.abs(dx*ux+dz*uz)/Math.sqrt(l2)<.87)continue
    const f=Math.max(0,Math.min(1,((x-p)*dx+(z-q)*dz)/l2)),d=Math.hypot(x-p-dx*f,z-q-dz*f)
    if(d<best){best=d;cls=c}
  }
  return cls
}
function classOf(line){
  let n=0,on=0;const seen=[0,0,0]
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],l=Math.hypot(c-a,d-b);if(l<.05)continue
    const m=Math.ceil(l/10);for(let e=0;e<m;e++){n+=l/m;const c0=classAt(a+(c-a)*(e+.5)/m,b+(d-b)*(e+.5)/m,(c-a)/l,(d-b)/l);if(c0!==null){on+=l/m;seen[c0]+=l/m}}
  }
  return on>n*.7?seen.indexOf(Math.max(...seen)):null
}
// The speed on a road without a sign: 90; on one without a name too, which is a link between two highways, 60, as such are built.
export const usual=name=>name?90:60
// Every such way once: {line, width, name, bridge, cls}; only(i,j): of these tiles.
// drawn: as the game draws it, bent (B2425), for who drives on it; else the map's own lines, which the height lines are made along.
export async function highways(only=()=>true,drawn=false){
  const out=[],had=new Set()
  for(const [i,j] of highwayTiles)if(only(i,j))for(const w of await (drawn?roadWays:archiveWays)(i,j)){
    if(w.width<5.5||w.line.length<2)continue
    const a=key(w.line[0]),b=key(w.line.at(-1)),id=(a<b?a+b:b+a)+w.line.length
    if(had.has(id))continue
    had.add(id)
    const cls=classOf(w.line);if(cls===null)continue
    out.push({line:w.line,width:w.width,name:w.name||'',bridge:!!w.bridge,passage:!!w.passage,cls})
  }
  return out
}
// The network: every way cut where others meet it. nodes: key → [{edge, end: 0 or 1}…].
export function network(ways){
  const uses=new Map()
  for(const w of ways)w.line.forEach((p,k)=>{const q=key(p);uses.set(q,(uses.get(q)||0)+(k&&k<w.line.length-1?1:2))})
  const edges=[],nodes=new Map(),link=(p,o)=>{const k=key(p);if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push(o)}
  for(const w of ways)for(let k=1,from=0;k<w.line.length;k++)if(k===w.line.length-1||uses.get(key(w.line[k]))>1){
    const line=w.line.slice(from,k+1);from=k
    if(lengthOf(line)<.3)continue
    const e={...w,line,id:edges.length};edges.push(e);link(line[0],{e,end:0});link(line.at(-1),{e,end:1})
  }
  return {edges,nodes}
}
// How an edge heads away from one of its ends, over its first metres.
export function away(e,end){
  const l=end?[...e.line].reverse():e.line,[a,b]=l[0];let k=1
  while(k<l.length-1&&Math.hypot(l[k][0]-a,l[k][1]-b)<6)k++
  const d=Math.hypot(l[k][0]-a,l[k][1]-b)||1
  return [(l[k][0]-a)/d,(l[k][1]-b)/d]
}
// Which edges go on through each node: the straightest pairs first, no more than `turn` (cosine) aside.
export function through(nodes,turn=.8){
  const out=new Map() // edge id*2+end → {e,end} that goes on
  for(const list of nodes.values()){
    const d=list.map(o=>away(o.e,o.end)),pairs=[]
    for(let a=0;a<list.length;a++)for(let b=a+1;b<list.length;b++){
      const c=-(d[a][0]*d[b][0]+d[a][1]*d[b][1]);if(c>turn)pairs.push([c+(list[a].e.name&&list[a].e.name===list[b].e.name?.1:0),a,b])
    }
    const used=new Set()
    for(const [,a,b] of pairs.sort((p,q)=>q[0]-p[0]))if(!used.has(a)&&!used.has(b)){
      used.add(a).add(b);out.set(list[a].e.id*2+list[a].end,list[b]);out.set(list[b].e.id*2+list[b].end,list[a])
    }
  }
  return out
}
// The roads one drives on without turning off: [{line, parts: [{e, back, from, to}]}].
export function drives({edges,nodes}){
  const on=through(nodes),used=new Set(),out=[]
  const start=e=>{ // back to where this road begins
    let o={e,end:0};const seen=new Set([e.id])
    for(;;){const q=on.get(o.e.id*2+o.end);if(!q||seen.has(q.e.id))return o;seen.add(q.e.id);o={e:q.e,end:1-q.end}}
  }
  for(const e0 of edges)if(!used.has(e0.id)){
    let {e,end}=start(e0);const line=[],parts=[];let s=0
    for(;;){
      if(used.has(e.id))break
      used.add(e.id);const l=end?[...e.line].reverse():e.line,len=lengthOf(l)
      line.push(...line.length?l.slice(1):l);parts.push({e,back:!!end,from:s,to:s+len});s+=len
      const q=on.get(e.id*2+1-end);if(!q)break
      e=q.e;end=q.end
    }
    out.push({line,parts,length:s})
  }
  return out
}
