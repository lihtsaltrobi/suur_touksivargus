// B1920: everybody a module draws on the street reacts like a passer-by, by one line where the figure is made:
//   folk(actor,{name:'Jasper'})
// A shot, a blow, a car or a blast puts them on the ground (falls.js) and after `back` seconds they are on their feet
// where their module has them by then; E within 2 m gets a line out of them. The module goes on placing and posing its
// figure as if nothing happened: while somebody is down their place and pose are written over after every module has had
// its turn, so nothing else in it need know. A module that gives work asks isDown(actor) before it offers any.
// actor: what stands in the world with its feet at its origin, anywhere in the scene (a stall, a tile, a turned group).
// options: name · model: the figure with the joints when it is inside actor · lines: their own words · talk:false when the
// module has its own E · role: the player may need them, so a note tells that they lie there · back: seconds down ·
// minor: a child, whom nothing hits · off: [right, ahead] metres they land from their place · drop: they sit up high and
// come down to the ground · onDown(kind,from) · onUp() · hit(kind,from): the module does the fall itself · lies(): and
// says so here. The crime, the police and the sounds are the business of whoever deals the blow (melee.js,
// weapons-play.js, rides.js), as for everybody in local-npcs.js. knockDown() does the same without a blow of this
// player's, for one the server tells about.
// Modules that build the town make people too, so this one stays light; the fall and the words are in folk-play.js.
import {Vector3} from './vendor/three.module.min.js'
import {locals} from './local-npcs.js'
import {back} from './folk-rules.js'

export const all=new Set(),entryOf=new WeakMap()
const play={}
export const played=o=>Object.assign(play,o) // folk-play.js brings the fall
let serial=0
// Shown in the scene; its place in the world is noted on the way (that of the last picture, a frame old).
export function shown(e){
  let o=e.body
  if(e.lies?.())return false
  while(o.parent){if(!o.visible)return false;o=o.parent}
  if(!o.isScene||!o.visible)return false
  if(!e.seen){e.seen=true;e.body.updateWorldMatrix(true,false)}
  e.actor.position.setFromMatrixPosition(e.body.matrixWorld)
  return true
}
export function folk(actor,options={}){
  const e={name:'Möödakäija',back,talk:true,...options,body:actor,model:options.model||actor,down:false,seen:false,born:performance.now(),n:0,seed:serial++*7,hurt:-Infinity}
  e.actor={position:new Vector3(),get matrixWorld(){return actor.matrixWorld},get visible(){return shown(e)},
    get carried(){return !!actor.userData.carried}} // B1922: on somebody's back (care.js): pushes nobody
  // B1982: whether they were over r metres from x, z in the last picture, where shown() puts them too. Not before the first time
  // they are shown (seen).
  e.away=(x,z,r)=>{if(!e.seen)return false;const m=e.body.matrixWorld.elements;return Math.abs(m[12]-x)>r||Math.abs(m[14]-z)>r}
  e.hit=(kind,from)=>{
    if(options.hit)return options.hit(kind,from)
    knockDown(actor,{how:kind,from,loud:true})
  }
  entryOf.set(actor,e);all.add(e)
  if(!e.minor)locals.add(e)
  return actor
}
export const isDown=actor=>!!entryOf.get(actor)?.down
// Puts them on the ground: {how,way or from,since,stay}. since: net.now() of the fall, so that every page draws the same
// one; stay: seconds down. False for a child and for whoever lies there already.
export const knockDown=(actor,o)=>!!play.fall?.(entryOf.get(actor),o||{})
