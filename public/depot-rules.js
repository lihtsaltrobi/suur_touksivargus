// B1790: the yards of the emergency services (server/depots.json, tools/pack-depots.mjs): how large a parked vehicle is,
// where a row of them fits by a station, and which home is nearest. Pure: for the tool, depots.js, the server and the tests.
import {within} from './roadway.js'
import {distance} from './shapes.js'

export const kinds=['police','fire','ambulance']
export const sizes={police:[2.1,4.9],fire:[2.6,8.3],ambulance:[2.1,4.9]} // width and length of what stands there
export const GAP=1.3,MOST=3 // metres between two in a row; vehicles in a row
export const DRIVE=3.2 // width of the way out
// Local (u right, v ahead) of a vehicle at x,z heading a (its front looks along -sin a, -cos a).
export const toMap=(x,z,a,u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z-u*Math.sin(a)-v*Math.cos(a)]
// The nearest home of a kind to a point, {x,z,…}, or null.
export function nearestOf(homes,kind,x,z){
  let best=null,score=Infinity
  for(const h of homes)if(h.kind===kind){const d=Math.hypot(h.x-x,h.z-z);if(d<score){best=h;score=d}}
  return best
}
// A row of server/depots.json as an object.
export const homeOf=([kind,x,z,name,bays=[],out=null,pad=0])=>({kind,x,z,name,bays:bays.map(([x,z,a])=>({x,z,a})),out,pad})

const drivable=w=>w.width>=4&&!w.bridge&&!w.tunnel&&!w.passage
const boxOf=line=>{let [a,b,c,d]=[Infinity,-Infinity,Infinity,-Infinity];for(const [x,z] of line){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}return [a,b,c,d]}
const inBox=([a,b,c,d],x,z,r)=>x>a-r&&x<b+r&&z>c-r&&z<d+r
// Where up to MOST vehicles of home h stand: {bays:[[x,z,heading]], out:[x,z] the street point they leave by, pad} or null.
// map: {blocks, wet, rails, lots: lines; ways; posts: [x,z]}; taken: circles [x,z,r] of what stands already.
export function spotsOf(h,map,taken=[],reach=46){
  const [W,L]=sizes[h.kind],houses=map.blocks.map(line=>({line,box:boxOf(line)})),wet=map.wet.map(line=>({line,box:boxOf(line)}))
  const roads=map.ways.filter(w=>w.line.length>1).map(w=>({w,box:boxOf(w.line)}))
  const posts=[...map.posts.map(([x,z])=>[x,z,1.1]),...taken]
  const hits=(list,x,z,r)=>list.some(b=>inBox(b.box,x,z,r)&&(within(b.line,x,z)||distance(b.line,x,z)<r))
  const kerbs=(x,z,r)=>roads.some(({w,box})=>inBox(box,x,z,w.width/2+r)&&distance(w.line,x,z)<w.width/2+(w.width>=4?r:.2))
  const free=(x,z)=>!hits(houses,x,z,.9)&&!hits(wet,x,z,1.5)&&!map.rails.some(l=>distance(l,x,z)<3)&&!posts.some(([u,v,r])=>Math.hypot(u-x,v-z)<r+.3)&&!(h.entrance&&Math.hypot(h.entrance[0]-x,h.entrance[1]-z)<5)
  const own=houses.filter(b=>within(b.line,h.x,h.z)||distance(b.line,h.x,h.z)<12),walls=own.length?own:houses
  // The nearest point of a street that can be reached straight from x,z.
  const exit=(x,z,a)=>{
    let best=null
    for(const {w,box} of roads){
      if(!drivable(w)||!inBox(box,x,z,42))continue
      for(let i=1;i<w.line.length;i++){
        const [p,q]=w.line[i-1],[u,v]=w.line[i],dx=u-p,dz=v-q,f=Math.max(0,Math.min(1,((x-p)*dx+(z-q)*dz)/(dx*dx+dz*dz||1))),X=p+dx*f,Z=q+dz*f,d=Math.hypot(X-x,Z-z)
        if(d<42&&(!best||d<best.d))best={x:X,z:Z,d,half:w.width/2}
      }
    }
    if(!best||best.d<best.half+.5)return null
    const ux=(best.x-x)/best.d,uz=(best.z-z)/best.d
    if(ux*-Math.sin(a)+uz*-Math.cos(a)<.64)return null // more than 50° aside
    for(let s=0;s<best.d-best.half;s+=1)for(const o of [-DRIVE/2+.2,0,DRIVE/2-.2])if(!free(x+ux*s-uz*o,z+uz*s+ux*o))return null
    return best
  }
  const angles=new Set()
  for(const b of walls)if(distance(b.line,h.x,h.z)<40)for(let i=1;i<b.line.length;i++){
    const dx=b.line[i][0]-b.line[i-1][0],dz=b.line[i][1]-b.line[i-1][1]
    if(Math.hypot(dx,dz)>6)for(let k=0;k<4;k++)angles.add(Math.round((Math.atan2(dx,dz)+k*Math.PI/2)*20)/20)
  }
  if(!angles.size)for(let k=0;k<12;k++)angles.add(k*Math.PI/6)
  const seen=[];for(const a of angles){const n=Math.atan2(Math.sin(a),Math.cos(a));if(!seen.some(b=>Math.abs(Math.sin((n-b)/2))<.06))seen.push(n)}
  // From the station outwards. A shorter row close by is better than a full one at the far end of the block.
  const grid=[];for(let i=-reach;i<=reach;i+=2)for(let j=-reach;j<=reach;j+=2)grid.push([i,j,Math.hypot(i,j)])
  grid.sort((a,b)=>a[2]-b[2])
  let best=null
  for(const [i,j,far] of grid){
    const x=h.x+i,z=h.z+j
    if(far>reach||best&&far*.5>best.score)break
    if(!free(x,z)||kerbs(x,z,1.5))continue
    const wall=walls.length?Math.min(...walls.map(b=>distance(b.line,x,z))):0,base=far*.5+Math.max(0,wall-L/2-3)*.8
    for(let n=MOST;n;n--){
      const wide=n*W+(n-1)*GAP
      for(const a of seen){
        const score=base+(MOST-n)*5
        if(best&&score>=best.score)continue
        let ok=true
        for(let u=-wide/2-.3;ok&&u<=wide/2+.31;u+=(wide+.6)/Math.ceil(wide+.6))for(let v=-L/2-.3;v<=L/2+.31;v+=(L+.6)/Math.ceil(L+.6)){const [X,Z]=toMap(x,z,a,u,v);if(!free(X,Z)||kerbs(X,Z,1)){ok=false;break}}
        if(!ok)continue
        const out=exit(...toMap(x,z,a,0,L/2),a)
        if(out&&(!best||score+out.d*.15<best.score))best={score:score+out.d*.15,x,z,a,out,n}
      }
    }
  }
  if(!best)return null
  const {x,z,a,out,n}=best,bays=[]
  for(let k=0;k<n;k++){const [X,Z]=toMap(x,z,a,(k-(n-1)/2)*(W+GAP),0);bays.push([X,Z,a])}
  // Paved already when it lies on a mapped car park.
  return {bays,out:[out.x,out.z],pad:map.lots.some(l=>within(l,x,z))?0:1}
}
