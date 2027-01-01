// B2386: the flags of the city in the wind (docs/cloth.md). Once a picture, when all that carries one stands in its place: where each mast is and
// how fast it goes, which flags are seen and how large, a step of their cloth in the core (cloth-loom.js) and one mesh with all of them.
import {T} from './art.js'
import {air,blow,METRES} from './wind-rules.js'
import {flags,carry,levelOf,aloft,LEVELS,MOST,BUDGET,ROOM,SLEEVE} from './cloth-flags.js'
import {weave,ROW} from './cloth-loom.js'
import {cellOf,cloth} from './cloth-look.js'
import {before} from './occlusion.js'
import {today} from './weather.js'
import {now as year} from './season.js'
import {G,onFrame,onSetup,testApi,scene,camera,canvas} from './game.js'

const BEHIND=45,GONE=5,FAST=90 // m round the camera that are moved unseen (for the shadow), s out of sight until a cloth is let go, m/s beyond which it was put elsewhere
export const stats={kind:'',hung:0,shown:0,stepped:0,cost:0,points:0,made:0,laid:0,on:true}
let loom=null,mesh=null,geo=null,dirty=true,wet=0,turn=0
const base=new T.Vector3(1e9,0,0),seen=[],tint=new T.Color(),nine=new Float64Array(9),ball={center:{x:0,y:0,z:0},radius:1}
const at={pos:null,way:null,uv:null,tone:null,index:null}

onSetup(async()=>{
  loom=await weave();stats.kind=loom.kind
  geo=new T.BufferGeometry()
  const list=(k,n,dyn)=>{const a=new T.BufferAttribute(new Float32Array(ROOM*n),n);if(dyn)a.setUsage(T.DynamicDrawUsage);geo.setAttribute(k,a);return a}
  at.pos=list('position',3,true);at.way=list('normal',3,true);at.uv=list('uv',2);at.tone=list('color',3)
  at.index=new T.BufferAttribute(new Uint16Array(LEVELS.reduce((n,l,i)=>n+l.nu*l.nv*6*MOST[i],0)),1);geo.setIndex(at.index)
  geo.setDrawRange(0,0);geo.boundingSphere=new T.Sphere(new T.Vector3(),900)
  mesh=new T.Mesh(geo,cloth());mesh.name='Lipud';mesh.frustumCulled=false;mesh.castShadow=true;mesh.visible=false
  // (The sun's farther maps would redraw all of them for a few pixels.)
  mesh.userData.farShadow=false
  scene.add(mesh)
})

// Where a flag is now: whether it hangs in the scene and is shown.
function find(f,on,dt){
  const q=f.own
  let shown=f.shown,o=on
  for(;o&&o!==scene;o=o.parent)if(!o.visible)shown=false
  if(o!==scene){q.fixed=false;return false}
  if(f.moves||!q.fixed||(turn+q.n&31)===0){
    nine[0]=f.at[0];nine[1]=f.at[1];nine[2]=f.at[2];nine[3]=f.up[0];nine[4]=f.up[1];nine[5]=f.up[2];nine[6]=1;nine[7]=nine[8]=0
    carry(nine,on,scene)
    const x=nine[0],y=nine[1],z=nine[2]
    if(f.moves){
      // Its way through the air, smoothed: what comes from the net goes by small jerks.
      const vx=(x-q.x)/dt,vy=(y-q.y)/dt,vz=(z-q.z)/dt,fast=Math.hypot(vx,vy,vz)
      if(!q.fixed||fast>FAST){if(!q.fixed)q.vx=q.vy=q.vz=0;q.px=q.py=q.pz=0}
      else{
        const k=1-Math.exp(-dt*7),ax=(vx-q.vx)*k,ay=(vy-q.vy)*k,az=(vz-q.vz)*k,s=Math.min(1,dt*9)
        q.vx+=ax;q.vy+=ay;q.vz+=az;q.px+=(-ax/dt-q.px)*s;q.py+=(-ay/dt-q.py)*s;q.pz+=(-az/dt-q.pz)*s
      }
    }
    q.moved=x!==q.x||y!==q.y||z!==q.z
    q.x=x;q.y=y;q.z=z;q.ux=nine[3];q.uy=nine[4];q.uz=nine[5];q.sx=nine[6];q.sy=nine[7];q.sz=nine[8];q.fixed=true
  }
  return shown
}
// The wind on a flag, against its carrier.
function winds(f,q){
  const k=f.still?.25:METRES*(G.wind||0)*blow(q.x,q.z)*aloft(f.high)
  q.wx=air.x*k-q.vx;q.wy=-q.vy;q.wz=air.z*k-q.vz
}
const state=n=>({n,id:-1,level:-1,put:-1,first:-1,size:0,far:0,away:0,owed:0,inside:false,fixed:false,moved:false,step:0,dt:0,x:0,y:0,z:0,ux:0,uy:1,uz:0,sx:1,sy:0,sz:0,vx:0,vy:0,vz:0,px:0,py:0,pz:0,wx:0,wy:0,wz:0})
function row(io,r,f,q,steps,dt,first){
  const i=r*ROW
  io[i]=q.id;io[i+1]=steps;io[i+2]=q.x-base.x;io[i+3]=q.y-base.y;io[i+4]=q.z-base.z
  io[i+5]=q.ux;io[i+6]=q.uy;io[i+7]=q.uz;io[i+8]=q.sx;io[i+9]=q.sy;io[i+10]=q.sz
  io[i+11]=q.wx;io[i+12]=q.wy;io[i+13]=q.wz;io[i+14]=q.px;io[i+15]=q.py;io[i+16]=q.pz
  io[i+17]=f.still?0:wet;io[i+18]=f.still||year.season!=='winter'?0:.6;io[i+19]=1;io[i+20]=first;io[i+21]=dt;io[i+22]=io[i+23]=0
}
// A new one is laid out in the wind and blown for a moment on the smallest grid, which costs next to nothing, before anybody sees it.
function make(f,q){
  q.id=loom.make(LEVELS[2],f,f.size[0]<SLEEVE);if(q.id<0)return
  loom.lay(q.id,q.ux,q.uy,q.uz,q.sx,q.sy,q.sz,q.wx,q.wy,q.wz)
  for(let k=0;k<30;k++){row(loom.room(ROW*64),0,f,q,4,1/40,-1);loom.run(1,0,1/40)}
  q.put=2;q.level=-1;stats.made++
}
function drop(q){if(q&&q.id>=0){loom.drop(q.id);q.id=-1;q.put=-1;dirty=true}}
// (Of two nearly alike the one that has the finest grid keeps it.)
const weigh=q=>q.size*(q.put===0?1.2:1)
function rank(a,b){return weigh(b.own)-weigh(a.own)}

// The points of all shown, one flag behind the other: which corner has which place in the picture, and the triangles.
function layOut(){
  let n=0,k=0
  const uv=at.uv.array,tone=at.tone.array,index=at.index.array
  for(const f of seen){
    const q=f.own,{nu,nv}=LEVELS[q.put],c=cellOf(f.look),m=nv+1
    tint.set(typeof f.look==='number'?f.look:0xffffff);q.first=n;q.look=f.look
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
      const p=n+i*m+j
      uv[p*2]=c.u+c.w*i/nu;uv[p*2+1]=c.v-c.h*j/nv;tone[p*3]=tint.r;tone[p*3+1]=tint.g;tone[p*3+2]=tint.b
      if(i<nu&&j<nv){index[k++]=p;index[k++]=p+1;index[k++]=p+m;index[k++]=p+m;index[k++]=p+1;index[k++]=p+m+1}
    }
    n+=(nu+1)*m
  }
  at.index.needsUpdate=at.uv.needsUpdate=at.tone.needsUpdate=true
  at.index.clearUpdateRanges();at.index.addUpdateRange(0,k);at.uv.clearUpdateRanges();at.uv.addUpdateRange(0,n*2);at.tone.clearUpdateRanges();at.tone.addUpdateRange(0,n*3)
  geo.setDrawRange(0,k);stats.points=n;stats.laid++
}

// After all that moves, the camera too, has its place.
onFrame(991,dt=>{
  if(!loom||!mesh)return
  turn++
  const c=camera.position,{x:X,y:Y,z:Z,w:W}=camera.quaternion,high=Math.tan((camera.fov||60)*Math.PI/360),wide=high*(camera.aspect||1),pixels=(canvas?.height||720)/2/high
  const fx=-2*(X*Z+W*Y),fy=-2*(Y*Z-W*X),fz=-(1-2*(X*X+Y*Y)),rx=1-2*(Y*Y+Z*Z),ry=2*(X*Y+W*Z),rz=2*(X*Z-W*Y),ox=2*(X*Y-W*Z),oy=1-2*(X*X+Z*Z),oz=2*(Y*Z+W*X)
  wet+=((year.season==='winter'||today.snow?0:Math.min(1,today.rain*1.5))-wet)*(1-Math.exp(-dt*.05))
  let moved=false,best=null,n=seen.length
  if(Math.abs(c.x-base.x)+Math.abs(c.z-base.z)+Math.abs(c.y-base.y)>300){base.set(Math.round(c.x),Math.round(c.y),Math.round(c.z));mesh.position.copy(base);moved=true}
  for(let i=0;i<flags.length;i++){
    const f=flags[i],q=f.own??=state(i),was=q.level
    const on=q.fixed||(turn+i&15)===0?f.ref.deref():null
    if(f.gone||on===undefined){drop(q);f.own=null;flags[i]=flags[flags.length-1];flags.length--;i--;dirty=true;continue}
    if(!on)continue
    let level=-1
    if(stats.on&&find(f,on,dt)){
      const long=f.size[0]+f.size[1]*.5,x=q.x-q.ux*f.size[1]*.5-c.x,y=q.y-q.uy*f.size[1]*.5-c.y,z=q.z-q.uz*f.size[1]*.5-c.z
      const deep=x*fx+y*fy+z*fz,far=q.far=Math.sqrt(x*x+y*y+z*z)
      q.size=f.size[0]*pixels/Math.max(.3,far-long)
      level=levelOf(q.size,was)
      if(level>=0){
        q.inside=deep>-long&&Math.abs(x*rx+y*ry+z*rz)<Math.max(0,deep)*wide+long*Math.hypot(1,wide)&&Math.abs(x*ox+y*oy+z*oz)<Math.max(0,deep)*high+long*Math.hypot(1,high)
        if(q.inside&&far>BEHIND){ball.center.x=x+c.x;ball.center.y=y+c.y;ball.center.z=z+c.z;ball.radius=long;q.inside=!before.hides(c,ball)}
      }
    }
    q.level=level
    if(level<0){q.owed=0;if(q.id>=0&&(q.away+=q.fixed?dt:dt*16)>GONE)drop(q)}
    else{
      q.away=0
      if(q.id<0&&(q.inside||q.far<BEHIND)&&(!best||q.size>best.own.size))best=f
    }
    if((level>=0&&q.id>=0)!==(q.put>=0&&q.listed===true))dirty=true
  }
  if(best){winds(best,best.own);make(best,best.own);dirty=true}
  // ---- who is shown, on which grid ----
  if(dirty||(turn&7)===0){
    seen.length=0
    for(const f of flags){const q=f.own;if(!q)continue;q.listed=q.level>=0&&q.id>=0;if(q.listed)seen.push(f)}
    if(seen.length>1)seen.sort(rank)
    const left=[...MOST]
    for(let i=0;i<seen.length;i++){
      const f=seen[i],q=f.own
      let l=q.level;while(l<LEVELS.length&&!left[l])l++
      if(l===LEVELS.length){seen.length=i;break}
      left[l]--
      if(l!==q.put){loom.regrid(q.id,LEVELS[l]);q.put=l;dirty=true}
      if(f.look!==q.look)dirty=true
    }
    dirty||=seen.length!==n
    if(dirty)layOut()
  }
  // ---- a step for those one sees ----
  let budget=BUDGET,rows=0,stepped=0
  const io=loom.room(ROW*64),again=dirty||moved
  for(let pass=0;pass<2;pass++)for(let i=0;i<seen.length;i++){
    const f=seen[i],q=f.own
    if(pass===0){
      q.step=0
      if(!q.inside&&q.far>BEHIND){q.owed=0;continue}
      q.owed+=dt
      if(q.owed<dt*2.6)continue // (those left out before come first)
    }else if(q.step||!q.owed||q.owed<dt*1.6&&(q.put===2&&q.size<26||!q.inside)&&q.n+turn&1)continue
    const {cost,steps}=LEVELS[q.put]
    if(cost>budget)continue
    budget-=cost;q.dt=Math.min(.05,q.owed);q.step=q.owed>.02?steps+2:steps;q.owed=0;stepped++
  }
  for(let i=0;i<seen.length;i++){
    const f=seen[i],q=f.own
    if(!q.step&&!again&&!q.moved)continue
    if(q.step)winds(f,q)
    row(io,rows++,f,q,q.step,q.dt,q.first)
  }
  dirty=false
  stats.hung=flags.length;stats.shown=seen.length;stats.stepped=stepped;stats.cost=BUDGET-budget
  mesh.visible=seen.length>0
  if(!rows)return
  const {out,all}=loom.run(rows,ROOM,dt),m=stats.points*3
  take(at.pos,out,0,m);take(at.way,out,all*3,m)
})
function take(a,out,from,m){
  const to=a.array;for(let i=0;i<m;i++)to[i]=out[from+i]
  a.needsUpdate=true;a.clearUpdateRanges();a.addUpdateRange(0,m)
}
testApi({cloth:{stats,flags,loom:()=>loom,mesh:()=>mesh}})
