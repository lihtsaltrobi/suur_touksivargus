// B2276: Kuressaare castle as pure numbers: four wings round a small yard, and the one way in, a vaulted passage through the north-east
// wing beside the thick tower. The outline, the yard, the towers and the ways in are the building model's (Land Board) and OpenStreetMap's (its
// footpath goes through the gate into the yard); what it looks like is from photographs on Wikimedia Commons: the gate and the towers
// ("Kuressaare castle - panoramio (1)", "(3)"), the passage ("Kuressaare castle - panoramio"), the yard with its bowl and the three
// traceried windows ("(6)"), the wall walk ("(7)"). castle-art.js draws from the same numbers, so that walls and drawing cannot part.
// Local metres: u along the front (to the right seen from the yard looking out to the south), v to the south-west; (0,0) the middle.
import {solid} from './shapes.js'
import {post,slab} from './props-rules.js'

export const castle={id:'linnus',name:'Kuressaare linnus',x:-130958.18,z:131941.68,a:-.579,l:43.4,d:41.6,h:16.5,ridge:20.1,
  yard:{u0:-5.9,u1:4.9,v0:-4.6,v1:6.2},
  gate:{u0:-5.4,u1:-2.2,spring:2.35,top:3.95},
  towers:[{id:'sturvolt',u:-14.3,v:-14.05,w:14.8,d:13.5,h:27,spire:9.2},{id:'hermann',u:17.85,v:-17.1,w:7.7,d:7.4,h:27.5,spire:8.7}]}
const C=castle,c=Math.cos(C.a),s=Math.sin(C.a)
export const inCastle=(u,v)=>({x:C.x+u*c+v*s,z:C.z-u*s+v*c})
export const toCastle=(x,z)=>{const e=x-C.x,f=z-C.z;return [e*c-f*s,e*s+f*c]}
export const gateU=(C.gate.u0+C.gate.u1)/2
const L=C.l/2,D=C.d/2,Y=C.yard,G=C.gate
// The wings in pieces that do not overlap, [u0,u1,v0,v1]; over the passage lies the lid.
export const wings=[[-L,Y.u0,-D,D],[Y.u1,L,-D,D],[Y.u0,Y.u1,Y.v1,D],[Y.u0,G.u0,-D,Y.v0],[G.u1,Y.u1,-D,Y.v0]]
export const lid=[G.u0,G.u1,-D,Y.v0]
export const passage=(u,v,r=0)=>u>G.u0+r&&u<G.u1-r&&v>-D-.1&&v<Y.v0+.1
export const inYard=(u,v,r=0)=>u>Y.u0+r&&u<Y.u1-r&&v>Y.v0+r&&v<Y.v1-r
// What stands in the yard and before the gate: the stone bowl with flowers, two benches, three old cannons by the wall.
export const bowl={u:-.4,v:1.4,r:.62,h:1.15},benches=[{u:-5.45,v:3.6,a:Math.PI/2},{u:1.6,v:5.75,a:0}],cannons=[.8,3.9,7].map(u=>({u,v:-D-1.35})),benchSize=[1.7,.5]
export const leaves=[[G.u0+.08,-D+1.5],[G.u1-.08,-D+1.5]] // the two halves of the gate, folded back along the passage
// The museum's door (places.js), which the register has in the middle of the walls: in the yard's wall across from the three great windows.
export const museum=(()=>{const q=inCastle(Y.u1-1.1,1),[x0,z0]=[q.x,q.z],f=inCastle(Y.u1-2.1,1);return {x:x0,z:z0,a:Math.atan2(f.x-x0,f.z-z0)}})()
export const serves=place=>/linnus/i.test(place.name||'')&&Math.hypot(place.x-C.x,place.z-C.z)<40
// up(u, v): the ground there in the world; base: where the walls stand. Everything one meets: {solids, lids, props}.
export function bodies(ground,base){
  const at=(u,v)=>inCastle(u,v),box=([u0,u1,v0,v1],top)=>{const q=at((u0+u1)/2,(v0+v1)/2);return Object.assign(solid(q.x,q.z,u1-u0,v1-v0,top,C.a),{free:true})}
  const solids=wings.map(q=>box(q,base+C.ridge-1.6))
  for(const t of C.towers)solids.push(box([t.u-t.w/2,t.u+t.w/2,t.v-t.d/2,t.v+t.d/2],base+t.h))
  // Over the passage: what hangs there begins where the vault is, seen from the highest ground under it.
  const [u0,u1,v0,v1]=lid,line=[[u0,v0],[u1,v0],[u1,v1],[u0,v1],[u0,v0]].map(([u,v])=>{const q=at(u,v);return [q.x,q.z]}),X=line.map(q=>q[0]),Z=line.map(q=>q[1])
  const over={line,h:base+C.ridge-1.6,base:floorOf(ground)+G.top-.3,minX:Math.min(...X),maxX:Math.max(...X),minZ:Math.min(...Z),maxZ:Math.max(...Z),free:true}
  const g=(u,v)=>{const q=at(u,v);return [q,ground(q.x,q.z)]},props=[]
  {const [q,y]=g(bowl.u,bowl.v);props.push(post(q.x,q.z,bowl.r,y+bowl.h))}
  for(const b of benches){const [q,y]=g(b.u,b.v);props.push(slab(q.x,q.z,...benchSize,y+.85,C.a+b.a))}
  for(const b of cannons){const [q,y]=g(b.u,b.v);props.push(slab(q.x,q.z,1,2,y+.95,C.a))}
  return {solids,lids:[over],props}
}
// The highest ground along the passage: its vault stands on it.
export function floorOf(ground){let y=-Infinity;for(let k=0;k<=8;k++){const q=inCastle(gateU,-D+(Y.v0+D)*k/8);y=Math.max(y,ground(q.x,q.z))}return y}
