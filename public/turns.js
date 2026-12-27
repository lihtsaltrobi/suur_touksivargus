// B1982: three.js r182 holds one state for a material: the program it was last drawn with. One that plain things, figures and instances wear
// by turns (the paint of the cars, the far umbrellas and somebody's coat) had its program looked up by some sixty settings put
// into one long text at each turn, and its list of values made anew: .1 to .2 ms, three times in every picture, more on a phone.
// Here the state of each kind of wearer (patient-rules.js shadeKind) is kept and put back when its turn comes. three.js still goes through
// all of it as before each draw (the version, the lights, the haze, the shape), so one that no longer holds is made anew.
import {shadeKind} from './patient-rules.js'
export const fields=['currentProgram','uniformsList','__version','lightsStateVersion','needsLights','environment','fog','envMap','envMapRotation','outputColorSpace',
  'batching','batchingColor','instancing','instancingColor','instancingMorph','skinning','morphTargets','morphNormals','morphColors','morphTargetsCount',
  'numClippingPlanes','numIntersection','vertexAlphas','vertexTangents','toneMapping']
// turn(material, object, geometry), before each draw; true when a state was put back. properties: three.js's.
export function turns(properties){
  const known=new WeakMap()
  return (material,object,geometry)=>{
    const own=properties.get(material),kind=shadeKind(object,geometry)
    let q=known.get(material)
    if(!q)known.set(material,q={kind,states:null})
    if(!own.currentProgram)q.kind=kind // new, thrown away, or lost with the card's context
    if(q.kind===kind)return false
    const states=q.states??=new Map()
    let last=states.get(q.kind)
    if(!last)states.set(q.kind,last={uniforms:null})
    for(const f of fields)last[f]=own[f]
    last.uniforms=own.uniforms
    q.kind=kind
    const back=states.get(kind)
    if(!back||back.uniforms!==own.uniforms||!back.currentProgram.program)return false
    for(const f of fields)own[f]=back[f]
    return true
  }
}
