// B1746: finds broken street edges: a) ground between carriageways narrower than an island may be (slivers), and kerbs and
// ground of an island under or over another carriageway's asphalt; b) places where a street's edge steps aside; c) lone
// pieces of kerb or pavement. It lays each tile's streets with the real code on flat ground, as road-art.js roads() does,
// and reads the mesh from above on a grid. Plain node, no browser.
// --map x,z[,metres] draws what it saw round a point: grey asphalt, white kerb, brown pavement, green ground (map.png).
// node dev/road-edges.mjs [--box i0,j0,i1,j1] [--every 1] [--top 15] [--json out.json] [--from ../other-worktree]
import {writeFileSync} from 'node:fs'
import {deflateSync,crc32} from 'node:zlib'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const map=opt('map',null)?.split(',').map(Number)
const [i0,j0,i1,j1]=map?[0,1,0,1].map(k=>Math.round(map[k]/300)):opt('box','-12,-8,14,8').split(',').map(Number),top=+opt('top',15),every=+opt('every',1),root=resolve(opt('from','.'))
const from=f=>import(pathToFileURL(root+'/'+f).href)
const {data}=await from('server/geo.mjs'),{T}=await from('public/art.js'),{pavement}=await from('public/road-mesh.js'),{bends}=await from('public/road-bends.js')
const {joinStreets}=await from('public/tile-prep-rules.js'),{edges}=await from('public/road-joins.js'),{finish}=await from('public/build-steps.js')
const STEP=.25,N=1200,{hypot,floor,ceil,min,max,abs}=Math

// What is seen from above at each quarter metre: 0 ground, 1 asphalt, 2 kerb, 3 pavement, 4 paint is left out.
function laid(t){
  const g=new T.Group(),s=pavement({...t,g},{snow:false}),trims=finish(bends(t,s))
  for(const f of t.forks)if(max(abs(f.at[0]-t.x),abs(f.at[1]-t.z))<165)s.fork(f)
  if(s.islands)finish(s.islands(t.medians.islands))
  for(const way of t.ways){
    let along=0
    const [a,b]=trims.get(way)||[0,0],total=way.line.reduce((s,p,k)=>k?s+hypot(p[0]-way.line[k-1][0],p[1]-way.line[k-1][1]):0,0)
    for(let k=1;k<way.line.length;k++){
      const [x,z]=way.line[k-1],[u,v]=way.line[k],len=hypot(u-x,v-z)
      if(len<.1)continue
      const dx=(u-x)/len,dz=(v-z)/len,point=(d,side=0)=>[x+dx*d+dz*side,z+dz*d-dx*side],count=ceil(len/10)
      for(let j=0;j<count;j++){
        const d=len/count*(j+.5),p=point(d)
        if(max(abs(p[0]-t.x),abs(p[1]-t.z))<=165)s.add(point,d,len/count,way.width,a-along,total-b-along,way,[],edges(way,along+d),along)
      }
      along+=len
    }
  }
  s.finish()
  const seen=new Uint8Array(N*N),height=new Float32Array(N*N).fill(-1),geo=g.children[0]?.geometry
  if(!geo)return {seen,triangles:0}
  const p=geo.attributes.position.array,slush=geo.attributes.slush.array,idx=geo.index.array
  for(let n=0;n<idx.length;n+=3){
    const v=slush[idx[n]],kind=v<1.5&&v>-1.5||v===3.5?1:v>=4&&v<4.6||v>=6.1&&v<6.6?2:v>=5&&v<6?3:0
    if(!kind)continue
    const q=[0,1,2].map(e=>[(p[3*idx[n+e]]-t.x+150)/STEP-.5,(p[3*idx[n+e]+2]-t.z+150)/STEP-.5]),y=max(...[0,1,2].map(e=>p[3*idx[n+e]+1]))
    const [A,B,C]=q,turn=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(abs(turn)<1e-6)continue
    const side=(a,b,x,z)=>((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))*Math.sign(turn)
    for(let j=max(0,ceil(min(A[1],B[1],C[1])));j<=min(N-1,floor(max(A[1],B[1],C[1])));j++)for(let i=max(0,ceil(min(A[0],B[0],C[0])));i<=min(N-1,floor(max(A[0],B[0],C[0])));i++)
      if(y>height[j*N+i]&&side(A,B,i,j)>-.02&&side(B,C,i,j)>-.02&&side(C,A,i,j)>-.02){height[j*N+i]=y;seen[j*N+i]=kind}
  }
  geo.dispose()
  return {seen,triangles:idx.length/3}
}
// The pieces of one thing: [{n, x, z, on: how many of its neighbours are of each kind}].
function pieces(seen,want){
  const done=new Uint8Array(N*N),out=[]
  for(let q0=0;q0<N*N;q0++)if(want(seen[q0])&&!done[q0]){
    const list=[q0],on=[0,0,0,0];let edge=false,x0=N,x1=0,z0=N,z1=0;done[q0]=1
    for(let h=0;h<list.length;h++){
      const q=list[h],i=q%N,j=floor(q/N);x0=min(x0,i);x1=max(x1,i);z0=min(z0,j);z1=max(z1,j)
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const u=i+a,v=j+b;if(u<0||v<0||u>=N||v>=N){edge=true;continue}
        const r=v*N+u;if(want(seen[r])){if(!done[r]){done[r]=1;list.push(r)}}else on[seen[r]]++
      }
    }
    out.push({list,on,edge,size:hypot(x1-x0+1,z1-z0+1)*STEP,x:(x0+x1)/2*STEP-150,z:(z0+z1)/2*STEP-150})
  }
  return out
}
function draw(seen,t,[x,z,size=40]){
  const w=800,row=[],color=[[110,160,80],[80,80,82],[235,235,235],[170,140,110]]
  for(let j=0;j<w;j++){
    const line=Buffer.alloc(1+3*w)
    for(let i=0;i<w;i++){const u=floor((x-size/2+i*size/w-t.x+150)/STEP),v=floor((z-size/2+j*size/w-t.z+150)/STEP),c=u<0||v<0||u>=N||v>=N?[0,0,0]:color[seen[v*N+u]];line.set(c,1+3*i)}
    row.push(line)
  }
  const chunk=(k,d)=>{const b=Buffer.concat([Buffer.from(k),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c])},head=Buffer.alloc(13)
  head.writeUInt32BE(w);head.writeUInt32BE(w,4);head.set([8,2,0,0,0],8)
  writeFileSync(opt('out','map.png'),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(Buffer.concat(row))),chunk('IEND',Buffer.alloc(0))]))
}
// Within 2 m of the edge of a carriageway of 5 m or more: yards' lanes are left alone.
function byStreet(ways){
  const near=new Uint8Array(150*150) // by 2 m squares
  return {near,mark(t){for(const w of ways)if(w.width>=5&&!w.passage)for(let k=1;k<w.line.length;k++){const [x,z]=w.line[k-1],[u,v]=w.line[k],m=ceil(hypot(u-x,v-z)/2)||1,r=w.width/2+2;for(let a=0;a<=m;a++){const X=(x+(u-x)*a/m-t.x+150)/2,Z=(z+(v-z)*a/m-t.z+150)/2;for(let j=max(0,floor(Z-r/2));j<=min(149,floor(Z+r/2));j++)for(let i=max(0,floor(X-r/2));i<=min(149,floor(X+r/2));i++)if(hypot(i+.5-X,j+.5-Z)<r/2)near[j*150+i]=1}}return near}}
}
const found={slivers:[],steps:[],lone:[]},cost=[]
let tiles=0,triangles=0
for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
  if((i+j-i0-j0)%every)continue
  const raw=await data('tile',i,j).catch(()=>null)
  if(!raw?.ways?.length)continue
  const J=joinStreets([...raw.ways,...raw.reach||[]],raw.ways.length,[],[i*300,j*300]),t={...raw,x:i*300,z:j*300,height:()=>0,grades:[],ways:J.ways,reach:J.reach,forks:J.forks,medians:J.medians,solids:[]}
  const t0=performance.now(),{seen,triangles:n}=laid(t);cost.push([performance.now()-t0,i+','+j]);tiles++;triangles+=n
  if(map){draw(seen,t,map);process.exit(0)}
  const at=o=>({x:+(o.x+t.x).toFixed(1),z:+(o.z+t.z).toFixed(1),tile:i+','+j,m2:+(o.list.length*STEP*STEP).toFixed(1)})
  // a) Ground a metre wide or less between two carriageways, with no kerb on one side at least.
  const bare=new Uint8Array(N*N),street=byStreet([...J.ways,...J.reach]).mark(t)
  for(let q=N;q<N*N-N;q++)if(seen[q]===0){
    const x=q%N;if(!street[floor(floor(q/N)/8)*150+floor(x/8)])continue
    if(x<9||x>N-10||q<9*N||q>N*N-9*N)continue
    for(const d of [1,N,N+1,N-1]){
      const reach=s=>{for(let m=1;m<=4;m++){const k=seen[q+s*d*m];if(k)return k===1?1:k===2&&[1,2,3].some(e=>seen[q+s*d*(m+e)]===1)?2:0}return 0}
      const a=reach(1),b=reach(-1);if(a&&b&&a+b<4){bare[q]=1;break}
    }
  }
  for(const o of pieces(bare,v=>v===1))if(o.list.length>=5)found.slivers.push(at(o))
  // c) Kerb and pavement in pieces of under a metre, on asphalt or grass.
  for(const o of pieces(seen,v=>v===2||v===3))if(!o.edge&&o.size<1.5&&o.list.length>=2)found.lone.push(at(o))
  // b) Steps: at a node where a way goes on in one of another width (street-edge-rules.js flares) the asphalt's edge on
  // each side, a metre before and after it.
  const ends=new Map(),forked=new Set(J.forks.map(f=>f.key)),key=p=>p.map(v=>v.toFixed(1)).join()
  for(const w of [...J.ways,...J.reach])if(w.width>=5&&!w.passage)for(const [p,q] of [[w.line[0],w.line[1]],[w.line.at(-1),w.line.at(-2)]]){const l=hypot(q[0]-p[0],q[1]-p[1])||1,k=key(p);if(!ends.has(k))ends.set(k,[]);ends.get(k).push({w,p,d:[(q[0]-p[0])/l,(q[1]-p[1])/l]})}
  for(const [k,l] of ends)if(!forked.has(k))for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){
    const A=l[a],B=l[b];if(A.w===B.w||abs(A.w.width-B.w.width)<.8||A.d[0]*B.d[0]+A.d[1]*B.d[1]>-.82)continue
    const reach=(o,s)=>{ // where the asphalt ends beside a point 1 m along
      for(let e=max(1,min(A.w.width,B.w.width)/2-1);e<14;e+=STEP){const x=o.p[0]+o.d[0]-o.d[1]*e*s-t.x+150,z=o.p[1]+o.d[1]+o.d[0]*e*s-t.z+150;if(x<0||z<0||x>=300||z>=300)return null;if(seen[floor(z/STEP)*N+floor(x/STEP)]!==1)return e}
      return 14
    }
    let step=0
    for(const s of [1,-1]){const e=reach(A,s),f=reach(B,-s);if(e!==null&&f!==null&&max(e,f)<=max(A.w.width,B.w.width)/2+.6)step=max(step,abs(e-f))} // past that a side street's asphalt goes on
    if(step>=.5)found.steps.push({arms:J.ways.concat(J.reach).filter(w=>w.width>=5&&w.line.some(p=>key(p)===k)).length,x:A.p[0],z:A.p[1],tile:i+','+j,m2:+step.toFixed(2),w:[A.w.width,B.w.width].join('/')})
  }
}
cost.sort((a,b)=>b[0]-a[0])
const sum=l=>l.reduce((s,o)=>s+o.m2,0).toFixed(0)
console.log(`box ${[i0,j0,i1,j1]}: ${tiles} tiles, ${triangles} triangles`)
console.log(`a) slivers of ground between carriageways: ${found.slivers.length} (${sum(found.slivers)} m²)`)
console.log(`b) edge steps of .5 m or more: ${found.steps.length}, ${found.steps.filter(o=>o.m2>=1.5).length} of 1.5 m or more; where only two ways meet ${found.steps.filter(o=>o.arms<3).length}, ${found.steps.filter(o=>o.arms<3&&o.m2>=1.5).length}`)
console.log(`c) lone pieces of kerb or pavement: ${found.lone.length}`)
console.log('slowest tiles, ms:',cost.slice(0,5).map(([ms,k])=>k+': '+ms.toFixed(0)).join('  '))
for(const [k,l] of Object.entries(found)){l.sort((a,b)=>b.m2-a.m2);console.log(k);for(const o of l.slice(0,top))console.log('  ',o.m2,'at',o.x+','+o.z,'tile',o.tile,o.w?o.w+' '+o.arms+' ways':'')}
if(opt('json',null))writeFileSync(opt('json'),JSON.stringify(found))
process.exit(0)
