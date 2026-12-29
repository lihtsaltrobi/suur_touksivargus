// B2079: the bodies of the helicopters and boats as one on foot meets them, in their own frame: x to the right, z to the stern,
// y from where the helicopter stands or the boat's deck lies. Pure. {x,z,w,d,base,top,stand}: stand: one may stand on it.
import {boats} from './boat-rules.js'
const cabin=(w,z0,z1,top,x=0)=>({x,z:(z0+z1)/2,w,d:z1-z0,base:0,top})
const boom=(w,z0,z1,base,top)=>({x:0,z:(z0+z1)/2,w,d:z1-z0,base,top})
const deck=type=>({x:0,z:0,w:boats[type].beam*.9,d:boats[type].length*.92,base:-1.4,top:.05,stand:true})
// B2092: a submarine that lies at the surface: the hull with its deck, and the tower.
const sub=(type,at,long)=>{const {beam:b,length:l}=boats[type];return [{x:0,z:0,w:b*.66,d:l*.84,base:-b*.55,top:b*.525+.4,stand:true},cabin(b*.36,at-long/2,at+long/2,b*.96+.4)]}
const bodies={
  kiil:[cabin(2.2,-2.1,2.1,2.5),boom(.6,2.1,5,1.4,2.6)],
  saask:[cabin(1.5,-1.7,1.2,2.5),boom(.4,1.2,4.7,1.4,2.4)],
  kiil5:[cabin(2.1,-2.7,2.3,2.7),boom(.6,2.3,6,1.6,2.9)],
  kotkas:[cabin(2.4,-3.6,3,3),boom(.8,3,7,1.8,3.6)],
  rib:[deck('rib')],kaater:[deck('kaater')],
  kala:[deck('kala'),{...cabin(1.9,.1,2.1,1.95)}],
  jaht:[deck('jaht'),{...cabin(1.6,-2.7,-.45,.85),stand:true}],
  vaatleja:sub('vaatleja',-1.95,2.1),aknalaev:sub('aknalaev',-.33,2.6),kuldkala:sub('kuldkala',.39,3.9),
  purje:[deck('purje'),{...cabin(1.5,-2.6,-.6,.8),stand:true}]
}
export const bodiesOf=type=>Object.hasOwn(bodies,type)?bodies[type]:[]
