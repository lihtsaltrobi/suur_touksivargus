// B959: a multi-storey car park, simplified: concrete decks with a dark gap over each, laid round the house the map
// has there, and a blue P above its longest side. B2009: where it can, it stands open: the ground floor is a floor of
// cars between posts, and the storeys over it, their roof and their underside are drawn here (parking-house-rules.js).
import {T,box,sign,piece} from './art.js'
import {late} from './build-steps.js'
import {within} from './roadway.js'
import {terrain} from './streets.js'
import {replaces} from './landmark-rules.js'
import {openHouse,postsOf,storeysOf,openSolids,OPEN} from './parking-house-rules.js'
import {footprintSamples} from './contact-rules.js'

// The outlines of the open ones, whose ground is asphalt (car-parks.js).
export function* parkingHouses(t){
  const floors=[]
  for(const b of t.openParks||[]){
    if(late())yield
    // On its highest ground, so that there is headroom on all of a sloping floor; the posts reach down to the lowest.
    const open=openHouse(t,b),ground=footprintSamples(b.line).map(q=>terrain(t,...q)),y=Math.max(...ground)
    house(t,b,y,open.storeys,open.clear,y-Math.min(...ground))
    t.solids.push(...openSolids(b.line,y,b.h,open));floors.push(b.line)
  }
  for(const [dx,dz,levels] of t.parking?.h||[]){
    if(late())yield
    const x=t.x+dx/10,z=t.z+dz/10,b=t.blocks?.find(b=>b.h>3.5&&within(b.line,x,z))
    if(!b||t.openParks?.includes(b)||t.marks?.length&&replaces(t.marks,b.line))continue // B2004: a landmark with a garage in it is no car park
    house(t,b,b.ground??terrain(t,...b.line[0]),storeysOf(b.h,levels),0)
  }
  return floors
}
// clear: how high the open ground floor is, 0 for a closed one; drop: how far the ground falls under it.
function house(t,b,y,n,clear,drop=0){
  const line=b.line,storey=b.h/n,high=b.h-clear
  const turn=line.reduce((s,p,k)=>k?s+line[k-1][0]*p[1]-p[0]*line[k-1][1]:0,0)>0?1:-1
  let longest=null
  for(let k=1;k<line.length;k++){
    const [a,c]=line[k-1],[u,v]=line[k],len=Math.hypot(u-a,v-c);if(len<.4)continue
    const at=[(a+u)/2,(c+v)/2],angle=-Math.atan2(v-c,u-a),out=[(v-c)/len*turn,-(u-a)/len*turn]
    if(clear)box(t.g,0xb9b7b0,at[0],y+clear+high/2+.025,at[1],len+.3,high+.05,.44).rotation.y=angle
    else box(t.g,0xb9b7b0,at[0],y+b.h/2-.1,at[1],len+.3,b.h+.3,.44).rotation.y=angle
    for(let s=clear?1:0;s<n;s++)box(t.g,0x23282e,at[0],y+s*storey+storey*.62,at[1],Math.max(.2,len-.7),storey*.42,.5).rotation.y=angle
    if(!clear)for(let d=-len/2+6;d<len/2-3;d+=6)box(t.g,0xa9a7a0,at[0]+(u-a)/len*d,y+b.h/2,at[1]+(v-c)/len*d,.45,b.h,.6).rotation.y=angle
    if(!longest||len>longest.len)longest={len,at,out}
  }
  if(!longest)return
  if(clear){
    for(const [x,z,angle] of postsOf(line))box(t.g,0xa9a7a0,x,y+(b.h-drop-.4)/2,z,OPEN.post,b.h+drop+.4,.6).rotation.y=angle
    piece(t.g,slabs(line,y+b.h-.1,y+clear),0xa3a19a)
  }
  const {at,out}=longest,face=Math.atan2(out[0],out[1]),sx=at[0]+out[0]*.5,sz=at[1]+out[1]*.5
  box(t.g,0x1d5fb8,sx,y+b.h+1,sz,2.6,2.6,.3).rotation.y=face
  for(const d of [-1,1])sign(t.g,'P',sx+out[0]*d*.17,y+b.h+1,sz+out[1]*d*.17,2.4,2.4,'#1d5fb8','#ffffff').rotation.y=face+(d<0?Math.PI:0)
}
// The roof over the outline at height top, facing up, and the ceiling of the open floor at under, facing down.
function slabs(line,top,under){
  const pts=line.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)),pos=[],nor=[]
  for(const tri of T.ShapeUtils.triangulateShape(pts,[])){
    const [p,q,r]=tri.map(i=>pts[i]),up=(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)>0?[p,r,q]:[p,q,r]
    for(const [y,n,list] of [[top,1,up],[under,-1,[up[0],up[2],up[1]]]])for(const c of list){pos.push(c.x,y,c.y);nor.push(0,n,0)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  return geo
}
