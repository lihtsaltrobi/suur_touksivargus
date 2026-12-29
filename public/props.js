// B936: trees and street furniture block walking, riding and driving, B2273: and so do the railings of bridges. Each frame
// G.props holds the props near the player from the tile grids and the feature extras.
import {G,onFrame,p,w,town,testApi} from './game.js'
import {local,inside} from './city.js'
import {grid,near,railingsNear,post,extras,setExtras} from './props-rules.js'
import {trees} from './build-rules.js'

const reach=40,rails=28 // B2273: the longest step and the longest ride together (rides.js WALLS)
// The Toompuiestee frontage: the planter trees. Its lamp posts belong to the tile (city.js).
setExtras('office',[...[-21,-14,-7,14,21].map(i=>{const q=local(13.5,i);return post(q.x,q.z,.3,999)})])
// The Metsatukk grove: a felled tree leaves its stump, so it stays solid.
setExtras('metsatukk',trees.map(t=>post(t.x,t.z,.3,999)))
let world=null
onFrame(205,()=>{
  if(w.game||p.room&&p.room!=='city'){G.props=[];return}
  if(world?.version!==extras.version)world={version:extras.version,g:grid([...extras.lists.values()].flat())}
  const out=near(world.g,p.x,p.z,reach)
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-p.x)>150+reach||Math.abs(t.z-p.z)>150+reach)continue
    railingsNear(t,p.x,p.z,p.y,rails,out)
    if(!t.props?.length)continue
    if(t.propGrid?.list!==t.props||t.propGrid.n!==t.props.length||t.propGrid.version!==t.props.version)t.propGrid=grid(t.props)
    near(t.propGrid,p.x,p.z,reach,out)
  }
  G.props=out
})
testApi({props:{inside,near:()=>G.props,count:()=>[...town.tiles.values()].reduce((n,t)=>n+(t.props?.length||0),0)}})
