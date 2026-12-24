// B1982: one picture's work in pieces, each short enough for a frame of the screen (slices-rules.js), on a computer whose
// processor cannot think and draw a picture within one (between.js decides). Thinking stops between two of its hooks, the
// drawing between two things drawn: three.js goes through its whole list, but past the time what is left is only noted
// down, and the next frame's piece hands three.js just that, over the same picture. Each frame shows the last whole picture
// carried to its own moment (between.js), so the way on the screen is even however long a picture takes.
import {renderer,scene,G,onSetup,testApi} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {piece} from './slices-rules.js'

// open: the city is drawn in pieces now. rest: something of it is left. until: when this piece stops.
export const cut={open:false,rest:false,until:Infinity,given:[]}
const drawn=new Map(),left=new Set(),stats={pieces:0,pictures:0,frames:0,most:0}
export const pieces=stats
let full=false,drew=0
// What three.js is to look through for the rest of a picture: those of the things handed over for it that have something
// left, in their order, and the lights (draw-list.js).
export function remains(){
  const tops=new Set()
  for(let o of left){for(;o.parent&&o.parent!==scene&&!handed.has(o);)o=o.parent;tops.add(o)}
  return cut.given.filter(o=>o.isLight||tops.has(o))
}
const handed=new Set()
export function forget(){cut.rest=false;drawn.clear();left.clear();cut.given.length=0;handed.clear()}
// Draws the city, or what is left of it: draw() is three.js's render of it.
export function inPieces(draw){
  const going=cut.rest,{autoUpdate,needsUpdate}=renderer.shadowMap,walks=scene.matrixWorldAutoUpdate
  if(!going)forget()
  else{
    handed.clear();for(const o of cut.given)handed.add(o)
    cut.given=remains();left.clear()
    for(const q of drawn.values())q.now=0
    renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false;scene.matrixWorldAutoUpdate=false
  }
  full=false;drew=0;on=true
  try{draw()}finally{
    on=false
    if(going){Object.assign(renderer.shadowMap,{autoUpdate,needsUpdate});scene.matrixWorldAutoUpdate=walks}
  }
  cut.rest=left.size>0
  stats.pieces++
  if(!cut.rest){stats.pictures++;forget()}
}
let on=false
onSetup(()=>{
  if(isWebGPU(renderer))return
  const draw=renderer.renderBufferDirect
  renderer.renderBufferDirect=function(camera,root,geometry,material,object,group){
    if(!on||root!==scene)return draw.call(this,camera,root,geometry,material,object,group)
    let q=drawn.get(object)
    // Drawn by an earlier piece: a thing's parts and passes come in the same order each time.
    if(q&&q.now<q.n){q.now++;return}
    if(full||drew>=8&&performance.now()>cut.until){full=true;left.add(object);return}
    draw.call(this,camera,root,geometry,material,object,group);drew++
    if(!q)drawn.set(object,q={n:0,now:0})
    q.n++;q.now++
  }
})
testApi({slices:{cut,stats,piece,get halved(){return G.halved}}})
