// B2080, B2081: the camera over a table of the casino: from a table's own metres (u along it, v towards the players) to the room, what is to be seen fitted into
// the free part of the screen, and the picture that begins under the lamps.
import {T} from '../../art.js'
import {camera,onFrame} from '../../game.js'

export const world=(q,u,v)=>[q.x+u*Math.cos(q.a)+v*Math.sin(q.a),q.z-u*Math.sin(q.a)+v*Math.cos(q.a)]
const F=new T.Vector3(),RIGHT=new T.Vector3(),UPW=new T.Vector3(),basis=new T.Matrix4(),v3=new T.Vector3()
// points: [u,y,v…] on the table; turn: which way one looks along it (0: from the players' side, 1: from the far end to the wheel); down: how steeply.
export function fit(out,place,points,turn,down,box){
  const [ax,az]=[-Math.sin(turn),-Math.cos(turn)],[wx,wz]=[ax*Math.cos(place.a)+az*Math.sin(place.a),-ax*Math.sin(place.a)+az*Math.cos(place.a)]
  F.set(wx*Math.cos(down),-Math.sin(down),wz*Math.cos(down)).normalize();RIGHT.set(-wz,0,wx).normalize();UPW.crossVectors(RIGHT,F)
  basis.makeBasis(RIGHT,UPW,v3.copy(F).negate());out.q.setFromRotationMatrix(basis)
  const th=Math.tan(camera.fov*Math.PI/360),tw=th*camera.aspect,W=innerWidth,H=innerHeight,L=box.l/W*2-1,R=box.r/W*2-1,TT=1-box.t/H*2,B=1-box.b/H*2
  let d=3;const [cx,cz]=world(place,points[0][0],points[0][2]);out.pos.set(cx,points[0][1],cz).addScaledVector(F,-d)
  for(let i=0;i<14;i++){
    let x0=9,x1=-9,y0=9,y1=-9,mid=0
    for(const [u,y,v] of points){const [x,z]=world(place,u,v);v3.set(x,y,z).sub(out.pos);const far=Math.max(.05,v3.dot(F)),a=v3.dot(RIGHT)/far/tw,b=v3.dot(UPW)/far/th;x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b);mid+=far/points.length}
    out.pos.addScaledVector(RIGHT,((x0+x1)/2-(L+R)/2)*mid*tw).addScaledVector(UPW,((y0+y1)/2-(B+TT)/2)*mid*th)
    out.pos.addScaledVector(F,mid*(1-Math.max((x1-x0)/(R-L),(y1-y0)/(TT-B))))
  }
}
let clip=0
// The lamps over the table (hall.js) hang between a high eye and the cloth: the picture begins under them.
// high: where the lamps or the ceiling begin.
export function under(camera,place,points,k,high=2.72){
  F.set(0,0,-1).applyQuaternion(camera.quaternion);const deep=(u,y,v)=>{const [x,z]=world(place,u,v);return v3.set(x,y,z).sub(camera.position).dot(F)}
  let near=.8,most=99;for(const q of points)most=Math.min(most,deep(...q));for(const u of [-1,0,1])near=Math.max(near,deep(u,high,0)+.12)
  clip=k*Math.min(near,most-.25)
}
onFrame(597,()=>{if(clip>.3){camera.near=clip;camera.updateProjectionMatrix()}clip=0})
