// Minigame markers stand at real places around the city. A manifest's `at` keeps the
// office frame, metres along and across the Toompuiestee frontage, so `along` turns a
// world point into that pair and `spot` turns it back.
const s=Math.SQRT1_2
export const spot=([u,v])=>({x:(u-v)*s,z:(u+v)*s})
export const along=(x,z)=>[+((x+z)*s).toFixed(2),+((z-x)*s).toFixed(2)]
// A frame turned by `a` about its origin, the way a Three.js group with rotation.y=a places children.
export function frame(x0,z0,a){
  const c=Math.cos(a),n=Math.sin(a)
  return {x:x0,z:z0,a,
    world:(x,z)=>({x:x0+x*c+z*n,z:z0-x*n+z*c}),
    local:(X,Z)=>{const x=X-x0,z=Z-z0;return {x:x*c-z*n,z:x*n+z*c}}}
}
// True when the world point belongs to the 300 m tile centred on (tx,tz).
export const owns=(tx,tz,x,z)=>Math.round(x/300)*300===tx&&Math.round(z/300)*300===tz
