// B1982: the lights of the city by name. three.js looks for them through everything in the scene, some 2000 things, each time a few
// of a new tile's things are compiled (unseen.js compileIn): 3 ms a tile. Every light that may hang in the city's scene goes
// through known() where it is made (tests/light-list.test.mjs sees to it), and its parents tell whether it is there and shown.
const made=[] // weakly: a tile's go with it
export const known=light=>{made.push(new WeakRef(light));return light}
// The lights scene.traverseVisible() would come to, into the list to.
export function lightsIn(scene,to){
  to.length=0
  for(let i=made.length;i--;){
    const light=made[i].deref()
    if(!light){made.splice(i,1);continue}
    let q=light
    while(q!==scene&&q.visible&&q.parent)q=q.parent
    if(q===scene&&q.visible)to.push(light)
  }
  return to.reverse()
}
