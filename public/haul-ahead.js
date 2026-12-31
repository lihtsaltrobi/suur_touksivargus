// B2116: the road before a lorry: where one is so many metres further on, by the lines of the map (town tiles' ways). Pure, for haul-life.js
// (what stands on the road, the escort car) and the tests. Headings as everywhere: a looks along (−sin a, −cos a).
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),drives=w=>w.width>=4&&w.line?.length>1&&!w.bridge&&!w.tunnel&&!w.passage
const heading=(dx,dz)=>Math.atan2(-dx,-dz)
// The nearest road that goes the way of a: {way, i: segment, dir: 1 or −1 along its line, x, z, d}.
export function on(ways,x,z,a,most=9){
  let best=null
  for(const way of ways)if(drives(way))for(let i=1;i<way.line.length;i++){
    const [ax,az]=way.line[i-1],[bx,bz]=way.line[i],ux=bx-ax,uz=bz-az,l2=ux*ux+uz*uz;if(l2<.01)continue
    const k=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/l2)),px=ax+ux*k,pz=az+uz*k,d=Math.hypot(px-x,pz-z);if(d>most||best&&d>=best.d)continue
    const off=wrap(heading(ux,uz)-a),dir=Math.abs(off)<.8?1:Math.abs(off)>Math.PI-.8?-1:0;if(dir)best={way,i,dir,x:px,z:pz,d}
  }
  return best
}
// {x, z, a: the heading there, width} on the middle of the road `metres` further, or null where the lines end before that.
export function ahead(ways,x,z,a,metres){
  let q=on(ways,x,z,a),left=metres;if(!q)return null
  let {way,i,dir}=q,at=[q.x,q.z],face=a
  for(let guard=0;guard<400;guard++){
    const end=way.line[dir>0?i:i-1],l=Math.hypot(end[0]-at[0],end[1]-at[1])
    if(l>.01)face=heading(end[0]-at[0],end[1]-at[1])
    if(l>=left)return {x:at[0]+(l?(end[0]-at[0])/l*left:0),z:at[1]+(l?(end[1]-at[1])/l*left:0),a:face,width:way.width}
    left-=l;at=end;i+=dir
    if(i<1||i>=way.line.length){
      // On to the road that goes on most nearly straight.
      let next=null;for(const w of ways)if(w!==way&&drives(w))for(const e of [0,w.line.length-1]){
        const n=w.line[e];if(Math.hypot(n[0]-at[0],n[1]-at[1])>2.5)continue
        const m=w.line[e?e-1:1],turn=Math.abs(wrap(heading(m[0]-n[0],m[1]-n[1])-face));if(turn<.9&&(!next||turn<next.turn))next={way:w,i:e?e:1,dir:e?-1:1,turn}
      }
      if(!next)return null
      way=next.way;i=next.i;dir=next.dir
    }
  }
  return null
}
// Beside the road there: d metres to the right of one who drives (less than nothing: to the left).
export const aside=(q,d)=>({...q,x:q.x+Math.cos(q.a)*d,z:q.z-Math.sin(q.a)*d})
