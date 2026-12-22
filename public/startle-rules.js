// B1180 (M112): passers-by hear shots and blasts and see fights. Near enough they run off along their own way, on
// or turned back on it, whichever leads away, for a few seconds and calm down where they got to; further off they
// stop and look towards it. Pure rules for startle.js and the walkers of road-art.js.
// run: within that many metres one runs; look: within that many one stops and looks, for watch seconds.
import {headingOf} from './facing.js'
export const kinds={shot:{run:28,look:70,watch:2.5},blast:{run:45,look:110,watch:3},fight:{run:0,look:14,watch:4}}
export const runFor=3,ease=1.2,runSpeed=5
export function heed(kind,d){
  const k=kinds[kind]
  return !k||!(d>=0)?null:d<k.run?'run':d<k.look?'look':null
}
// How fast the walker's clock runs t s into a run, for one who walks at speed m/s: at a run, then back to its walk.
export function rate(t,speed){
  const r=Math.max(1.5,runSpeed/Math.max(.5,speed||1.3))
  return t<runFor?r:t<runFor+ease?r+(1-r)*(t-runFor)/ease:1
}
export const over=(f,t)=>f.look?t>=f.look:t>=runFor+ease
// Whether one at (x,z) going along (mx,mz) gets away from (fx,fz) by going on; else it turns back on its way.
export const onward=(x,z,mx,mz,fx,fz)=>(x-fx)*mx+(z-fz)*mz>=0
// The yaw that turns a figure (forward is -sin, -cos) to look from (x,z) at (fx,fz).
export const facing=(x,z,fx,fz)=>headingOf(fx-x,fz-z)
