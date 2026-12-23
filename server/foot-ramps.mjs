// B1892: the pavement or path that goes on from the end of a footbridge standing over the ground there: a bridge on a
// viaduct ends in the air (its OSM way does, the pavement goes on along the ramp), beside a road's embankment, or was
// raised over the road under it. The path comes down as a narrow deck of its own (grades.js kind deck, foot): along the
// viaduct at the height of its road for as long as it runs beside it, else on a slope, until it meets the ground. Pure:
// what is known of the map comes in as functions.
const long=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]),same=(p,q)=>Math.abs(p[0]-q[0])<.06&&Math.abs(p[1]-q[1])<.06
const STEP=2
// The slopes tried, the gentlest first; one a wheelchair manages, then a steep path, then a stair's.
export const slopes=[1/14,1/10,1/8,1/6,1/4,1/2.5],gentle=1/8,most=220
export const isPath=w=>!w.bridge&&!w.passage&&w.width<4&&w.line?.length>1

// The way down from p at height top (metres above sea) on every path that goes on from it, at a slope no steeper than
// `slope`. ways(p): the ways with a point at p, each once. base(x,z): the ground. own(way,p): the height of a way that
// rides a measured deck at p, or null. deck(x,z): the height of the road deck the bridge came along, or null away from
// it. Returns [{way, width, line:[[x,z,h],…]}], [] where the paths are at that height already, or null: it would come to a
// carriageway, or to its last point, still in the air.
export async function descend(p,top,slope,{ways,base,own=()=>null,deck=()=>null}){
  const out=[],used=new Set(),todo=[{p,h:top,gone:0}]
  while(todo.length){
    const {p:from,h:start,gone}=todo.pop(),here=await ways(from),arms=[]
    for(const w of here){
      if(w.bridge||w.passage)continue
      const h=await own(w,from)
      if(w.width>=4){if(Math.abs((h??await base(...from))-start)>.3)return null;continue}
      if(h!=null||!isPath(w))continue
      w.line.forEach((q,k)=>{if(same(q,from))for(const line of [w.line.slice(k),w.line.slice(0,k+1).reverse()])if(line.length>1)arms.push({w,line})})
    }
    for(const {w,line} of arms){
      const id=[line[0],line[1]].map(q=>q.map(v=>v.toFixed(1)).join()).sort().join(' ')
      if(used.has(id))continue
      // Down along it to where it lands, meets another way or ends: {pts, k the point it got to, h, s, landed}.
      const lay=async slope=>{
        const pts=[[...from,start]]
        let h=start,s=gone
        for(let k=1;k<line.length;k++){
          const [a,b]=[line[k-1],line[k]],l=long(a,b),n=Math.max(1,Math.ceil(l/STEP))
          for(let e=1;e<=n;e++){
            const x=a[0]+(b[0]-a[0])*e/n,z=a[1]+(b[1]-a[1])*e/n,g=await base(x,z),d=await deck(x,z)
            s+=l/n
            h=Math.max(h-slope*l/n,d==null?-Infinity:Math.min(d,h))
            pts.push([x,z,h<=g+.03?g:h])
            if(h<=g+.03)return {pts,k,h:g,s,landed:true}
          }
          if(s>most)return null
          const met=(await ways(b)).filter(o=>o!==w&&!o.passage)
          if(met.length||k===line.length-1)return {pts,k,h,s,met}
        }
      }
      let r=await lay(slope)
      if(!r)return null
      // One that lands by itself takes the gentlest slope on which it still does, however steep another has to be.
      if(r.landed)for(const v of slopes){if(v>=slope)break;const q=await lay(v);if(q?.landed){r=q;break}}
      for(let k=1;k<=r.k;k++)used.add([line[k-1],line[k]].map(q=>q.map(v=>v.toFixed(1)).join()).sort().join(' '))
      if(!r.landed){
        // Where other ways meet it they go down from there too; a carriageway has to be at this height.
        const b=line[r.k]
        if(r.k===line.length-1&&!r.met.some(o=>!o.bridge))return null
        // Another bridge that begins on the ground here.
        for(const o of r.met)if(o.bridge&&r.h-await base(...b)>.3&&await own(o,b)==null)return null
        todo.push({p:b,h:r.h,gone:r.s})
      }
      out.push({way:w,width:w.width,line:r.pts})
    }
  }
  return out
}
// The way down on the slope that does it on the fewest paths, the gentlest of those, at most `steepest`; the steep ones
// only where no gentle one gets down. Or null.
export async function wayDown(p,top,map,steepest=slopes.at(-1)){
  let best=null
  // Along the road deck first; where the path comes to a road before the deck is down, straight down.
  if(map.deck){
    const {deck,...plain}=map
    for(const slope of slopes.filter(v=>v<=steepest)){const found=await descend(p,top,slope,map);if(found)return found}
    map=plain
  }
  for(const slope of slopes){
    if(slope>steepest||best&&slope>gentle)break
    const found=await descend(p,top,slope,map)
    if(found&&(!best||found.length<best.length))best=found
    if(best?.length<2)break
  }
  return best
}
// A piece as a line of the tile's grades: a deck a little wider than the path, which the path rides from its end to its
// end (abut) though it goes on. It starts a hand's breadth back on the bridge, so the point they share is on both.
export function rampLine({width,line},id){
  const keep=[line[0]]
  for(let k=1;k<line.length;k++){
    const a=keep.at(-1),b=line[k],c=line[k+1]
    if(c){
      const l=long(a,b),m=long(a,c),f=m?l/m:0
      if(m<24&&Math.hypot(a[0]+(c[0]-a[0])*f-b[0],a[1]+(c[1]-a[1])*f-b[1])<.03&&Math.abs(a[2]+(c[2]-a[2])*f-b[2])<.02)continue
    }
    keep.push(b)
  }
  const [a,b]=keep,l=long(a,b)||1,total=keep.reduce((s,p,k)=>k?s+long(keep[k-1],p):0,0)
  keep[0]=[a[0]-(b[0]-a[0])*.05/l,a[1]-(b[1]-a[1])*.05/l,a[2]]
  return {kind:'deck',foot:true,default:true,id,name:'path',width:+(width+.6).toFixed(1),blend:[0,0],abut:[Math.ceil(total),Math.ceil(total)],line:keep.map(([x,z,h])=>[+x.toFixed(2),+z.toFixed(2),+h.toFixed(2)])}
}
