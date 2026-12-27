// B1982: the arrays of the Christmas market's joined meshes and the picture of its ground, pure: a tile worker makes them
// (tile-worker.js), 180 ms of work on the page before; market-art.js makes the meshes.
import {shade} from './plain-math.js'
import {late} from './build-steps.js'
import {strings,poles,huts,stage,carousel,train,tables,square,local} from './market-layout.js'

// ---- The looks: colour, and how much of itself it gives off at night (a lantern, a flame).
export const looks={plank:0xb87a3f,plank2:0xa56a33,trim:0x5b3820,roof:0x6e382c,roof2:0x5d2e26,snow:0xf0f5fd,inside:0xd9a25c,counter:0xcf9a5b,fir:0x1f5a37,fir2:0x2b6e42,
  red:0xc3272f,white:0xfbf5e8,gold:0xf0b83c,copper:0xb8662f,orange:0xff8a1f,brown:0x8f4f22,dark:0x23272f,blue:0x1f59a8,blue2:0x17427f,grey:0x8b919a,green:0x3a8a48,
  cream:0xf6e6c4,glass:0x2b4766,wool:0xe9e2d4,purple:0x7d3f86,iron:0x3a3f47,glow:0xffd98a,flame:0xffc04a}
const own={glow:1,flame:1}
// The boards of a hut by its wood: honey, dark red, green, dark brown.
export const woods=[[0xb87a3f,0xa56a33],[0x9c3430,0x862a29],[0x3f7350,0x356445],[0x8a5a34,0x7a4d2b]]
const linear=hex=>{const c=shade(hex);return [c.r,c.g,c.b]}
const known=Object.fromEntries(Object.entries(looks).map(([k,v])=>[k,linear(v)])),boards=woods.map(w=>w.map(linear))

// ---- Joining: a pot takes triangles in the frame of the market (the square's middle at its ground).
const pot=()=>({at:[],tint:[],act:[],n:0})
const chunk=(p,n)=>{const c={p:new Float32Array(n*3),t:new Uint8Array(n*4),a:new Uint8Array(n*4)};p.at.push(c.p);p.tint.push(c.t);p.act.push(c.a);p.n+=n;return c}
const byte=v=>v<=0?0:v>=1?255:Math.round(v*255)
// B1982: the numbers of a corner live in a function without steps: in one with them each was a new object, 110 kB a frame.
const v=new Float64Array(9)
// The triangles of src from i up to end, the first corner of them the k-th of out; the next one's place.
function some(out,src,i,end,k,look,r,g,b,s,c,place,o){
  for(;i<end;i+=9){
    if(o.reach&&Math.abs(Math.round((src[i]+src[i+3]+src[i+6])/1.65))*.55>o.reach)continue
    for(let j=0;j<9;j++)v[j]=src[i+j]
    if(o.back)for(let j=2;j<9;j+=3)v[j]+=o.back
    let nx=(v[4]-v[1])*(v[8]-v[2])-(v[5]-v[2])*(v[7]-v[1]),ny=(v[5]-v[2])*(v[6]-v[0])-(v[3]-v[0])*(v[8]-v[2]),nz=(v[3]-v[0])*(v[7]-v[1])-(v[4]-v[1])*(v[6]-v[0]);const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
    for(let j=0;j<9;j+=3,k++){
      const x=v[j],y=v[j+1],z=v[j+2]
      out.p[k*3]=place.x+x*c+z*s;out.p[k*3+1]=place.y+y;out.p[k*3+2]=place.z-x*s+z*c
      let lamp=0
      if(o.light)for(const q of o.light){const dx=q[0]-x,dy=q[1]-y,dz=q[2]-z,d2=dx*dx+dy*dy+dz*dz+.12,d=Math.sqrt(d2);lamp+=q[3]*Math.max(0,(dx*nx+dy*ny+dz*nz)/d*.8+.2)/d2}
      out.t[k*4]=byte(r);out.t[k*4+1]=byte(g);out.t[k*4+2]=byte(b);out.t[k*4+3]=byte(1-Math.exp(-lamp))
      out.a[k*4]=o.spin?255:0;out.a[k*4+1]=o.bob&&y>.45&&y<2&&Math.hypot(x,z)>.8?255:0;out.a[k*4+2]=o.bob?byte((Math.round(Math.atan2(z,x)/Math.PI*5)+5)*.37%1):0;out.a[k*4+3]=own[look]?255:0
    }
  }
  return k
}
// place: {x,y,z,a}; o.light: lamps [x,y,z,strength] in the model's own frame; o.wood; o.spin; o.reach: heaps of goods further
// out than this are left out, o.back moves them; o.bare: without its snow.
// B1732: as steps of the tile build: the tree, the stage and the wires took 10 to 25 ms each in one frame.
function* put(into,parts,place,o={}){
  const s=Math.sin(place.a||0),c=Math.cos(place.a||0)
  for(const [look,src] of parts){
    if(o.bare&&look==='snow')continue
    const w=look==='plank'?0:look==='plank2'?1:-1,rgb=w>=0?boards[o.wood||0][w]:known[look];if(!rgb)continue
    let n=src.length/3
    if(o.reach){n=0;for(let i=0;i<src.length;i+=9)if(Math.abs(Math.round((src[i]+src[i+3]+src[i+6])/1.65))*.55<=o.reach)n+=3}
    if(!n)continue
    const out=chunk(into,n),r=Math.sqrt(rgb[0]),g=Math.sqrt(rgb[1]),b=Math.sqrt(rgb[2]);let k=0
    for(let i=0;i<src.length;i+=288){
      if(late())yield
      k=some(out,src,i,Math.min(i+288,src.length),k,look,r,g,b,s,c,place,o)
    }
  }
}
// A person's own baked triangles: corners p and their colours q, where, the lamp that lights the face.
function figure(into,[p,q],place,phase,light=0){
  const n=p.length/3,out=chunk(into,n),s=Math.sin(place.a),c=Math.cos(place.a)
  for(let k=0;k<n;k++){
    const x=p[k*3],y=p[k*3+1],z=p[k*3+2]
    out.p[k*3]=place.x+x*c+z*s;out.p[k*3+1]=place.y+y;out.p[k*3+2]=place.z-x*s+z*c
    for(let j=0;j<3;j++)out.t[k*4+j]=byte(Math.sqrt(q[k*3+j]%2))
    out.t[k*4+3]=byte(light*(z<.02?1:.35)*(.55+.45*Math.min(1,y/1.4)));out.a[k*4+1]=byte(y/2);out.a[k*4+2]=byte(phase)
  }
}
function* join(list,n,size,Kind){const a=new Kind(n*size);let i=0;for(const q of list){if(late())yield;a.set(q,i);i+=q.length}return a}
// What geometry.computeBoundingSphere() makes of the corners p, in steps.
export function* sphere(p){
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity,far=0
  for(let i=0;i<p.length;i+=3){
    if(i%3072===0&&late())yield
    const x=p[i],y=p[i+1],z=p[i+2]
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z
  }
  const x=(x0+x1)*.5,y=(y0+y1)*.5,z=(z0+z1)*.5
  for(let i=0;i<p.length;i+=3){
    if(i%3072===0&&late())yield
    const u=x-p[i],v=y-p[i+1],w=z-p[i+2],d=u*u+v*v+w*w
    if(d>far)far=d
  }
  return [x,y,z,Math.sqrt(far)]
}
// What sparks() of market-art.js shows: five numbers, x y z size spin, of each lamp (lit of them) and then of each steam.
function* sparkle(list,lit){
  const n=list.length/5,at=new Float32Array(n*12),spot=new Int8Array(n*16),more=new Uint8Array(n*16),index=new Uint32Array(n*6),corner=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let i=0;i<n;i++){
    if(i%32===0&&late())yield
    const [x,y,z,wide,spin]=list.subarray(i*5,i*5+5),seed=((i*37)%101)/101
    corner.forEach(([u,v],j)=>{const k=i*4+j;at.set([x,y,z],k*3);spot.set([u*127,v*127,i<lit?0:127,Math.round(seed*127)],k*4);more.set([spin?255:0,Math.round((wide||1)*127),0,0],k*4)})
    index.set([0,1,2,0,2,3].map(j=>i*4+j),i*6)
  }
  return {at,spot,more,index,round:yield* sphere(at),lamps:lit}
}

// ---- The sheet on the ground. field(): what lies where, pure: for each texel how trodden the snow is, how much lamplight
// falls on it, and how much of the sheet shows (none at its edges). The two footpaths and the way by the town hall are trodden.
export const sheet={x0:588,z0:90,w:66,d:54,step:.25,mesh:1.1}
const trails=[[[624.3,85.6],[592.6,149.4]],[[624.3,85.6],[656.3,155.4]],[[596,129],[610.7,140.3],[628.9,145.7]],[[620.5,106.4],[633,106.4]],[[604,120],[597,133]]]
const noise=(x,z)=>{const h=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)},i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b}
export function* field(){
  const W=Math.round(sheet.w/sheet.step),D=Math.round(sheet.d/sheet.step),trod=new Float32Array(W*D),lamp=new Float32Array(W*D),near=new Float32Array(W*D),data=new Uint8Array(W*D*4)
  const over=(x,z,r,fn)=>{const X=(x-sheet.x0)/sheet.step,Z=(z-sheet.z0)/sheet.step,q=r/sheet.step
    for(let j=Math.max(0,Math.floor(Z-q));j<=Math.min(D-1,Z+q);j++)for(let i=Math.max(0,Math.floor(X-q));i<=Math.min(W-1,X+q);i++){const u=(i+.5-X)*sheet.step,v=(j+.5-Z)*sheet.step,d=Math.hypot(u,v);if(d<r)fn(j*W+i,d,u,v)}}
  const soft=(d,r)=>{const t=1-d/r;return t*t*(3-2*t)}
  const tread=(x,z,r,s)=>over(x,z,r,(k,d)=>{trod[k]=Math.max(trod[k],s*soft(d,r))}),shine=(x,z,h,s,r=9)=>over(x,z,r,(k,d)=>{lamp[k]+=s*h*h/(h*h+d*d)*soft(d,r)})
  const around=(x,z,r)=>over(x,z,r,(k,d)=>{near[k]=Math.max(near[k],Math.min(1,(1-d/r)*2.2))})
  for(const h of huts){
    const s=Math.sin(h.a),c=Math.cos(h.a),p=local(h,0,-h.d/2-.7)
    tread(p.x,p.z,3.6,1);tread(h.x,h.z,3.4,.8);around(h.x,h.z,9)
    // The lamp under the eave lights the ground before the counter; behind and beside the hut falls only a little.
    over(p.x,p.z,7,(k,d,u,v)=>{const out=-(u*s+v*c);lamp[k]+=1.15*soft(d,7)*2.6/(2.6+d*d)*(out>-.9?1:.22)})
    yield
  }
  for(let a=0;a<6.28;a+=.35)for(const r of [4,6.3])tread(square.x+Math.sin(a)*r,square.z+Math.cos(a)*r,3,.85)
  for(const l of trails)for(let i=1;i<l.length;i++){const [a,b]=l[i-1],[c,d]=l[i],n=Math.ceil(Math.hypot(c-a,d-b)/.8);for(let k=0;k<=n;k++){if(late())yield;tread(a+(c-a)*k/n,b+(d-b)*k/n,2.3,.95)}}
  yield
  shine(square.x,square.z,3,.75,11);around(square.x,square.z,13)
  shine(carousel.x,carousel.z,2.6,1,8);around(carousel.x,carousel.z,9);tread(carousel.x,carousel.z,6,.7)
  const st=local(stage,0,-stage.d/2-1.6);shine(st.x,st.z,3,1.1,9);tread(st.x,st.z,5,1);around(stage.x,stage.z,10)
  for(const v of train){shine(v.x,v.z,1.6,.7,5);tread(v.x,v.z,4,.7);around(v.x,v.z,6);if(late())yield}
  for(const [x,z] of tables)tread(x,z,2.2,1)
  yield
  for(const [a,b] of strings){const p=poles[a],q=b==='T'?[square.x,square.z]:poles[b],n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/2);for(let k=0;k<=n;k++){if(late())yield;shine(p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n,3,.14,7)}}
  yield
  for(let j=0;j<D;j++)for(let i=0;i<W;i++){
    if(i%32===0&&late())yield
    const k=j*W+i,x=sheet.x0+i*sheet.step,z=sheet.z0+j*sheet.step,grain=noise(x*.8,z*.8)*.55+noise(x*2.6,z*2.6)*.45,edge=Math.min(i,j,W-1-i,D-1-j)*sheet.step
    data[k*4]=byte(Math.max(trod[k],near[k]*.42)*(.5+.75*grain));data[k*4+1]=byte((1-Math.exp(-lamp[k]))*(.88+.24*grain));data[k*4+2]=byte(near[k]*Math.min(1,edge/4));data[k*4+3]=byte(noise(x*4.1,z*4.1))
  }
  return {W,D,data}
}

// ---- The job. What stands in each of the three meshes is written down on the page (order()) and joined here.
// into.items: {model|parts, place, o} or {figure, place, phase, light}; a model or a figure is sent once, under a key of its own.
export const order=()=>({items:[],n:0})
export const add=(into,model,place,o={})=>{into.items.push(typeof model==='string'?{model,place,o}:{parts:model,place,o})}
export function addFigure(into,geo,place,phase,light){
  const at=geo.attributes.position.array,n=at.length/3
  into.items.push({figure:[at,geo.attributes.color.array],place,phase,light});into.n+=n
  return n
}
// {job, parts: which of its keys go together, about half a megabyte at a time}.
export function marketJob(M,pots,lamps,steam){
  const job={pots:{},lights:new Float64Array([...lamps,...steam].flat()),lit:lamps.length},parts=[];let size=Infinity
  const send=(key,value,arrays)=>{job[key]=value;if(size>5e5){parts.push([]);size=0}parts.at(-1).push(key);for(const a of arrays)size+=a.byteLength}
  let figures=0
  for(const [name,{items}] of Object.entries(pots))job.pots[name]=items.map(q=>{
    if(q.model){const k='m:'+q.model;if(!job[k])send(k,M[q.model].parts,M[q.model].parts.map(l=>l[1]));return {...q,model:k}}
    if(!q.figure)return q
    const k='f:'+figures++;send(k,q.figure,q.figure);return {...q,figure:k}
  })
  return {job,parts}
}
export function* layMarket(job){
  const out={}
  for(const [name,items] of Object.entries(job.pots)){
    const into=pot()
    for(const {model,parts,figure:f,place,o,phase,light} of items){
      if(late())yield
      if(f)figure(into,job[f],place,phase,light);else yield* put(into,parts||job[model],place,o)
    }
    const at=yield* join(into.at,into.n,3,Float32Array)
    out[name]={at,tint:yield* join(into.tint,into.n,4,Uint8Array),act:yield* join(into.act,into.n,4,Uint8Array),round:yield* sphere(at)}
  }
  out.sparks=yield* sparkle(job.lights,job.lit)
  out.ground=yield* field()
  return out
}
export const buffersOf=out=>Object.values(out).flatMap(o=>Object.values(o).filter(ArrayBuffer.isView).map(a=>a.buffer))
