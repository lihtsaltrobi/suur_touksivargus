import {dayMs} from './clock.js'

// B895: the flag on Pikk Hermann goes up at sunrise to the anthem and comes down
// at sunset. Everything follows the shared city clock, so everyone sees and hears
// the same moment. Distances are in metres, times in seconds unless said otherwise.

// OpenStreetMap relation 3502550: the south-west corner of Toompea castle.
export const tower={x:153.75,z:367.67,h:45.6,r:5.35,pole:14}
export const flag={w:7.7,h:4.9}
// The building data gives the whole castle the height of its tower. Its wings are about 17 m.
const castle={minX:132,maxX:228,minZ:228,maxZ:376,h:17}
export function castleHeight(line,h){
  const x=line.reduce((s,q)=>s+q[0],0)/line.length,z=line.reduce((s,q)=>s+q[1],0)/line.length
  return h>30&&x>castle.minX&&x<castle.maxX&&z>castle.minZ&&z<castle.maxZ?castle.h:h
}
// City minutes: halfway through dawn and halfway through dusk.
export const sunrise=300,sunset=1260
export const audible=420

// Fredrik Pacius, 1848: the whole tune as [MIDI note, length in eighths].
const eighth=60/84/2
const tune=[[65,1],[62,1],[63,1],
  [65,3],[70,1],[72,1.5],[65,.5],[74,4],[70,2],[67,1.5],[72,.5],[70,2],[69,2],[70,4],[65,2],
  [72,1.5],[70,.5],[69,1],[67,1],[65,1],[63,1],[62,1],[67,1],[65,2],[65,2],
  [72,1.5],[70,.5],[69,1],[67,1],[65,1],[63,1],[62,1],[67,1],[65,3],[65,1],
  [70,1.5],[65,.5],[62,1],[65,1],[70,1],[72,1],[74,4],[70,2],[67,1.5],[72,.5],[70,2],[69,2],[70,4]]
export const notes=[]
let at=0
for(const [note,length] of tune){notes.push({at,note,length:length*eighth});at+=length*eighth}
export const length=at

// Real seconds since the last time the city clock showed `from`.
const since=(minutes,from)=>((minutes-from+1440)%1440)*dayMs/1440/1000
const ease=u=>u*u*(3-2*u)
// up: 0 at the foot of the pole, 1 at the top. age: seconds into the tune while the flag rises.
export function state(minutes){
  const rise=since(minutes,sunrise),fall=since(minutes,sunset),day=since(sunset,sunrise)
  if(rise<length)return {phase:'raising',up:ease(rise/length),age:rise}
  if(rise<day)return {phase:'day',up:1,age:null}
  if(fall<length)return {phase:'lowering',up:ease(1-fall/length),age:null}
  return {phase:'night',up:0,age:null}
}
// The notes to hand over now: from the next unplayed one up to `ahead` seconds from
// now. Someone who arrives in the middle starts with the notes that are still to come.
export function due(next,age,ahead=.3){
  const list=[]
  for(;next<notes.length&&notes[next].at<age+ahead;next++)if(notes[next].at>age-.06)list.push(notes[next])
  return {next,list}
}
export const loudness=d=>Math.max(0,Math.min(1,(audible-d)/(audible-60)))**2
