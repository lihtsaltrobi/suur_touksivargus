// B2139: goes along every tram and railway track of a tile, as the game builds it (tools/tile-world.mjs), with a tram or a
// train on it, and lists whatever of the street stands in its way: posts, signs, benches, bins, adverts, trees, parked things,
// and any drawn part of them, a hanging one too, that comes within 1.8 m of the track's middle (more in a curve: by the
// swing of the car) between the wheels and the roof. It measures with the cars themselves, metre by metre, and not with the
// strip the placing rule keeps free (public/track-way-rules.js), so the two check one another.
//   node tools/track-clear.mjs                       all the tiles of Tallinn with a track, the bundled map (some 10 min)
//   node tools/track-clear.mjs --tiles 2,3 9,0       these alone
//   node tools/track-clear.mjs --from http://127.0.0.1:8260   with the measured houses of a running server
//   node tools/track-clear.mjs --all --trams         every line it finds, not only the sums; the tiles with a tram line alone
import {pathToFileURL} from 'node:url'
import {build} from './tile-world.mjs'
import {KINDS,joined} from '../public/track-way-rules.js'
import {stub} from '../public/loco-stub.js'
import {posts,world} from '../public/linnahall-rules.js'
import {railHeight,terrain,tramHeight} from '../public/streets.js'

const HALF=1.8,CELL=.25,EDGE=180,N=2*EDGE/CELL
// EDGE: 30 m past the tile's edge, where the lights of its junctions may stand.
// The ground a tile's trams and trains pass over, in cells of a quarter metre: 1 a tram, 2 a train.
export function swept(t){
  const map=new Uint8Array(N*N)
  let any=false
  for(const [kind,bit,lines] of [['tram',1,[...t.trams||[],...t.driven?.trams||[]]],['rail',2,[...(t.rails||[]).filter(l=>!stub(l)),...t.driven?.rails||[]]]])for(const {line} of joined(lines)){
    const {body,chord}=KINDS[kind],at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
    const total=at.at(-1),point=s=>{s=Math.max(0,Math.min(total,s));let i=1;while(i<at.length-1&&at[i]<s)i++;const [a,b]=line[i-1],[u,v]=line[i],f=(s-at[i-1])/(at[i]-at[i-1]||1);return [a+(u-a)*f,b+(v-b)*f]}
    for(let s=chord/2;s<=total-chord/2;s+=.5){
      const f=point(s+chord/2),b=point(s-chord/2),n=Math.hypot(f[0]-b[0],f[1]-b[1]),x=(f[0]+b[0])/2-t.x,z=(f[1]+b[1])/2-t.z
      if(n<1||Math.max(Math.abs(x),Math.abs(z))>EDGE+body/2)continue
      const dx=(f[0]-b[0])/n,dz=(f[1]-b[1])/n
      // The car stands no further out at the ends of a line than the line goes.
      const l0=Math.max(-body/2,-s),l1=Math.min(body/2,total-s)
      for(let l=l0;l<=l1;l+=CELL*.7)for(let w=-HALF;w<=HALF;w+=CELL*.7){
        const i=Math.floor((x+dx*l-dz*w+EDGE)/CELL),j=Math.floor((z+dz*l+dx*w+EDGE)/CELL)
        if(i>=0&&j>=0&&i<N&&j<N){map[j*N+i]|=bit;any=true}
      }
    }
  }
  return any?{has:(x,z)=>{const i=Math.floor((x-t.x+EDGE)/CELL),j=Math.floor((z-t.z+EDGE)/CELL);return i>=0&&j>=0&&i<N&&j<N?map[j*N+i]:0}}:null
}
// How high over the rails a point is, where a car passes there; Infinity elsewhere.
export function overRail(t,way,x,y,z){
  const bits=way.has(x,z)
  if(!bits)return null
  let best=null
  if(bits&1){const h=y-tramHeight(t,x,z);if(h>KINDS.tram.low-.05&&h<KINDS.tram.high)best=h}
  if(bits&2){const h=y-(railHeight(t,x,z)??terrain(t,x,z));if(h>KINDS.rail.low-.05&&h<KINDS.rail.high)best=h}
  return best
}
// What is no thing of the street: the ground and what lies on it, water, the houses, the decks of bridges and the railway platforms, whose places
// are the map's own.
const laid=/^(Maapind|Teekate|Kontaktvarjud|Langenud lehed|Sillad|raudteeperroon|Kleebised seintel|facade.*)$/
const boxed=(b,pad=0)=>{const out=[],n=Math.max(1,Math.ceil(b.w/.4)),m=Math.max(1,Math.ceil(b.d/.4)),c=b.c??1,s=b.s??0;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const u=(b.w+pad)*(i/n-.5),v=(b.d+pad)*(j/m-.5);out.push([b.x+u*c+v*s,b.z-u*s+v*c])}return out}
// The posts under Linnahall's terrace stand where they do in the city, over a metre clear of the rails: it is the timetable's line
// that runs beside its rails there.
const known=posts.map(q=>world(q.w,q.v))
// A box of 100 m² is a building (the station's hall), not a thing of the street, and a railway
// platform belongs beside its track. A buffer stop belongs at the dead end of a railway track.
function deadEnds(t){
  const all=(t.rails||[]).flatMap(l=>[l[0],l.at(-1)])
  return all.filter(([x,z],i)=>!all.some(([u,v],k)=>k!==i&&Math.hypot(u-x,v-z)<.3)&&!t.rails.some(l=>l.slice(1,-1).some(([u,v])=>Math.hypot(u-x,v-z)<.3)))
}
export function inTheWay(t){
  const ends=deadEnds(t),way=swept(t),out=[]
  if(!way)return out
  const say=(what,x,z,h,more)=>out.push({what,x:+x.toFixed(1),z:+z.toFixed(1),h:+h.toFixed(1),...more})
  // Somewhere up a thing from its foot at y to its top.
  const stands=(x,z,y,top)=>{for(let h=y+.35;h<=Math.max(y+.35,top);h+=.5){const o=overRail(t,way,x,h,z);if(o!==null)return o}return null}
  const thingOf=(what,points,y,top,more)=>{for(const [x,z] of points){const h=stands(x,z,y,top);if(h!==null){say(what,x,z,h,more);return}}}
  for(const q of t.things||[])thingOf(q.kind,[[q.x,q.z],...q.solids.flatMap(b=>boxed(b))],q.y,Math.max(q.y+.4,...q.solids.map(b=>b.h)))
  for(const b of t.props||[])if(!b.thing)thingOf('ese',boxed(b),b.h===undefined?0:Math.min(b.h-.4,t.height(b.x,b.z)),b.h)
  for(const b of t.solids||[])if(!b.line&&!b.edge&&!b.platform&&b.w*b.d<100&&!known.some(([x,z])=>Math.hypot(x-b.x,z-b.z)<.1)&&!ends.some(([x,z])=>Math.hypot(x-b.x,z-b.z)<6))thingOf('takistus',boxed(b),Math.min(b.h-.4,Math.max(b.base??-1e9,t.height(b.x,b.z))),b.h)
  for(const v of t.rides||[])thingOf('sõiduk '+(v.type||'Bolt'),[[v.x,v.z],[v.x+Math.sin(v.a),v.z+Math.cos(v.a)],[v.x-Math.sin(v.a),v.z-Math.cos(v.a)]],v.y??t.height(v.x,v.z),0)
  for(const v of t.standing||[])thingOf('pargitud auto',boxed({x:v.x,z:v.z,w:1.8,d:4.2,c:Math.cos(v.a||0),s:Math.sin(v.a||0)}),t.height(v.x,v.z),0)
  for(const k of t.g.userData.trunks||[])thingOf('puu',[[k[0],k[1]]],t.height(k[0],k[1]),t.height(k[0],k[1])+4)
  for(const s of t.ads||[]){
    // The whole width of the picture, frame and all, at its foot, its middle and its top.
    const f=s.f,w=f?f.w+f.frame:s.kind==='column'?1.3:(s.w||1)+.3,low=f?f.y-f.h/2:s.y,high=f?f.y+f.h/2:s.y+s.h,y=s.y0??(f?s.y:t.height(s.x,s.z))
    if(!Number.isFinite(low)||!s.a&&s.a!==0)continue
    for(const [x,z] of boxed({x:s.x,z:s.z,w,d:.3,c:Math.cos(s.a),s:Math.sin(s.a)})){const h=[low,(low+high)/2,high].map(v=>overRail(t,way,x,y+v,z)).find(v=>v!==null);if(h!==undefined){say('reklaam '+(s.kind||(s.big?'suur':'väike')),x,z,h);break}}
  }
  for(const s of t.posters||[])if(s.type==='banner'){for(let k=-20;k<=20;k++){const x=s.x+Math.cos(s.a)*s.span/2*k/20,z=s.z-Math.sin(s.a)*s.span/2*k/20,h=overRail(t,way,x,t.height(s.x,s.z)+4.5,z);if(h!==null){say('plakat üle tänava',x,z,h);break}}}
  return out
}
// Every drawn part, by the triangles of the tile's meshes: [{mesh, n, x, z, h}], the names with the most first.
export function drawnInTheWay(t,T){
  const way=swept(t),found=new Map();if(!way)return []
  const p=[new T.Vector3(),new T.Vector3(),new T.Vector3()],m=new T.Matrix4(),im=new T.Matrix4()
  t.g.updateMatrixWorld(true)
  const see=(name,q)=>{
    const long=Math.max(p[0].distanceTo(p[1]),p[1].distanceTo(p[2]),p[2].distanceTo(p[0])),n=Math.min(60,Math.max(1,Math.ceil(long/.5)))
    for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
      const a=i/n,b=j/n,c=1-a-b,x=p[0].x*a+p[1].x*b+p[2].x*c,z=p[0].z*a+p[1].z*b+p[2].z*c
      if(!way.has(x,z))continue
      const h=overRail(t,way,x,p[0].y*a+p[1].y*b+p[2].y*c,z)
      if(h===null)continue
      const k=name+'|'+Math.round(x/6)+'|'+Math.round(z/6),o=found.get(k)
      if(o)o.n++;else found.set(k,{mesh:name,n:1,x:+x.toFixed(1),z:+z.toFixed(1),h:+h.toFixed(1)})
      return
    }
  }
  t.g.traverse(o=>{
    if(!o.isMesh||o===t.groundMesh||laid.test(o.name)||!o.visible)return
    const pos=o.geometry.attributes.position,ix=o.geometry.index,count=ix?ix.count:pos.count,name=o.name||o.material?.name||o.geometry.type
    for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
      if(o.isInstancedMesh){o.getMatrixAt(k,im);m.multiplyMatrices(o.matrixWorld,im)}else m.copy(o.matrixWorld)
      if(o.isInstancedMesh){o.geometry.boundingSphere||o.geometry.computeBoundingSphere();p[0].copy(o.geometry.boundingSphere.center).applyMatrix4(m);if(!Number.isFinite(p[0].x))continue}
      for(let i=0;i<count;i+=3){for(let c=0;c<3;c++)p[c].fromBufferAttribute(pos,ix?ix.getX(i+c):i+c).applyMatrix4(m);see(name)}
    }
  })
  return [...found.values()].sort((a,b)=>b.n-a.n)
}
// The tiles of Tallinn with a track or a tram line in them.
export async function trackTiles({trams=false}={}){
  const {data,drivenAt}=await import('../server/geo.mjs'),out=[]
  for(let i=-42;i<=60;i++)for(let j=-42;j<=48;j++){
    const driven=await drivenAt(i,j),{tramsAt,tracksAt}=await import('../server/geo.mjs')
    if(tramsAt(i,j).length||driven?.trams||!trams&&(tracksAt(i,j).length||driven?.rails))out.push([i,j])
  }
  return out
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  // The whole town in parts, one process after another: what a tile leaves behind in the modules would fill the memory.
  const args=process.argv.slice(2),PARTS=10,has=k=>args.includes('--'+k),from=has('from')?args[args.indexOf('--from')+1]:null
  const some=has('tiles')?args.slice(args.indexOf('--tiles')+1).filter(a=>/^-?\d+,-?\d+$/.test(a)).map(a=>a.split(',').map(Number)):null
  if(!some&&!has('part')){
    const {spawnSync}=await import('node:child_process');let all={sums:{},drawn:{},bad:0,done:0}
    for(let p=0;p<PARTS;p++){
      const r=spawnSync(process.execPath,[...process.execArgv,process.argv[1],...args,'--part',String(p)],{encoding:'utf8',maxBuffer:1e9,stdio:['ignore','pipe','inherit']}),lines=r.stdout.trimEnd().split('\n'),last=lines.pop()
      for(const l of lines)console.log(l)
      if(!last?.startsWith('{'))throw Error('osa '+p+' katkes: '+last)
      const s=JSON.parse(last);all.bad+=s.bad;all.done+=s.done
      for(const k of ['sums','drawn'])for(const [n,v] of Object.entries(s[k]))all[k][n]=(all[k][n]||0)+v
    }
    console.log(all.done,'ruutu,',all.bad,'asja rööbastee ees',JSON.stringify(all.sums),has('drawn')?JSON.stringify(all.drawn):'')
    process.exit(all.bad?1:0)
  }
  const part=has('part')?+args[args.indexOf('--part')+1]:null
  const list=some||(await trackTiles({trams:has('trams')})).filter((q,k,l)=>Math.floor(k*PARTS/l.length)===part),{T}=await import('../public/art.js')
  const sums={},drawn={};let bad=0,done=0
  for(const [i,j] of list){
    const at=Date.now(),{t}=await build(i,j,{from})||{}
    if(!t)continue
    const l=inTheWay(t),d=has('drawn')?drawnInTheWay(t,T):[];done++
    for(const o of l)sums[o.what]=(sums[o.what]||0)+1
    for(const o of d)drawn[o.mesh]=(drawn[o.mesh]||0)+1
    bad+=l.length
    if(l.length||has('all'))console.log(i+','+j,l.length,'ees',Date.now()-at,'ms')
    for(const o of l)console.log('   ',o.what.padEnd(22),o.x,o.z,'kõrgusel',o.h)
    for(const o of d)console.log('    joonis',o.mesh.padEnd(22),o.x,o.z,'kõrgusel',o.h,'×'+o.n)
  }
  if(part!==null)console.log(JSON.stringify({sums,drawn,bad,done}))
  else console.log(done,'ruutu,',bad,'asja rööbastee ees',JSON.stringify(sums),has('drawn')?JSON.stringify(drawn):'')
  process.exit(bad?1:0)
}
