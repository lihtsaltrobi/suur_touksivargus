// B1745: how footpaths meet, read from the mesh as road-art.js lays it, on flat ground: a) path ends whose corners stick
// out past every path they meet; b) square metres where paths of two surfaces lie in one plane over each other; c) square
// metres of separate footpath with a street's pavement over it. Plain node, no browser.
//   node dev/path-ends.mjs [--box i0,j0,i1,j1] [--every 1] [--top 12] [--from ../other-worktree]
//   node dev/path-ends.mjs --map x,z[,metres] --out file.png        draws a place in its own colours
import {writeFileSync} from 'node:fs'
import {deflateSync,crc32} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const map=opt('map',null)?.split(',').map(Number),[i0,j0,i1,j1]=map?[0,1,0,1].map(k=>Math.round(map[k]/300)):opt('box','-14,-8,14,11').split(',').map(Number)
const every=+opt('every',1),top=+opt('top',12),root=resolve(opt('from','.')),from=f=>import(pathToFileURL(root+'/'+f).href)
const {data}=await from('server/geo.mjs'),{T}=await from('public/art.js'),{kerbs}=await from('public/streets.js'),{pavement}=await from('public/road-mesh.js'),{bends}=await from('public/road-bends.js')
const {pavementKind}=await from('public/ground-detail-rules.js')
const {joinStreets}=await from('public/tile-prep-rules.js'),{edges}=await from('public/road-joins.js'),{finish}=await from('public/build-steps.js'),{look}=await from('public/road-surface.js')
const {hypot,floor,ceil,min,max,abs}=Math,STEP=.125,key=p=>p[0].toFixed(1)+','+p[1].toFixed(1)
function lay(t){
  const g=new T.Group(),s=pavement({...t,g},{snow:false}),trims=finish(bends(t,s))
  for(const f of t.forks)if(max(abs(f.at[0]-t.x),abs(f.at[1]-t.z))<165)s.fork(f)
  finish(s.islands(t.medians.islands))
  for(const way of t.ways){
    let along=0
    const [a,b]=trims.get(way)||[0,0],total=way.line.reduce((s,p,k)=>k?s+hypot(p[0]-way.line[k-1][0],p[1]-way.line[k-1][1]):0,0)
    for(let k=1;k<way.line.length;k++){
      const [x,z]=way.line[k-1],[u,v]=way.line[k],len=hypot(u-x,v-z)
      if(len<.1)continue
      const dx=(u-x)/len,dz=(v-z)/len,point=(d,side=0)=>[x+dx*d+dz*side,z+dz*d-dx*side],count=ceil(len/10)
      for(let j=0;j<count;j++){
        const d=len/count*(j+.5),p=point(d),bits=edges(way,along+d)
        if(max(abs(p[0]-t.x),abs(p[1]-t.z))>165)continue
        s.add(point,d,len/count,way.width,a-along,total-b-along,way,[],bits,along);s.cycle(point,d,len/count,way,along+d,a-along,total-b-along,bits)
      }
      along+=len
    }
  }
  s.finish()
  return g.children[0]?.geometry
}
// Triangles by metre cell: [corners, height over the ground, colour, path?, pavement?, order].
function reader(geo,t){
  const p=geo.attributes.position.array,c=geo.attributes.color.array,s=geo.attributes.slush.array,I=geo.index.array,cells=new Map()
  for(let n=0;n<I.length;n+=3){
    const q=[0,1,2].map(e=>[p[3*I[n+e]],p[3*I[n+e]+2]]),v=s[I[n]],y=max(...[0,1,2].map(e=>p[3*I[n+e]+1])),low=min(...[0,1,2].map(e=>p[3*I[n+e]+1]))
    const e={q,y,low,color:[0,1,2].map(k=>c[3*I[n]+k].toFixed(3)).join(),rgb:[0,1,2].map(k=>c[3*I[n]+k]),path:v===5||v===7,walk:v>=5.2&&v<6,road:abs(v)<=1.01,sign:Math.sign((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]))}
    if(!e.sign)continue
    for(let i=floor(min(...q.map(a=>a[0]))/2);i<=floor(max(...q.map(a=>a[0]))/2);i++)for(let j=floor(min(...q.map(a=>a[1]))/2);j<=floor(max(...q.map(a=>a[1]))/2);j++){const k=i*65536+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e)}
  }
  return (x,z)=>(cells.get(floor(x/2)*65536+floor(z/2))||[]).filter(({q,sign})=>[0,1,2].every(k=>{const [a,b]=q[k],[c,d]=q[(k+1)%3];return ((c-a)*(z-b)-(d-b)*(x-a))*sign>-1e-4}))
}
const far=(line,x,z)=>{let b=Infinity;for(let k=1;k<line.length;k++){const [p,q]=line[k-1],dx=line[k][0]-p,dz=line[k][1]-q,f=max(0,min(1,((x-p)*dx+(z-q)*dz)/(dx*dx+dz*dz||1)));b=min(b,hypot(x-p-dx*f,z-q-dz*f))}return b}
const out=[];let tiles=0,ends=0,lost=0,halves=0,double=0,under=0,triangles=0,ms=0
const pave=[],half=[]
for(let i=i0;i<=i1;i+=every)for(let j=j0;j<=j1;j+=every){
  const raw=await data('tile',i,j).catch(()=>null)
  if(!raw?.ways?.length)continue
  const J=joinStreets([...raw.ways,...raw.reach||[]],raw.ways.length,[],[i*300,j*300]),t={...raw,x:i*300,z:j*300,height:()=>0,grades:[],ways:J.ways,reach:J.reach,forks:J.forks,medians:J.medians,solids:[]}
  const a=performance.now(),geo=lay(t);ms+=performance.now()-a
  if(!geo)continue
  tiles++;triangles+=geo.index.count/3
  const seen=reader(geo,t)
  if(map){draw(seen,map);process.exit(0)}
  const paths=[...J.ways,...J.reach].filter(w=>w.width<=3&&!w.passage&&w.line.length>1),roads=[...J.ways,...J.reach].filter(w=>w.width>3),at=new Map()
  for(const w of paths)for(const p of w.line){const k=key(p);if(!at.has(k))at.set(k,[]);at.get(k).push(w)}
  const rawAt=new Map();for(const w of [...raw.ways,...raw.reach||[]])if(w.width<=3)for(const p of w.line)rawAt.set(key(p),(rawAt.get(key(p))||0)+1)
  for(const w of paths)for(const [k,k1] of [[0,1],[w.line.length-1,w.line.length-2]]){
    const [x,z]=w.line[k],others=(at.get(key(w.line[k]))||[]).filter(o=>o!==w)
    if(!others.length&&rawAt.get(key(w.line[k]))>1)lost++
    if(!others.length||abs(x-t.x)>150||abs(z-t.z)>150||roads.some(r=>far(r.line,x,z)<r.width/2+1))continue
    ends++
    let l=0,dx=0,dz=0;for(let q=k;q>=0&&q<w.line.length&&l<1.5;q+=Math.sign(k1-k)){dx=w.line[q][0]-x;dz=w.line[q][1]-z;l=hypot(dx,dz)}
    dx/=l||1;dz/=l||1
    // The surface changes somewhere on the other path, not at its edge.
    const o=others.find(o=>!o.line.slice(0,1).concat(o.line.slice(-1)).some(p=>key(p)===key(w.line[k])))
    if(o&&look(o).path!==look(w).path){
      const c=[-.5,.5].map(f=>seen(x+dx*f*o.width/2,z+dz*f*o.width/2).filter(e=>e.path).reduce((m,e)=>!m||e.y>m.y?e:m,null)?.color)
      if(c[0]&&c[1]&&c[0]!==c[1]){halves++;if(half.length<400)half.push([x.toFixed(1),z.toFixed(1),w.surface||'asphalt','on',o.surface||'asphalt'].join(' '))}
    }
    let worst=0
    for(const s of [-1,1])for(const b of [.06,-.3]){
      const X=x+dx*b+dz*s*(w.width/2-.06),Z=z+dz*b-dx*s*(w.width/2-.06),gap=min(...others.map(o=>far(o.line,X,Z)-o.width/2))
      if(gap>.12&&seen(X,Z).some(e=>e.path))worst=max(worst,gap)
    }
    if(worst)out.push({x:+x.toFixed(1),z:+z.toFixed(1),gap:+worst.toFixed(2),name:look(w).path===look(others[0]).path?'same':(w.surface||'asphalt')+' on '+(others[0].surface||'asphalt'),w:w.width})
  }
  const main=[...J.ways,...J.reach].filter(w=>w.width>=6&&!w.bridge)
  const shared=kerbs({...t}),divided=new Map(main.map(m=>[m,pavementKind(m,{old:false,W:shared.width(m),cycle:!!m.cycle?.some(c=>c>0),beside:false})==='split']))
  // Each path's own strip, a quarter metre apart: what lies there.
  for(const w of J.ways.filter(w=>paths.includes(w)))for(let k=1;k<w.line.length;k++){
    const [x,z]=w.line[k-1],[u,v]=w.line[k],len=hypot(u-x,v-z),n=ceil(len/.5)
    for(let a=0;a<n;a++)for(let b=0;b<w.width/.5;b++){
      const d=len*(a+.5)/n,s=(b+.5)*.5-w.width/2,X=x+(u-x)*d/len+(v-z)/len*s,Z=z+(v-z)*d/len-(u-x)/len*s
      if(abs(X-t.x)>150||abs(Z-t.z)>150)continue
      const l=seen(X,Z),p=l.filter(e=>e.path)
      if(p.some((e,i)=>p.some((f,j)=>j>i&&f.color!==e.color&&abs(f.y-e.y)<.02&&abs(f.low-e.low)<.02)))double+=.5*len/n
      const top=l.reduce((m,e)=>!m||e.y>m.y?e:m,null)
      if(top?.walk&&!main.some(m=>divided.get(m)&&!w.bike&&far(m.line,X,Z)<m.width/2+6)&&main.some(m=>m.line.some((q,i)=>{if(!i)return false;const [a,b]=m.line[i-1],l=hypot(q[0]-a,q[1]-b)||1,ex=(q[0]-a)/l,ez=(q[1]-b)/l,f=(X-a)*ex+(Z-b)*ez;return f>0&&f<l&&abs((X-a)*ez-(Z-b)*ex)<m.width/2+6&&abs((u-x)/len*ex+(v-z)/len*ez)>.85}))){under+=.5*len/n;if(pave.length<4000)pave.push([X,Z])}
    }
  }
  geo.dispose()
}
console.log(`box ${[i0,j0,i1,j1]}: ${tiles} tiles, ${triangles} triangles, laid in ${(ms/1000).toFixed(1)} s`)
const other=out.filter(o=>o.name!=='same')
console.log(`a) path ends at another path: ${ends}; sticking out past it: ${out.length}, of another surface ${other.length}, by .5 m or more ${out.filter(o=>o.gap>=.5).length}`)
console.log(`   a square half patch on the other path (surface changes in its middle): ${halves}; ends whose node the smoothing moved off the other path: ${lost}`)
console.log(`b) two surfaces in one plane: ${double.toFixed(0)} m²`)
console.log(`c) footpath under a street's pavement (a plain one under a pavement with its own cycle half not counted): ${under.toFixed(0)} m²`)
for(const o of [...other].sort((a,b)=>b.gap-a.gap).slice(0,top))console.log('  ',o.gap,'at',o.x+','+o.z,o.name,o.w)
console.log('half patches',half.filter((_,k)=>k%ceil(half.length/8||1)===0).join('  |  '))
console.log('pavement over',pave.filter((_,k)=>k%ceil(pave.length/8||1)===0).map(p=>p.map(v=>v.toFixed(0)).join()).join('  '))
function draw(seen,[x,z,size=20]){
  const w=800,row=[],b=v=>Math.round(255*max(0,min(1,v))**.4545)
  for(let j=0;j<w;j++){
    const line=Buffer.alloc(1+3*w)
    for(let i=0;i<w;i++){const e=seen(x-size/2+(i+.5)*size/w,z-size/2+(j+.5)*size/w).reduce((m,e)=>!m||e.y>m.y?e:m,null);line.set(e?e.rgb.map(b):[110,160,80],1+3*i)}
    row.push(line)
  }
  const chunk=(k,d)=>{const b=Buffer.concat([Buffer.from(k),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c])},head=Buffer.alloc(13)
  head.writeUInt32BE(w);head.writeUInt32BE(w,4);head.set([8,2,0,0,0],8)
  writeFileSync(opt('out','map.png'),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(Buffer.concat(row))),chunk('IEND',Buffer.alloc(0))]))
}
process.exit(0)
