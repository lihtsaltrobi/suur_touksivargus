// B2343: what this player has chosen in the car salon: the car on the turntable, its paint and its tyres. Each has their own; it stays as it was
// when one comes back, and the phone may ask for a car to stand there (autod.js). to: where a bought car goes ('' before the door).
import {colors} from './autod-rules.js'
export const pick={type:'Car',color:colors[0],tyre:'',to:'',rev:0}
export const choose=q=>{Object.assign(pick,q);pick.rev++}
// The hall one went into last, where the car waits outside (salon-street.js), and what is to be said on coming in again (salon-drive.js).
export const now={site:null,say:''}
// B2344: the same for what stands in a yard (sale-yard.js): which one, and the paint of each, by kind.
const shelves={}
export const shelf=kind=>shelves[kind]??={type:'',paint:{},rev:0}
export const pickCraft=(kind,type,color)=>{const s=shelf(kind);if(type)s.type=type;if(color!==undefined)s.paint[s.type]=color;s.rev++;return s}
