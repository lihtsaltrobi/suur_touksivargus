// B1982: the little of three.js's math the pure street code needs, the same numbers to the bit, so that a tile worker
// (tile-worker.js) lays streets without loading three.js.
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function smoothstep(x,min,max){
  if(x<=min)return 0
  if(x>=max)return 1
  x=(x-min)/(max-min)
  return x*x*(3-2*x)
}
// A colour written as 0xrrggbb, linear as T.Color has it: {r,g,b}. Kept: a tile lays thousands of pieces in a few colours.
const linear=c=>c<.04045?c*.0773993808:Math.pow(c*.9478672986+.0521327014,2.4)
const shades=new Map()
export function shade(hex){
  let c=shades.get(hex)
  if(!c)shades.set(hex,c={r:linear((hex>>16&255)/255),g:linear((hex>>8&255)/255),b:linear((hex&255)/255)})
  return c
}
