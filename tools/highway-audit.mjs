// B2263: drives every main and secondary highway of Estonia (tools/highways.mjs) in code and lists where the height, the slope or the
// width changes more sharply than the road design norm lets a road of that speed (server/highway-norm.mjs), worst first.
//
// The heights are the ones the game's car gets: streets.js footing() on the tiles as the server sends them, every metre, in the lane
// on the right and in the one on the left of the middle (1.75 m), from tile to tile and road to road without a stop. The speed is the
// mapped limit (without one 90, on a link 60), less in a bend that is not taken at that speed and where the road ends at another (30).
//   height  a step of more than STEP between two metres, over what the steepest slope gives
//   bend    the slope changes more sharply than on the norm's vertical curve: over a base of 2 × 5, 12 and 25 m the height strays from a
//           curve of the least radius by more than EVEN twice (the evenness of the asphalt, and how finely the profile is kept)
//   slope   steeper over 25 m than the norm allows, plus GRADE
//   width   an edge of the carriageway goes aside more sharply than 1 : TAPER (half as much again where it is steepest), but at the
//           mouth of another street
//   air     the car leaves the ground there at the road's speed (airborne-rules.js hover(), 60 frames a second)
// A place is 60 m of road; its number is how many times the limit was passed.
// node tools/highway-audit.mjs [--road "Tallinn — Tartu"] [--class 0,1,2] [--every n] [--box i0,j0,i1,j1] [--top 25] [--speed 90]
//   [--json out.json] [--against old.json] [--water] [--check]
// The elevation comes from .debug/elevation.sqlite. Without --online nothing is asked of the Land Board (tiles without heights are counted
// and left out), so the water, which a few decks go by, is what the cache has. --water: the water's level in the ground too.
// --every n: of each 12 km of road only one stretch of 12/n km, for a quick look.
// --check ends with an error when a car leaves the ground on a main highway (class 0) at FAST or more, when one has a step there that
// the norm does not know, or, over the whole country, when a class has more places of a kind than `most`: what is left of them is mostly
// slow: links and streets in towns, where a measured deck, a side street and the map's own corners meet.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {highways,network,usual,drives,keyOf} from './highways.mjs'
import {allowed,speeds} from '../server/highway-norm.mjs'
import {data,useElevationCache,closeCaches,tileOrigin} from '../server/geo.mjs'
import {prepare,followStreets} from '../public/grades.js'
import {prepLayer} from '../public/tile-prep-rules.js'
import {footing,deck,laidAt,datum,kerbs} from '../public/streets.js'
import {widthAt} from '../public/street-edge-rules.js'
import {aloft,hover} from '../public/airborne-rules.js'
import {unpack} from '../public/water-level-rules.js'

export const STEP=.05,EVEN=.03,GRADE=.01,TAPER=10,LANE=1.75
const FAST=50,most={height:[25,25,25],bend:[120,70,140],slope:[6,6,15],width:[32,20,32],air:[3,6,6]} // trunk, primary, secondary; before B2263 bend 15384, 8184 and 29710, air 1097, 345 and 1552
const bases=[5,12,25],place=60
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]},flag=k=>argv.includes('--'+k)
const name=opt('road',null),classes=opt('class','0,1,2').split(',').map(Number),every=+opt('every',1),box=opt('box',null)?.split(',').map(Number),top=+opt('top',25),fixed=+opt('speed',0)
if(!flag('online')&&!flag('water'))process.env.OFFLINE='1'
mkdirSync(new URL('../.debug/',import.meta.url),{recursive:true})
useElevationCache(new URL('../.debug/elevation.sqlite',import.meta.url).pathname,{keep:500000})

const cache=new Map();let bare=0
export async function tileAt(k){
  if(cache.has(k))return cache.get(k)
  const [i,j]=k.split(',').map(Number)
  let grid=null;for(let n=0;n<(process.env.OFFLINE?1:4)&&!grid;n++){if(n)await new Promise(r=>setTimeout(r,1500*n));grid=await data('terrain',i,j).catch(()=>null)}
  const raw=await data('tile',i,j),t={...raw,x:i*300,z:j*300,ways:raw?.ways||[],ponds:raw?.ponds||[],grid,grades:prepare(raw?.grades||[],datum),...raw?.ways?prepLayer('tile',{...raw},i,j).joined:{}} // the streets joined as the page does (city.js)
  if(t.grades.length)followStreets(t.grades,[...t.ways,...t.reach||[]]) // B2284: as the page does (city.js)
  if(flag('water')){
    let w;for(let n=0;n<12;n++){w=await data('water',i,j).catch(()=>null);if(w&&!w.late)break;await new Promise(r=>setTimeout(r,1500))}
    if(w?.ponds)t.ponds=[...t.ponds,...w.ponds]
    if(w?.bed?.length&&w.levels)t.lie={...unpack(w),levels:w.levels,known:w.known||[]}
  }
  if(!grid)bare++
  if(cache.size>40)cache.delete(cache.keys().next().value)
  cache.set(k,t);return t
}
// Whether three or more ways meet within 12 m.
function mouths(t,x,z){
  if(!t.nodes){t.nodes=new Map();for(const w of [...t.ways,...t.reach||[]])if(w.width>=3)w.line.forEach((p,k)=>{const q=p[0].toFixed(1)+','+p[1].toFixed(1),o=t.nodes.get(q)||{p,n:0};o.n+=k&&k<w.line.length-1?2:1;t.nodes.set(q,o)});t.nodes=[...t.nodes.values()].filter(o=>o.n>2).map(o=>o.p)}
  return t.nodes.some(p=>Math.abs(p[0]-x)<12&&Math.abs(p[1]-z)<12)
}
// The width and the limit of the tile's own street that runs there.
function streetAt(t,x,z,ux,uz){
  let best=2.5,found=null,at=0
  for(const w of t.ways)if(w.width>=5.5){
    let s=0
    for(let k=1;k<w.line.length;k++){
      const [a,b]=w.line[k-1],dx=w.line[k][0]-a,dz=w.line[k][1]-b,l=Math.hypot(dx,dz);if(l<.05)continue
      if(Math.abs(dx*ux+dz*uz)/l>.9){const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l/l)),d=Math.hypot(x-a-dx*f,z-b-dz*f);if(d<best){best=d;found=w;at=s+l*f}}
      s+=l
    }
  }
  return found&&{way:found,aside:best>.75,width:found.width<4?found.width:widthAt(found,at),mouth:mouths(t,x,z),kmh:found.limits?.find(([a,b])=>at>=a-1&&at<=b+1)?.[2]??null,bridge:!!found.bridge}
}
const seconds=t0=>Math.round((Date.now()-t0)/1000)
const net=network(await highways(box?(i,j)=>i>=box[0]&&i<=box[2]&&j>=box[1]&&j<=box[3]:undefined,true))
const list=drives(net).filter(d=>d.length>30&&d.parts.some(p=>classes.includes(p.e.cls)&&(!name||p.e.name.includes(name))))
const found=[],sum={km:0,left:0},t0=Date.now();let done=0
const profile=opt('profile',null)?[]:null
for(const d of list){
  // Points every metre with the heading, eased over 3 m so that the lanes do not jump at a bend.
  const pts=[];let s=0,p=0
  for(let k=1;k<d.line.length;k++){
    const [a,b]=d.line[k-1],[u,v]=d.line[k],l=Math.hypot(u-a,v-b);if(l<1e-6)continue
    for(;p<=s+l;p++){const f=(p-s)/l;pts.push([a+(u-a)*f,b+(v-b)*f,(u-a)/l,(v-b)/l])}
    s+=l
  }
  const n=pts.length,keep=new Uint8Array(n).fill(1)
  if(name||classes.length<3)for(const q of d.parts)if(!classes.includes(q.e.cls)||name&&!q.e.name.includes(name))keep.fill(0,Math.ceil(q.from),Math.ceil(q.to))
  if(every>1)for(let k=0;k<n;k++)if(Math.floor((k+Math.abs(d.line[0][0]))/(12000/every))%every)keep[k]=0
  if(!keep.includes(1))continue
  const head=pts.map((q,k)=>{let a=0,b=0;for(let e=Math.max(0,k-3);e<=Math.min(n-1,k+3);e++){a+=pts[e][2];b+=pts[e][3]}const l=Math.hypot(a,b)||1;return [a/l,b/l]})
  // What the road is there, and how fast one goes.
  const kmh=new Float32Array(n).fill(NaN),wide=new Float32Array(n).fill(NaN),ys=[new Float32Array(n).fill(NaN),new Float32Array(n).fill(NaN)],bridge=new Uint8Array(n),mouth=new Uint8Array(n)
  for(let k=0,cur=[undefined,undefined],own=null,aside=false;k<n;k++){
    if(!keep[k]){cur=[undefined,undefined];continue}
    const [x,z]=pts[k],[ux,uz]=head[k]
    if(k%4===0||!keep[k-1]){
      const t=await tileAt(keyOf(x,z)),w=streetAt(t,x,z,ux,uz)
      kmh[k]=w?.kmh??(w?usual(w.way.name):90);wide[k]=w?.width??NaN;bridge[k]=+!!w?.bridge;mouth[k]=+!!w?.mouth;own=w?.way;aside=!!w?.aside
    }else{kmh[k]=kmh[k-1];wide[k]=wide[k-1];bridge[k]=bridge[k-1];mouth[k]=mouth[k-1]}
    for(const side of [0,1]){
      const o=side?-LANE:LANE,X=x-uz*o,Z=z+ux*o,t=await tileAt(keyOf(X,Z)) // x + sin, z + cos: the right of (ux,uz) is (-uz,ux)
      // It starts out on its own road, not on one over it.
      const y=footing(t,X,Z,cur[side]??(own&&t.ways.includes(own)&&t.grid?deck(t,X,Z,own):null)??laidAt(t,X,Z))
      // Where the page pushes a branch aside from the map's line (road-joins.js) the kerb beside it is not in the lane.
      const lift=aside?kerbs(t).raise(X,Z):0;ys[side][k]=cur[side]=lift&&Math.abs(y-laidAt(t,X,Z)-lift)<.001?y-lift:y
    }
    sum.km+=.001
  }
  if(profile)profile.push({pts:pts.map(q=>[+q[0].toFixed(1),+q[1].toFixed(1)]),ys:ys.map(y=>Array.from(y,v=>+(v+datum).toFixed(3))),kmh:Array.from(kmh,v=>Math.round(v)),parts:d.parts.map(q=>[q.e.name,q.from,q.to])})
  kmh.set(fixed?kmh.fill(fixed):speeds(pts,Array.from({length:n},(_,k)=>k),k=>k<2||k>n-3?30:kmh[k]===kmh[k]?kmh[k]:90))
  const marks=[],mark=(kind,k,over,what)=>{if(over>1)marks.push({kind,k,over,what})}
  for(let k=1;k<n;k++){
    if(!keep[k]||!keep[k-1])continue
    const lim=allowed(kmh[k])
    for(const y of ys){
      const step=Math.abs(y[k]-y[k-1]);mark('height',k,step/(lim.slope+STEP),step)
      for(const L of bases)if(k>=L&&k+L<n){
        const e=y[k+L]-2*y[k]+y[k-L];if(!(e===e))continue
        mark('bend',k,Math.abs(e)/(L*L/(e<0?lim.crest:lim.sag)+2*EVEN),e/L/L)
      }
      if(k>=25){const g=Math.abs(y[k]-y[k-25])/25;mark('slope',k-12,g/(lim.slope+GRADE),g)}
    }
    if(k>=8&&k%4===0&&keep[k-8]&&!mouth[k]&&!mouth[k-4]&&!mouth[k-8]){const by=Math.abs(wide[k]-wide[k-8]);mark('width',k-4,by/2/8*TAPER/1.5,by)}
  }
  for(const y of ys){const h=aloft();let from=-1;for(let k=0,at=0;at<n-1;){
    k=Math.floor(at);if(!keep[k]||!(y[k+1]===y[k+1])){at++;h.ground=NaN;from=-1;continue}
    const f=at-k,v=(fixed||kmh[k])/3.6;hover(h,'Car',y[k]+(y[k+1]-y[k])*f,from<0?0:v/60,1/60);from=at;if(h.up)mark('air',k,1+h.top*10+1e-6,h.top);at+=v/60
  }}
  marks.sort((a,b)=>b.over-a.over)
  const taken=new Map()
  for(const m of marks){
    const l=taken.get(m.kind)||[];if(l.some(k=>Math.abs(k-m.k)<place))continue
    l.push(m.k);taken.set(m.kind,l)
    const part=d.parts.find(q=>m.k>=q.from-.01&&m.k<=q.to+.01)||d.parts[0],[x,z]=pts[m.k]
    found.push({kind:m.kind,over:+m.over.toFixed(2),what:+m.what.toPrecision(3),x:Math.round(x),z:Math.round(z),kmh:Math.round(kmh[m.k]),cls:part.e.cls,road:part.e.name,bridge:!!bridge[m.k],from:tileOrigin(...keyOf(x,z).split(',').map(Number)).slice(0,5)})
  }
  if(++done%200===0)console.error(done+'/'+list.length,Math.round(sum.km)+' km',found.length,seconds(t0)+' s')
}
found.sort((a,b)=>b.over-a.over)
const kinds=['height','bend','slope','width','air'],tally={}
for(const c of [0,1,2])tally[['trunk','primary','secondary'][c]]=Object.fromEntries(kinds.map(k=>[k,found.filter(f=>f.cls===c&&f.kind===k).length]))
console.log(Math.round(sum.km)+' km of road, both lanes, '+seconds(t0)+' s'+(bare?', '+bare+' tiles without heights':''));console.table(tally)
for(const k of kinds){const l=found.filter(f=>f.kind===k);if(l.length)console.log(k+': '+l.length+', worst '+l[0].over+' times the limit')}
for(const f of found.slice(0,top))console.log([f.over,f.kind,f.what,'at '+f.x+','+f.z,f.kmh+' km/h',f.road||'-',f.bridge?'bridge':'',f.from].join('  '))
if(opt('json',null))writeFileSync(opt('json'),JSON.stringify({km:sum.km,tally,found}))
if(profile)writeFileSync(opt('profile'),JSON.stringify(profile))
if(opt('against',null)){const was=JSON.parse(readFileSync(opt('against')));console.log('before');console.table(was.tally)}
closeCaches()
if(flag('check')){
  const bad=found.filter(f=>f.cls===0&&(f.kind==='air'&&f.kmh>=FAST||f.kind==='height'&&f.kmh>=70)).map(f=>[f.kind,f.what,f.x+','+f.z,f.kmh+' km/h',f.road].join(' '))
  if(!name&&!box&&every===1&&classes.length===3)for(const k of kinds)most[k].forEach((m,c)=>{const n=found.filter(f=>f.cls===c&&f.kind===k).length;if(n>m)bad.push(k+' '+n+' places on class '+c+', at most '+m)})
  if(bare>list.length/50)bad.push(bare+' tiles without heights: run it once with --online')
  if(bad.length){console.error('NOT SMOOTH\n'+bad.join('\n'));process.exit(1)}
  console.log('smooth: no jump on the main highways')
}
process.exit(0)
