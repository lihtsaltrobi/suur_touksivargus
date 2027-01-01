// B986: the joints where roads change direction, from city.js; road-art.js draws them.
import {distance} from './shapes.js'
import {edges} from './road-joins.js'
import {flareAt} from './street-edge-rules.js'

// Close the joints where a road changes direction: at the corners of its
// own line, and where it carries on as the next way, as the pieces of a
// roundabout do. Otherwise the gaps show the pavement or grass underneath
// as spikes across the carriageway.
// B1746: which edges the pieces on both sides of a joint have (road-joins.js edges, at each piece's middle as
// road-art.js roads() asks them), as its bend runs from the one into the other.
// B2425: where a line turns by no more than MITRE its pieces are cut to one another across the corner, so that the asphalt, its lines and
// the pavements run on without a joint: for each node how far further on the piece before it ends, and the one after it starts
// earlier, a metre to the left of the line (street-job-rules.js); 0 where the pieces end square, as at a real corner, which bends() closes.
// room: how far to the sides something is laid. null where no node does.
const MITRE=12*Math.PI/180
export function mitres(line,room){
  let out=null
  for(let k=1;k<line.length-1;k++){
    const a=line[k][0]-line[k-1][0],b=line[k][1]-line[k-1][1],c=line[k+1][0]-line[k][0],d=line[k+1][1]-line[k][1],l=Math.hypot(a,b),m=Math.hypot(c,d)
    if(l<.1||m<.1)continue
    const turn=Math.atan2(a*d-b*c,a*c+b*d);if(Math.abs(turn)>MITRE||Math.abs(turn)<1e-4)continue
    const t=Math.tan(turn/2);if(Math.abs(t)*room>.45*Math.min(l,m))continue
    (out??=new Float64Array(line.length))[k]=t
  }
  return out
}
const swapped=b=>b&16|(b&1)<<1|(b&2)>>1|(b&4)<<1|(b&8)>>1
// cut: the nodes of each way whose pieces are cut to one another (mitres()).
export function* bends(t,surface,cut=new Map()){
  const away=([x,z],[u,v])=>{const len=Math.hypot(u-x,v-z);return len<.1?null:[(u-x)/len,(v-z)/len]}
  const here=([x,z])=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<165
  const ends=new Map(),forked=new Set((t.forks||[]).map(f=>f.key))
  for(const way of t.ways){
    yield
    const {line,width}=way,run=[0]
    for(let k=1;k<line.length;k++)run.push(run[k-1]+Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]))
    // The edges of the piece next to node k, on the line before it (-1) or after it (+1).
    const beside=(k,dir)=>{const len=run[dir<0?k:k+1]-run[dir<0?k-1:k];return edges(way,run[k]+dir*len/Math.max(1,Math.ceil(len/10))/2)}
    const met=cut.get(way)
    for(let k=1;k<line.length-1;k++){
      if(met?.[k])continue
      const from=away(line[k-1],line[k]),to=away(line[k],line[k+1])
      if(from&&to&&here(line[k]))surface.bend(line[k],from,to,width,way,beside(k,-1)&beside(k,1),way.flare&&[flareAt(way,run[k],-1),flareAt(way,run[k],1)],run[k])
    }
    for(const [a,b] of [[0,1],[line.length-1,line.length-2]]){
      const out=line.length>1&&away(line[a],line[b])
      // A fork's node is drawn by its entry patch.
      if(!out||!here(line[a])||forked.has(line[a].map(v=>v.toFixed(1)).join(',')))continue
      const key=line[a].map(v=>v.toFixed(1)).join(',')
      if(!ends.has(key))ends.set(key,[])
      ends.get(key).push({out,way,width,start:a===0,run:run[a],edges:beside(a,a?-1:1),flare:way.flare&&[flareAt(way,run[a],-1),flareAt(way,run[a],1)]})
    }
  }
  // Pair the ends at a node that run on most nearly straight. A way that
  // ends there without a partner joins another road, and its lane markings
  // stop at that road's edge.
  // B1764: of any widths: where a street changed its width at the node, the outer wedge of the bend stayed open and
  // both ends' lines were cut off as at a side street.
  const trims=new Map()
  for(const [key,list] of ends){
    yield
    const [x,z]=key.split(',').map(Number)
    const open=[...list]
    for(;;){
      let best=null,straight=-.05
      for(let i=0;i<open.length;i++)for(let j=i+1;j<open.length;j++){
        const dot=open[i].out[0]*open[j].out[0]+open[i].out[1]*open[j].out[1]
        if(dot<straight){straight=dot;best=[i,j]}
      }
      if(!best)break
      const [a,b]=[open[best[0]],open[best[1]]]
      const width=Math.min(a.width,b.width),slim=a.width<b.width?a.way:b.way
      // B1746: the narrower one widens to the other there (street-edge-rules.js), seen as the bend runs.
      const thin=a.width<b.width?a:b,flare=thin.flare&&(thin===a?a.start:!b.start)?[...thin.flare].reverse():thin.flare
      surface.bend([x,z],a.out.map(v=>-v),b.out,width,a.way.bridge?a.way:slim,(a.start?swapped(a.edges):a.edges)&(b.start?b.edges:swapped(b.edges)),flare,slim===a.way?a.run:b.run)
      open.splice(best[1],1);open.splice(best[0],1)
    }
    for(const {way,start} of open){
      let reach=0
      for(const w of t.ways)if(w!==way&&distance(w.line,x,z,.5)<.5)reach=Math.max(reach,w.width/2+.3)
      if(!trims.has(way))trims.set(way,[0,0])
      trims.get(way)[start?0:1]=reach
    }
  }
  return trims
}
