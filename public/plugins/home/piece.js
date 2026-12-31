import {T,box} from '../../art.js'
import {place,extend} from '../../furniture-model.js'
import {catalog} from './items.js'
import {homePieces} from '../../home-pieces.js'
import {billiardTable} from '../../billiards/art.js' // B2184
import {pokerTable} from '../../home-poker/art.js'
extend(homePieces) // B2075: the second collection, in packs of its own
// B1828: the pieces of the shared collection (furniture-model.js); which one, and what is drawn besides, stands in items.js.
export const modelOf=t=>catalog[t].parts&&!catalog[t].piece?null:catalog[t].piece||t
export function furniture(g,t){
  const c=catalog[t]
  if(c.piece||!c.parts)place(g,c.piece||t,{scale:c.scale,colours:c.colours})
  for(const [hue,x,y,z,a,b,d] of c.parts||[])box(g,hue,x,y,z,a,b,d)
  if(t==='billiard')billiardTable(g)
  if(t==='pokerlaud')pokerTable(g)
  if(t!=='glass')return
  const pane=new T.Mesh(new T.BoxGeometry(1.46,.02,.48),new T.MeshStandardMaterial({color:0x9fe0e8,transparent:true,opacity:.4,roughness:.05}))
  pane.position.y=.41;pane.userData.own=true;g.add(pane)
}
