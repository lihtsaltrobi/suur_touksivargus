// B1327: the engine follows its revs, its load and the gearbox, not the road speed alone. Pure, for sound.js and
// the tests. revs: 0 at rest to 1 at the top of a gear (a little over at the limiter); load: 0 coasting to 1 at
// full throttle; spec: an engine voice of sound.js (profiles).
import {cars} from './car-types.js'
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))

// How hard the engine works: the pedal in the way of travel. A passenger has no pedal (null) and hears it from
// the car's pull instead (acceleration, m/s²): steady driving is a light load, pulling away a heavy one.
export function load(pedal,speed=0,gear=1,pull=0){
  if(pedal==null)return clamp(.3+pull/3,0,1)
  return clamp(gear<0||speed< -.5?-pedal:pedal,0,1)
}
// Loudness: mostly the revs and a little the road speed, lifted by the load; while a shift cuts the drive the
// engine drops back for a moment. An electric motor (level0: its loudness by speed alone) only works a little
// louder under load.
export function level(spec,level0,share,revs,load,shifting){
  if(!spec||!level0)return 0
  if(spec.electric)return level0*(.85+.15*load)
  return (spec.quiet+(spec.loud-spec.quiet)*clamp(.3*share+.7*revs,0,1))*(.7+.3*load)*(shifting?.45:1)
}
// The low-pass opens with revs and load: pulling, the engine is bright; coasting, it is dull.
export const brightness=(spec,revs,load)=>spec?spec.cutoff*(.6+.8*revs)*(.75+.45*load):0
// A rasp an octave up, beside the engine's own voice: only in a combustion engine pulling at high revs.
export const rasp=(spec,revs,load)=>!spec||spec.electric?0:.6*clamp(revs,0,1)**2*load
// At idle a combustion engine lopes: its loudness wobbles at half its firing pitch, less the more it revs.
export const lope=(spec,revs)=>!spec||spec.electric?0:.35*clamp(1-(revs-.18)/.3,0,1)
// At the limiter the ignition cuts in and out ten times a second.
export const limiter=revs=>revs>=.995
// Without a gearbox model the revs fall by a quarter or more in one step only on an upshift.
export const shifted=(before,now)=>before-now>.2
// Lifting off at high revs pops in the exhaust of a sporty engine.
export const popping=new Set([...cars.filter(c=>c.pops).map(c=>c.type),'Moto'])
export const backfires=(type,revs,before,now)=>popping.has(type)&&revs>.55&&before>.6&&now<.1
