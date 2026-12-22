// B1732: how much of what is new may be sent to the graphics card in one frame (first-draw.js). Pure.
// Measured on a Radeon 780M (dev/first-draw.mjs): a finished tile came to its first picture with 40 to 60 new
// geometries at once, 215 to 300 buffers of 5 to 10 MB, 750 to 1150 vertex array calls and up to 8 MB of textures.
// Ms of the processor for one new thing: its own share, each buffer (made, bound, its place in the vertex arrays of the
// picture's and the shadow's programs) and the copying of its bytes to the graphics process.
export const COST={thing:.06,buffer:.018,perMB:.35}
export const cost=({buffers=0,bytes=0})=>COST.thing+COST.buffer*buffers+COST.perMB*bytes/1048576
// The most ms of them in one frame, which follows the last one after ms: more in a slow frame, where they are a small
// part of it anyway, or a tile would stand waiting for seconds at ten frames a second.
export const BUDGET=1.5
export const budget=ms=>Math.min(6,Math.max(BUDGET,ms*.05))
// Whether a finished tile has waited for its things long enough, after ms and so many pictures: a frame that stood
// still does not count as waiting, and with no pictures at all (another room) it stands without them in the end.
export const tooLong=(ms,pictures)=>ms>2000&&pictures>60||ms>10000
// Whether one more of ms still goes this frame after n things of sum ms: the first always, so a big one goes alone.
export const fits=(sum,ms,n,most=BUDGET)=>n===0||sum+ms<=most
// A street walker's own model is sent ahead of its use from this far (m): past the end of every band in which it takes
// over from the plain figure (lod-rules.js walker: cap 70, band 10), by some seconds of driving.
export const AHEAD=110
// A box round the changed parts [x,y,w,h] of a texture when they are many, else the parts themselves: each part is an
// upload of its own.
export function parts(list,most=12){
  if(list.length<=most)return list
  let x0=Infinity,y0=Infinity,x1=0,y1=0
  for(const [x,y,w,h] of list){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+w);y1=Math.max(y1,y+h)}
  return [[x0,y0,x1-x0,y1-y0]]
}
