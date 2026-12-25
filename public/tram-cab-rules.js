// B2006: the driver's cab of the trams of Blender (tools/blender/tram.py), by the section that has it (its front one): box, what its
// panes carry for the car material (car-shine-rules.js cabBox: the glass from the belt to the top, the nose's tip and the wall to the
// saloon, metres in the section's frame, front towards -z), and side: the glass of the sides that lies wholly before this z is the
// cab's own.
import {cabBox} from './car-shine-rules.js'
export const tramCabs={
  New0:{side:-3.45,box:cabBox({belt:1.15,top:2.45,front:-4.7,back:-3.2})},
  Old0:{side:-3.1,box:cabBox({belt:1.4,top:2.45,front:-4.4,back:-3.1})}
}
