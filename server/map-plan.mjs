// B2162: the big map's drawing (public/map-ground.js) of 7 × 7 tiles, as /plan/i,j: streets, houses, water, woods, rails and
// the names of streets, from the bundled archives. Everything is in tenths of a metre from the middle of the square, each
// line as its first point and the steps from it, so that it packs well.
//   {r:[[class,…line]], h:[[height in m,…ring]], w:[[ring,…]], s:[[x0,x1,z0,z1]], t:[line], g:[[x,z,wide]] rows of 10 m cells,
//    k:'1010…' which of the tiles are known (the rest is the country map's), n:[[x,z,name,width in m,angle in degrees]]}
import {SIDE,CELL} from '../public/landcover-rules.js'
import {wayClass} from '../public/map-ground-rules.js'

const GREEN=new Set(['1','2','3','8']) // landcover-rules.js: forest, scrub, meadow, park
export const flat=(line,x,z)=>{
  const out=[];let a=0,b=0
  for(const p of line){const u=Math.round((p[0]-x)*10),v=Math.round((p[1]-z)*10);if(out.length&&u===a&&v===b)continue;out.push(u-a,v-b);a=u;b=v}
  return out
}
// The rows of a tile's green cells as [x,z,wide], in metres from the middle of the square.
export function greenRows(grid,x,z){
  const out=[]
  for(let r=0;r<SIDE;r++)for(let c=0;c<SIDE;c++)if(GREEN.has(grid[r*SIDE+c])){const from=c;while(c<SIDE&&GREEN.has(grid[r*SIDE+c]))c++;out.push([x-150+from*CELL,z-150+r*CELL,(c-from)*CELL])}
  return out
}
// Where no land cover is at hand: the cells round which trees stand close (greenery.json.gz), as the same rows. trees: [dx,dz,…]
// from the tile's middle.
export function woodRows(trees,x,z){
  const n=new Uint8Array(SIDE*SIDE);for(let k=0;k<trees.length;k+=2){const c=Math.floor((trees[k]+150)/CELL),r=Math.floor((trees[k+1]+150)/CELL);if(c>=0&&r>=0&&c<SIDE&&r<SIDE)n[r*SIDE+c]++}
  let grid='';for(let r=0;r<SIDE;r++)for(let c=0;c<SIDE;c++){let s=0;for(let a=Math.max(0,r-1);a<=Math.min(SIDE-1,r+1);a++)for(let b=Math.max(0,c-1);b<=Math.min(SIDE-1,c+1);b++)s+=n[a*SIDE+b]>0;grid+=s>=6?'1':'0'}
  return greenRows(grid,x,z)
}
// One name a street in the square: at the middle of its longest piece, along it.
function named(ways,x,z){
  const best=new Map()
  for(const {name,width,line} of ways)if(name&&width>=4)for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[u,v]=line[i],d=Math.hypot(u-a,v-b),had=best.get(name)
    if(!had||width>had[3]+1||d>had[5]&&width>=had[3]-1){let t=Math.atan2(v-b,u-a)*180/Math.PI;if(t>90)t-=180;if(t<=-90)t+=180;best.set(name,[Math.round((a+u)/2-x),Math.round((b+v)/2-z),name,Math.max(width,had?.[3]||0),Math.round(t),d])}
  }
  return [...best.values()].map(q=>q.slice(0,5))
}
// from: {tile(i,j) → {ways,blocks} or null, sea, ponds, rails, trams, cover: (i,j) → list or grid or null}
export async function plan(i,j,from){
  const x=i*300,z=j*300,out={r:[],h:[],w:[],s:[],t:[],g:[],k:'',n:[]},ways=[],seen=new Set()
  const once=k=>!seen.has(k)&&seen.add(k)
  for(let v=j-3;v<=j+3;v++)for(let u=i-3;u<=i+3;u++){
    const [tile,ponds,cover]=await Promise.all([from.tile(u,v),from.ponds(u,v),from.cover(u,v)]),sea=from.sea(u,v),X=u*300,Z=v*300
    out.k+=tile||sea?.length?1:0
    for(const w of tile?.ways||[])if(w.line.length>1&&!w.under&&once(w.line.length+'|'+w.line[0]+'|'+w.line.at(-1))){ways.push(w);out.r.push([wayClass(w.width),...flat(w.line,x,z)])}
    for(const b of tile?.blocks||[])if(b.line?.length>2&&once('h'+b.line.length+b.line[0]+b.line[1]))out.h.push([Math.round(b.h||6),...flat(b.line,x,z)])
    for(const [a,b,c,d] of sea||[])out.s.push([X+a-x,X+b-x,c-z,d-z].map(q=>Math.round(q)))
    for(const rings of ponds||[])out.w.push(rings.map(r=>flat(r.reduce((l,q,k)=>(k%2?l.at(-1).push(q):l.push([q]),l),[]),x,z)))
    for(const l of [...from.rails(u,v)||[]].map(q=>q.line||q))if(once('t'+l.length+l[0]+l.at(-1)))out.t.push(flat(l,x,z))
    out.g.push(...cover?greenRows(cover,X-x,Z-z):woodRows(from.trees(u,v)||[],X-x,Z-z))
  }
  out.n=named(ways,x,z)
  return out
}
