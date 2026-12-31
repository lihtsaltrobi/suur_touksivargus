// B2184: the poker table at home with its six chairs: one shape, and where everything on it lies. Metres, u along the table, v towards its front.
// Also the backs of the cards the figures hold.
import {T,painted} from '../art.js'
import {Mold,mix} from '../plugins/kasiino/mold.js'

const {sin,cos,PI}=Math,WOOD=0x6b3f24,DARK=0x3a2116,FELT=0x1d6a55,LINE=0xe9d9a6,PAD=0x7c2630,SEATCLOTH=0x9a3340
export const TOP=.765,HALF=[.86,.54],SIT=.47 // the cloth, half the table, the seat of a chair
const LIP=TOP+.022
// The chairs, round the table; a: which way it is from the table (0: towards +v), as a casino's seat has it.
export const chairs=[[-.42,.77],[-1.09,0],[-.42,-.77],[.42,-.77],[1.09,0],[.42,.77]].map(([u,v])=>({u,v,a:u<-1?-PI/2:u>1?PI/2:v>0?0:PI}))
// A place d metres in front of who sits on chair n, side to their right.
export function spot(n,d,side=0,out={u:0,v:0}){const q=chairs[n],s=sin(q.a),c=cos(q.a);out.u=q.u-s*d+c*side;out.v=q.v-c*d-s*side;return out}
const oval=(a,b,n=44)=>Array.from({length:n},(_,i)=>{const t=i/n*2*PI,x=cos(t),y=sin(t),k=1/(Math.abs(x)**3.4+Math.abs(y)**3.4)**(1/3.4);return [x*k*a,-y*k*b]})
let shape=null
function carve(){
  const m=new Mold(),[A,B]=HALF,rim=oval(A,B),cloth=oval(A-.085,B-.085)
  const wall=(k,line,f0,y0,f1,y1,step=.5)=>line.forEach((p,i)=>{const q=line[(i+1)%line.length];m.quad([p[0]*f0,y0,p[1]*f0],[q[0]*f0,y0,q[1]*f0],[q[0]*f1,y1,q[1]*f1],[p[0]*f1,y1,p[1]*f1],k,{step})})
  m.fan([0,TOP,0],cloth.map(([u,v])=>[u,TOP,v]),FELT)
  // A line on the cloth and five places for the board.
  const inner=oval(A-.27,B-.27),outer=oval(A-.262,B-.262);inner.forEach((p,i)=>{const j=(i+1)%inner.length;m.quad([outer[i][0],TOP+.001,outer[i][1]],[outer[j][0],TOP+.001,outer[j][1]],[inner[j][0],TOP+.001,inner[j][1]],[p[0],TOP+.001,p[1]],mix(FELT,LINE,.45))})
  // The padded rim: a round roll, and the wood under it.
  m.tube(PAD,[...rim,rim[0]].map(([u,v])=>[u*(A-.045)/A,TOP+.004,v*(B-.045)/B]),.043,8)
  wall(WOOD,rim,.985,TOP-.07,1,TOP-.005);wall(DARK,rim,.8,TOP-.13,.985,TOP-.07);m.fan([0,TOP-.13,0],rim.map(([u,v])=>[u*.8,TOP-.13,-v*.8]),DARK)
  for(const u of [-.36,.36]){m.lathe(WOOD,u,0,0,[[.2,0],[.21,.03],[.1,.07],[.055,.14],[.05,.28],[.085,.4],[.06,.5],[.09,TOP-.13]],16);m.ring(0xc9a04a,u,.035,0,.205,.008,24,4)}
  m.box(DARK,0,.2,0,.72,.05,.05)
  for(const q of chairs)m.at(q.u,0,q.v,q.a,()=>{
    for(const x of [-.17,.17]){m.box(WOOD,x,.21,-.16,.035,.42,.035);m.box(WOOD,x,.46,.185,.035,.92,.035,{});m.box(DARK,x,.17,.01,.02,.02,.33)}
    m.box(WOOD,0,.425,0,.4,.04,.4);m.box(SEATCLOTH,0,.455,-.005,.37,.035,.37);m.box(WOOD,0,.89,.185,.36,.08,.03);m.box(SEATCLOTH,0,.73,.183,.3,.2,.024);m.box(WOOD,0,.585,.185,.32,.03,.024)
  })
  return m.mesh(painted,null,'Pokkerilaud').geometry
}
// The table as furniture (plugins/home/piece.js): the geometry is its own, as a home throws away what it held.
export function pokerTable(g){
  shape??=carve();const o=new T.Mesh(shape.clone(),painted);o.name='Pokkerilaud';o.castShadow=o.receiveShadow=true;o.userData.tileGeometry=true;g.add(o);return o
}
// Pairs of cards held up in the hands, seen from behind: one draw for the table. The page does not know what is on them.
export function heldCards(root,most=6){
  const pos=[],col=[],W=.058,H=.084,C=new T.Color(),put=(x,y,z,c)=>{pos.push(x,y,z);C.set(c);col.push(C.r,C.g,C.b)}
  const face=(w,h,z,turn,x,c)=>{const p=[[-w,0],[w,0],[w,h],[-w,h]].map(([a,b])=>[x+a*cos(turn)+b*sin(turn),b*cos(turn)-a*sin(turn)]);for(const i of [0,1,2,0,2,3])put(p[i][0],p[i][1],z,c)}
  for(const [i,s] of [[0,-1],[1,1]]){const z=i*.003;face(W/2,H,z,s*.2,s*.012,0xfffdf6);face(W/2-.004,H-.004,z-.0008,s*.2,s*.012,0xb8323c);face(W/2-.012,H-.016,z-.0014,s*.2,s*.012,0xe7c173);face(W/2-.015,H-.022,z-.002,s*.2,s*.012,0xb8323c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===2?-1:0),3))
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}),m=new T.InstancedMesh(g,material,most);m.name='Kaardid käes';m.count=0;m.frustumCulled=false;m.userData.own=true;root.add(m)
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),ONE=new T.Vector3(1,1,1);let n=0
  return {mesh:m,begin(){n=0},put(x,y,z,a,tilt){if(n<most)m.setMatrixAt(n++,M.compose(V.set(x,y,z),Q.setFromEuler(E.set(tilt,a,0)),ONE))},end(){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true},free(){m.removeFromParent();g.dispose();material.dispose();m.dispose()}}
}
export {LIP}
