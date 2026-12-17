// B991: the red line of a bot's shot in Klotsisõda and Lipuvargus, from chest height at
// `from` to the target's at `to`, inside the room root. It is gone after 110 ms. It is
// marked own, so dispose(root) on leaving the room frees it earlier, and the late timer
// then only disposes again, which three.js ignores.
import * as T from './vendor/three.module.min.js'
export function shotLine(root,from,to,ms=110){
  const geom=new T.BufferGeometry().setFromPoints([new T.Vector3(from.x,from.y+1.25,from.z),new T.Vector3(to.x,to.y+1,to.z)])
  const line=new T.Line(geom,new T.LineBasicMaterial({color:0xff6a5c}))
  line.userData.own=true;root.add(line)
  setTimeout(()=>{line.removeFromParent();geom.dispose();line.material.dispose()},ms)
  return line
}
