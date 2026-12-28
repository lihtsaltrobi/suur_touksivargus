// B2140: the wheel of what has no button of its own (LB held): where its places stand and which one the right stick points
// at. Pure; pad-wheel.js draws it, gamepad.js turns it.
export const slots=8 // on one page: more would lie too close for a thumb
export const pages=rows=>Math.max(1,Math.ceil(rows.length/slots))
export const onPage=(rows,page)=>rows.slice(page*slots,page*slots+slots)
// Place i of n: up is the first, then clockwise. x to the right, y down, from the middle, 1 at the rim.
export const place=(i,n)=>{const a=i/n*Math.PI*2;return {x:Math.sin(a),y:-Math.cos(a)}}
// The place the stick points at, or -1 while it rests: what was pointed at last stays then.
export function pointed(x,y,n,least=.55){
  if(!n||Math.hypot(x||0,y||0)<least)return -1
  const a=(Math.atan2(x,-y)+Math.PI*2)%(Math.PI*2)
  return Math.round(a/(Math.PI*2)*n)%n
}
export const step=(i,by,n)=>n?(i<0?(by>0?0:n-1):(i+by+n)%n):-1
