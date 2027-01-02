// B1478: the inside of the city bus, trolleybus or tram you ride, drawn from the parts of bus-cabin-rules.js like the
// coach's (B1408): a few meshes of their own with the light painted into the corners, the shell hidden while you are in.
import {T,group} from './art.js'
import {soft} from './coach-cabin.js'
import {interior} from './bus-cabin-rules.js'
import {partsOf,coats,skins} from './car-people-rules.js'
import {driverOf} from './bus-take-rules.js'

const cube=new T.BoxGeometry(1,1,1),tube=new T.CylinderGeometry(.5,.5,1,10),ring=new T.TorusGeometry(.46,.04,6,24),card=new T.PlaneGeometry(1,1)
const P=new T.Vector3(),N=new T.Vector3(),K=new T.Color(),turn=new T.Matrix3()
// Light from above and the windows: tops bright, undersides dim, a little more up by the ceiling strips.
function light(p,n,F,C){
  const up=Math.max(0,Math.min(1,(p.y-F)/(C-F)))
  return .62+.25*Math.max(0,n.y)-.2*Math.max(0,-n.y)+.06*Math.abs(n.x)+.14*up
}
const heap=()=>({at:[],tint:[],uv:[],index:[]})
function put(h,geo,m,paint,F,C,bare){
  const {position,normal}=geo.attributes,own=geo.index,first=h.at.length/3
  K.set(paint);turn.getNormalMatrix(m)
  for(let i=0,e=own?own.count:position.count;i<e;i++)h.index.push(first+(own?own.getX(i):i))
  for(let j=0;j<position.count;j++){
    P.fromBufferAttribute(position,j).applyMatrix4(m);N.fromBufferAttribute(normal,j).applyMatrix3(turn).normalize()
    const k=bare?1:light(P,N,F,C)
    h.at.push(P.x,P.y,P.z);h.tint.push(K.r*k,K.g*k,K.b*k)
    // Cloth: one picture every 30 cm, laid on by the face's main direction.
    const x=Math.abs(N.x),y=Math.abs(N.y),z=Math.abs(N.z)
    if(y>=x&&y>=z)h.uv.push(P.x/.3,P.z/.3);else if(x>=z)h.uv.push(P.z/.3,P.y/.3);else h.uv.push(P.x/.3,P.y/.3)
  }
}
const shape=q=>q.s==='soft'?soft(q.w,q.h,q.d,q.r):q.s==='tube'?tube:q.s==='ring'?ring:q.s==='card'?card:cube
// The seat cloth of the Tallinn buses: dark blue with little squares in the city's colours.
let cloth=null
function weave(){
  if(cloth)return cloth
  const e=document.createElement('canvas');e.width=e.height=64
  const x=e.getContext('2d');x.fillStyle='#22345f';x.fillRect(0,0,64,64)
  for(const [u,v,c] of [[6,8,'#3fa9dd'],[38,14,'#f2c230'],[22,36,'#e2513c'],[50,44,'#3fa9dd'],[10,54,'#7fc35a'],[30,4,'#e2513c']]){x.fillStyle=c;x.fillRect(u,v,6,6)}
  x.globalAlpha=.08;x.fillStyle='#fff';for(let i=0;i<64;i+=3)x.fillRect(0,i,64,1)
  cloth=new T.CanvasTexture(e);cloth.colorSpace=T.SRGBColorSpace;cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.anisotropy=4
  return cloth
}
// The inside of vehicle v (cabin c), one group per section. Returns the groups and how to light and label them.
export function furnish(v,c){
  const face=partsOf(driverOf(v.id).n),who={skin:skins[face.skin],coat:coats[face.coat]}
  const groups=[],shaded=[],screens=[],F=c.floor,C=c.ceil
  const e=document.createElement('canvas');e.width=512;e.height=128
  const show=new T.CanvasTexture(e);show.colorSpace=T.SRGBColorSpace;show.anisotropy=4
  const mat={
    hard:new T.MeshBasicMaterial({vertexColors:true}),
    cloth:new T.MeshBasicMaterial({vertexColors:true,map:weave()}),
    glow:new T.MeshBasicMaterial({vertexColors:true}),
    glass:new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}),
    screen:new T.MeshBasicMaterial({map:show})
  }
  shaded.push(mat.hard,mat.cloth)
  for(let i=0;i<c.n;i++){
    const g=group(v.parts[i]),heaps={}
    for(const q of interior(c,i,who)){
      const m=new T.Matrix4().compose(P.set(q.x,q.y,q.z),new T.Quaternion().setFromEuler(new T.Euler(q.rx||0,q.ry||0,q.rz||0,'YXZ')),q.s==='soft'?new T.Vector3(1,1,1):new T.Vector3(q.w,q.h,q.s==='card'?1:q.d))
      put(heaps[q.m]??=heap(),shape(q),m,q.c,F,C,q.m!=='hard'&&q.m!=='cloth')
    }
    for(const [k,h] of Object.entries(heaps)){
      const geo=new T.BufferGeometry();geo.setIndex(h.index)
      geo.setAttribute('position',new T.Float32BufferAttribute(h.at,3));geo.setAttribute('color',new T.Float32BufferAttribute(h.tint,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(k==='screen'?h.uv.map((_,j)=>[0,1,1,1,0,0,1,0][j%8]):h.uv,2))
      geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,mat[k]);mesh.userData.own=true;mesh.userData.sharedMap=k==='cloth';mesh.renderOrder=k==='glass'?1:0;g.add(mesh)
      if(k==='screen')screens.push(mesh)
    }
    g.userData.cabin=true;g.traverse(q=>{q.castShadow=q.receiveShadow=false})
    groups.push(g)
  }
  let said=''
  return {groups,
    day(k){for(const m of shaded)m.color.setRGB(.4+.6*k,.4+.6*k,.48+.52*k)},
    // The line, its end and the next stop on the screens.
    tell(line,next){
      const key=line+'|'+next
      if(key===said)return
      said=key
      const x=e.getContext('2d');x.fillStyle='#0b0e13';x.fillRect(0,0,512,128)
      x.textBaseline='middle';x.fillStyle='#ffb21e';x.font='800 34px DM, Arial';x.fillText(line,16,34,480)
      x.fillStyle='#ffffff';x.font='700 38px DM, Arial';x.fillText(next,16,90,480)
      show.needsUpdate=true
    },
    size:()=>{let n=0;for(const g of groups)g.traverse(q=>{if(q.isMesh)n+=q.geometry.index.count/3});return n}
  }
}
