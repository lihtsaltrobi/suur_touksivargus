// B1982: one picture's work in pieces, each short enough for a frame of the screen (slices-rules.js), on a computer whose
// processor cannot think and draw a picture within one (between.js decides). Thinking stops between two of its hooks, the
// drawing between two things drawn: three.js goes through its whole list, but past the time what is left is only noted
// down, and the next frame's piece hands three.js just that, over the same picture. Each frame shows the last whole picture
// carried to its own moment (between.js), so the way on the screen is even however long a picture takes.
import {renderer,scene,G,onSetup,testApi} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {piece} from './slices-rules.js'

// open: the city is drawn in pieces now. rest: something of it is left. until: when this piece stops.
// shading: this piece sets the matrices and draws the shadow maps, with only the lights handed to three.js. fresh: that is
// done, nothing of the city itself is drawn yet.
// found: how long a piece looked for what is in the picture before it drew (ms).
export const cut={open:false,rest:false,shading:false,fresh:false,until:Infinity,given:[],found:0}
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
export function forget(){cut.rest=cut.fresh=cut.shading=false;drawn.clear();left.clear();cut.given.length=0;handed.clear()}
// Draws the city, or what is left of it: draw() is three.js's render of it.
export function inPieces(draw){
  const going=cut.rest,{autoUpdate,needsUpdate}=renderer.shadowMap,walks=scene.matrixWorldAutoUpdate
  if(!going){forget();cut.shading=true}
  else{
    if(!cut.fresh){
      handed.clear();for(const o of cut.given)handed.add(o)
      cut.given=remains()
    }
    left.clear()
    for(const q of drawn.values())q.now=0
    renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false;scene.matrixWorldAutoUpdate=false
  }
  full=false;drew=0;on=true;cut.found=0;const began=performance.now()
  try{draw()}finally{
    on=false;if(cut.found)cut.found-=began
    if(going){Object.assign(renderer.shadowMap,{autoUpdate,needsUpdate});scene.matrixWorldAutoUpdate=walks}
  }
  // The shadows alone took a frame's share on a slow computer, and the city after them went far past it.
  cut.rest=cut.shading||left.size>0;cut.fresh=cut.shading;cut.shading=false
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
    if(!drew++)cut.found=performance.now()
    draw.call(this,camera,root,geometry,material,object,group)
    if(!q)drawn.set(object,q={n:0,now:0})
    q.n++;q.now++
  }
})
testApi({slices:{cut,stats,piece,get halved(){return G.halved}}})
