// B1706: the rules of the sign atlas (sign-atlas.js): how many pixels a sign gets and where on a page it goes. Pure.

// A page of the atlas, in pixels; the empty border round every sign, so the smaller mipmaps of a far sign do not take
// in their neighbours' colours until it is a few pixels across.
export const PAGE={w:2048,h:1024},GAP=4
// The pixels a sign of w × h metres gets: as many as a 1080p screen shows of it from about 6 m (160 a metre; the 59°
// camera shows 950 px of a metre at 1 m), letters no taller than a sign 96 px high needs, and never wider than the
// 768 px every sign had before. A shop board of 4 × .55 m gets 640 × 88 instead of 768 × 106, a bay number of
// .62 m square 96 × 96 instead of 768 × 768. The bubbles over people (sprite), read close and few, get twice as many.
export const SIZE={perMetre:160,high:96,wide:768,least:8},SPRITE={perMetre:320,high:128,wide:768,least:8}
export function signPixels(w,h,sprite=false){
  const S=sprite?SPRITE:SIZE,k=Math.min(S.perMetre,S.high/h,S.wide/w)
  return [Math.max(S.least,Math.round(w*k)),Math.max(S.least,Math.round(h*k))]
}

// Whether a label has a picture letter (an emoji) in it: the atlas keeps only an ink and a board colour for a sign, so
// such a sign keeps a canvas of its own, in full colour (the election bus, the board of the day's photo).
export const inColour=label=>/[\u{1F000}-\u{1FAFF}\u2764]/u.test(label)

const up=(n,k)=>Math.ceil(n/k)*k
// A page's free room: shelves of one height each, filled from the left; a freed spot is used again by a sign that fits
// its shelf. Returns an empty packer for a page of w × h px.
export const packer=(w=PAGE.w,h=PAGE.h)=>({w,h,shelves:[],used:0})
// Room for w × h px (the sign without its border) on page p: {x, y, w, h, shelf} (x and y where the sign's own pixels
// start), or null when the page is full.
export function place(p,w,h){
  const W=up(w+2*GAP,4),H=up(h+2*GAP,8)
  if(W>p.w||H>p.h)return null
  // The lowest shelf that is high enough but not much higher, first a spot freed on it, then the room at its end.
  let best=null
  for(const s of p.shelves){
    if(s.h<H||s.h>up(H*1.3,8))continue
    const i=s.free.findIndex(f=>f.w>=W)
    if(i>=0||s.x+W<=p.w){if(!best||s.h<best.h)best=s}
  }
  if(!best){
    const y=p.shelves.reduce((m,s)=>Math.max(m,s.y+s.h),0)
    if(y+H>p.h)return null
    best={y,h:H,x:0,free:[]};p.shelves.push(best)
  }
  let x,width=W
  const i=best.free.reduce((k,f,j)=>f.w>=W&&(k<0||f.w<best.free[k].w)?j:k,-1)
  if(i>=0){
    // A freed spot: its left part, or all of it when what would be left is too narrow for anything.
    const f=best.free[i];x=f.x
    if(f.w-W>=16){f.x+=W;f.w-=W}else{width=f.w;best.free.splice(i,1)}
  }else{x=best.x;best.x+=W}
  p.used++
  return {x:x+GAP,y:best.y+GAP,w,h,W:width,shelf:best}
}
// Gives a spot back. A spot at the end of its shelf shortens the shelf; an empty top shelf goes.
export function unplace(p,r){
  const s=r.shelf,x=r.x-GAP
  p.used--
  if(x+r.W===s.x){
    s.x=x
    // Freed spots now at the end join it.
    for(let f;(f=s.free.find(f=>f.x+f.w===s.x));){s.x=f.x;s.free.splice(s.free.indexOf(f),1)}
  }else s.free.push({x,w:r.W})
  while(p.shelves.length&&!p.shelves.at(-1).x)p.shelves.pop()
}
// What share of the page's area is taken by shelves (for the debug numbers).
export const fill=p=>p.shelves.reduce((a,s)=>a+s.x*s.h,0)/(p.w*p.h)

// B1732: the changed parts of a page since it was last sent, one rectangle a shelf (its whole height, from the leftmost
// change to the rightmost): adds r's spot to the list. A shelf taken down and put up again otherwise is another one.
export function changed(list,r){
  const x=r.x-GAP,y=r.y-GAP,h=r.shelf.h,q=list.find(q=>q.y===y&&q.h===h)
  if(!q){list.push({x,y,w:r.W,h});return list}
  const end=Math.max(q.x+q.w,x+r.W)
  q.x=Math.min(q.x,x);q.w=end-q.x
  return list
}
