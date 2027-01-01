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

export const CELL=1.5,far=[34,30,22,14],MOST=420,WOOD=15
const leaf=(s,x,y,z,a,l,w,up,c,k=1)=>{const u=Math.cos(a),v=Math.sin(a);s.tri([x-v*w,y,z+u*w],[x+v*w,y,z-u*w],[x+u*l,y+up,z+v*l],c,k);s.tri([x+v*w,y,z-u*w],[x-v*w,y,z+u*w],[x+u*l,y+up,z+v*l],c,k*.8)}
const dome=(s,R,h,c,c2,n=7)=>{const r=s.r,A=Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,q=R*(.8+.4*r());return [Math.cos(a)*q,-.06,Math.sin(a)*q]}),B=A.map(([x,,z])=>[x*.62,h*(.75+.3*r()),z*.62]);for(let i=0;i<n;i++){const j=(i+1)%n;s.quad(A[j],A[i],B[i],B[j],i%3?c:c2,.8+.3*r());s.tri(B[j],B[i],[0,h*1.08,0],i%2?c:c2,.95+.2*r())}}
const bush=(s,n,R,h,c,k=1)=>{for(let i=0;i<n;i++){const a=i*2.4,d=R*Math.sqrt((i+.3)/n),x=Math.cos(a)*d,z=Math.sin(a)*d,y=h*(.55+.5*s.r())*(1-.35*d/R);for(let j=0;j<3;j++)leaf(s,x,y*.35,z,a+j*2.1+s.r(),.13+.05*s.r(),.055,y*.65,Array.isArray(c)?c[(i+j)%c.length]:c,k*(.8+.4*s.r()))}}
const dots=(s,n,R,y,c,d=.035)=>{for(let i=0;i<n;i++){const a=i*2.4+1,q=R*Math.sqrt((i+.5)/n);s.box(c,Math.cos(a)*q,y*(.8+.4*s.r()),Math.sin(a)*q,d,d,d,a)}}
// What each looks like by the season; null: under the snow.
const shapes={
  matas:(s,t)=>dome(s,.55,.3,t==='winter'?K.colours.snow:t==='autumn'?0x8c4a34:0x8a7a3c,t==='winter'?0xe3e9ee:0x6d7a38),
  kanarbik:(s,t)=>bush(s,11,.42,t==='winter'?.2:.34,t==='winter'?[0x6d5a4a,0x7c6a5a]:t==='summer'||t==='autumn'?[0x9a5f8e,0x54663a,0x87507c]:[0x5d6a3c,0x6b5a40]),
  villpea:(s,t)=>{if(t==='winter')return;for(let i=0;i<9;i++){const a=i*2.4,d=.3*Math.sqrt(i/9),x=Math.cos(a)*d,z=Math.sin(a)*d,h=.3+.16*s.r();leaf(s,x,0,z,a,.1,.014,h,0x7c8a4a);if(t!=='autumn'&&i%3!==2){s.box(0xf4f2ea,x*1.3+.03,h+.03,z*1.3,.055,.07,.055,a,.2)}}},
  sookail:(s,t)=>{bush(s,9,.34,.46,t==='winter'?[0x4b5334,0x6a4f38]:[0x3f5a34,0x4d6a3a,0x7a5636]);if(t==='spring'||t==='summer')dots(s,6,.26,.47,0xf1efe4,.07)},
  johvikas:(s,t)=>{if(t==='winter')return;dome(s,.42,.1,0x7f8d42,0x9a5a3c,6);dots(s,t==='autumn'?13:6,.34,.11,t==='spring'?0xe2a3b4:0xb3202c,.036)},
  huulhein:(s,t)=>{if(t==='winter'||t==='autumn')return;dome(s,.26,.05,0xa9a24e,0x8f9a44,6);for(let i=0;i<4;i++){const a=i*1.6,x=Math.cos(a)*.13,z=Math.sin(a)*.13;for(let j=0;j<5;j++)leaf(s,x,.055,z,j*1.257+i,.07,.016,.03,j%2?0xc43a2c:0xd9683a);s.box(0xe9e2d4,x,.2,z,.014,.28,.014)}},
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
export const shown=(d,most)=>d<most*.35?1:Math.max(0,1-(d-most*.35)/(most*.65))**1.5

const meshes=new Map(),cells=new Map();let season='',at=null,job=null,drawn=0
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
  const r=Math.ceil(most/CELL),I=Math.floor(x/CELL),J=Math.floor(z/CELL),lists=new Map()
  for(let j=J-r;j<=J+r;j++){
    for(let i=I-r;i<=I+r;i++){
      const d=Math.hypot((i+.5)*CELL-x,(j+.5)*CELL-z);if(d>most)continue
      const key=i*4194304+j;let c=cells.get(key);if(c===undefined){c=cellAt(i,j);if(c!==undefined)cells.set(key,c)}
      if(!c)continue
      const part=shown(d,most);if(c.lot>=part)continue
      let l=lists.get(c.kind);if(!l)lists.set(c.kind,l=[]);if(l.length<MOST)l.push(c,Math.min(1,(part-c.lot)*6+.25))
    }
    if((j-J+r)%3===2)yield
  }
  drawn=0
  for(const [kind,l] of lists){
    const m=meshOf(kind);if(!m)continue
    let n=0;for(let i=0;i<l.length&&n<MOST;i+=2){const c=l[i],k=c.k*l[i+1];m.setMatrixAt(n++,m4.compose(v.set(c.x,c.y,c.z),q4.setFromAxisAngle(up,c.a),size.set(k,k,k)))}
    m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(n)drawn++
  }
  for(const [kind,m] of meshes)if(m&&!lists.has(kind)){m.count=0;m.visible=false}
  if(cells.size>9000)cells.clear()
}
const bare=()=>{for(const m of meshes.values())if(m)m.visible=false;at=job=null;drawn=0}
onFrame(493.84,()=>{
  const t=!w.game&&p.room==='city'&&town.current?.(p.x,p.z)
  if(!t?.hikes){if(at||job)bare();return seldom}
  if(season!==now.season){clear();season=now.season}
  if(job){if(job.next().done)job=null;return}
  const most=far[Math.min(3,G.quality||0)]
  // Flying or driving past, nobody sees a cranberry.
  if(p.y>t.height(p.x,p.z)+25){if(at)bare();return seldom}
  // Cells whose tile was not built yet are asked for again after a while.
  if(at&&at.most===most&&Math.hypot(at.x-p.x,at.z-p.z)<4&&(at.again===0||G.elapsed<at.again))return
  at={x:p.x,z:p.z,most,again:at?.built===town.changes?0:G.elapsed+1.5,built:town.changes};job=gather(p.x,p.z,most)
})
testApi({hikePlants:{get shown(){return Object.fromEntries([...meshes].filter(([,m])=>m?.visible).map(([k,m])=>[k,m.count]))},get draws(){return drawn},get triangles(){return Object.fromEntries([...meshes].filter(([,m])=>m).map(([k,m])=>[k,m.geometry.attributes.position.count/3]))}}})
