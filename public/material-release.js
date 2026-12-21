import {renderer} from './game.js'
import {isWebGPU} from './renderer-rules.js'

// B1430: destroying the last user of a program while the driver still
// compiles it can make the driver's own status query fail. Remove the mesh
// immediately, but let outstanding programs finish before freeing it.
const waiting=new Map()
function busy(material){
  if(isWebGPU(renderer))return false // B1673: WebGPU keeps no WebGL programs to wait for
  const props=renderer?.properties
  if(!props?.has(material))return false
  const programs=props.get(material).programs
  if(programs)for(const p of programs.values())if(p.program&&!p.isReady())return true
  return false
}
function drain(){
  const now=performance.now(),lost=renderer.getContext().isContextLost()
  for(const [material,deadline] of waiting){
    if(!lost&&now<deadline&&busy(material))continue
    waiting.delete(material)
    material.dispose()
  }
  if(waiting.size)requestAnimationFrame(drain)
}
export function releaseMaterial(material){
  if(waiting.has(material))return
  if(!busy(material))return material.dispose()
  if(!waiting.size)requestAnimationFrame(drain)
  waiting.set(material,performance.now()+2000) // same bound as warm()
}
