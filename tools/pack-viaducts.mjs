// B2097: node tools/pack-viaducts.mjs [--report]
// What the game's coarse ground gets wrong at the viaducts, measured, into server/viaducts.json.gz (server/road-defaults.mjs uses it):
//   tops: how high the decks really are. For each car bridge over a street or a railway that server/grades.json does not measure, the
// height of its deck out of Maa- ja Ruumiamet's surface model (dsm-5, WCS), as one line that runs on over both abutments, [[x,z,H]…].
// The default deck used to stand level as high as the higher bank or the clearance asked: 7 m over the low end of a long one that
// climbs. Against the decks measured from the point cloud the model is within 0.1 m in the middle, 0.5 m at worst on most. Left out,
// so that the default stands as before: a bridge the model does not have (built after the flight, or under trees), one that it has
// lower than topRoom() over what passes under it, and one that steps on its way.
//   streets: {w,edge,line:[[x,z,H]…]}, a street near a viaduct that lies in a cutting of its own or beside an embankment, where the game's ground,
// a point every 18.75 m, lays it over `seed` metres higher than the laser ground (dtm-1) does: at its real height, from where it leaves
// that ground to where it meets it again. Not where the game has a ramp of its own to a bridge that no model knows.
// The models' answers are kept in .debug/dsm; --report compares and writes nothing.
// Afterwards tools/smooth-roads.mjs and tools/smooth-rails.mjs (their profiles end on these lines) and tools/bridge-ground.mjs --check.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {archiveTiles,ruralTiles,archiveWays,tracksAt,railDefaults,measuredLines,data,useElevationCache,E,N,closeCaches} from '../server/geo.mjs'
import {chains,crossings,cutLine,topRoom,roadDefaults,laidAt,abut} from '../server/road-defaults.mjs'
import {gridHeight} from '../server/rail-defaults.mjs'
import {raster} from '../server/land.mjs'
import {nearest,prepare} from '../public/grades.js'

const report=process.argv.includes('--report'),step=2.5,seed=1.5,least=.3,reach=80,far=145,wait=ms=>new Promise(r=>setTimeout(r,ms))
const dir=new URL('../.debug/dsm/',import.meta.url);mkdirSync(dir,{recursive:true})
useElevationCache(new URL('../.debug/elevation.sqlite',import.meta.url).pathname)
// A piece of one of the Land Board's models in its own pixels, px metres each: (x,z) → the pixel's height or NaN.
async function piece(name,px,x0,z0,x1,z1){
  const e0=Math.floor((E+x0)/px)*px,n1=Math.ceil((N-z0)/px)*px,w=Math.ceil((E+x1-e0)/px),h=Math.ceil((n1-N+z1)/px),file=new URL([name,e0,n1,w,h].join('-')+'.gz',dir)
  let a
  if(existsSync(file)){const b=gunzipSync(readFileSync(file));a=new Float32Array(b.buffer,b.byteOffset,w*h)}
  else for(let k=0;;k++)try{
    const r=await fetch('https://teenus.maaamet.ee/ows/wcs-'+name.slice(0,3)+'?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE='+name+'&CRS=EPSG:3301&FORMAT=GTiff&BBOX='+[e0,n1-h*px,e0+w*px,n1]+'&WIDTH='+w+'&HEIGHT='+h,{signal:AbortSignal.timeout(30000)})
    const {read}=raster(Buffer.from(await r.arrayBuffer()))
    a=Float32Array.from({length:w*h},(_,i)=>read(i%w,Math.floor(i/w)));writeFileSync(file,gzipSync(Buffer.from(a.buffer)));await wait(100);break
  }catch(e){if(k>3)throw e;await wait(2000*(k+1))}
  return (x,z)=>{const u=Math.floor((E+x-e0)/px),v=Math.floor((n1-N+z)/px),y=u<0||v<0||u>=w||v>=h?NaN:a[v*w+u];return y>-10&&y<400?y:NaN}
}
const middle=l=>{l=l.filter(v=>v===v).sort((a,b)=>a-b);return l.length?l[l.length>>1]:NaN}
const unit=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[0]-p[0])/l,(q[1]-p[1])/l]}
// The deck's line, on over both abutments, with a point every `step` metres: [x,z,s].
function points(b){
  const [s,e]=[unit(b[1],b[0]),unit(b.at(-2),b.at(-1))],on=[[b[0][0]+s[0]*abut,b[0][1]+s[1]*abut],...b,[b.at(-1)[0]+e[0]*abut,b.at(-1)[1]+e[1]*abut]],out=[]
  let s0=0
  for(let k=1;k<on.length;k++){const [a,c]=[on[k-1],on[k]],l=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(1,Math.round(l/step));for(let q=k>1?1:0;q<=n;q++)out.push([a[0]+(c[0]-a[0])*q/n,a[1]+(c[1]-a[1])*q/n,s0+l*q/n]);s0+=l}
  return out
}
// The deck out of the raw heights along it: the middle of those within 10 m (a bus, a lamp, a pixel past the edge), then the best
// straight line through those within 20 m. off: how far, at worst, the middles lie from it.
export function deckOf(pts,raw){
  const mid=pts.map(p=>middle(raw.filter((_,k)=>Math.abs(pts[k][2]-p[2])<=10)))
  let off=0
  const h=pts.map((p,i)=>{
    let S=0,S1=0,S2=0,T=0,T1=0
    pts.forEach((q,k)=>{const d=q[2]-p[2];if(Math.abs(d)>20||mid[k]!==mid[k])return;const w=1-Math.abs(d)/21;S+=w;S1+=w*d;S2+=w*d*d;T+=w*mid[k];T1+=w*d*mid[k]})
    const den=S*S2-S1*S1,v=den>1e-6?(S2*T-S1*T1)/den:T/S
    off=Math.max(off,Math.abs(v-mid[i]));return v
  })
  return {h,off}
}
function simplify(p){
  if(p.length<3)return p
  const a=p[0],b=p.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1
  let worst=0,at=0
  for(let k=1;k<p.length-1;k++){const f=Math.max(0,Math.min(1,((p[k][0]-a[0])*dx+(p[k][1]-a[1])*dz)/l2)),e=Math.max(Math.hypot(p[k][0]-a[0]-dx*f,p[k][1]-a[1]-dz*f)/.1,Math.abs(p[k][2]-a[2]-(b[2]-a[2])*f)/.05);if(e>worst){worst=e;at=k}}
  return worst<=1?[a,b]:[...simplify(p.slice(0,at+1)).slice(0,-1),...simplify(p.slice(at))]
}
const ground=async(x,z)=>{const i=Math.round(x/300),j=Math.round(z/300);for(let k=0;k<6;k++){const g=await data('terrain',i,j).catch(()=>null);if(g)return gridHeight(g,i*300,j*300,x,z);await wait(1000*(k+1))}throw Error('no ground')}
// Every car bridge chain once, with the ways and tracks round it.
const found=[],done=new Set()
for await(const [i,j,t] of archiveTiles(ruralTiles()))if(t.ways?.some(w=>w.bridge&&w.width>=4))found.push([i,j])
const around=async(i,j)=>{
  const ways=[],tracks=[],seen=new Set()
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    for(const w of await archiveWays(i+u,j+v)||[]){const k=JSON.stringify(w.line);if(!seen.has(k)){seen.add(k);ways.push(w)}}
    for(const t of tracksAt(i+u,j+v)){const k=JSON.stringify(t);if(!seen.has(k)){seen.add(k);tracks.push(t)}}
  }
  return {ways,tracks}
}
const bridges=[],places=[]
const place=(x,z,line)=>{const o=places.find(o=>Math.hypot(o.x-x,o.z-z)<60);if(o)o.lines.push(line);else places.push({x,z,lines:[line]})}
for(const [i,j] of found){
  const {ways,tracks}=await around(i,j)
  for(const b of chains(ways.filter(w=>w.bridge&&w.width>=4&&!w.passage))){
    const [mx,mz]=b.line[Math.floor(b.line.length/2)],key=[b.line[0],b.line.at(-1)].map(p=>p.map(Math.round).join()).sort().join(' ')
    if(Math.round(mx/300)!==i||Math.round(mz/300)!==j||done.has(key))continue
    done.add(key)
    const list=crossings(b,ways,tracks,true)
    for(const c of crossings(b,ways,tracks))place(...c.at,b.line)
    if(list.length&&!measuredLines.some(g=>list.some(c=>nearest(g.line,...c.at)?.d<=g.width/2+15)))bridges.push({b,list,ways,i,j})
  }
}
for(const l of [...railDefaults.flatMap(c=>c.under.map(p=>({at:p,line:c.bridge}))),...measuredLines.filter(g=>g.kind==='rail'&&g.bridge).map(g=>({at:g.bridge[0].map((v,k)=>(v+g.bridge[1][k])/2),line:g.bridge}))])place(l.at[0],l.at[1],l.line)

const round=l=>l.map(([x,z,y])=>[+x.toFixed(1),+z.toFixed(1),+y.toFixed(2)])
// The decks that stand high enough over what passes under them, by the streets known so far.
async function decks(streets,say){
  const tops=[],why={}
  for(const {b,list,ways} of bridges){
    const [mx,mz]=b.line[Math.floor(b.line.length/2)],pts=points(b.line),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),at=await piece('dsm-5',5,Math.min(...xs)-10,Math.min(...zs)-10,Math.max(...xs)+10,Math.max(...zs)+10)
    const {h,off}=deckOf(pts,pts.map(([x,z])=>at(x,z))),line=pts.map(([x,z],k)=>[x,z,h[k]])
    const free=[];for(const c of list){const cut=laidAt(streets,c)??(await cutLine(c,ways,ground)).h,p=nearest(line.map(p=>[...p,0]),...c.at);free.push(+(p.h-cut-topRoom(c)).toFixed(1))}
    const steep=Math.max(...pts.slice(1).map((p,k)=>Math.abs(h[k+1]-h[k])/Math.max(1,p[2]-pts[k][2])))
    const no=h.some(v=>v!==v)?'no data':Math.min(...free)<0?'low':off>1?'steps':steep>.1?'steep':null
    why[no||'taken']=(why[no||'taken']||0)+1
    if(say)console.log(no||'taken',Math.round(mx)+','+Math.round(mz),b.name||'-','room',free.join('/'),'off',off.toFixed(2),'steep',steep.toFixed(3),'ends',h[0]?.toFixed(1),h.at(-1)?.toFixed(1))
    if(!no)tops.push(round(simplify(line)))
  }
  console.log('decks',JSON.stringify(why))
  return tops.sort((a,b)=>a[0][0]-b[0][0]||a[0][1]-b[0][1])
}

const lying=prepare(measuredLines.filter(g=>['road','deck','rail'].includes(g.kind)),0)
// The streets round one place that the coarse ground lays over the laser ground.
const id=p=>p[0].toFixed(1)+','+p[1].toFixed(1)
async function streetsAt(o,ramps){
  const i=Math.round(o.x/300),j=Math.round(o.z/300),{ways}=await around(i,j),laser=await piece('dtm-1',1,o.x-160,o.z-160,o.x+160,o.z+160)
  const lines=o.lines.map(l=>l.map(p=>[...p,0,0])),spans=ways.filter(w=>w.bridge&&w.line.length>1&&!w.passage).map(w=>({r:w.width/2+9,line:w.line.map(p=>[...p,0,0])})).concat(lines.map(line=>({r:12,line})))
  const nodes=new Map(),runs=[]
  for(const w of ways){
    if(w.bridge||w.passage||w.tunnel||w.width<5||!(nearest(w.line.map(p=>[...p,0,0]),o.x,o.z)?.d<far))continue
    const pts=[];let s=0
    w.line.forEach((q,k)=>{const p=w.line[k-1]||q,l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=k?Math.max(1,Math.round(l/3)):1;for(let e=k?1:0;e<(k?n+1:1);e++){const f=e/n;pts.push({x:p[0]+(q[0]-p[0])*f,z:p[1]+(q[1]-p[1])*f,s:s+l*f,node:e===n||!k?id(q):null,u:l?(q[0]-p[0])/l:0,v:l?(q[1]-p[1])/l:0})}s+=l})
    for(const p of pts){
      const near=Math.hypot(p.x-o.x,p.z-o.z)<far
      // Under a bridge the laser ground may be the bank or the deck: taken from both sides of it.
      p.raw=!near||spans.some(b=>nearest(b.line,p.x,p.z)?.d<b.r)?NaN:middle([-1.5,0,1.5].map(d=>laser(p.x-p.v*d,p.z+p.u*d)))
      p.near=near
    }
    for(let k=0;k<pts.length;k++)if(pts[k].near&&pts[k].raw!==pts[k].raw){let a=k-1,b=k;while(b<pts.length&&pts[b].raw!==pts[b].raw&&pts[b].near)b++;const has=e=>!!e?.near&&e.raw===e.raw,p=has(pts[a])&&pts[a],q=has(pts[b])&&pts[b];for(let m=k;m<b;m++){const e=pts[m];e.h0=p&&q?p.raw+(q.raw-p.raw)*(e.s-p.s)/(q.s-p.s):p&&e.s-p.s<20?p.raw:q&&q.s-e.s<20?q.raw:NaN}k=b}
    for(const p of pts)p.h0??=p.raw
    for(const p of pts){
      let S=0,T=0;for(const q of pts){const d=Math.abs(q.s-p.s);if(d<=6&&q.h0===q.h0){S+=7-d;T+=(7-d)*q.h0}}
      p.h=S?T/S:NaN
      if(!p.near||p.h!==p.h)continue
      p.model=await ground(p.x,p.z)
// Along a measured line or a deck, not where the street passes under it or over it; and on the ramp of a bridge no model knows.
      const along=(g,far=g.width/2+1)=>{const a=nearest(g.line,p.x,p.z);if(!(a?.d<far))return false;const b=nearest(g.line,p.x+p.u*2,p.z+p.v*2);return Math.abs(b.s-a.s)>1.4||p.s<3||p.s>s-3}
      // A street that only joins a measured deck slantwise is not on it.
      p.off=lying.some(g=>along(g,g.kind==='deck'?Math.min(2.5,g.width/2+1):undefined))||ramps.some(g=>g.kind==='ground'?nearest(g.line,p.x,p.z)?.d<g.width/2+2:along(g))
      p.held=p.off&&lying.some(g=>g.kind==='deck'&&nearest(g.line,p.x,p.z)?.d<2.5)
      p.over=p.off?0:p.model-p.h
      p.seed=p.over>seed&&Math.min(...lines.map(l=>nearest(l,p.x,p.z)?.d??Infinity))<reach
    }
    runs.push({w,pts})
    for(const p of pts)if(p.node){if(!nodes.has(p.node))nodes.set(p.node,[]);nodes.get(p.node).push([pts,p])}
  }
  // From each seed on along the street, and at a joint into every street of it, while the coarse ground is `least` over the laser.
  const todo=runs.flatMap(r=>r.pts.filter(p=>p.seed).map(p=>[r.pts,p]))
  while(todo.length){
    const [pts,p]=todo.pop();if(p.on)continue
    p.on=true
    const k=pts.indexOf(p);for(const q of [pts[k-1],pts[k+1]])if(q&&!q.on&&q.over>least)todo.push([pts,q])
    if(p.node)for(const [l,q] of nodes.get(p.node))if(!q.on&&q.over>least)todo.push([l,q])
  }
  const out=[]
  for(const {w,pts} of runs)for(let k=0;k<pts.length;k++){
    if(!pts[k].on)continue
    let e=k;while(pts[e+1]?.on)e++
    // Eased in where it meets the coarse ground; not where it goes on in the next street, or comes to a deck or a measured line.
    const on=p=>p.node&&nodes.get(p.node).some(([l,q])=>l!==pts&&q.on),held=(p,d)=>[1,2].find(n=>pts[p+d*n]?.held)||0,ha=held(k,-1),hb=held(e,1)
    const a=ha?k-ha:k&&!on(pts[k])?Math.max(0,k-3):k,b=hb?e+hb:e<pts.length-1&&!on(pts[e])?Math.min(pts.length-1,e+3):e
    const part=pts.slice(a,b+1).filter(p=>p.model!==undefined),len=part.at(-1).s-part[0].s
    if(len>=6){
      const line=round(simplify(part.map(p=>[p.x,p.z,Math.min(p.h,p.model)])))
      const wide=(w.width+1)/2,ends=o.lines.flatMap(l=>[l[0],l.at(-1)]),near=Math.min(...ends.map(q=>nearest(line.map(p=>[...p,0]),...q).d))
      out.push({w:w.width+1,edge:+Math.max(.5,Math.min(4.5,near-wide-1)).toFixed(1),blend:[a<k&&!ha?Math.min(9,len/3):0,b>e&&!hb?Math.min(9,len/3):0].map(v=>+v.toFixed(1)),line,most:+Math.max(...part.map(p=>p.over||0)).toFixed(1),name:w.name||'-'})
    }
    k=e
  }
  return out
}
const first=await decks([],false),streets=[]
const lookup=roadDefaults({tops:first,ways:archiveWays,rails:tracksAt,grid:(i,j)=>data('terrain',i,j).catch(()=>null),measured:measuredLines})
for(const o of places){
  const i=Math.round(o.x/300),j=Math.round(o.z/300),known=new Set(),ramps=[]
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const g of await lookup(i+u,j+v)){if(g.kind==='deck'&&first.some(t=>Math.hypot(t[0][0]-g.line[0][0],t[0][1]-g.line[0][1])<1||Math.hypot(t.at(-1)[0]-g.line[0][0],t.at(-1)[1]-g.line[0][1])<1))known.add(g.id);if(g.kind!=='road'&&!ramps.includes(g))ramps.push(g)}
  for(const s of await streetsAt(o,prepare(ramps.filter(g=>g.kind==='deck'||!known.has(g.id)),0))){
    // The same street from the next place: the longer one stays.
    const same=streets.findIndex(t=>s.line.filter(p=>nearest(t.line.map(q=>[...q,0]),...p)?.d<1).length>=s.line.length*.6||t.line.filter(p=>nearest(s.line.map(q=>[...q,0]),...p)?.d<1).length>=t.line.length*.6)
    const len=l=>l.reduce((a,p,k)=>k?a+Math.hypot(p[0]-l[k-1][0],p[1]-l[k-1][1]):0,0)
    if(same<0)streets.push(s);else if(len(s.line)>len(streets[same].line))streets[same]=s
  }
}
streets.sort((a,b)=>a.line[0][0]-b.line[0][0]||a.line[0][1]-b.line[0][1])
for(const s of streets)console.log('street',s.line[0].slice(0,2).map(Math.round).join(),'to',s.line.at(-1).slice(0,2).map(Math.round).join(),s.name,'w',s.w,'edge',s.edge,'blend',s.blend.join('/'),'most',s.most,'points',s.line.length)
const tops=await decks(streets,true)
console.log(places.length,'places,',tops.length,'decks,',streets.length,'streets')
if(!report)writeFileSync(new URL('../server/viaducts.json.gz',import.meta.url),gzipSync(JSON.stringify({source:'Maa- ja Ruumiamet dsm-5 and dtm-1 (WCS), open data licence',tops,streets:streets.map(({most,name,...s})=>s)}),{level:9}))
closeCaches();process.exit(0)
