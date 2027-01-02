// B2276: Kuressaare's market (island-market-rules.js): the stalls stand in the tile's one mesh, the sellers are there by day while one is
// near, the wares and the buying are the kiosks' (shops.js).
import {board} from './boards.js'
import {group,box,sign,lit} from './art.js'
import {floors} from './clearings.js'
import {late} from './build-steps.js'
import {solid} from './shapes.js'
import {post,slab} from './props-rules.js'
import {now} from './season.js'
import {LAMP} from './lit-rules.js'
import {meshOf} from './vabaohu-art.js'
import {mapMarks} from './hud.js'
import {isDown} from './folk.js'
import {cityMinutes} from './clock.js'
import {shopOf} from './shop-rules.js'
import {kiosk} from './shops.js'
import {looks,person,drop,live} from './vargamae-people.js'
import './vabaohu-people.js' // its country clothes
import * as F from './old-farm-kit.js'
import * as M from './island-market-rules.js'
import {G,w,p,net,onFrame,onPrompt,testApi,distance,seldom,down} from './game.js'

for(const q of M.stalls)looks['saare'+q.id]={...looks[q.look],name:q.who}
mapMarks.push({x:M.square.x,z:M.square.z,color:0xa5352f,icon:'🧺',label:'Kuressaare turg'})
const wood=0x9a7b55,dark=0x6b5138
// One stall in its own frame: x along the table, z towards who buys.
function stall(s,q,snow){
  const [W,D]=M.size.table,h=M.size.high,[a,b]=q.colours,top=(z)=>2.62-(z+1.25)*.19
  s.box(wood,0,h-.03,0,W,.06,D);s.box(b,0,h/2-.02,D/2-.01,W-.06,h-.1,.03);for(let i=0;i<4;i++)s.box(a,-W/2+.36+i*(W-.7)/3,h/2-.02,D/2+.01,.2,h-.1,.02)
  for(const x of [-W/2+.05,W/2-.05])s.box(dark,x,h/2-.03,-D/2+.06,.07,h-.06,.07)
  for(const x of [-1.42,1.42])for(const z of [-1.2,.62])s.pole(0xd8d4c8,[x,-.3,z],[x,top(z)-.03,z],.035,6)
  // The awning in stripes, its underside and the scallops before it.
  const n=9,w=3.1/n;for(let i=0;i<n;i++){const x=-1.55+i*w,x2=x+w,c=snow?0xf1f4f7:i%2?b:a,k=i%2?b:a
    s.quad([x,top(1),1],[x2,top(1),1],[x2,top(-1.35),-1.35],[x,top(-1.35),-1.35],c);s.quad([x2,top(1)-.02,1],[x,top(1)-.02,1],[x,top(-1.35)-.02,-1.35],[x2,top(-1.35)-.02,-1.35],k,.72)
    s.quad([x,top(1)-.2,1.01],[x2,top(1)-.2,1.01],[x2,top(1),1.01],[x,top(1),1.01],k);s.tri([x,top(1)-.2,1.01],[x+w/2,top(1)-.3,1.01],[x2,top(1)-.2,1.01],k)
    s.quad([x2,top(1)-.2,1],[x,top(1)-.2,1],[x,top(1),1],[x2,top(1),1],k,.7)}
  // What stands round the table: crates and a barrel, by what is sold.
  const crate=(x,z,tone,many)=>{s.box(wood,x,.16,z,.62,.32,.42);for(let i=0;i<many;i++)s.lathe(tone[i%tone.length],x-.2+(i%3)*.2,z-.1+Math.floor(i/3)*.2,[[.3,.05],[.36,.1],[.43,.09],[.47,.02]],6)}
  const id=q.like||q.id // B2378
  if(id==='talu'){crate(1.85,.35,[0xc7a24e,0xb98d45],6);crate(1.85,-.25,[0xcf4b2f,0xe07b2e],6)}
  if(id==='paju'){crate(-1.85,.3,[0xe98a24,0xf0a02e],6);s.lathe(0x7a5a3a,barrel[0],barrel[1],[[0,.24],[.35,.31],[barrel[3],.24]],10)}
  if(id==='suits'){s.lathe(0x6a6d70,1.85,-.3,[[0,.3],[.9,.3],[1,.2],[1.05,.06]],10);s.pole(0x54575a,[1.85,1,-.3],[1.85,2.1,-.3],.06,6)}
  if(id==='mesi')for(let i=0;i<2;i++){s.box(i?0xe8dcae:0x8fb3c4,-1.85,.25+i*.34,-.1,.5,.32,.46);if(i)s.box(0x9ca0a4,-1.85,.8,-.1,.56,.05,.52)}
}
// Solid beside the table: [x, z, wide, deep, high] of the crates, and the juice stall's barrel on its other side.
const barrel=[1.8,0,.3,.7]
const beside={talu:[1.85,.05,.66,1.1,.5],paju:[-1.85,.3,.66,.46,.5],suits:[1.85,-.3,.62,.62,1.05],mesi:[-1.85,-.1,.56,.52,.85]}
// A stall in the tile's sheet: what is solid of it, no rain under it, its sign and lamps (key: the shop's id).
export function putUp(t,s,q,key,snow){
  const g=t.height(q.x,q.z)+.05,like=q.like||q.id;stall(s.frame(q.x,g,q.z,q.a),q,snow)
  const put=(x,z)=>({x:q.x+x*Math.cos(q.a)+z*Math.sin(q.a),z:q.z-x*Math.sin(q.a)+z*Math.cos(q.a)})
  t.props.push(slab(q.x,q.z,...M.size.table,g+M.size.high,q.a));for(const x of [-1.42,1.42])for(const z of [-1.2,.62]){const o=put(x,z);t.props.push(post(o.x,o.z,.05,g+2.2))}
  const [x,z,wide,deep,high]=beside[like],o=put(x,z);t.props.push(slab(o.x,o.z,wide,deep,g+high,q.a));if(like==='paju'){const b=put(barrel[0],barrel[1]);t.props.push(post(b.x,b.z,barrel[2],g+barrel[3]))}
  const r=put(0,-.15),lid=solid(r.x,r.z,3.1,2.4,g+2.3,q.a);(t.covers??=[]).push(lid) // no rain under it
  const f=group(t.g,q.x,g,q.z,q.a);sign(f,shopOf(key).name,0,1.98,1.05,2.3,.3,'#2f2a24','#f6ecd2')
  for(const e of [-.8,.8])lit(f,0xffe0a8,LAMP,e,2.08,.5,.1,.14,.1)
}
floors.push(function*(t){
  const S=M.square;if(Math.round(S.x/300)*300!==t.x||Math.round(S.z/300)*300!==t.z)return
  for(let v=S.v0;v<=S.v1;v+=4)for(const u of [-5,-1,3]){const q=M.at(u,v);t.keep.push([q.x,q.z,3])}
  const snow=now.season==='winter',s=new F.Sheet(),y=(u,v)=>{const q=M.at(u,v);return t.height(q.x,q.z)},base=y(0,0)
  // Slabs in two greys on the ground as it lies.
  s.frame(S.x,base,S.z,S.a);const nu=10,nv=26,U=i=>S.u0+(S.u1-S.u0)*i/nu,V=j=>S.v0+(S.v1-S.v0)*j/nv,h=(u,v)=>y(u,v)-base+.05
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=U(i),b=U(i+1),c=V(j),d=V(j+1);s.quad([a,h(a,d),d],[b,h(b,d),d],[b,h(b,c),c],[a,h(a,c),c],snow?0xe6eaee:0xb0aa9d,.9+.16*s.r())}
  if(late())yield
  for(const q of M.stalls){
    putUp(t,s,q,'saare'+q.id,snow)
    if(late())yield
  }
  // The gate to the street and a bench.
  const e=S.v1-.6,gu=[S.u0+.5,S.u1-.9];for(const u of gu){const q=M.at(u,e),g=t.height(q.x,q.z);s.frame(q.x,g,q.z,S.a);s.box(dark,0,1.75,0,.2,3.9,.2);s.box(0xb9b2a0,0,.15,0,.46,.5,.46);t.props.push(post(q.x,q.z,.22,g+3.6))}
  {const q=M.at((gu[0]+gu[1])/2,e),g=group(t.g,q.x,t.height(q.x,q.z),q.z,S.a),l=gu[1]-gu[0];box(g,dark,0,3.62,0,l+.3,.16,.16);board(g,'KURESSAARE TURG',0,3.18,0,4.4,.62,'#f3e7cf','#a5352f',{post:'',wood:dark})}
  {const q=M.at(2.9,-3),g=t.height(q.x,q.z);s.frame(q.x,g,q.z,S.a-Math.PI/2);for(const z of [-.16,0,.16])s.box(wood,0,.45,z,1.8,.05,.13);for(const x of [-.7,.7])s.box(0x3b3e42,x,.22,0,.07,.44,.42);t.props.push(slab(q.x,q.z,1.8,.5,g+.5,S.a-Math.PI/2))}
  yield
  yield* meshOf(s,t.g,'Kuressaare turg')
})
const here=new Map(),plan={see:null,pose:'hips',talk:false}
let check=0
const trading=()=>M.open(cityMinutes(net.now()))
onPrompt(165.2,()=>{
  if(w.game||p.ride||p.seat||p.carry||p.room!=='city'||!M.near(p.x,p.z,30))return false
  const q=M.nearest(p);if(!q||!trading()||isDown(here.get(q.id)?.g))return false
  return kiosk(shopOf('saare'+q.id))
})
onFrame(493.8,dt=>{
  if((check+=dt)>.5){check=0;const on=p.room==='city'&&trading(),d=distance(M.square)
    for(const q of M.stalls){const o=here.get(q.id);if(!o&&on&&d<90)here.set(q.id,person('saare'+q.id,q.seller,{lines:[q.line]}));else if(o&&(!on||d>130)){drop(o);here.delete(q.id)}}}
  if(!here.size)return seldom
  for(const [id,o] of here){if(isDown(o.g))continue;const d=distance(o.g.position);plan.see=d<9?p:null;plan.talk=d<3.5;plan.pose=id==='suits'?'fold':'hips';live(o,dt,plan)}
})
testApi({turg:{square:M.square,stalls:M.stalls,here,trading,down}})
