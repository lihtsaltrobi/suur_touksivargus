// B1982: the meshes of a tile whose shape a tile worker may have made (street-side-job.js). hanger(kind, make, ready) gives the
// function a builder hangs its finished shape with: on the page make(t, geo, more) makes the mesh, with its material and
// pictures; in a worker a blank one stands in, and the page makes the real one from its shape when that comes (street-side.js).
// ready(more): steps to be done on the page before make(), such as painting its picture; after(mesh): once it hangs. more: plain data.
import * as T from './vendor/three.module.min.js'
import {offPage} from './build-steps.js'

const makers=new Map(),blank=new T.MeshBasicMaterial()
export function hanger(kind,make,ready,after){
  makers.set(kind,{make,ready,after})
  return function*(t,geo,more){
    if(!offPage()){if(ready)yield* ready(more);const m=make(t,geo,more);if(after)yield* after(m);return m}
    const m=new T.Mesh(geo,blank);m.userData.hung={kind,more};t.g.add(m);return m
  }
}
export const makerOf=kind=>makers.get(kind)
// A blank mesh for whatever else is only named in a worker: a sign with its words (prims-art.js sign()).
export const ghost=(geo,what)=>{const m=new T.Mesh(geo,blank);Object.assign(m.userData,what);return m}
