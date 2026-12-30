// B2103: the shapes of what one watches (birds-art.js, beasts-art.js): a file of models/ holds the pieces of every kind by area and the
// joints, the colours are the book's own; a pose is baked into one geometry the first time it is asked for, so an animal is one draw.
import * as T from './vendor/three.module.min.js'
import {bakedGeometry,models,painted} from './art.js'
import {parsed} from './animal-model.js'
import {metres} from './wildlife-model.js'

const paints=new Map(),paint=c=>{if(!paints.has(c))paints.set(c,new T.MeshBasicMaterial({color:c}));return paints.get(c)}
// The left one of a pair: the right one mirrored, its triangles turned round so that they still look outwards.
function mirror(geo){
  const g=geo.clone(),a=g.attributes.position.array
  for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){const s=k?1:-1,b=a[i+3+k];a[i+k]*=s;a[i+3+k]=a[i+6+k]*s;a[i+6+k]=b*s}
  return g
}
// file: in models/, meshes <kind>_<piece>_<area> and empties at_<kind>_<joint>. looks: {kind:{area:colour}}. parent: an area without a colour
// of its own takes the one it is part of. common: the same for all kinds.
export function shapesOf(file,{looks,parent,common,what}){
  const colourOf=(kind,area)=>{let a=area;for(let i=0;i<8&&a;i++){const c=looks[kind][a]??common[a];if(c!=null)return c;a=parent[a]}return 0x888888}
  let shapes=null,asked=null
  return {
    loaded:()=>!!shapes,
    load(){
      return asked||(asked=parsed(file).then(scene=>{
        const found=new Map(),of=n=>{if(!found.has(n))found.set(n,{pieces:new Map(),at:{}});return found.get(n)}
        scene.traverse(o=>{
          const [kind,piece,area]=o.name.split('_')
          if(kind==='at')of(piece).at[area]=o.position.clone()
          else if(o.isMesh){const {pieces}=of(kind);if(!pieces.has(piece))pieces.set(piece,[]);pieces.get(piece).push([area,metres(o)])}
        })
        shapes=found
      }).catch(e=>{asked=null;console.warn(what+' did not load:',e?.message||e)}))
    },
    at:kind=>shapes.get(kind).at,
    has:(kind,piece)=>shapes.get(kind).pieces.has(piece),
    // look: whose colours, when not the kind's own (a hare in its winter coat).
    put(g,kind,piece,flip,look=kind){for(const [area,geo] of shapes.get(kind).pieces.get(piece))g.add(new T.Mesh(flip?mirror(geo):geo,paint(colourOf(look,area))));return g},
    shapeOf(key,fill){if(!models.has(key)){const g=new T.Group();fill(g);models.set(key,bakedGeometry([g]))}return models.get(key)},
    ready:key=>models.has(key)
  }
}
export function drawn(parent,geometry,kind){const m=new T.Mesh(geometry,painted);m.castShadow=true;m.userData.kind=kind;parent?.add(m);return m}
