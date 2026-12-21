// B1703: what of the city keeps its matrices instead of working them out again every frame (freeze.js). Pure.
// In three.js r182 updateMatrixWorld() walks every object every frame; one whose matrixAutoUpdate is on composes its
// matrix from position, rotation and scale and makes all below it multiply theirs again too. What never moves after
// it is built gives that up: its matrix is made once, and a mover inside it still moves (the walk reaches it).

// Seconds between two dev checks (DEBUG server or ?test) that a frozen object has not been moved after all.
export const EVERY=3
// How many of the moved ones a dev check names in the console and keeps for window.test.
export const NAMED=20
// The largest difference between a kept matrix and the one its position, rotation and scale make, each element
// measured against its own size (positions run to thousands of metres): 0 when they agree.
export function drift(kept,made){
  let d=0
  for(let i=0;i<16;i++){const e=Math.abs(kept[i]-made[i])/(1+Math.abs(made[i]));if(e>d)d=e}
  return d
}
// A kept matrix this close to the one made from its parts has not been moved.
export const TOLERANCE=1e-6
export const moved=(kept,made)=>drift(kept,made)>TOLERANCE
// Whether an object of a static subtree is frozen: one still composing its matrix that nobody marked as a mover.
// One with matrixAutoUpdate already off sets its matrix itself (things.js, see-through.js, lean.js) and is left so.
export const freezes=(o,mover)=>o.matrixAutoUpdate===true&&!mover
// What a dev check runs on: a DEBUG server's welcome, or the ?test page.
export const checking=(debug,search)=>!!debug||search==='?test'
// Where an object hangs, for the console: the names (or types) from below the scene down to it.
export function path(o,top=null){
  const names=[]
  for(let q=o;q&&q!==top&&q.parent;q=q.parent)names.push(q.name||q.type||'?')
  return names.reverse().join('/')
}
