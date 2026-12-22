// B1195 (M128): whether the police see the player now (police.js witnessed, from police-play.js watchers), where
// they saw it last and where each officer goes: to the player while in sight, else to search round the last
// sighting (police-sight-rules.js). The ring of the search shows on the map; w.sight names the state for the HUD.
import {G,p,w,testApi} from './game.js'
import {witnessed} from './police.js'
import {mapAreas} from './map-view.js'
import {range,every,drain,radius,state,hunt} from './police-sight-rules.js'

const st={last:null,seen:true,next:0,state:null,met:false}
const ring={x:0,z:0,r:0,color:'#4f8dff',fill:'rgba(79,141,255,.14)'}
// Once a frame from police() before the wanted seconds run down: the rate they run down at now.
export function look(watchers){
  if(!(w.wanted>0)||w.game){st.last=null;st.state=null;st.met=false;w.sight=null;show(false);return 1}
  if(G.elapsed>=st.next){
    st.next=G.elapsed+every
    st.seen=witnessed({x:p.x,y:p.y+1.2,z:p.z},watchers(),G.walls,range);st.met||=st.seen
    // The first report tells where it happened; later the police know only what they see.
    if(st.seen||!st.last)st.last={x:p.x,z:p.z}
  }
  st.state=state(st.seen,st.last,p.x,p.z,w.wanted,st.met)
  w.sight=st.state
  if(st.state!=='seen')Object.assign(ring,{x:st.last.x,z:st.last.z,r:radius(w.wanted)})
  show(st.state!=='seen')
  return drain[st.state]
}
function show(on){
  const i=mapAreas.indexOf(ring)
  if(on&&i<0)mapAreas.push(ring);else if(!on&&i>=0)mapAreas.splice(i,1)
}
// Where officer number i goes now.
export const target=i=>st.state==='seen'||!st.last?p:hunt(st.last,i,G.elapsed,w.wanted)
testApi({sight:{get state(){return st.state},get last(){return st.last},get seen(){return st.seen},ring,target}})
