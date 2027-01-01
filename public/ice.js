// B2379: the sea's ice as one sees and hears it: its field round the camera, cut along the ferries' channel, the cracks that run out from
// under a car and the holes with their broken plates. What is where the server says (server/ice.mjs); the rules are ice-rules.js. Where a
// sheet lies, sea.js has no water and city.js its top as the ground. The road on it is ice-road.js.
import {T} from './art.js'
import {all,lay,crackLines,rim,dice,holeAt,snowy} from './ice-rules.js'
import {sheet as road} from './ice-road-rules.js'
import {iceOver,seaOf,knownShore} from './sea.js'
import {groan,crackle,plunge} from './ice-sound.js'
import {ring} from './water-rings.js'
import {decal} from './road-layers.js'
import {G,w,net,town,outside,camera,p,distance,onFrame,onSetup,seldom,testApi} from './game.js'

lay({...road})
const C=240,SEE=760,chunks=new Map(),marks=new Map() // marks: a crack's or a hole's number → its mesh
const heard=[] // who wants to know of what the server said: fn(message)
export const onIce=fn=>{heard.push(fn)}
export const ice={road:{open:false,why:'suvi',next:0,limit:0,cm:0},me:{strain:0,stage:0,why:'',gap:0}}
const by=(list,i)=>list.findIndex(q=>q.i===i)
// The ground is another one: whoever keeps its heights asks again (the parked cars, the buses).
// A tile that has its heights and its shore.
export const landed=(x,z)=>{const t=town.current?.(x,z);return !!(t?.built&&t.grid&&!t.unraised&&!t.painting&&(!seaOf(t)||knownShore(t)))}
// A tile may be put away while its ice is still being laid: then it is as out at sea.
const high=(x,z,level)=>{const t=town.current(x,z);return t?.grid?t.height(x,z):level}
const ready=(x0,z0)=>landed(x0,z0)&&landed(x0+C,z0)&&landed(x0,z0+C)&&landed(x0+C,z0+C)
const even=(s,x0,z0)=>{for(let a=0;a<=8;a++)for(let b=0;b<=8;b++)if(Math.abs(high(x0+a*30,z0+b*30,s.level)-s.level)>.02)return false;return true}
const ground=(x,z)=>town?.reground?.({x,z})
function receive(m){
  if(m.me)Object.assign(ice.me,m.me)
  const s=m.sheet&&all.find(s=>s.id===m.sheet)
  if(s){
    if('on' in m){
      const was=s.on;s.on=m.on;s.cracks=m.cracks;s.holes=m.holes;ice.road=m.road;s.thick=m.road.cm;s.changes++
      if(was!==s.on){ground(p.x,p.z);if(!s.on){clear();ice.me.strain=ice.me.stage=0}}
      settle(s)
    }else{
      if(m.crack){const i=by(s.cracks,m.crack.i);if(i<0)s.cracks.push(m.crack);else s.cracks[i]=m.crack;settle(s,true);if(distance(m.crack)<600)crackle(m.crack,m.crack.step)}
      if(m.hole){s.holes.push(m.hole);settle(s,true);if(distance(m.hole)<700){plunge(m.hole);ring(m.hole.x,m.hole.z,2)}}
      if(m.gone){for(const i of m.gone)for(const list of [s.cracks,s.holes]){const k=by(list,i);if(k>=0)list.splice(k,1)}settle(s)}
      s.changes++
    }
  }
  if(m.groan&&distance(m.groan)<500)groan(m.groan,1)
  for(const fn of heard)fn(m)
}
onSetup(()=>{net.onIce=receive;if(net.ice)receive(net.ice)})

// ---- The materials: snow blown over bare ice, painted once; each corner has its own shade.
let skin=null,line=null,dark=null
function painted(){
  if(skin)return
  const n=512,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n),TAU=Math.PI*2
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n*TAU,v=y/n*TAU
    // Waves that fit the square a whole number of times, warped by each other: drifts lie across the wind in long tongues.
    const a=Math.sin(3*u+1.7*Math.sin(2*v)+.8*Math.sin(5*u+v)),b=Math.sin(11*v+2.2*Math.sin(2*u+v)+1.1*Math.sin(7*u)),d=Math.sin(23*u+9*v+2*Math.sin(5*v)),k=Math.max(0,Math.min(1,.5+.28*a+.3*b+.1*d)),e=dice(x+y*n,7)*.035
    const i=(y*n+x)*4,s=.86+.14*k*k*(3-2*k)-e;im.data[i]=255*(s-.035*(1-k));im.data[i+1]=255*(s-.01*(1-k));im.data[i+2]=255*Math.min(1,s+.02*(1-k));im.data[i+3]=255
  }
  g.putImageData(im,0,0)
  // Old cracks, long frozen over.
  g.lineWidth=1.1;for(let i=0;i<9;i++){let x=dice(i,1)*n,y=dice(i,2)*n,a=dice(i,3)*6;g.strokeStyle=i%3?'rgba(120,150,170,.4)':'rgba(255,255,255,.7)';g.beginPath();g.moveTo(x,y);for(let k=0;k<7;k++){a+=(dice(i,k+9)-.5);x+=Math.cos(a)*26;y+=Math.sin(a)*26;g.lineTo(x,y)}g.stroke()}
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  skin=Object.assign(new T.MeshStandardMaterial({map,vertexColors:true,roughness:.62}),{name:'Merejää'})
  line=Object.assign(new T.MeshStandardMaterial({vertexColors:true,roughness:.4,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:decal}),{name:'Jääpragu'})
  dark=Object.assign(new T.MeshStandardMaterial({vertexColors:true,roughness:.35,flatShading:true,side:T.DoubleSide}),{name:'Jääauk'})
}
export const skins=()=>{painted();return {skin,line,dark}}

// ---- The field, in squares of C metres round the camera. One that the channel's edge cuts has finer cells, and the edge a face down to the water.
const WIDE=34 // metres of the picture
// Where something else is laid over it on uneven ground (the road at the shores): there it stays under that.
let low=null
export const under=fn=>{low=fn}
function* field(s,i,j,c){
  const x0=i*C,z0=j*C;let inn=0
  // Out at sea it is flat. Near a shore it goes as town.height() does, and under the land where that begins.
  c.ready=ready(x0,z0);const flat=!c.ready||even(s,x0,z0)
  const up=(x,z)=>{if(flat)return 0;const h=high(x,z,s.level)-s.level;return iceOver(town.current(x,z),x,z,0)>.03&&!low?.(x,z)?h+.01:h-.07}
  for(let a=0;a<=12;a++)for(let b=0;b<=12;b++)if(s.shape(x0+a*20,z0+b*20))inn++
  yield;if(!inn)return null
  const whole=inn===169,n=whole&&flat?20:whole?60:48,d=C/n,at=[],uv=[],rgb=[],index=[],here=new Uint8Array((n+1)**2),top=new Int32Array((n+1)**2)
  const put=(x,z,y=0,tint=1)=>{
    // Bare, blue ice shows where the wind has swept.
    const snow=snowy(x,z)
    at.push(x-x0,y,z-z0);uv.push(x/WIDE,z/WIDE);rgb.push((.36+.5*snow)*tint,(.53+.37*snow)*tint,(.63+.31*snow)*tint);return at.length/3-1
  }
  for(let b=0;b<=n;b++){
    for(let a=0;a<=n;a++){const x=x0+a*d,z=z0+b*d,k=b*(n+1)+a;here[k]=whole||s.shape(x,z)?1:0;top[k]=here[k]?put(x,z,up(x,z)):-1}
    if(b%(n===20?10:flat?4:1)===0)yield
  }
  // The place on a cell's side where the ice ends.
  const cut=(x,z,u,v)=>{let lo=0,hi=1;for(let k=0;k<5;k++){const m=(lo+hi)/2;if(s.shape(x+(u-x)*m,z+(v-z)*m))lo=m;else hi=m}return [x+(u-x)*lo,z+(v-z)*lo]}
  for(let b=0;b<n;b++){
    for(let a=0;a<n;a++){
      const k=b*(n+1)+a,q=[k,k+n+1,k+n+2,k+1],on=here[q[0]]+here[q[1]]+here[q[2]]+here[q[3]]
      if(on===4){const e=top[q[0]],f=top[q[2]];index.push(e,top[q[1]],f,e,f,top[q[3]]);continue}
      if(!on)continue
      const P=[[x0+a*d,z0+b*d],[x0+a*d,z0+(b+1)*d],[x0+(a+1)*d,z0+(b+1)*d],[x0+(a+1)*d,z0+b*d]],ring=[],edge=[]
      for(let e=0;e<4;e++){
        const f=(e+1)%4;if(here[q[e]])ring.push(top[q[e]])
        if(here[q[e]]!==here[q[f]]){const c=here[q[e]]?cut(...P[e],...P[f]):cut(...P[f],...P[e]),r=put(c[0],c[1],up(c[0],c[1]));ring.push(r);edge.push([r,c])}
      }
      for(let e=1;e<ring.length-1;e++)index.push(ring[0],ring[e],ring[e+1])
      if(edge.length===2){const [[r,c],[t,u]]=edge,l=[put(c[0],c[1],-.5,.55),put(u[0],u[1],-.5,.55)];index.push(r,t,l[1],r,l[1],l[0],r,l[1],t,r,l[0],l[1])
        // Floes that broke off lie before it.
        if(dice(a+i*99,b+j*99)>.62){const mx=(c[0]+u[0])/2,mz=(c[1]+u[1])/2,nx=u[1]-c[1],nz=c[0]-u[0],g=Math.hypot(nx,nz)||1,side=s.shape(mx+nx/g*4,mz+nz/g*4)?-1:1,o=3+9*dice(a,b+77),fx=mx+nx/g*side*o,fz=mz+nz/g*side*o,r=.7+2.2*dice(b,a+55),m=6,f=[]
          for(let e=0;e<m;e++){const w=-e/m*6.283+dice(a+e,b)*.6;f.push(put(fx+Math.cos(w)*r*(.7+.5*dice(e,a+b)),fz+Math.sin(w)*r*(.7+.5*dice(e+3,a*b)),-.1))}
          for(let e=1;e<m-1;e++)index.push(f[0],f[e],f[e+1])}
      }
    }
    if(b%4===3)yield
  }
  const geo=new T.BufferGeometry(),v=at.length/3,normal=new Float32Array(v*3)
  for(let k=0;k<v;k++)normal[k*3+1]=1
  geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index)
  geo.computeBoundingSphere();const m=new T.Mesh(geo,skin);m.name='Merejää';m.receiveShadow=true;m.userData.tileGeometry=true;m.position.set(x0,s.level,z0);return m
}
// ---- A crack and a hole.
const shape=(at,rgb,index,material,x,y,z,name)=>{
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index);geo.computeVertexNormals()
  const m=new T.Mesh(geo,material);m.name=name;m.userData.tileGeometry=true;m.position.set(x,y,z);m.receiveShadow=true;outside.add(m);return m
}
function crackMesh(s,c){
  const at=[],rgb=[],index=[]
  for(const arm of crackLines(c))arm.forEach(([x,z,h],k)=>{
    const a=arm[Math.max(0,k-1)],b=arm[Math.min(arm.length-1,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l
    // White splinters along it, the dark water in the middle.
    for(const [o,y,t] of [[-h-.07,0,1],[-h,.004,0],[h,.004,0],[h+.07,0,1]]){at.push(x+nx*o,y,z+nz*o);rgb.push(...t?[.7,.82,.9]:[.02,.09,.13])}
    if(k){const q=at.length/3-8;for(let e=0;e<3;e++)index.push(q+e,q+e+1,q+e+5,q+e,q+e+5,q+e+4)}
  })
  const m=shape(at,rgb,index,line,c.x,s.level+.05,c.z,'Jääpragu');punch(m);return m
}
function holeMesh(s,h){
  const at=[],rgb=[],index=[],n=22
  // Its broken edge: snow over it, the blue wall of the ice, and down to under the water.
  for(let k=0;k<n;k++){
    const a=k/n*Math.PI*2,r=rim(h,k,n)-.25,x=Math.cos(a),z=Math.sin(a)
    at.push(x*(r+1.1),.03,z*(r+1.1), x*r,.13+.05*dice(h.i,k+200),z*r, x*(r+.03),-.16,z*(r+.03), x*(r+.16),-.6,z*(r+.16));rgb.push(.84,.9,.95, .9,.95,1, .3,.58,.7, .05,.2,.28)
    const q=k*4,o=(k+1)%n*4;for(let e=0;e<3;e++)index.push(q+e,o+e,o+e+1,q+e,o+e+1,q+e+1)
  }
  // Plates that tipped up at the edge, and some that float in it.
  for(let k=0;k<14;k++){
    const a=dice(h.i,k+50)*6.283,inn=k>7,r=inn?h.r*(.35+.5*dice(h.i,k+70)):h.r*(.95+.16*dice(h.i,k+70)),big=inn?.4+.5*dice(h.i,k+90):.5+.8*dice(h.i,k+90),tip=inn?.06:.35+.5*dice(h.i,k+110),cx=Math.cos(a)*r,cz=Math.sin(a)*r,q=at.length/3
    for(let low=0;low<2;low++)for(let e=0;e<5;e++){const b=e/5*6.283+k,u=Math.cos(b)*big*(.7+.5*dice(k,e)),v=Math.sin(b)*big;at.push(cx+Math.cos(a)*u-Math.sin(a)*v,(inn?-.12:.17)+u*Math.sin(tip)-low*.12,cz+Math.sin(a)*u+Math.cos(a)*v);const t=low?.6:1;rgb.push(.78*t,.88*t,.95*t)}
    for(let e=1;e<4;e++)index.push(q,q+e+1,q+e)
    for(let e=0;e<5;e++){const f=(e+1)%5;index.push(q+e,q+f,q+5+f,q+e,q+5+f,q+5+e)}
  }
  return shape(at,rgb,index,dark,h.x,s.level,h.z,'Jääauk')
}
// What lies over the water is cut out round a hole: triangles across its edge are halved until they are small. One that has closed: as before.
const cuts=new Map() // a mesh → {base: its whole geometry, key: the holes it is cut by}
export function punch(m){cuts.set(m,{base:m.geometry,key:''});recut(m)}
const heal_=m=>{const c=cuts.get(m);if(c){if(m.geometry!==c.base){m.geometry.dispose();m.geometry=c.base}cuts.delete(m)}}
function recut(m){
  const c=cuts.get(m),b=c.base;if(!b.boundingSphere)b.computeBoundingSphere()
  const o=b.boundingSphere,X=m.position.x+o.center.x,Z=m.position.z+o.center.z,list=[];for(const s of all)if(s.on)for(const h of s.holes)if(Math.hypot(h.x-X,h.z-Z)<o.radius+h.r)list.push(h)
  const key=list.map(h=>h.i).join();if(key===c.key)return
  c.key=key;if(m.geometry!==b)m.geometry.dispose();if(!key){m.geometry=b;return}
  const names=Object.keys(b.attributes),size=names.map(k=>b.attributes[k].itemSize),from=names.map(k=>b.attributes[k].array),out=names.map((_,i)=>Array.from(from[i])),index=[],P=names.indexOf('position');let n=b.attributes.position.count
  const half=(p,q)=>{for(let i=0;i<names.length;i++)for(let e=0;e<size[i];e++)out[i].push((out[i][p*size[i]+e]+out[i][q*size[i]+e])/2);return n++}
  const cut=(a,b,c,h,x,z,deep)=>{
    const q=out[P],d=k=>Math.hypot(q[k*3]-x,q[k*3+2]-z),r=h.r*.95,da=d(a),db=d(b),dc=d(c);if(da<r&&db<r&&dc<r)return
    const l=Math.max(Math.hypot(q[a*3]-q[b*3],q[a*3+2]-q[b*3+2]),Math.hypot(q[b*3]-q[c*3],q[b*3+2]-q[c*3+2]),Math.hypot(q[c*3]-q[a*3],q[c*3+2]-q[a*3+2]))
    if(Math.min(da,db,dc)>r+l){index.push(a,b,c);return}
    if(l<.6||deep>6){if((da+db+dc)/3>r)index.push(a,b,c);return}
    const e=half(a,b),f=half(b,c),g=half(c,a);cut(a,e,g,h,x,z,deep+1);cut(e,b,f,h,x,z,deep+1);cut(g,f,c,h,x,z,deep+1);cut(e,f,g,h,x,z,deep+1)
  }
  let I=Array.from(b.index.array)
  for(const h of list){index.length=0;for(let k=0;k<I.length;k+=3)cut(I[k],I[k+1],I[k+2],h,h.x-m.position.x,h.z-m.position.z,0);I=index.slice()}
  const g=new T.BufferGeometry();names.forEach((k,i)=>g.setAttribute(k,new T.Float32BufferAttribute(out[i],size[i])));g.setIndex(I);g.boundingSphere=o.clone();m.geometry=g
}
const recutAll=()=>{for(const m of cuts.keys())if(m.parent)recut(m);else cuts.delete(m)}
const gone=m=>{heal_(m);m.removeFromParent();m.geometry.dispose()}
function clear(){for(const c of chunks.values())if(c.mesh)gone(c.mesh);chunks.clear();for(const q of marks.values())if(q.mesh)gone(q.mesh);marks.clear();job=null}
// The marks as the server has them; fresh: what comes now runs out from its middle before one's eyes.
function settle(s,fresh=false){
  for(const [list,kind] of [[s.cracks,'crack'],[s.holes,'hole']])for(const o of list){
    const was=marks.get(o.i);if(was&&was.step===(o.step||0))continue
    if(was?.mesh)gone(was.mesh);marks.set(o.i,{o,kind,s,step:o.step||0,mesh:null,at:fresh?G.elapsed:-9})
  }
  const live=new Set([...s.cracks,...s.holes].map(o=>o.i));for(const [i,q] of marks)if(q.s===s&&!live.has(i)){if(q.mesh)gone(q.mesh);marks.delete(i)}
  recutAll()
}
let job=null,scan=-9,hungry=false // hungry: a square was wanting when it was last looked
function look(){
  hungry=false
  const cx=camera.position.x,cz=camera.position.z
  for(const s of all){
    if(!s.on||cx<s.box[0]-SEE||cx>s.box[2]+SEE||cz<s.box[1]-SEE||cz>s.box[3]+SEE){for(const [k,c] of chunks)if(c.s===s){if(c.mesh)gone(c.mesh);chunks.delete(k)}continue}
    painted()
    let best=null,d0=Infinity
    for(let i=Math.floor((cx-SEE)/C);i<=Math.floor((cx+SEE)/C);i++)for(let j=Math.floor((cz-SEE)/C);j<=Math.floor((cz+SEE)/C);j++){
      const k=s.id+i+','+j;if(chunks.has(k))continue
      const d=Math.hypot((i+.5)*C-cx,(j+.5)*C-cz);if(d<SEE&&d<d0){d0=d;best={k,i,j}}
    }
const begin=(k,i,j,old)=>{const c={s,i,j,mesh:old,ready:false};job={c,k,old,step:field(s,i,j,c)};chunks.set(k,c)}
    if(best)hungry=true
    if(!job&&best)begin(best.k,best.i,best.j,null)
    // One laid before its tiles had come is laid again if a shore goes through it.
    else if(!job)for(const [k,c] of chunks)if(c.s===s&&!c.ready&&ready(c.i*C,c.j*C)){c.ready=true;if(!even(s,c.i*C,c.j*C)){begin(k,c.i,c.j,c.mesh);break}}
    for(const [k,c] of chunks)if(c.s===s&&c!==job?.c&&Math.hypot((c.i+.5)*C-cx,(c.j+.5)*C-cz)>SEE+200){if(c.mesh)gone(c.mesh);chunks.delete(k)}
  }
  for(const q of marks.values()){
    const near=Math.hypot(q.o.x-cx,q.o.z-cz)<420
    if(near&&!q.mesh)q.mesh=q.kind==='hole'?holeMesh(q.s,q.o):crackMesh(q.s,q.o)
    else if(!near&&q.mesh){gone(q.mesh);q.mesh=null}
  }
}
const any=()=>{for(let i=0;i<all.length;i++)if(all[i].on)return true;return chunks.size>0||marks.size>0}
onFrame(205.9,()=>{
  if(!any()||w.game||p.room!=='city')return seldom
  if(G.elapsed-scan>.25||hungry&&!job){scan=G.elapsed;look()}
  if(job){const until=performance.now()+1.2;do{const r=job.step.next();if(r.done){if(job.old&&job.c.mesh)gone(job.old);job.c.mesh=null;job.c.ready&&=ready(job.c.i*C,job.c.j*C);if(r.value&&chunks.get(job.k)===job.c){job.c.mesh=r.value;outside.add(r.value);punch(r.value)}job=null}}while(job&&performance.now()<until)}
  for(const q of marks.values())if(q.mesh&&q.at>0){const f=Math.min(1,(G.elapsed-q.at)/(q.kind==='hole'?.35:.7)),k=.15+.85*f*(2-f);q.mesh.scale.set(k,1,k);if(f>=1)q.at=-9}
})
// Whether the ice carries here for this page, and the hole one is in.
export const holeHere=(x,z)=>{for(const s of all){const h=s.on&&holeAt(s,x,z);if(h)return h}return null}
testApi({ice:{get road(){return ice.road},get me(){return {...ice.me}},get sheet(){return all[0]},chunks,marks,wish:o=>net.send({ice:{wish:o}}),get building(){return !!job}}})
