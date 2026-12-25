// B1982: how much of the first picture goes to the graphics card at a time (portions.js). Pure, so node tests can ask.
// things: how many not drawn before one portion has; most: with no more time than this (ms) for a portion the next is
// twice as large, with more than slow half as large.
export const size={first:12,least:4,most:192,quick:60,slow:250}
export const next=(things,took)=>took<size.quick?Math.min(size.most,things*2):took>size.slow?Math.max(size.least,things>>1):things
// The longest the loading screen waits for it (ms): then the rest is drawn at once, as it was before.
export const longest=12000
// One go at the picture. sent(): a portion has been drawn, with left things over; back(took): the card is done with it.
export function portions(){
  const s={things:size.first,room:size.first,left:0,rounds:0,since:0,over:false}
  return {
    state:s,
    // Whether the frame may draw now. busy: the card is still at the last portion.
    may(now,busy){
      s.since||=now
      if(s.over||now-s.since>longest){s.over=true;return true}
      if(busy)return false
      s.room=s.things;s.left=0
      return true
    },
    // Whether a thing not drawn before still fits into this portion.
    take(){
      if(s.over)return true
      if(s.room>0){s.room--;return true}
      s.left++;return false
    },
    back(took){s.rounds++;if(!s.left)s.over=true;else s.things=next(s.things,took)}
  }
}
