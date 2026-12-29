// B1982: what each thing that moves in the picture costs in draws of its own: what loose-pieces.js cannot gather, because it wears a paint or
// a shape of its own. The tour (dev/tour.mjs) asks it at every stop and fails for a thing over the limit, so that a new thing made of
// thirty small meshes is found before it is live. What to do then: docs/draws.md.
import {isPiece} from './loose-pieces-rules.js'
export const LIMIT=16
const own=o=>Array.isArray(o.material)?o.material.filter((m,i)=>m.visible&&o.geometry.groups.some(g=>g.materialIndex===i)).length:o.material.visible?1:0
// A thing is what stands somewhere: the first one down the tree that is not a mere holder at the middle of the map.
const holder=o=>{const e=o.matrixWorld.elements;return e[12]===0&&e[13]===0&&e[14]===0}
export function nameOf(o){
  const path=[];for(let p=o;p?.parent;p=p.parent)if(p.name)path.unshift(p.name)
  return path.join(' > ')||'nimeta asi'
}
// The dearest things within `far` metres of (x, z), the dearest first: {name, draws, loose, x, z}. Still things (matrixAutoUpdate off) are the
// city's own and are gathered as their tile is built.
export function costs(scene,{x,z},far=120){
  const out=[]
  const count=(o,q)=>{
    if(!o.visible)return
    if((o.isMesh||o.isLine||o.isPoints)&&o.geometry){if(o.isMesh&&!Array.isArray(o.material)&&isPiece(o,true))q.loose++;else q.draws+=own(o)}
    for(const k of o.children)count(k,q)
  }
  const look=o=>{
    if(!o.visible)return
    if(holder(o)||!o.matrixAutoUpdate){for(const k of o.children)look(k);return}
    const e=o.matrixWorld.elements;if(Math.hypot(e[12]-x,e[14]-z)>far)return
    const q={name:nameOf(o),draws:0,loose:0,x:Math.round(e[12]),z:Math.round(e[14]),of:o};count(o,q)
    if(q.draws+q.loose)out.push(q)
  }
  for(const o of scene.children)look(o)
  return out.sort((a,b)=>b.draws-a.draws)
}
// Where most of a thing's draws are: down the branch that holds more than half of them, for whoever has to mend it.
export function where(o){
  const n=o=>{let k=0;o.traverseVisible(q=>{if((q.isMesh||q.isLine||q.isPoints)&&!(q.isMesh&&!Array.isArray(q.material)&&isPiece(q,true)))k++});return k}
  const tag=o=>o.name||o.type+'{'+Object.keys(o.userData).slice(0,3).join()+'}'
  const path=[tag(o)],all=n(o);let at=o
  for(;;){const k=at.children.find(q=>n(q)>all/2);if(!k)break;path.push(tag(k));at=k}
  return path.join(' > ')
}
