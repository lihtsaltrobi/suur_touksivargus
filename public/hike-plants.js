// B2321: what grows by a trail, low enough to look down on: tussocks, heather, cotton grass, marsh tea, cranberry and sundew in the bog; bilberry, cowberry,
// fern, sedge, moss and cones in the wood. Each kind is one shape of the kit and one instanced draw, of those round the player; which grow where
// and how many is the trail's own `plants` (hike-*.js). A plant stands at the same spot for everybody; the farther off, the fewer of them.
import {T,painted} from './art.js'
import {terrain} from './streets.js'
import {waterbed} from './sea.js'
import {waysBy} from './squares-rules.js'
import {nearer} from './shapes.js'
import {classAt,BOG,FOREST,SCRUB,WETLAND} from './landcover-rules.js'
import {now} from './season.js'
import {G,onFrame,testApi,p,w,town,outside,seldom} from './game.js'
import * as K from './old-farm-kit.js'
import {sheetMesh} from './vargamae-art.js'
import {onDeck} from './hike-ground.js'

export const CELL=1.35,far=[40,34,24,15],MOST=560,WOOD=15
const leaf=(s,x,y,z,a,l,w,up,c,k=1)=>{const u=Math.cos(a),v=Math.sin(a);s.tri([x-v*w,y,z+u*w],[x+v*w,y,z-u*w],[x+u*l,y+up,z+v*l],c,k);s.tri([x+v*w,y,z-u*w],[x-v*w,y,z+u*w],[x+u*l,y+up,z+v*l],c,k*.8)}
const dome=(s,R,h,c,c2,n=7)=>{const r=s.r,A=Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,q=R*(.8+.4*r());return [Math.cos(a)*q,-.06,Math.sin(a)*q]}),B=A.map(([x,,z])=>[x*.7,h*(.6+.2*r()),z*.7]);for(let i=0;i<n;i++){const j=(i+1)%n;s.quad(A[j],A[i],B[i],B[j],i%3?c:c2,.8+.3*r());s.tri(B[j],B[i],[0,h*1.08,0],i%2?c:c2,.95+.2*r())}}
const bush=(s,n,R,h,c,k=1,w=.055)=>{for(let i=0;i<n;i++){const a=i*2.4,d=R*Math.sqrt((i+.3)/n),x=Math.cos(a)*d,z=Math.sin(a)*d,y=h*(.55+.5*s.r())*(1-.35*d/R);for(let j=0;j<3;j++)leaf(s,x,y*.35,z,a+j*2.1+s.r(),.13+.05*s.r(),w,y*.65,Array.isArray(c)?c[(i+j)%c.length]:c,k*(.8+.4*s.r()))}}
const dots=(s,n,R,y,c,d=.035)=>{for(let i=0;i<n;i++){const a=i*2.4+1,q=R*Math.sqrt((i+.5)/n);s.box(c,Math.cos(a)*q,y*(.8+.4*s.r()),Math.sin(a)*q,d,d,d,a)}}
// A soft head of cotton or flowers, rounder below and blown out to one side: eight small faces, no two alike.
const tuft=(s,x,y,z,R,h,c,lean=.5)=>{const r=s.r,n=4,a=r()*6,A=Array.from({length:n},(_,i)=>{const b=a-i*2*Math.PI/n,q=R*(.7+.6*r());return [x+Math.cos(b)*q+lean*h*.3,y+h*(.3+.25*r()),z+Math.sin(b)*q]}),top=[x+lean*h,y+h*(.85+.3*r()),z+lean*h*.4],low=[x,y,z];for(let i=0;i<n;i++){const j=(i+1)%n;s.tri(A[i],A[j],top,c,.94+.12*r());s.tri(A[j],A[i],low,c,.8+.1*r())}}
// What each looks like by the season; null: under the snow.
const shapes={
  // A hummock: a low cushion in the ground's own tones, grown over with short sedge and sprigs so that its outline is never clean.
  matas:(s,t)=>{
    const w=t==='winter',f=t==='autumn',c=w?[K.colours.snow,0xe3e9ee]:f?[0x6f6842,0x7a6a42]:[0x6f7d43,0x626f3b]
    for(const [u,v,R,h] of [[0,0,.4,.14],[.3,.16,.26,.1],[-.2,.27,.24,.08]]){const r=s.r,A=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,q=R*(.8+.45*r());return [u+Math.cos(a)*q,-.05,v+Math.sin(a)*q]}),B=A.map(([x,,z])=>[u+(x-u)*.62,h*(.62+.25*r()),v+(z-v)*.62]);for(let i=0;i<8;i++){const j=(i+1)%8,k=.94+.12*r();s.quad(A[j],A[i],B[i],B[j],c[1],k*.94);s.tri(B[j],B[i],[u,h,v],c[0],k)}}
    const C=w?[0x8a7a52,0x6d5a4a]:f?[0xa08c52,0x86603f,0x7d7442]:[0x8a9a50,0x6f8442,0x9ca45e,0x7c6a4c];for(let i=0;i<(w?12:30);i++){const a=i*2.4,q=.5*Math.sqrt((i+.5)/30);leaf(s,Math.cos(a)*q,.1-.2*q,Math.sin(a)*q,a+s.r()-.5,.04+.07*s.r(),.016,.08+.1*s.r(),C[i%C.length],.85+.3*s.r())}
  },
  kanarbik:(s,t)=>bush(s,19,.5,t==='winter'?.15:.23,t==='winter'?[0x6d5a4a,0x7c6a5a]:t==='summer'||t==='autumn'?[0x8d6484,0x5a6a3e,0x7c5874,0x66703f]:[0x5d6a3c,0x6b5a40,0x66703f],1,.045),
  villpea:(s,t)=>{if(t==='winter')return;for(let i=0;i<9;i++){const a=i*2.4,d=.3*Math.sqrt(i/9),x=Math.cos(a)*d,z=Math.sin(a)*d,h=.26+.16*s.r();leaf(s,x,0,z,.4+.5*s.r(),.08,.011,h,0x7c8a4a);if(t!=='autumn'&&i%3!==2)tuft(s,x+.08,h-.02,z+.03,.017+.008*s.r(),.05,0xefede2,.5)}},
  sookail:(s,t)=>{bush(s,9,.34,.46,t==='winter'?[0x4b5334,0x6a4f38]:[0x3f5a34,0x4d6a3a,0x7a5636]);if(t==='spring'||t==='summer')for(let i=0;i<7;i++){const a=i*2.4+1,q=.26*Math.sqrt((i+.5)/7);tuft(s,Math.cos(a)*q,.4+.06*s.r(),Math.sin(a)*q,.03,.04,0xe9e7da,.1)}},
  johvikas:(s,t)=>{if(t==='winter')return;bush(s,16,.42,.1,t==='autumn'?[0x8a5a3c,0x7d7442]:[0x6f8442,0x8a7648,0x7c8949],1,.03);dots(s,t==='autumn'?13:7,.36,.07,t==='spring'?0xe2a3b4:0xa8262c,.024)},
  huulhein:(s,t)=>{if(t==='winter'||t==='autumn')return;for(let i=0;i<4;i++){const a=i*1.6,x=Math.cos(a)*.13,z=Math.sin(a)*.13;for(let j=0;j<5;j++)leaf(s,x,.055,z,j*1.257+i,.07,.016,.03,j%2?0xc43a2c:0xd9683a);leaf(s,x,.05,z,i,.03,.007,.2,0x9a7a52);tuft(s,x+.03,.24,z,.012,.03,0xe9e2d4,.2)}},
  mustikas:(s,t)=>{if(t==='winter')return bush(s,6,.4,.16,[0x5a6b3a,0x6b5a40]);bush(s,13,.5,.25,t==='autumn'?[0xa8432c,0x8a5a30,0x6e7a34]:[0x6f9a45,0x5f8a3e,0x7da84e]);if(t==='summer')dots(s,8,.4,.2,0x2f3a66,.04)},
  pohl:(s,t)=>{if(t==='winter')return;bush(s,11,.42,.15,[0x35592f,0x41683a]);dots(s,t==='spring'?0:7,.34,.15,0xc2282c,.04)},
  sonajalg:(s,t)=>{if(t==='winter')return;for(let i=0;i<7;i++){const a=i*.9,c=t==='autumn'?0xa8823c:i%2?0x5c8f40:0x6ea04a,u=Math.cos(a),v=Math.sin(a);leaf(s,u*.04,.05,v*.04,a,.34,.05,.4,c);leaf(s,u*.3,.38,v*.3,a,.36,.11,-.06,c,1.05)}},
  sammal:(s,t)=>dome(s,.5,.14,t==='winter'?K.colours.snow:0x6d8a3c,t==='winter'?0xe3e9ee:0x5b7a38,7),
  tarn:(s,t)=>{for(let i=0;i<11;i++){const a=i*2.4;leaf(s,Math.cos(a)*.08,0,Math.sin(a)*.08,a,.2+.12*s.r(),.018,.4+.2*s.r(),t==='summer'||t==='spring'?0x79964a:0xa89a5c)}},
  kabi:(s,t)=>{if(t==='winter')return;for(let i=0;i<6;i++){const a=i*2.4,d=.16+.09*i;s.lathe(i%2?0x7a5a3c:0x66492f,Math.cos(a)*d,Math.sin(a)*d,[[0,.012],[.02,.034],[.055,.012]],5)}}
}
export const kinds=Object.keys(shapes)
const hash=(a,b,k)=>{let h=Math.imul(a|0,0x27d4eb2d)^Math.imul(b|0,0x165667b1)^Math.imul(k,0x9e3779b1);h=Math.imul(h^h>>>15,0x85ebca6b);h^=h>>>13;return (h>>>0)/4294967296}
// The kind that grows in cell i,j by these weights, or null for one of the bare ones (about a quarter).
export function pick(mix,i,j){
  const list=Object.entries(mix||{}),all=list.reduce((s,[,n])=>s+n,0);if(!all)return null
  let r=hash(i,j,3)*all*1.3;for(const [k,n] of list)if((r-=n)<0)return k
  return null
}
// Of the cells at d metres, those with a lot under this are shown; 1 close by.
export const shown=(d,most)=>d<most*.4?1:Math.max(0,1-(d-most*.4)/(most*.6))**1.3

const meshes=new Map(),cells=new Map();let season='',at=null,job=null,drawn=0,missing=false
function meshOf(kind){
  if(meshes.has(kind))return meshes.get(kind)
  const s=new K.Sheet();s.frame(0,0,0,0);shapes[kind](s,now.season);let m=null
  if(s.at.length){
    const g=new T.Group(),one=sheetMesh(s,g),geo=one.geometry.translate(...one.position.toArray());g.remove(one)
    m=new T.InstancedMesh(geo,painted,MOST);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;m.name='Raja taimed: '+kind;outside.add(m)
  }
  meshes.set(kind,m);return m
}
function clear(){for(const m of meshes.values())if(m){m.removeFromParent();m.geometry.dispose();m.dispose()}meshes.clear();cells.clear();at=job=null}
// What grows in a cell, worked out once: {kind,x,y,z,a,k,lot} or 0; undefined while its ground is not there.
function cellAt(i,j){
  const x=(i+.15+.7*hash(i,j,1))*CELL,z=(j+.15+.7*hash(i,j,2))*CELL,t=town.current(x,z);if(!t?.built||!t.grid)return undefined
  const h=t.hikes;if(!h)return 0
  const cls=classAt(t.cover,t.x-150,t.z-150,x,z);let trail=null,mix=null
  if(cls===BOG){trail=h.trails.find(q=>q.bogs.length);mix=trail?.plants.bog}
  else if(cls===FOREST||cls===SCRUB||cls===WETLAND){let d=WOOD;for(const q of h.trails){const e=q.near(x,z).d;if(e<d){d=e;trail=q}}mix=trail?.plants.wood}
  const kind=mix&&pick(mix,i,j);if(!kind||!shapes[kind])return 0
  if(onDeck(t,x,z)||waterbed(t,x,z)||waysBy(t.ways||[],x,z).some(w=>nearer(w.line,x,z,w.width/2+.35)))return 0
  for(const b of h.trails)for(const q of b.boards)if(Math.abs(q.x-x)<1.1&&Math.abs(q.z-z)<1.1)return 0
  return {kind,x,y:terrain(t,x,z),z,a:hash(i,j,4)*6.28,k:.8+.5*hash(i,j,5),lot:hash(i,j,6)}
}
const m4=new T.Matrix4(),q4=new T.Quaternion(),up=new T.Vector3(0,1,0),v=new T.Vector3(),size=new T.Vector3()
// The rows of cells round x,z, a few in each frame; then all of it is written at once.
function* gather(x,z,most){
  missing=false
  const r=Math.ceil(most/CELL),I=Math.floor(x/CELL),J=Math.floor(z/CELL),lists=new Map()
  for(let j=J-r;j<=J+r;j++){
    for(let i=I-r;i<=I+r;i++){
      const d=Math.hypot((i+.5)*CELL-x,(j+.5)*CELL-z);if(d>most)continue
      const key=i*4194304+j;let c=cells.get(key);if(c===undefined){c=cellAt(i,j);if(c!==undefined)cells.set(key,c);else missing=true}
      if(!c)continue
      const part=shown(d,most);if(c.lot>=part)continue
      let l=lists.get(c.kind);if(!l)lists.set(c.kind,l=[]);if(l.length<MOST*2)l.push(c,Math.min(1,(part-c.lot)*6+.25))
    }
    if((j-J+r)%3===2)yield
  }
  drawn=0
  for(const [kind,l] of lists){
    const m=meshOf(kind);if(!m)continue
    let n=0;for(let i=0;i<l.length;i+=2){const c=l[i],k=c.k*l[i+1];m.setMatrixAt(n++,m4.compose(v.set(c.x,c.y,c.z),q4.setFromAxisAngle(up,c.a),size.set(k,k,k)))}
    m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(n)drawn++
  }
  for(const [kind,m] of meshes)if(m&&!lists.has(kind)){m.count=0;m.visible=false}
  if(cells.size>9000)cells.clear()
}
// A tile built anew can have another ground (the water's own heights come later): what stood on the old one hung in the air or sank. Asked only when
// some tile was built.
let changes=-1,stood=''
const moved=()=>{
  if(changes===town.changes)return false
  changes=town.changes;const now=[-45,45].flatMap(a=>[-45,45].map(b=>town.current(p.x+a,p.z+b)?.built||0)).join();if(now===stood)return false
  stood=now;return true
}
const bare=()=>{for(const m of meshes.values())if(m)m.visible=false;at=job=null;drawn=0}
onFrame(493.84,()=>{
  const t=!w.game&&p.room==='city'&&town.current?.(p.x,p.z)
  if(!t?.hikes){if(at||job)bare();return seldom}
  if(season!==now.season){clear();season=now.season}
  if(job){if(job.next().done)job=null;return}
  if(moved()){cells.clear();at=null}
  const most=far[Math.min(3,G.quality||0)]
  // Flying or driving past, nobody sees a cranberry.
  if(p.y>t.height(p.x,p.z)+25){if(at)bare();return seldom}
  if(at&&at.most===most&&Math.hypot(at.x-p.x,at.z-p.z)<4&&(!missing||--at.again>0))return
  // Cells whose tile was not built yet are asked for again twenty frames later.
  at={x:p.x,z:p.z,most,again:20};job=gather(p.x,p.z,most)
})
testApi({hikePlants:{get shown(){return Object.fromEntries([...meshes].filter(([,m])=>m?.visible).map(([k,m])=>[k,m.count]))},get draws(){return drawn},get triangles(){return Object.fromEntries([...meshes].filter(([,m])=>m).map(([k,m])=>[k,m.geometry.attributes.position.count/3]))}}})
