// B1782: Tartu's Kaarsild, the footbridge over the Emajõgi by the town hall square: one concrete arch down its middle, a
// walkway on each side of it and railings along the edges. Pure numbers and rules, for the server (its ways and deck, server/geo.mjs),
// the drawing (kaarsild-art.js), the game (kaarsild.js) and the tests. Metres; heights above sea unless it says otherwise.
// From the Estonian Wikipedia's article: the arch spans 57.4 m, is 1.08 m wide and 8 m high, each walkway is 3.15 m wide.
// From OpenStreetMap: the two ends and the outline, 7.8 m wide. What is judged by eye from pictures is marked (est.).
const from=[117728,114817.5],to=[117782.5,114789.6] // the town hall's end and the Ülejõe end, game x,z
export const long=Math.hypot(to[0]-from[0],to[1]-from[1])
const ux=(to[0]-from[0])/long,uz=(to[1]-from[1])/long
export const heading=Math.atan2(ux,uz) // solid()'s turn that lays a box's d along the bridge
export const ends=[36.51,36.46] // the ground at the two ends (dtm-1, as in bridge-decks.json)
export const deck={half:3.88,walk:3.15,rise:.7,rim:.12,slab:.3} // rise: of its middle over its ends (est.)
export const arch={span:57.4,width:1.08,high:8,thick:.84} // thick: how deep the arch's beam is (est.)
export const beam={width:.8,high:.85} // the wall between the walkways that ties the arch's feet together (est.)
export const block={high:1.8,out:1} // the blocks at the arch's feet: over the deck's end, and how far past it (est.)
export const hangers={count:13,along:.4,across:.55} // every 4.1 m (est.)
export const railing={high:1.1,at:3.78,thick:.1,post:2} // (est.)
export const posts={high:1.3,along:.5,across:.7,at:4.06} // the stone posts at the railings' ends (est.)
export const middle=deck.half-.25-deck.walk/2 // of a walkway, sideways from the bridge's line

export const world=(s,v)=>({x:from[0]+ux*s-uz*v,z:from[1]+uz*s+ux*v})
export const local=(x,z)=>{const dx=x-from[0],dz=z-from[1];return {s:dx*ux+dz*uz,v:dz*ux-dx*uz}}
export const centre=world(long/2,0)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),chord=s=>ends[0]+(ends[1]-ends[0])*clamp(s/long,0,1)
// The deck s metres from the town hall's end: an even curve from bank to bank.
export const deckAt=s=>{const f=clamp(s/long,0,1);return chord(s)+deck.rise*4*f*(1-f)}
export const beamTop=s=>deckAt(s)+beam.high
// The arch: a parabola between its two feet on the tie beam. Its thickness is measured across it, so more of it lies
// over a point where it is steep.
const foot=(long-arch.span)/2
const slope=s=>arch.high*4*(1-2*(s-foot)/arch.span)/arch.span
const axis=s=>{const t=(s-foot)/arch.span;return chord(s)+beam.high+arch.high*4*t*(1-t)}
const half=s=>arch.thick/2*Math.sqrt(1+slope(s)**2)
export const archTop=s=>axis(s)+half(s)
export const archUnder=s=>axis(s)-half(s)
const blockTop=chord
// Where the arch's back rises out of the block at its foot.
export const blockEnd=(()=>{let a=0,b=8;for(let k=0;k<40;k++){const m=(a+b)/2;if(archTop(m)<blockTop(m)+block.high)a=m;else b=m}return b})()
// The height one walks at on top, from the end of one block to the end of the other.
export const topAt=s=>s<=blockEnd||s>=long-blockEnd?blockTop(s)+block.high:archTop(s)
export const hangerAt=k=>foot+arch.span*(k+1)/(hangers.count+1)
export const hangerSpots=Array.from({length:hangers.count},(_,k)=>hangerAt(k))

// ---- For the server: the deck as a measured line (grades.js) and the paths over it.
export const deckLine=()=>Array.from({length:15},(_,k)=>{const s=long*k/14,q=world(s,0);return [q.x,q.z,Math.round(deckAt(s)*1000)/1000]})
const same=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.4,point=(s,v)=>{const q=world(s,v);return [q.x,q.z].map(n=>Math.round(n*10)/10)}
const sides=[-middle,middle],aside=.35,fork=4.9 // aside: how far from their line people walk on the side where the two in love stand (B1784); how far before the bridge its path parts in two
// The map has one path over the middle, where the arch stands: here it parts in two before the bridge and each half has its
// own walkway. ways: a tile's. Anything else comes back as it was.
export function parted(ways){
  if(!ways?.some(w=>w.line?.some(p=>same(p,from)||same(p,to))))return ways
  return ways.flatMap(w=>{
    const a=w.line[0],b=w.line.at(-1)
    if(w.bridge&&(same(a,from)&&same(b,to)||same(a,to)&&same(b,from)))return sides.map(v=>({...w,width:3,...v>0&&{aside},line:[point(0,v),point(long,v)]}))
    for(const [end,s] of [[from,0],[to,long]]){
      const first=same(a,end),last=same(b,end)
      if(w.bridge||!first&&!last)continue
      // From the bridge outwards: on to its first bend, or to the fork where that is further.
      const line=first?w.line:w.line.toReversed(),l=Math.hypot(line[1][0]-end[0],line[1][1]-end[1]),f=fork/l
      const at=l<=fork+1?line[1]:[0,1].map(k=>Math.round((end[k]+(line[1][k]-end[k])*f)*10)/10)
      const rest=at===line[1]?line.slice(1):[at,...line.slice(1)]
      return [...rest.length>1?[{...w,line:first?rest:rest.toReversed()}]:[],...sides.map(v=>({...w,width:3,line:[at,point(s,v)]}))]
    }
    return [w]
  })
}

// ---- What one stands on and walks into, as solids (shapes.js) with heights over the game's own zero (datum metres above sea).
// base: what lies lower passes under it: a boat and a swimmer under all of it, a walker on the tie beam under the arch.
export function solids(datum=0){
  const out=[],c=Math.cos(heading),sn=Math.sin(heading)
  const put=(s0,s1,v,w,topOf,base,more={})=>{
    // roof: the whole curve's, not only within the box: a foot's breadth past its end one stands on the next.
    const q=world((s0+s1)/2,v),roof=(x,z)=>topOf(local(x,z).s)-datum
    let h=-Infinity;for(let k=0;k<=8;k++)h=Math.max(h,topOf(s0+(s1-s0)*k/8)-datum)
    out.push({x:q.x,z:q.z,w,d:s1-s0,h,a:heading,c,s:sn,base:base-datum,roofAt:roof,kaarsild:true,...more})
  }
  const low=Math.min(...ends)-1.2
  // The arch in lengths that lie over each other, so whoever walks up it is always on the next one already.
  const first=-block.out,last=long+block.out,n=Math.round((last-first)/2),step=(last-first)/n,lap=1
  for(let k=0;k<n;k++){
    const a=first+step*k,b=a+step,solid=a<foot+1.5||b>long-foot-1.5
    put(Math.max(first,a-lap),Math.min(last,b+lap),0,arch.width,topAt,solid?low:Math.min(archUnder(a),archUnder(b)),{part:'arch'})
  }
  put(0,long,0,beam.width,beamTop,low,{part:'beam'})
  for(const s of hangerSpots)if(archUnder(s)>beamTop(s)+.3)put(s-hangers.along/2,s+hangers.along/2,0,hangers.across,archUnder,low,{part:'hanger'})
  for(const v of [-railing.at,railing.at])for(let k=0;k<14;k++)put(long*k/14,long*(k+1)/14,v,railing.thick,s=>deckAt(s)+railing.high,low,{part:'railing'})
  for(const v of [-posts.at,posts.at])for(const s of [-posts.along/2,long+posts.along/2])put(s-posts.along/2,s+posts.along/2,v,posts.across,s=>deckAt(s)+posts.high,low,{part:'post'})
  return out
}

// ---- The walk over the arch. y: the feet over the sea. {s, up} on it, or null.
export function onArch(x,z,y){
  const {s,v}=local(x,z)
  if(Math.abs(v)>arch.width/2+.34||s<-block.out-.34||s>long+block.out+.34)return null
  return Math.abs(y-topAt(s))<.45?{s,up:topAt(s)-deckAt(s)}:null
}
const pause=1800,near=7 // a jump on the way may last so long (ms); near a foot is within so many metres of it
// Follows one walker: spot is onArch()'s answer now. Gives 'top' the first time they stand past the middle on a walk from one
// foot, 'over' at the other foot, else ''. Whoever comes off the arch begins again.
export function walk(state,spot,now){
  if(!spot){if(state.from&&now-state.at>pause)state.from=0;return ''}
  if(state.from&&now-state.at>pause)state.from=0
  state.at=now
  const side=spot.s<near?-1:spot.s>long-near?1:0
  if(!state.from){if(side){state.from=side;state.top=false}return ''}
  if(!state.top&&(spot.s-long/2)*state.from<0){state.top=true;return 'top'}
  if(side===-state.from&&state.top){state.from=side;state.top=false;return 'over'}
  if(side===state.from)state.top=false
  return ''
}
// The police: mostly nobody minds. Now and then an officer comes to the foot of the arch: a word the first time, a small
// fine for whoever was told a short while ago. roll: 0..1.
export const police={chance:.15,again:.5,memory:10*60000,fine:20}
export function minded(roll,now,warned){
  const known=warned!=null&&now-warned<police.memory
  return roll>=(known?police.again:police.chance)?'':known?'fine':'warning'
}
export const words={
  first:'Kaarsilla kaar ületatud! Nüüd oled päris tartlane.',
  warning:'Politsei: „Kaarel ei turnita. Seekord jääb hoiatuseks.“',
  fine:n=>'Politsei: „Ma ju ütlesin!“ Trahv €'+n,
  told:'Kaarelt alla, palun!'
}
