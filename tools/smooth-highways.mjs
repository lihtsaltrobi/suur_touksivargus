// B2263: works out the height of every main and secondary highway into server/highways.json.gz (server/highway-profile.mjs), which the
// server only cuts into tiles. One rule for all of them:
//   1. The network (tools/highways.mjs) is driven road by road, the biggest first, over tile edges and through junctions.
//   2. Every 5 m it takes the height of the laser ground on the carriageway (tools/highway-laser.mjs; run that first); in a town, where
//      houses stand on the game's own ground, that ground, unless it lies half a metre and more over the laser's. A measured deck, a railway crossed on the level and the bigger road it
//      meets give their own height. A bridge without a deck goes straight from end to end; ramps and cuttings the game makes count.
//   3. profile() lays the smoothest road through them that bends no more sharply than the design norm allows at its speed
//      (server/highway-norm.mjs). A real hill is longer than that and stays.
// Again after new roads, decks or measured lines (server/bridge-decks.json, grades.json, viaducts.json.gz), then tools/smooth-roads.mjs.
// node tools/smooth-highways.mjs [--box i0,j0,i1,j1 (to try: writes only --out)] [--out file] [--at x,z (prints what was measured there)]
//   [--off 1 (lists where the line leaves what was measured by over 1 m)]
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {highways,network,usual,drives,key,keyOf,lengthOf} from './highways.mjs'
import {around} from './highway-laser.mjs'
import {allowed,speeds} from '../server/highway-norm.mjs'
import {profile,hard,pack,OPEN,DECK,FREE,OVER,EASE} from '../server/highway-profile.mjs'
import {data,gradedAt,bedsAt,tileOrigin,useElevationCache,closeCaches} from '../server/geo.mjs'
import {gridHeight} from '../server/rail-defaults.mjs'
import {lay} from '../server/signs.mjs'
import {widen} from '../server/widths.mjs'
import {simplify} from '../server/rail-smooth.mjs'
import {prepare,nearest,level,shape,surface,patched} from '../public/grades.js'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]},box=opt('box',null)?.split(',').map(Number),at=opt('at',null)?.split(',').map(Number)
const STEP=5,SPARE=1.25,centre=1100
useElevationCache(new URL('../.debug/elevation.sqlite',import.meta.url).pathname,{keep:500000})
const t0=Date.now(),seconds=()=>Math.round((Date.now()-t0)/1000)+' s'
const ways=await highways(box?(i,j)=>i>=box[0]&&i<=box[2]&&j>=box[1]&&j<=box[3]:undefined)
// As wide and with the limits the tiles have them (geo.mjs waysOf()), a tile's ways at a time.
{const by=new Map();for(const w of ways){const k=keyOf(...w.line[w.line.length>>1]);if(!by.has(k))by.set(k,[]);by.get(k).push(w)}for(const l of by.values()){widen(l);lay(l)}}
const net=network(ways),limitOf=(e,s)=>e.limits?.find(([a,b])=>s>=a-1&&s<=b+1)?.[2]??usual(e.name)
for(const e of net.edges)if(e.limits){ // an edge is a part of its way
  const w=ways.find(w=>w.limits===e.limits);let from=0
  if(w&&w.line.length!==e.line.length){const k=w.line.indexOf(e.line[0]);from=k>0?lengthOf(w.line.slice(0,k+1)):0}
  if(from)e.limits=e.limits.map(([a,b,v])=>[a-from,b-from,v])
}
const roads=drives(net)
for(const r of roads){const l=[0,0,0];for(const p of r.parts)l[p.e.cls]+=p.to-p.from;r.cls=l.indexOf(Math.max(...l))}
roads.sort((a,b)=>a.cls-b.cls||b.length-a.length||a.line[0][0]-b.line[0][0]||a.line[0][1]-b.line[0][1])

// The ground and the other lines of a tile, in metres above sea.
const tiles=new Map(),town=(x,z)=>{const [i,j]=keyOf(x,z).split(',').map(Number);return tileOrigin(i,j).startsWith('cities.bin')}
async function tileOf(x,z){
  const k=keyOf(x,z)
  if(!tiles.has(k)){
    if(tiles.size>1500)tiles.delete(tiles.keys().next().value)
    const [i,j]=k.split(',').map(Number),g=await data('terrain',i,j).catch(()=>null)
    tiles.set(k,g&&{g,i,j,own:prepare((await gradedAt(i,j)),0),beds:prepare(bedsAt(i,j),0)})
  }
  return tiles.get(k)
}
// The profiles laid so far, by cells of 50 m: what a lesser road meets.
const laid=new Map(),cell=50
const remember=(p,q,rank)=>{const k=Math.floor((p[0]+q[0])/2/cell)+','+Math.floor((p[1]+q[1])/2/cell);let l=laid.get(k);if(!l)laid.set(k,l=[]);l.push([p,q,rank])}
function met(x,z,reach,only){
  let best=null;const i=Math.floor(x/cell),j=Math.floor(z/cell)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const [p,q,r] of laid.get(a+','+b)||[]){
    if(only!==undefined&&r!==only)continue
    const dx=q[0]-p[0],dz=q[1]-p[1],f=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(x-p[0]-dx*f,z-p[1]-dz*f)
    if(d<reach&&(!best||d<best.d))best={d,h:p[2]+(q[2]-p[2])*f}
  }
  return best
}
const heading=(line,x,z)=>{let best=null;for(let k=1;k<line.length;k++){const [a,b]=line[k-1],dx=line[k][0]-a,dz=line[k][1]-b,l2=dx*dx+dz*dz;if(l2<1e-4)continue;const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l2)),d=Math.hypot(x-a-dx*f,z-b-dz*f);if(!best||d<best.d)best={d,u:dx/Math.sqrt(l2),v:dz/Math.sqrt(l2)}}return best}

const nodeHeight=new Map(),nodeRoads=new Map(),rows=[],count={stations:0,laser:0,bare:0,decks:0,rails:0,km:0,sharp:0}
let rank=0
for(const road of roads){
  // Stations every 5 m and at every corner and junction: [x,z,s,ux,uz,part].
  const st=[];let s=0
  for(const part of road.parts){
    const line=part.back?[...part.e.line].reverse():part.e.line
    for(let k=1;k<line.length;k++){
      const [a,b]=line[k-1],[u,v]=line[k],l=Math.hypot(u-a,v-b);if(l<.05)continue
      const n=Math.max(1,Math.round(l/STEP))
      for(let e=st.length?1:0;e<=n;e++)st.push([a+(u-a)*e/n,b+(v-b)*e/n,s+l*e/n,(u-a)/l,(v-b)/l,part])
      s+=l
    }
  }
  // Corners of the map closer than a metre are one station.
  for(let k=st.length-2;k>0;k--)if(st[k][2]-st[k-1][2]<1&&!net.nodes.has(key(st[k])))st.splice(k,1)
  const n=st.length;if(n<2)continue
  const S=st.map(p=>p[2]),d=new Float64Array(n).fill(NaN),w=new Float64Array(n),over=new Uint8Array(n),bare=new Uint8Array(n),was=new Float64Array(n).fill(NaN),keep=new Uint8Array(n).fill(1)
  for(let k=0;k<n;k++){
    const [x,z,,ux,uz,part]=st[k],t=await tileOf(x,z);if(!t){count.bare++;continue}
    const base=gridHeight(t.g,t.i*300,t.j*300,x,z),bridge=part.e.bridge,under=part.e.passage,inTown=town(x,z),near=t.own.filter(g=>!g.box||x>g.box[0]-g.half-2&&x<g.box[2]+g.half+2&&z>g.box[1]-g.half-2&&z<g.box[3]+g.half+2)
    let sum=0,m=0
    around(x,z,3.6,(X,Z,H)=>{const dx=X-x,dz=Z-z;if(Math.abs(dx*uz-dz*ux)<2.6){sum+=H;m++}})
    const ground=beds=>{const G=shape(near,x,z,beds);return surface(near,'road',x,z,beds,G)??G}
    was[k]=ground(base);if(m)count.laser++
    // B2277: in a town too where the coarse ground lies over the street, a bank beside it blurred out over it.
    const low=inTown&&m?Math.max(0,Math.min(1,(was[k]-sum/m-.5)*2)):0
    let h=inTown?was[k]+low*((m?sum/m:0)-was[k]):m&&!under?sum/m:base,W=under?(inTown?1:0):m||(inTown?1:.3),pin=null,deck=0,across=-Infinity
    for(const g of near){
      if(g.kind==='patch'){const v=patched(g,x,z,NaN);if(v===v){h=v;W=2}continue}
      const p=nearest(g.line,x,z);if(!p)continue
      if(g.kind==='deck'&&!g.foot&&p.d<=g.half+1){
        // One that lies across the road less than a step over it (the roof of a subway) is what one drives on; not one that the laser took for the ground.
        const a=heading(g.line,x,z);if(Math.abs(a.u*ux+a.v*uz)<.9&&!bridge&&p.h>h&&p.h-h<1.2&&!(p.h-was[k]>2.5)){across=Math.max(across,p.h);continue}
        if(Math.abs(a.u*ux+a.v*uz)<.9||!bridge&&Math.abs(p.h-h)>4&&!(g.default&&p.d<1.5&&Math.min(p.s,g.length-p.s)<12))continue // under one
        const q=level(g,x,z,0,Infinity).w;if(q>deck){deck=q;pin=p.h}
      }
    }
    if(across>h){h=across;W=60}
    else if(deck<=0&&!bridge)for(const g of near){
      if(g.walk||!g.line)continue
      const p=level(g,x,z,h,g.half+1);if(!p)continue
      if(g.default&&g.kind==='ground')h=Math.max(h,p.h) // a ramp up to a deck
      else if(g.default&&g.kind==='road')h=Math.min(h,p.h) // a cutting under one
      else if(g.kind==='road'&&p.w>.5){h=p.h;W=4}
    }
    if(!bridge&&!deck)for(const g of t.beds)if(!g.over){const p=nearest(g.line,x,z);if(p&&p.d<2.6&&Math.abs(p.h-h)<1.5){pin=p.h;deck=0;count.rails++;break}}
    if(deck>.95||bridge)over[k]=1;if(bridge&&!deck)bare[k]=1
    if(pin!==null){d[k]=pin;w[k]=hard*(deck||.2);if(deck)count.decks++}
    else if(!bridge){
      d[k]=h;w[k]=W
      const o=met(x,z,9);if(o&&Math.abs(o.h-h)<2.5){const v=60*(1-o.d/9)*Math.max(0,1-((o.h-h)/1.5)**2); // the other carriageway, or the bigger road it meets
        d[k]=(h*W+o.h*v)/(W+v);w[k]=W+v}
    }
    // The middle of Tallinn is measured place by place (patches, squares, tram stops): nothing is changed there.
    if(Math.hypot(x,z)<centre){keep[k]=0;d[k]=was[k];w[k]=hard*.2}
    if(at&&Math.hypot(x-at[0],z-at[1])<+(opt('reach',60)))console.log(rank,road.parts[0].e.name,'s',S[k].toFixed(0),[x,z].map(Math.round).join(),'laser',m?(sum/m).toFixed(2):'-','model',base.toFixed(2),'was',was[k].toFixed(2),'takes',d[k].toFixed(2),'w',w[k],bridge?'bridge':'',over[k]?'deck':'')
  }
  // A deck goes on over a corner or a joint of two of them, and over a few metres that lie far under both its parts.
  for(let k=0,last=-1;k<n;k++)if(over[k]){
    if(last>=0&&k-last>1&&S[k]-S[last]<30){
      const gap=[...Array(k-last-1)].map((_,m)=>last+1+m),low=gap.every(m=>w[m]<hard*.1&&d[m]<Math.min(d[last],d[k])-2.5)
      if(low)for(const m of gap){d[m]=NaN;w[m]=0}
      if(low||gap.every(m=>w[m]>=hard*.1))over.fill(1,last,k)
    }
    last=k
  }
  // A deck of a few metres that lies on the ground all along (a street touches the end of a viaduct) is no bridge.
  for(let k=0;k<n;k++)if(over[k]){let e=k;while(e+1<n&&over[e+1])e++;if(S[e]-S[k]<20&&k>0&&e<n-1){let on=true;for(let m=k;m<=e;m++)if(st[m][5].e.bridge||!(Math.abs(was[m]-d[m])<2.5))on=false;if(on)over.fill(0,k,e+1)}k=e}
  const keys=st.map(p=>key(p)),ends=new Set(road.parts.flatMap(p=>[key(p.e.line[0]),key(p.e.line.at(-1))]))
  keys.forEach((q,k)=>{const h=nodeHeight.get(q);if(ends.has(q)&&h!==undefined&&w[k]<hard){d[k]=h;w[k]=hard}})
  // A branch keeps to the bigger road it leaves as long as their asphalt is one, also where that is a bank the laser does not know yet.
  keys.forEach((q,k)=>{for(const r of ends.has(q)&&nodeRoads.get(q)||[])for(const dir of [1,-1])for(let m=k+dir;m>=0&&m<n&&Math.abs(S[m]-S[k])<250;m+=dir){
    const [x,z]=st[m],o=met(x,z,8,r);if(!o||w[m]>=hard)break
    const v=200*Math.min(1,(8-o.d)/1.5);if(v<w[m])continue
    d[m]=o.h;w[m]=v
  }})
  // Where the network ends it comes to the ground there is, on which the lesser street goes on.
  for(const [a,b] of [[0,1],[n-1,-1]])if(net.nodes.get(keys[a])?.length===1&&w[a]<hard&&was[a]===was[a]){d[a]=was[a];w[a]=hard*.2}
  // Without a height for a long way (no deck, no ground): nothing to lay.
  if(!d.some(v=>v===v))continue
  const kmh=speeds(st,S,k=>{const p=st[k][5];return limitOf(p.e,p.back?p.to-S[k]:S[k]-p.from)})
  const lim=Array.from(kmh,v=>{const a=allowed(v);return [1/(a.crest*SPARE),1/(a.sag*SPARE)]}),limit=(k,sag)=>lim[k][+sag]
  let h=profile(S,d,w,limit)
  // A road that comes back to a place it has been at (a roundabout): one height there.
  const twice=new Map();keys.forEach((q,k)=>{if(ends.has(q))twice.set(q,[...twice.get(q)||[],k])})
  let loop=false
  for(const l of twice.values())if(l.length>1&&l.some(k=>w[k]<hard)){loop=true;const v=l.reduce((a,k)=>a+h[k],0)/l.length;for(const k of l){d[k]=v;w[k]=hard}}
  if(loop)h=profile(S,d,w,limit)
  for(let k=0;k<n;k++){if(ends.has(keys[k])&&!nodeHeight.has(keys[k]))nodeHeight.set(keys[k],h[k]);if(ends.has(keys[k]))nodeRoads.set(keys[k],[...nodeRoads.get(keys[k])||[],rank]);if(k&&!over[k]&&!over[k-1])remember([st[k-1][0],st[k-1][1],h[k-1]],[st[k][0],st[k][1],h[k]],rank)}
  for(let k=1;k<n-1;k++){const a=S[k]-S[k-1],b=S[k+1]-S[k],e=2*((h[k+1]-h[k])/b-(h[k]-h[k-1])/a)/(a+b);if(Math.abs(e)>limit(k,e>0)*1.3)count.sharp++}
  if(at)st.forEach(([x,z],k)=>{if(Math.hypot(x-at[0],z-at[1])<+(opt('reach',60)))console.log('=',rank,'s',S[k].toFixed(0),h[k].toFixed(2),'takes',d[k].toFixed(2),'was',was[k].toFixed(2),Math.round(kmh[k]))})
  // --off: where the line leaves what is measured by more than that many metres, the worst of each stretch.
  if(opt('off'))for(let k=0;k<n;k++)if(w[k]<hard*.1&&Math.abs(h[k]-d[k])>+opt('off')){let e=k,m=k;while(e+1<n&&w[e+1]<hard*.1&&Math.abs(h[e+1]-d[e+1])>+opt('off')){e++;if(Math.abs(h[e]-d[e])>Math.abs(h[m]-d[m]))m=e}console.log('off',(h[m]-d[m]).toFixed(2),'m at',st[m][0].toFixed(0)+','+st[m][1].toFixed(0),'over',(S[e]-S[k]).toFixed(0),'m',Math.round(kmh[m]),'km/h',rank,road.parts[0].e.name,over[k-1]||over[e+1]?'deck':'');k=e}
  count.stations+=n
  // Some way on into the middle of Tallinn, where it is on that ground, for the end to ease out.
  for(let k=0;k<n;k++)if(Math.hypot(st[k][0],st[k][1])<centre-EASE-5)keep[k]=0;else keep[k]=1
  // From each run of stations that is not on a deck one line; onto a deck it goes one station.
  const go=k=>k>=0&&k<n&&keep[k]&&!over[k]
  for(let k=0;k<n;k++)if(go(k)&&!go(k-1)){
    let e=k;while(go(e+1))e++
    const from=k>0&&over[k-1]?k-1:k,to=e<n-1&&over[e+1]?e+1:e
    const end=(q,o)=>over[q]||o>=0&&o<n&&over[o]?DECK:(o<0||o>=n)&&net.nodes.get(keys[q])?.length>1?OPEN:FREE
    // And three metres on under the deck, that the road does not begin to ease out before the deck has it.
    const under=(q,o)=>{if(q<0||!over[q+o]||!(h[q+o]===h[q+o]))return [];const f=Math.min(1,3/Math.abs(S[q+o]-S[q])),at=i=>[st[i][0],st[i][1],h[i]];return [at(q).map((v,i)=>v+(at(q+o)[i]-v)*f)]}
    // A line for each width, neither of them past the joint.
    for(let a=from;a<to;){
      const width=st[a+1][5].e.width;let b=a+1;while(b<to&&st[b+1][5].e.width===width)b++
      rows.push({rank,width,ends:[a===from?end(a,a-1):DECK,b===to?end(b,b+1):DECK],line:[...under(a===from&&over[a]?a:-1,-1),...simplify(st.slice(a,b+1).map(([x,z],m)=>[x,z,h[a+m]])),...under(b===to&&over[b]?b:-1,1)]});count.km+=(S[b]-S[a])/1000;a=b
    }
    k=e
  }
  for(let k=0;k<n;k++)if(keep[k]&&bare[k]&&over[k]&&!(k&&bare[k-1])){
    let e=k;while(e+1<n&&bare[e+1])e++
    const a=Math.max(0,k-1),b=Math.min(n-1,e+1);rows.push({rank,width:st[k][5].e.width,ends:[OVER,OVER],line:simplify(st.slice(a,b+1).map(([x,z],m)=>[x,z,h[a+m]]))});k=e
  }
  if(++rank%200===0)console.error(rank+'/'+roads.length,seconds())
}
closeCaches()
const file=gzipSync(JSON.stringify(pack(rows)),{level:9}),out=opt('out',null)
if(out||!box)writeFileSync(out||new URL('../server/highways.json.gz',import.meta.url),file)
console.log(rank+' roads, '+rows.length+' lines, '+Math.round(count.km)+' km, '+rows.reduce((q,r)=>q+r.line.length,0)+' points, '+Math.round(file.length/1024)+' kB, '+seconds(),JSON.stringify(count))
process.exit(0)
