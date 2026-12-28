// B2154: a full tile (city.js) made simpler for the middle level (public/middle-rules.js). reduce(): what is kept of one tile, in metres;
// square(): the numbers of one square of a level, from its tiles.
import {CELLS as GRID,FLAT,KINDS,LEVELS,PLAIN,REACH,ROOMS,STOREYS,TILE,TURNS,WIDE} from '../public/middle-rules.js'
import {PAINT} from '../public/ground-paint-rules.js'
import {STONE} from '../public/stone-ground-rules.js'
import {PAVEMENT,PAVING,SPLIT} from '../public/ground-detail-rules.js'
import {inOldTown} from '../public/oldtown-rules.js'

const FINE=512 // texels along a tile of the picture the ground is first drawn in: 0.6 m each
const HALF=TILE/2,CELLS=16
const linear=Float32Array.from({length:256},(_,v)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})
const srgb=v=>{v=Math.max(0,Math.min(1,v));return Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055))}
const hex=h=>[linear[h>>16],linear[h>>8&255],linear[h&255]]
const VERGE=hex(PAINT.verge.color),WATER=hex(0x6f9db0)
// The mean colour (linear) of each strip of the walls' picture (facades.js) without its windows. Read from the page's own canvas: the
// tool has none. A strip painted anew, or a new one, wants reading again.
export const WALLS=[[.484,.193,.151],[.665,.589,.416],[.28,.407,.378],[.642,.391,.14],[.248,.308,.388],[.439,.358,.307],[.233,.225,.246],[.083,.096,.155],[.26,.322,.287],[.485,.262,.178],[.751,.473,.289],[.687,.608,.365],[.29,.348,.39],[.341,.374,.36],[.465,.083,.043],[.112,.315,.224],[.643,.592,.486],[.83,.816,.784],[.736,.738,.717],[.685,.675,.652],[.873,.856,.813],[.798,.784,.751],[.79,.769,.722],[.867,.85,.806],[.856,.843,.812],[.053,.053,.057],[.089,.11,.137],[.801,.787,.749],[.797,.784,.747]]
// What the ground's picture says in its fourth number: how much snow lies there in winter, and by 0 that it is water.
export const LIES={water:0,road:70,paving:120,ground:255}
// Things of a tile that are not of the city as it is seen from the air, or stand elsewhere (the old town's own houses, oldtown-far.bin).
const LEFT=/^(Jõulu|Automaadid|Langenud|Kontakt|Kleebised|Reklaamid|Plakatid|Liiklus|street-signs|signs|Pargitud|Tänavaklaas)/
const SMALL=5 // square metres: a triangle under this is a detail, but for a roof's or a wall's of a house

const area=(p,q,r)=>Math.hypot((q[1]-p[1])*(r[2]-p[2])-(q[2]-p[2])*(r[1]-p[1]),(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]),(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))/2
// Every point of the picture whose middle lies in the triangle: put(index, y, and its shares of p and of q).
export function fill(size,x0,z0,step,p,q,r,put){
  const X=v=>(v[0]-x0)/step-.5,Z=v=>(v[2]-z0)/step-.5,ax=X(p),az=Z(p),bx=X(q),bz=Z(q),cx=X(r),cz=Z(r),d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz)
  if(Math.abs(d)<1e-9)return
  for(let j=Math.max(0,Math.ceil(Math.min(az,bz,cz)));j<=Math.min(size-1,Math.floor(Math.max(az,bz,cz)));j++)for(let i=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));i<=Math.min(size-1,Math.floor(Math.max(ax,bx,cx)));i++){
    const u=((bz-cz)*(i-cx)+(cx-bx)*(j-cz))/d,v=((cz-az)*(i-cx)+(ax-cx)*(j-cz))/d
    if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)put(j*size+i,u*p[1]+v*q[1]+(1-u-v)*r[1],u,v)
  }
}
const cornersOf=(mesh,at)=>{const e=mesh.matrixWorld.elements,p=mesh.geometry.attributes.position,x=p.getX(at),y=p.getY(at),z=p.getZ(at);return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]}
function* triangles(mesh){
  const {index,attributes:{position}}=mesh.geometry,n=index?index.count:position.count
  for(let k=0;k<n;k+=3)yield index?[index.getX(k),index.getX(k+1),index.getX(k+2)]:[k,k+1,k+2]
}
// {x, z, fine: {rgb (linear), lies}, heights, roads, houses, things, trees}. heightAt(x, z): the bare ground.
export function reduce(t,heightAt){
  t.g.updateMatrixWorld(true)
  const x0=t.x-HALF,z0=t.z-HALF,step=TILE/FINE,rgb=new Float32Array(FINE*FINE*3),lies=new Uint8Array(FINE*FINE).fill(LIES.ground),top=new Float32Array(FINE*FINE).fill(-1e9)
  paint(t,rgb)
  const houses=new Map(),things=[],trees=[],seen=new Set()
  let streets=null
  t.g.traverse(o=>{
    if(!o.isMesh||LEFT.test(o.name))return
    for(let q=o.parent;q&&q!==t.g;q=q.parent)if(LEFT.test(q.name))return
    const {attributes:at}=o.geometry,m=[o.material].flat()[0]
    if(o.isInstancedMesh){if(at.treeCrown)wood(o,trees,seen,t);return}
    if(o===t.groundMesh)return
    if(at.paving&&at.rank){streets=o;return}
    if(o.name==='Tallinna laht'||o.name==='Tiigid'||o.name==='Jää'){
      for(const k of triangles(o))fill(FINE,x0,z0,step,...k.map(i=>cornersOf(o,i)),n=>{rgb.set(WATER,n*3);lies[n]=LIES.water})
      return
    }
    if(m.transparent||!at.position)return
    if(at.room&&at.uv&&at.wearAt)walls(o,houses);else thing(o,m,things)
  })
  if(streets){
    const {color,paving,slush}=streets.geometry.attributes
    for(const k of triangles(streets)){
      const c=[0,1,2].map(q=>(color.getComponent(k[0],q)+color.getComponent(k[1],q)+color.getComponent(k[2],q))/3),kind=paving.getX(k[0])>0?LIES.paving:LIES.road
      const walk=pavement(slush.getX(k[0]),paving.getX(k[0]))
      fill(FINE,x0,z0,step,...k.map(i=>cornersOf(streets,i)),(n,y,u,v)=>{
        if(y<top[n]-.01)return
        top[n]=y;lies[n]=walk?LIES.paving:kind
        rgb.set(!walk?c:(u*slush.getX(k[0])+v*slush.getX(k[1])+(1-u-v)*slush.getX(k[2])-5.3)*10-SPLIT.stone<walk.bike?SPLIT.color:walk.tar,n*3)
      })
    }
  }
  const heights=Float32Array.from({length:(CELLS+1)**2},(_,n)=>heightAt(x0+n%(CELLS+1)*TILE/CELLS,z0+Math.floor(n/(CELLS+1))*TILE/CELLS))
  return {x:t.x,z:t.z,rgb,lies,heights,roads:roads(t,rgb,top,heightAt),houses:[...houses.values()].filter(h=>h.faces.length+h.quads.length),things,trees}
}
// The colours of a pavement of asphalt are not its corners' but the shader's (winter.js road): grey, and red as many metres from the kerb as its
// cycle lane is wide. null: something else.
const TAR=PAVING.asphalt.color[0].map((v,i)=>v+(PAVING.asphalt.color[1][i]-v)*PAVING.base)
export function pavement(slush,paving){
  if(!(slush>=4.6&&slush<6)||paving>.5)return null
  const code=-paving-1,bits=code>=-.5?Math.floor(Math.max(code,0)):0
  return bits%4===PAVEMENT.pavers||bits%4===PAVEMENT.cobbles?null:{tar:TAR,bike:slush>5.25?Math.floor(bits/4+.01)*.1:-9}
}
// The painted ground (ground-paint-rules.js), its verge by the road and an old town's stone drawn in as winter.js does.
function paint(t,rgb){
  const image=t.ground.map?.image,size=image?.width||0,data=image?.data
  for(let j=0;j<FINE;j++)for(let i=0;i<FINE;i++){
    const n=(j*FINE+i)*3
    if(!data){rgb.set(VERGE,n);continue}
    const u=(i+.5)/FINE*(size-1),v=(j+.5)/FINE*(size-1),a=Math.min(size-2,Math.floor(u)),b=Math.min(size-2,Math.floor(v)),fu=u-a,fv=v-b,o=(b*size+a)*4
    const mix=(k,f=q=>q)=>(f(data[o+k])*(1-fu)+f(data[o+4+k])*fu)*(1-fv)+(f(data[o+size*4+k])*(1-fu)+f(data[o+size*4+4+k])*fu)*fv,alpha=mix(3)/255
    const deep=t.stone?(alpha-.75)*4*STONE.reach:-1,gap=t.stone?alpha*2*(STONE.verge+1)-1:alpha*(PAINT.reach+PAINT.inside)-PAINT.inside
    if(deep>0)rgb.set(STONE.flags.color,n)
    else if(gap<PAINT.verge.width)rgb.set(VERGE,n)
    else for(let k=0;k<3;k++)rgb[n+k]=mix(k,q=>linear[q])
  }
}
// The carriageways as bands: {line: [[x, y, z]], half, colour}: their edges are sharper than the ground's picture can have them, and over a bridge
// they are up where it is.
function roads(t,rgb,top,heightAt){
  const out=[],at=(x,z)=>{const i=Math.floor((x-t.x+HALF)/TILE*FINE),j=Math.floor((z-t.z+HALF)/TILE*FINE);return i<0||j<0||i>=FINE||j>=FINE?-1:j*FINE+i}
  for(const w of t.ways||[]){
    if(!(w.width>=3.5)||w.tunnel||w.passage||!(w.line?.length>1))continue
    const c=[0,0,0];let n=0,run=[]
    const end=()=>{if(run.length>1)out.push({line:run,half:w.width/2,colour:c,bridge:!!w.bridge});run=[]}
    for(let k=1;k<w.line.length;k++){
      const [ax,az]=w.line[k-1],[bx,bz]=w.line[k],len=Math.hypot(bx-ax,bz-az),many=Math.max(1,Math.ceil(len/12))
      for(let q=k===1?0:1;q<=many;q++){
        const x=ax+(bx-ax)*q/many,z=az+(bz-az)*q/many,o=at(x,z)
        // A little past the edge, so that the next tile's piece meets it.
        if(Math.max(Math.abs(x-t.x),Math.abs(z-t.z))>HALF+6){end();continue}
        const y=o>=0&&top[o]>-1e8?top[o]:heightAt(x,z)
        run.push([x,y,z])
        for(const side of [-.3,-.15,0,.15,.3]){const e=at(x-(bz-az)/(len||1)*side*w.width,z+(bx-ax)/(len||1)*side*w.width);if(e>=0&&top[e]>-1e8){for(let i=0;i<3;i++)c[i]+=rgb[e*3+i];n++}}
      }
    }
    end()
    if(n)for(let i=0;i<3;i++)c[i]/=n;else c.splice(0,3,.12,.12,.13)
  }
  for(const r of out)r.line=thin(r.line,.5)
  return out
}
// A line without the points that lie within `far` metres of what is left of it (Douglas and Peucker), heights too.
export function thin(line,far){
  if(line.length<3)return line
  const [a,b]=[line[0],line.at(-1)],d=b.map((v,i)=>v-a[i]),l=d.reduce((s,v)=>s+v*v,0)
  let worst=0,at=0
  for(let k=1;k<line.length-1;k++){
    const e=line[k].map((v,i)=>v-a[i]),u=l?Math.max(0,Math.min(1,e.reduce((s,v,i)=>s+v*d[i],0)/l)):0,g=Math.hypot(...e.map((v,i)=>v-u*d[i]))
    if(g>worst){worst=g;at=k}
  }
  return worst<=far?[a,b]:[...thin(line.slice(0,at+1),far).slice(0,-1),...thin(line.slice(at),far)]
}
// The walls and roofs of the houses, by the seed each house has of its own. quads: its walls, {a, b: [x, z], low, high, u: [at a, at b], strip,
// storeys: [at the foot, at the top] of the strip, which is one storey high, c: [colour at the foot, at the top], room}; faces: all else, {p, c, strip, size}.
const BALCONY=19,TRIM=new Set([7,14,15]) // roof edges, tiles, copper: the narrow ones are under a pixel wide where this level stands
function walls(o,houses){
  const {uv,color,room,variety,position}=o.geometry.attributes,{index}=o.geometry,old=o.material.map?.image?.height!==WALLS.length*128
  const paint=i=>[color.getX(i),color.getY(i),color.getZ(i)],all=[...triangles(o)]
  for(let q=0;q<all.length;q++){
    const k=all[q],key=(old?'o':'')+variety.getX(k[0]);let h=houses.get(key)
    if(!h)houses.set(key,h={old,quads:[],faces:[],low:Infinity,high:-Infinity,x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity})
    const p=k.map(i=>cornersOf(o,i)),strip=Math.min(WALLS.length-1,Math.floor((1-(uv.getY(k[0])+uv.getY(k[1])+uv.getY(k[2]))/3)*WALLS.length))
    for(const [x,y,z] of p){h.low=Math.min(h.low,y);h.high=Math.max(h.high,y);h.x0=Math.min(h.x0,x);h.x1=Math.max(h.x1,x);h.z0=Math.min(h.z0,z);h.z1=Math.max(h.z1,z)}
    // facade-walls.js wall(): foot a, foot b, top a, top b.
    const n=k[0],next=all[q+1],upright=k[1]===n+2&&k[2]===n+1&&next?.[0]===n+1&&next[1]===n+2&&next[2]===n+3&&position.getX(n)===position.getX(n+2)&&position.getZ(n)===position.getZ(n+2)
    if(upright){
      q++
      const [a,c,b]=p,storey=i=>{const v=(1-uv.getY(i))*WALLS.length-strip;return Math.round(Math.max(0,Math.min(1,(.98-v)/.96))*50)/50}
      if(Math.hypot(b[0]-a[0],b[2]-a[2])*(c[1]-a[1])>=(TRIM.has(strip)?4:strip===BALCONY?2.4:1.5))
        h.quads.push({a:[a[0],a[2]],b:[b[0],b[2]],low:a[1],high:c[1],u:[uv.getX(n),uv.getX(n+1)],strip,storeys:[storey(n),storey(n+2)],c:[paint(n),paint(n+2)],room:Math.round(room.getX(n))})
      continue
    }
    const size=area(...p)
    if(size<2||strip===BALCONY)continue
    h.faces.push({p,c:paint(n).map((v,i)=>v*WALLS[strip][i]),strip,size})
  }
  // The old town's own houses are drawn from oldtown-far.bin.
  for(const [key,h] of houses)if(h.old||inOldTown((h.x0+h.x1)/2,(h.z0+h.z1)/2))houses.delete(key);else h.quads=stacked(h.quads)
}
const like=(a,b,most=.02)=>a.every((v,i)=>Math.abs(v-b[i])<=most)
// Storeys that stand on one another and are painted alike as one wall.
export function stacked(quads){
  const by=new Map(),out=[]
  for(const q of [...quads].sort((a,b)=>a.low-b.low)){
    const key=[...q.a,...q.b].map(v=>Math.round(v*20)).join(),list=by.get(key)||by.set(key,[]).get(key)
    const under=list.find(w=>w.strip===q.strip&&Math.abs(w.high-q.low)<.06&&like(w.u,q.u)&&like(w.c[1],q.c[0])&&like(w.c[0],w.c[1])&&like(q.c[0],q.c[1])&&!q.storeys[0]&&q.storeys[1]===1&&!w.storeys[0]&&w.storeys[1]%1===0&&q.room===(w.room&&1+(w.room-1+w.storeys[1])%STOREYS)&&w.storeys[1]<60)
    if(under){under.high=q.high;under.storeys[1]++}else{const w={...q,storeys:[...q.storeys]};list.push(w);out.push(w)}
  }
  return out
}
// What else stands on the tile and is large: a landmark, a canopy, a bridge. Its big triangles in their own colour.
function thing(o,m,things){
  const {color}=o.geometry.attributes,own=m.color?[m.color.r,m.color.g,m.color.b]:[1,1,1],faces=[]
  let x=0,z=0,low=Infinity,high=-Infinity
  for(const k of triangles(o)){
    const p=k.map(i=>cornersOf(o,i)),size=area(...p)
    if(size<SMALL)continue
    const c=[0,1,2].map(q=>own[q]*(color?(color.getComponent(k[0],q)+color.getComponent(k[1],q)+color.getComponent(k[2],q))/3:m.map?.55:1))
    faces.push({p,c,size});for(const v of p){low=Math.min(low,v[1]);high=Math.max(high,v[1])}
  }
  for(const f of faces){x+=(f.p[0][0]+f.p[1][0]+f.p[2][0])/3/faces.length;z+=(f.p[0][2]+f.p[1][2]+f.p[2][2])/3/faces.length}
  if(faces.length)things.push({name:o.name,faces,x,z,low,high})
}
// Its trees: {x, y, z, high, wide, c, ever}: each once, though it may be in two meshes (near and far).
const EVER=/pine|spruce|fir|juniper|thuja|yew|larch/i
function wood(o,trees,seen,t){
  const {position,color,treeCrown}=o.geometry.attributes,e=o.instanceMatrix.array,w=o.matrixWorld.elements
  let top=0,wide=0,r=0,g=0,b=0,n=0
  for(let i=0;i<position.count;i++){top=Math.max(top,position.getY(i));if(treeCrown.getX(i)>.5){wide=Math.max(wide,Math.hypot(position.getX(i),position.getZ(i)));r+=color.getX(i);g+=color.getY(i);b+=color.getZ(i);n++}}
  if(!n||top*Math.hypot(e[4],e[5],e[6])<2.5)return
  for(let k=0;k<o.count;k++){
    const q=k*16,x=e[q+12]+w[12],y=e[q+13]+w[13],z=e[q+14]+w[14],key=Math.round(x*4)+','+Math.round(z*4)
    if(seen.has(key)||Math.abs(x-t.x)>HALF||Math.abs(z-t.z)>HALF)continue
    seen.add(key)
    const i=o.instanceColor?.array,own=i?[i[k*3],i[k*3+1],i[k*3+2]]:[1,1,1]
    trees.push({x,y,z,high:top*Math.hypot(e[q+4],e[q+5],e[q+6]),wide:wide*Math.hypot(e[q],e[q+1],e[q+2]),c:[r/n*own[0],g/n*own[1],b/n*own[2]],ever:EVER.test(o.name)})
  }
}

const light=v=>Math.round(255*Math.max(0,Math.min(1,v)))
const snorm=(v,most)=>Math.max(-Math.floor(most),Math.min(Math.floor(most),Math.round(v*most)))
// The numbers of the square a, b of a level (middle-rules.js encode), or null without a tile. tiles: 'i,j' => reduce().
export function square(level,a,b,tiles){
  const {tiles:n,texels}=LEVELS[level],own=[]
  for(let q=0;q<n;q++)for(let p=0;p<n;p++){const t=tiles.get((a*n+p)+','+(b*n+q));if(t)own.push([t,p,q])}
  if(!own.length)return null
  const x=(a*n+(n-1)/2)*TILE,z=(b*n+(n-1)/2)*TILE,y=own.reduce((s,[t])=>s+t.heights[144],0)/own.length
  const step=STEPS[level],round=v=>snorm(v/REACH,32767/step)*step,at=p=>[round(p[0]-x),round(p[1]-y),round(p[2]-z)]
  const s={x,z,y,size:texels*n,picture:picture(own,n,texels),ground:ground(own,n,level,x,z,y,at),houses:standing(own,level,x,z,y,at),trees:planted(own,level,at)}
  s.low=Infinity;s.high=-Infinity
  for(const {position:p} of [s.ground,s.houses])for(let k=1;k<p.length;k+=4){s.low=Math.min(s.low,p[k]);s.high=Math.max(s.high,p[k])}
  const {tree}=s.trees;for(let k=0;k<tree.length;k+=4)s.high=Math.max(s.high,tree[k+1]+tree[k+3])
  s.low*=REACH/32767;s.high*=REACH/32767
  return s
}
// The ground's picture: the means of the fine one, colours as light and then as sRGB.
function picture(own,n,texels){
  const size=texels*n,out=new Uint8Array(size*size*4),many=FINE/texels
  for(const [t,p,q] of own)for(let j=0;j<texels;j++)for(let i=0;i<texels;i++){
    const s=[0,0,0,0];let c=0,water=0
    for(let v=Math.floor(j*many);v<Math.floor((j+1)*many);v++)for(let u=Math.floor(i*many);u<Math.floor((i+1)*many);u++){const o=v*FINE+u;for(let k=0;k<3;k++)s[k]+=t.rgb[o*3+k];s[3]+=t.lies[o];water+=t.lies[o]===LIES.water;c++}
    const o=((q*texels+j)*size+p*texels+i)*4
    // In steps of 6: the eye sees none of it, and the file is a third smaller.
    for(let k=0;k<3;k++)out[o+k]=Math.min(255,Math.round(srgb(s[k]/c)/6)*6)
    out[o+3]=water>c/2?0:Math.max(24,Math.round(s[3]/c)&~7)
  }
  return out
}
// Where a corner stands, in steps so many times larger than the numbers': 6 cm, 12 at level 1. A pixel there is half a metre, and the file a fifth smaller.
const STEPS=[3,6]
function lists(){return {position:[],normal:[],tint:[],index:[]}}
function ground(own,n,level,x,z,y,at){
  const l=lists(),cells=GRID[level],step=CELLS/cells,line=n*cells+1,h=new Float32Array(line*line).fill(NaN)
  for(const [t,p,q] of own)for(let j=0;j<=cells;j++)for(let i=0;i<=cells;i++)h[(q*cells+j)*line+p*cells+i]=t.heights[j*step*(CELLS+1)+i*step]
  const size=TILE/cells,X=i=>x-n*HALF+i*size,Z=j=>z-n*HALF+j*size,get=(i,j,or)=>{const v=h[Math.max(0,Math.min(line-1,j))*line+Math.max(0,Math.min(line-1,i))];return Number.isNaN(v)?or:v}
  const put=(p,m,c,road)=>{l.position.push(...at(p),0);l.normal.push(...m.map(v=>snorm(v,127)),0);l.tint.push(...c.map(light),road?0:255);return l.position.length/4-1}
  const of=new Int32Array(line*line).fill(-1),white=[1,1,1]
  for(let j=0;j<line;j++)for(let i=0;i<line;i++){
    const v=h[j*line+i];if(Number.isNaN(v))continue
    const m=[get(i-1,j,v)-get(i+1,j,v),2*size,get(i,j-1,v)-get(i,j+1,v)],k=Math.hypot(...m)
    of[j*line+i]=put([X(i),v,Z(j)],m.map(q=>q/k),white,0)
  }
  const whole=own.length===n*n // then its index is the pattern of middle-rules.js gridIndex
  const quad=(a,b,c,d)=>{if(!whole&&Math.min(a,b,c,d)>=0)l.index.push(a,c,b,b,c,d)}
  // The same diagonal as the full tile's plane has.
  for(let j=1;j<line;j++)for(let i=1;i<line;i++)quad(of[(j-1)*line+i-1],of[(j-1)*line+i],of[j*line+i-1],of[j*line+i])
  // A hem hangs from its edge, so that no sky shows between two squares of other levels.
  const hem=(i,j,p,q)=>{const a=of[j*line+i],b=of[q*line+p];if(a<0||b<0)return;const [c,d]=[[i,j],[p,q]].map(([u,v])=>put([X(u),h[v*line+u]-6,Z(v)],[0,1,0],white,0));if(!whole)l.index.push(a,b,c,c,b,d)}
  for(let k=1;k<line;k++){hem(k,0,k-1,0);hem(k-1,line-1,k,line-1);hem(0,k-1,0,k);hem(line-1,k,line-1,k-1)}
  for(const [t] of own)for(const r of t.roads){
    if(level&&r.half<3.2)continue
    const {line:q}=r,up=.12
    let was=null
    for(let k=0;k<q.length;k++){
      const a=q[Math.max(0,k-1)],b=q[Math.min(q.length-1,k+1)],len=Math.hypot(b[0]-a[0],b[2]-a[2])||1,nx=-(b[2]-a[2])/len*r.half,nz=(b[0]-a[0])/len*r.half
      const now=[1,-1].map(s=>put([q[k][0]+nx*s,q[k][1]+up,q[k][2]+nz*s],[0,1,0],r.colour,1))
      if(was)l.index.push(was[0],now[0],was[1],was[1],now[0],now[1])
      was=now
    }
  }
  return {...typed(l),pattern:+whole}
}
const typed=l=>({position:Int16Array.from(l.position),normal:Int8Array.from(l.normal),tint:Uint8Array.from(l.tint),index:l.position.length/4>65535?Uint32Array.from(l.index):Uint16Array.from(l.index)})
function standing(own,level,x,z,y,at){
  const l={...lists(),wall:[],house:[]}
  // Along a wall: the 128th of a turn (a point of its picture), at level 1 a quarter of a metre.
  const fine=level?4:128,near=v=>snorm(Math.round(v*fine)/fine/TURNS,32767)
  const put=(p,kind,c,room,u,v,mid)=>{l.position.push(...at(p),0);l.tint.push(...c.map(light),255);l.wall.push(near(u),near(v),snorm(room/ROOMS,32767),snorm(kind/KINDS,32767));l.house.push(...mid,0);return l.position.length/4-1}
  // Kept 6 m inside its own tile, whose house it is: a step of these numbers is 5 m.
  const keep=(v,t)=>Math.max(t-HALF+6,Math.min(t+HALF-6,v)),seat=(h,t)=>[snorm((keep(h.x,t.x)-x)/REACH,127),snorm((h.low-y)/REACH,127),snorm((keep(h.z,t.z)-z)/REACH,127)]
  const list=own.flatMap(([t])=>t.houses.filter(h=>!level||(h.x1-h.x0)*(h.z1-h.z0)>=70||h.high-h.low>=6).map(h=>({h,mid:seat({x:(h.x0+h.x1)/2,z:(h.z0+h.z1)/2,low:h.low},t)})))
  // All walls first: their index is a pattern (middle-rules.js indexes).
  for(const {h,mid} of list)for(const q of level?plainWalls(h.quads):h.quads){
    const [ax,az]=q.a,[bx,bz]=q.b,turn=Math.floor(Math.min(...q.u)),kind=level?PLAIN:q.strip
    put([ax,q.low,az],kind,q.c[0],q.room,q.u[0]-turn,q.storeys[0],mid)
    put([bx,q.low,bz],kind,q.c[0],q.room,q.u[1]-turn,q.storeys[0],mid);put([ax,q.high,az],kind,q.c[1],q.room,q.u[0]-turn,q.storeys[1],mid);put([bx,q.high,bz],kind,q.c[1],q.room,q.u[1]-turn,q.storeys[1],mid)
  }
  const walls=l.position.length/16
  // A flat face: corners that are the same are one.
  const faces=(list,mid,least)=>{
    const known=new Map()
    for(const f of list){
      if(f.size<least)continue
      const paint=f.c.map(v=>Math.round(v*50)).join()
      l.index.push(...f.p.map(p=>{const key=[...p.map(v=>Math.round(v*20)),paint].join();if(!known.has(key))known.set(key,put(p,FLAT,f.c,0,0,0,mid));return known.get(key)}))
    }
  }
  for(const {h,mid} of list)faces(h.faces,mid,level?8:2)
  for(const [t] of own)for(const o of t.things)faces(o.faces,seat(o,t),level?20:SMALL)
  return {...typed(l),wall:Int16Array.from(l.wall),house:Int8Array.from(l.house),pattern:walls}
}
// Level 1: each wall once from its foot to its top, in the mean colour of its storeys.
export function plainWalls(quads){
  const up=new Map()
  for(const q of quads){
    const size=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1])*(q.high-q.low)
    if(q.strip===BALCONY)continue
    const key=[...q.a,...q.b].map(v=>Math.round(v*4)).join(),w=up.get(key)||up.set(key,{a:q.a,b:q.b,low:Infinity,high:-Infinity,c:[0,0,0],size:0,room:0}).get(key)
    w.low=Math.min(w.low,q.low);w.high=Math.max(w.high,q.high);w.size+=size;w.room||=q.room
    for(let i=0;i<3;i++)w.c[i]+=(q.c[0][i]+q.c[1][i])/2*WALLS[q.strip][i]*size
  }
  return [...up.values()].filter(w=>w.size>=12).map(w=>{const c=w.c.map(v=>v/w.size);return {a:w.a,b:w.b,low:w.low,high:w.high,c:[c,c],room:w.room,u:[0,Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])],storeys:[0,Math.min(TURNS,w.high-w.low)]}})
}
function planted(own,level,at){
  const tree=[],crown=[]
  for(const [t] of own)t.trees.forEach((q,k)=>{
    // Far off every third one stands for three, half as wide again.
    if(level&&k%3)return
    const wide=q.wide*(level?1.5:1)
    tree.push(...at([q.x,q.y,q.z]),snorm(q.high/REACH,32767));crown.push(...q.c.map(light),Math.min(127,Math.round(wide*255/2/WIDE))+(q.ever?128:0))
  })
  return {tree:Int16Array.from(tree),crown:Uint8Array.from(crown)}
}
