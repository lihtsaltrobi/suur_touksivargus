// B2378: the market of Kärdla, in the yard of the pavilions behind the square (kardla-place.js turg1–7): three stalls of islanders with made-up names towards
// Hiiu street, open by the city's clock as in Kuressaare (island-market-rules.js), their wares in shop-rules.js. Pure.
import {size,hours} from './island-market-rules.js'
export const square={x:-113657,z:48790,a:-.657}
const c=Math.cos(square.a),s=Math.sin(square.a)
export const at=(u,v)=>({x:square.x+u*c+v*s,z:square.z-u*s+v*c})
// like: whose crates and barrels stand beside it (island-market.js).
const stall=(id,who,look,like,u,colours,line)=>({id,who,look,like,...at(u,0),a:square.a,colours,line,front:{...at(u,size.front),a:square.a},seller:{...at(u,-.95),a:square.a+Math.PI}})
export const stalls=[
  stall('lest','Kalur Peedu Lest','madis','suits',-5,[0x2f6b4f,0xeef1f2],'Lest on ühelt poolt valge, teiselt poolt ka hea.'),
  stall('leib','Pagar Ella Kama','vaike','talu',0,[0xb5752a,0xf6ead0],'Hiiu leib on nii tihe, et parvlaevas küsitakse lisatasu.'),
  stall('moos','Hoidise-Helgi','alma','mesi',5,[0x7d2f52,0xf3e4ea],'Rabarber kasvab ise. Mina ainult keedan.')]
export const open=minutes=>minutes>=hours[0]&&minutes<hours[1]
export const nearest=(q,reach=1.5)=>{let best=null,d=reach;for(const o of stalls){const m=Math.hypot(q.x-o.front.x,q.z-o.front.z);if(m<d){d=m;best=o}}return best}
export const near=(x,z,r=90)=>Math.hypot(x-square.x,z-square.z)<r
