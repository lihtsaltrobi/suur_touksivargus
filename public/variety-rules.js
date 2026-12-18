// B1335: no sound effect twice the same. Each kind of sound has a handful of variants, spread evenly over its
// pitch, loudness and brightness; a shuffled bag deals them so that every variant comes round before one comes
// again and never the same twice in a row, and a little random jitter keeps even a variant from repeating
// exactly. Pure, for sound.js, suspension.js and the tests. The phone's chime and the speech blip are left
// alone: a signal is meant to be known at once.

// How far each kind may stray: pitch and brightness as a share up or down, loudness as a share down or up.
export const spreads={
  thud:{pitch:.1,level:.15,bright:.2},
  boom:{pitch:.12,level:.1,bright:.25},
  shot:{pitch:.07,level:.1,bright:.12},
  pop:{pitch:.06,level:.12,bright:.15},
  clang:{pitch:.05,level:.15,bright:.1},
  shatter:{pitch:.08,level:.15,bright:.1},
  bark:{pitch:.12,level:.15,bright:.15},
  horn:{pitch:.025,level:.1,bright:0},
  thunder:{pitch:.2,level:.2,bright:.35},
  thump:{pitch:.1,level:.12,bright:.2},
  knock:{pitch:.12,level:.15,bright:.2},
  creak:{pitch:.15,level:.15,bright:.15},
}
export const variants=5,jitter=.25
// A random source: Math.random, or a seeded one for the tests.
export function random(seed){
  if(seed==null)return Math.random
  let s=(Math.abs(Math.floor(seed))%2147483646)+1
  return ()=>(s=s*48271%2147483647)/2147483647
}
// A bag of the variant numbers in a shuffled order, its first never the one dealt last.
function fill(n,last,rnd){
  const bag=Array.from({length:n},(_,i)=>i)
  for(let i=n-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
  if(n>1&&bag[0]===last)[bag[0],bag[n-1]]=[bag[n-1],bag[0]]
  return bag
}
// The dealer: next(kind) gives {n, pitch, level, bright} as factors round 1 (n: the variant number).
export function dealer(rnd=Math.random){
  const bags=new Map(),last=new Map()
  return function next(kind){
    const s=spreads[kind]
    if(!s)return {n:0,pitch:1,level:1,bright:1}
    let bag=bags.get(kind)
    if(!bag?.length)bags.set(kind,bag=fill(variants,last.get(kind),rnd))
    const n=bag.shift();last.set(kind,n)
    // Variant n sits at an even step from -1 to 1 on each axis, the axes in different orders so that the
    // highest is not also the loudest; the jitter moves it a quarter of a step at most.
    const at=k=>((n*k)%variants)/(variants-1)*2-1,j=()=>(rnd()*2-1)*jitter/(variants-1)*2
    return {n,pitch:1+s.pitch*(at(1)+j()),level:1+s.level*(at(2)+j()),bright:1+s.bright*(at(3)+j())}
  }
}
