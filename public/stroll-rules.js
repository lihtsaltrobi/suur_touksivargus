// B1093 (M008): three speeds on the keyboard as well. The stick of a gamepad or the touch screen already goes from a
// slow walk to a run by how far it is pushed; on the keyboard CapsLock now turns a slow walk on and off, W is the
// usual pace and Shift sprints (over the slow walk too). Pure rules for stroll.js and movement.js.
import {WALK} from './boost.js'
export const slow=2.1
// The share of the usual pace on foot.
export const share=(strolling,sprinting)=>strolling&&!sprinting?slow/WALK:1
