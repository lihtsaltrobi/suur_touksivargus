import {T,box} from '../../art.js'
import {place} from '../../furniture-model.js'
import {catalog} from './items.js'
// B1828: the pieces of the shared collection (furniture-model.js); which one, and what is drawn besides, stands in items.js.
export function furniture(g,t){
  const c=catalog[t]
  if(c.piece||!c.parts)place(g,c.piece||t,c.scale?{scale:c.scale}:{})
  for(const [hue,x,y,z,a,b,d] of c.parts||[])box(g,hue,x,y,z,a,b,d)
  if(t!=='glass')return
  const pane=new T.Mesh(new T.BoxGeometry(1.46,.02,.48),new T.MeshStandardMaterial({color:0x9fe0e8,transparent:true,opacity:.4,roughness:.05}))
  pane.position.y=.41;pane.userData.own=true;g.add(pane)
}
