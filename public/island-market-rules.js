// B2276: Kuressaare's market on the square before the old market house (Tallinna 5, "Turg" on its wall; photographs on Wikimedia Commons:
// "Kuressaare turuhoone.IMG 0032", "Kuressaare Market building"). Four stalls of islanders with made-up names; they sell food for the hand
// and for the pantry as the game's other small shops do (shop-rules.js, paid as 'shop'), nothing one could earn with. Pure.
// Between the first two the door of the eatery in the long house stays free. The square's own frame: u across it, v from the market house to the street (© OpenStreetMap contributors, the houses round it the Land Board's).
export const square={x:-130595,z:131228.3,a:.4335,u0:-7,u1:4.9,v0:-16.5,v1:15.5}
const c=Math.cos(square.a),s=Math.sin(square.a)
export const at=(u,v)=>({x:square.x+u*c+v*s,z:square.z-u*s+v*c})
export const size={table:[2.7,.8],high:.9,front:1}
const stall=(id,who,look,u,v,colours,line)=>{const side=u<0?1:-1,q=at(u,v),f=at(u+side*size.front,v),b=at(u-side*.95,v),a=square.a+side*Math.PI/2;return {id,who,look,u,v,...q,a,colours,line,front:{...f,a},seller:{...b,a:a+Math.PI}}}
export const stalls=[
  stall('mesi','Mesinik Meelis Taru','arvo',-4.7,-8.4,[0xe0a92e,0xf3ead2],'Mesi on kadakast, mesilane on naabrilt.'),
  stall('suits','Kalur Ruudi Räim','madis',-4.7,-1.4,[0x2f5f86,0xeef1f2],'Suitsutatud täna. Aura järgi leiad üles.'),
  stall('talu','Talumemm Leida Pung','vaike',-4.7,4.2,[0xa5352f,0xf1e9dc],'Munad on nii värsked, et kana veel otsib.'),
  stall('paju','Astelpaju-Aino','alma',2.5,6.6,[0x4f8a45,0xf4efdf],'Astelpaju teeb näo hapuks ja tuju heaks.')]
// Open by the city's clock (clock.js cityMinutes), like a market: from the morning until the evening.
export const hours=[7*60,20*60]
export const open=minutes=>minutes>=hours[0]&&minutes<hours[1]
export const nearest=(q,reach=1.5)=>{let best=null,d=reach;for(const o of stalls){const m=Math.hypot(q.x-o.front.x,q.z-o.front.z);if(m<d){d=m;best=o}}return best}
export const near=(x,z,r=90)=>Math.hypot(x-square.x,z-square.z)<r
