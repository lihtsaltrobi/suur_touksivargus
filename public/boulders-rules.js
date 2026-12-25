// B2006: where the stones of a bank of boulders lie (shore-rules.js STONY). Pure, from the place alone, so every browser has the
// same ones. They belong to the water's edge: from a few metres out in the shallows to where the waves throw them, thickest
// at the line itself and never out on the land behind.
import {STONY} from './shore-rules.js'
// step: the grid they are picked from (metres); out, up: how far from the line into the water and onto the land;
// size: across, the biggest by the water; tones: granite greys and one red one.
export const BANK={step:2,out:2.5,up:8,share:.9,size:[.55,1.9],tones:[0x8d8b86,0x7c7d80,0x9a968e,0x86776f]}
const hash=(i,j,k)=>{let h=Math.imul(i|0,0x27d4eb2d)^Math.imul(j|0,0x165667b1)^Math.imul(k,0x9e3779b1);h=Math.imul(h^h>>>15,0x85ebca6b);h^=h>>>13;return (h>>>0)/4294967296}
export const stony=(x0,z0)=>STONY.some(([a,b,c,d])=>a<x0+300&&c>x0&&b<z0+300&&d>z0)
// The stones of the 300 m tile whose west/north edge is x0,z0. shore(x,z): metres to the water's line, below 0 in the water,
// null where it is not known; open(x,z,r): nothing else stands there. Each {x,z,size,flat,tone,turn}.
export function boulders(x0,z0,shore,open=()=>true){
  const out=[],s=BANK.step
  for(const [a,b,c,d] of STONY)
    for(let i=Math.ceil(Math.max(a,x0)/s);i*s<Math.min(c,x0+300);i++)for(let j=Math.ceil(Math.max(b,z0)/s);j*s<Math.min(d,z0+300);j++){
      const x=(i+hash(i,j,1)*.8-.4)*s,z=(j+hash(i,j,2)*.8-.4)*s
      if(!(x>=x0&&x<x0+300&&z>=z0&&z<z0+300))continue
      const at=shore(x,z)
      if(at==null||at<-BANK.out||at>BANK.up)continue
      const near=at<0?1+at/BANK.out*.5:1-at/BANK.up
      if(hash(i,j,3)>BANK.share*Math.sqrt(near))continue
      const size=BANK.size[0]+(BANK.size[1]-BANK.size[0])*hash(i,j,4)**1.6*(.45+.55*near)
      if(open(x,z,size/2))out.push({x,z,size,flat:.55+.3*hash(i,j,5),tone:Math.floor(hash(i,j,6)*BANK.tones.length),turn:hash(i,j,7)*Math.PI*2})
    }
  return out
}
