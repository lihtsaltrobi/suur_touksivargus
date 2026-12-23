// B1177 (M109): the places and the ways of the residents (public/resident-rules.js), worked out here once from the bundled
// map, so that the page only looks them up: public/resident-ways.js. Every way is found on a half-metre grid from door to
// door: along pavements and footpaths, over a street at a crossing or straight over a quiet one, clear of houses and trees.
//   node tools/pack-residents.mjs [name …]     (OFFLINE=1 is set here; names: only print those, write nothing)
import {readFileSync,writeFileSync} from 'node:fs'
process.env.OFFLINE='1'
const {data}=await import('../server/geo.mjs')
const {frontageFor}=await import('../public/places.js')
const {inside}=await import('../public/shapes.js')
const {roadClass}=await import('../public/jams-rules.js')
const {joinStreets}=await import('../public/tile-prep-rules.js')
const {kerbs}=await import('../public/streets.js')
const {walkOf}=await import('../public/crossings-rules.js')

// [kind, x, z] near which each place is looked for. door: in the front of the house there (public/places.js finds the same
// for the shops); side: 2.4 m beside the door before it, out of its way; spot: the free ground nearest that point, it faces the
// street; bench: the same with room for a bench.
const anchors={
  maret:{home:['door',-190,-520],kopli:['spot',-95,-356],vabriku:['spot',-195.2,-454.2],pink:['bench',-118,-378],koor:['door',-269,-719]},
  kalju:{home:['door',-400,-205],work:['door',-302,-151],silt:['side','work'],pink:['bench',-325,-205]},
  leida:{home:['door',110,-440],lett:['stall',86,-332],kohvik:['door',187,-315],raamatukogu:['door',161,-460]},
  endel:{home:['door',160,-400],peatus:['spot',210,-296],pink:['bench',246,-330]},
  oskar:{home:['door',-400,-640],kool:['door',-314,-587],ukse:['side','kool'],peatus:['spot',-318,-408],ring:['door',-269,-719]},
  riina:{home:['door',300,-690],work:['door',224,-764],uks:['side','work'],pink:['bench',160,-690]},
  juhan:{home:['door',-330,-330],work:['door',-341,-103],nurk:['side','work'],louna:['door',-289,-135],baar:['door',-354,-197]},
  hilja:{home:['door',790,-30],lett:['stall',663,111,[640,95]],kohvik:['door',638,56],teater:['door',671,-14]},
  aino:{home:['door',117250,114700],kool:['door',117393,114850],pink:['bench',117325,114872,[117400,114850]],kohvik:['door',117331,114923],kino:['door',117357,114793]},
  volli:{home:['door',117568,114600],lett:['stall',117511,114740,[117490,114740]],kohvik:['door',117568,114684],male:['bench',117565,114880]},
}
// What the page builds that the bundled map does not know (the city model's outlines, cars parked half on the pavement,
// posts), where a way once ran into it: outlines, 1 before those of houses, gathered by looking at every way in the built town (B1177).
const avoid=JSON.parse(readFileSync(new URL('./residents-avoid.json',import.meta.url))).map(([house,...line])=>({...boxed(line),house}))
const step=.5,clear=.55,round=v=>Math.round(v*10)/10
function boxed(line){const X=line.map(p=>p[0]),Z=line.map(p=>p[1]);return {line,h:9,minX:Math.min(...X),maxX:Math.max(...X),minZ:Math.min(...Z),maxZ:Math.max(...Z)}}
const segments=line=>line.slice(1).map((q,i)=>[line[i],q])

async function land(points){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),x0=Math.min(...xs)-70,x1=Math.max(...xs)+70,z0=Math.min(...zs)-70,z1=Math.max(...zs)+70
  const W=Math.ceil((x1-x0)/step),H=Math.ceil((z1-z0)/step),cost=new Float32Array(W*H).fill(2.4),kind=new Uint8Array(W*H),houses=[],ways=[],crossings=[],trees=[],ponds=[],rails=[]
  for(let i=Math.round(x0/300);i<=Math.round(x1/300);i++)for(let j=Math.round(z0/300);j<=Math.round(z1/300);j++){
    const raw=await data('tile',i,j),t={...raw,...joinStreets([...raw.ways,...raw.reach],raw.ways.length,raw.beyond,[i*300,j*300]),x:i*300,z:j*300}
    for(const b of raw.blocks||[])if(b.line?.length>2)houses.push({...b,...boxed(b.line)})
    ways.push(...t.ways);crossings.push(...kerbs(t).zebras.map(walkOf))
    for(const d of raw.details||[])if(d[0]==='tree')trees.push(d)
    ponds.push(...raw.ponds||[]);rails.push(...raw.rails||[])
  }
  // fn(cell, x, z, metres to the segment) for every cell within r of it.
  const near=([a,b],r,fn)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1
    for(let i=Math.max(0,Math.floor((Math.min(a[0],b[0])-r-x0)/step));i<Math.min(W,(Math.max(a[0],b[0])+r-x0)/step);i++)for(let j=Math.max(0,Math.floor((Math.min(a[1],b[1])-r-z0)/step));j<Math.min(H,(Math.max(a[1],b[1])+r-z0)/step);j++){
      const x=x0+i*step,z=z0+j*step,f=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l2)),d=Math.hypot(x-a[0]-dx*f,z-a[1]-dz*f)
      if(d<r)fn(j*W+i,x,z,d)
    }
  }
  const road=w=>w.width>=5&&!w.passage&&!w.tunnel&&!w.bridge
  for(const w of ways)if(!w.tunnel&&w.width<5)for(const s of segments(w.line))near(s,w.width<4?1:w.width/2,k=>{cost[k]=Math.min(cost[k],w.width<4?1:1.4)})
  for(const w of ways)if(road(w))for(const s of segments(w.line))near(s,w.width/2+3,(k,x,z,d)=>{if(d>w.width/2+.5)cost[k]=Math.min(cost[k],d<w.width/2+1.9?1:1.25)})
  // 1: a quiet street, 2: a main road, both to be gone over and never along.
  for(const w of ways)if(road(w)){const big=roadClass(w)!=='street'||w.lanes>=3||w.link;for(const s of segments(w.line))near(s,w.width/2+.35,k=>{kind[k]=Math.max(kind[k],big?2:1)})}
  for(let k=0;k<kind.length;k++)if(kind[k])cost[k]=kind[k]===2?40:7
  for(const w of crossings)near([[w.x-w.dz*(w.hw+1),w.z+w.dx*(w.hw+1)],[w.x+w.dz*(w.hw+1),w.z-w.dx*(w.hw+1)]],Math.max(1,w.half-.3),k=>{if(kind[k])cost[k]=1.3})
  for(const r of rails)for(const s of segments(r))near(s,2.2,k=>{cost[k]=Math.max(cost[k],60)})
  for(const d of trees)near([[d[1],d[2]],[d[1],d[2]]],.7,k=>{cost[k]+=12})
  const walls=[...houses,...avoid.filter(b=>b.maxX>x0&&b.minX<x1&&b.maxZ>z0&&b.minZ<z1)]
  for(const b of walls){
    const i0=Math.max(0,Math.floor((b.minX-1.2-x0)/step)),i1=Math.min(W-1,Math.ceil((b.maxX+1.2-x0)/step)),j0=Math.max(0,Math.floor((b.minZ-1.2-z0)/step)),j1=Math.min(H-1,Math.ceil((b.maxZ+1.2-z0)/step))
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const x=x0+i*step,z=z0+j*step,k=j*W+i;if(cost[k]===Infinity)continue;if(inside(b,x,z,clear))cost[k]=Infinity;else if(inside(b,x,z,1.1))cost[k]+=.7}
  }
  const cell=(x,z)=>Math.round((z-z0)/step)*W+Math.round((x-x0)/step)
  const free=(x,z,r=clear)=>!walls.some(b=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r&&inside(b,x,z,r))
  return {x0,z0,W,H,cost,kind,fronts:walls.filter(b=>b.house!==0),ways,trees,cell,free,road}
}
// The cheapest way over the grid, eight neighbours, then pulled straight wherever that costs no more.
function find(g,a,b){
  const {W,H,cost,x0,z0}=g,n=W*H,from=g.cell(...a),to=g.cell(...b),dist=new Float64Array(n).fill(Infinity),done=new Uint8Array(n),via=new Int32Array(n).fill(-1),tx=to%W,tz=to/W|0
  const heap=[],push=(k,p)=>{let i=heap.length;heap.push([p,k]);while(i){const u=i-1>>1;if(heap[u][0]<=p)break;heap[i]=heap[u];i=u}heap[i]=[p,k]}
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=last[0])break;heap[i]=heap[c];i=c}heap[i]=last}return top}
  const h=k=>Math.hypot(k%W-tx,(k/W|0)-tz)*step
  dist[from]=0;push(from,h(from))
  while(heap.length){
    const k=pop()[1];if(k===to)break
    if(done[k])continue
    done[k]=1
    const x=k%W,z=k/W|0
    for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){
      if(!u&&!v||x+u<0||x+u>=W||z+v<0||z+v>=H)continue
      const q=(z+v)*W+x+u,c=dist[k]+Math.hypot(u,v)*step*(cost[k]+cost[q])/2
      if(!done[q]&&c<dist[q]){dist[q]=c;via[q]=k;push(q,c+h(q))}
    }
  }
  if(dist[to]===Infinity)return null
  const cells=[];for(let k=to;k!==-1;k=via[k])cells.push(k)
  cells.reverse()
  const at=k=>[x0+k%W*step,z0+(k/W|0)*step]
  const price=(p,q)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.ceil(L/.25));let c=0;for(let i=0;i<=n;i++)c+=cost[g.cell(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n)];return c/(n+1)*L}
  const pts=cells.map(at),out=[a];let i=0
  while(i<pts.length-1){
    let j=Math.min(pts.length-1,i+240)
    for(;j>i+1;j--)if(price(out.at(-1),pts[j])<=(dist[cells[j]]-dist[cells[i]])*1.04+.4)break
    out.push(j===pts.length-1?b:pts[j]);i=j
  }
  return {line:out,cost:dist[to]}
}
// The free ground nearest a point, `off` metres from the streets at least (a stall and a bench leave the pavement to the
// walkers), with `room` metres either way along the street; and the way to face.
function stand(g,x,z,room,off,look){
  let best=null
  for(let r=0;r<14;r+=.5)for(let i=0;i<(r?24:1);i++){
    const u=x+Math.cos(i*Math.PI/12)*r,v=z+Math.sin(i*Math.PI/12)*r;let at=Infinity,n=null
    for(const w of g.ways)if(g.road(w))for(const [a,b] of segments(w.line)){
      const dx=b[0]-a[0],dz=b[1]-a[1],f=Math.max(0,Math.min(1,((u-a[0])*dx+(v-a[1])*dz)/(dx*dx+dz*dz||1))),X=a[0]+dx*f,Z=a[1]+dz*f,d=Math.hypot(X-u,Z-v)-w.width/2
      if(d<at){at=d;const L=Math.hypot(X-u,Z-v)||1;n=[(X-u)/L,(Z-v)/L]}
    }
    if(!n||at<off)continue
    if(look){const L=Math.hypot(look[0]-u,look[1]-v);n=[(look[0]-u)/L,(look[1]-v)/L]}
    const ok=[-room,-room/2,0,room/2,room].every(s=>[0,-.8,.6].every(o=>{const X=u-n[1]*s+n[0]*o,Z=v+n[0]*s+n[1]*o;return g.free(X,Z,.4)&&!g.kind[g.cell(X,Z)]&&!g.trees.some(t=>Math.hypot(t[1]-X,t[2]-Z)<.9)}))
    if(ok){best={x:round(u),z:round(v),n};break}
    if(best)break
  }
  return best
}
const only=process.argv.slice(2),out={}
for(const [name,list] of Object.entries(anchors)){
  if(only.length&&!only.includes(name))continue
  const g=await land(Object.values(list).filter(p=>p[0]!=='side').map(p=>[p[1],p[2]])),places={},ends={}
  for(const [key,[kind,x,z,look]] of Object.entries(list)){
    if(kind==='door'){
      const d=frontageFor({x,z},g.fronts,inside);if(!d)throw Error(name+' '+key+': no front')
      const nx=Math.sin(d.a),nz=Math.cos(d.a)
      if(key==='home'){
        // Its own door and window go on that wall: off the corners, 2.6 m at least where it is long enough.
        const wall=s=>{const X=d.x+nz*s,Z=d.z-nx*s;return !g.free(X-nx*1.4,Z-nz*1.4,0)&&g.free(X-nx*.8,Z-nz*.8,0)&&g.free(X,Z,.65)};let l=0,r=0
        while(l<12&&wall(-l-.2))l+=.2
        while(r<12&&wall(r+.2))r+=.2
        const s=Math.min(l,r)>=2.6?0:l+r<5.2?(r-l)/2:l<r?2.6-l:r-2.6
        d.x+=nz*s;d.z-=nx*s
      }
      places[key]=['door',round(d.x),round(d.z),d.a];ends[key]={at:[d.x,d.z],tip:[d.x-nx*1.8,d.z-nz*1.8]} // the last step goes in through the door
    }else if(kind==='side'){
      const [,X,Z,a]=places[x],s=[1,-1].map(s=>[X+Math.cos(a)*2.4*s,Z-Math.sin(a)*2.4*s]).find(p=>g.free(...p,.5)&&!g.kind[g.cell(...p)])
      if(!s)throw Error(name+' '+key+': no room beside the door')
      places[key]=['spot',...s.map(round),a];ends[key]={at:s}
    }else{
      const q=stand(g,x,z,kind==='spot'?3:1.4,{spot:1,bench:2.2,stall:3}[kind],look);if(!q)throw Error(name+' '+key+': no room')
      places[key]=[kind,q.x,q.z,Math.atan2(q.n[0],q.n[1])];ends[key]={at:[q.x,q.z]}
    }
  }
  // Round their own bench, table and board, where residents.js puts them, not through: [ahead, half width, half depth].
  for(const k in places){
    const [kind,x,z,a]=places[k],own=kind==='bench'?[-.55,1.2,.35]:kind==='stall'?[.75,1.3,.4]:k==='silt'?[.9,.5,.25]:null
    if(own)for(let u=-own[1];u<=own[1];u+=.2)for(let v=-own[2];v<=own[2];v+=.1){const w=own[0]+v,q=g.cell(x+Math.sin(a)*w+Math.cos(a)*u,z+Math.cos(a)*w-Math.sin(a)*u);if(q!==g.cell(x,z)&&g.cost[q]<60)g.cost[q]=60}
  }
  const ways={},keys=Object.keys(list)
  for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
    const a=ends[keys[i]],b=ends[keys[j]],w=find(g,a.at,b.at);if(!w)throw Error(name+' '+keys[i]+'-'+keys[j]+': no way')
    const line=[...a.tip?[a.tip]:[],...w.line,...b.tip?[b.tip]:[]],flat=[];let X=0,Z=0,L=0
    line.forEach(([x,z],k)=>{const u=Math.round(x*10),v=Math.round(z*10);flat.push(u-X,v-Z);X=u;Z=v;if(k)L+=Math.hypot(x-line[k-1][0],z-line[k-1][1])})
    ways[keys[i]+'-'+keys[j]]=flat
    let on=0;for(let k=1;k<line.length;k++){const [a,b]=[line[k-1],line[k]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.5);for(let s=0;s<n;s++)if(g.kind[g.cell(a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n)])on+=.5}
    console.log(name.padEnd(7),(keys[i]+'-'+keys[j]).padEnd(20),Math.round(L)+' m',line.length+' points','on asphalt '+on)
  }
  for(const k in places)places[k][3]=Math.round(places[k][3]*100)/100
  console.log(name,JSON.stringify(places))
  out[name]={places,ways}
}
if(!only.length)writeFileSync(new URL('../public/resident-ways.js',import.meta.url),
  '// B1177: made by tools/pack-residents.mjs, not by hand. places: [kind, x, z, the yaw of its front (sin, cos)]; ways: tenths of a\n// metre, each point from the one before.\nexport const packed={\n'+
  Object.entries(out).map(([n,q])=>' '+n+':{places:'+JSON.stringify(q.places)+',ways:{\n'+Object.entries(q.ways).map(([k,l])=>'  '+JSON.stringify(k)+':'+JSON.stringify(l)).join(',\n')+'}}').join(',\n')+'}\n')
process.exit(0)
