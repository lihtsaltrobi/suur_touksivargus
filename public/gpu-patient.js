// B1674: patient.js for WebGPU: no frame waits for a render pipeline. three.js makes a new thing's pipeline in the middle of
// the frame that draws it first, and everything drawn after it waits for the driver: a drive stood still for up to 3 s.
// Here such a pipeline is made beside the game (createRenderPipelineAsync) and the thing is left out of the picture, or its
// shadow out of the map, until it is there. The same things as under WebGL do wait: what was in the picture before (it
// would vanish) and the effects' full-screen passes (a scene of their own). A road and the ground are drawn with their
// stand-in meanwhile (stand-in.js).
// A thing of the picture that changes its material (a cross-fade's copy, fade-art.js; it was made in the frame, two at once
// took 0.65 s) is drawn with the one it had until the new one's pipeline is there; a moving thing's shadow is left out.
// Behind the loading screen nothing waits, the passes neither: nobody sees what is left out. firstPicture() below draws
// there until nothing is, and only then the screen lifts: the 49 pipelines of the first picture used to be asked for in
// its last frame, and the game then stood still for 6 s.
import {patience} from './patient-rules.js'
import {standIn,hasStandIn} from './stand-in.js'

export const made={count:0,waiting:0} // pipelines asked for since the page began, and those of them not there yet

// Asks for the pipelines of what f draws, without waiting; the promise is kept once they are all there.
let batch=null
export function ask(f){
  const on=patience.on,outer=batch,mine=batch=[]
  patience.on=false
  try{f()}finally{patience.on=on;batch=outer}
  return Promise.all(mine)
}
// One asked for elsewhere (own/frame.js) belongs to what is being asked for now too.
export const noted=promise=>{batch?.push(promise)}
// What a frame may spend, in ms, on things drawn for the first time: the text of a program is put together in the page (10 ms
// each for a house's windows), and a square of the city that came whole held one frame for 0.24 s. The rest wait for the next one.
// B1982: 3, not 8: of a drive's longest pictures this was the largest part of the drawing. By the clock, with what goes before three.js's
// own part of it (own/patches.js), and what a new tile has made ready ahead of time (own/ahead.js) in what is left of it.
export const FIRST=3
// B1982: and less where the picture is full without them: they came in more than half of a drive's longest pictures. before: ms this picture
// has taken when its drawing begins; drawing: what the drawing usually takes without them; usual: both, of late; behind: pictures in
// a row that left something out. A machine that is over the goal in every picture has them in its lighter ones. TIGHT: the least: one thing comes whatever it takes.
export const TIGHT=1,FULL=13.5
export function firstRoom(before,drawing,usual,behind=0){
  const goal=Math.max(FULL,usual+1.5)
  return Math.min(FIRST,Math.max(TIGHT,goal-before-drawing)+behind*.1)
}
// B1982: a thing never drawn before that is so small in the picture (its ball, in pixels), or a mover's part so small that is to cast into
// the near map, comes in a picture that has no other new thing: a dog 300 m off came in six parts at once, each a pixel wide and each
// 0.15 ms on an Xbox. None waits longer than LONGEST pictures.
export const SMALL=8,SMALL_CAST=16,LONGEST=40
// How many pixels a thing's ball spans in the picture of eye, `height` pixels high.
export function pixels(object,geometry,eye,height){
  const e=object.matrixWorld.elements,c=eye.matrixWorld.elements,s=geometry?.boundingSphere,q=s?.center,r=s&&s.radius>=0?s.radius:1
  const x=(q?e[0]*q.x+e[4]*q.y+e[8]*q.z:0)+e[12]-c[12],y=(q?e[1]*q.x+e[5]*q.y+e[9]*q.z:0)+e[13]-c[13],z=(q?e[2]*q.x+e[6]*q.y+e[10]*q.z:0)+e[14]-c[14]
  const wide=Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10])
  return r*Math.sqrt(wide/Math.max(x*x+y*y+z*z,1e-6))*eye.projectionMatrix.elements[5]*height
}
export const gpuPatient=(renderer,scene,shadows,stats)=>renderer.city(scene,shadows,stats,{standIn,hasStandIn}) // B2299: it waits by itself (own/frame.js)
// B2456: of the pipelines one picture asks for, those marked `first` (the ground, the roads) before the rest, each in the order they came.
export const inTurn=asks=>[...asks.filter(a=>a.first),...asks.filter(a=>!a.first)]
// The first picture, drawn again and again behind the loading screen until it asks for hardly a new pipeline and has them.
// add(): the city has got something new. draws(): whether this frame should draw (only once those asked for are there).
// few: the world moves on, and somebody new walks in at every look; those come into the picture during play.
export function firstPicture(m=made,few=3){
  let wanted=true,before=-few-1
  return {
    add(){wanted=true},
    draws(){
      if(m.waiting>few)return false
      const due=wanted||m.count-before>few
      wanted=false;before=m.count
      return due
    },
    ready:()=>!wanted&&m.waiting<=few&&m.count-before<=few,
  }
}
