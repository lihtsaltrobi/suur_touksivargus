// B1735: the height under something that stands: a car at a red light and the four spots under its wheels, a walker who
// stops at a window. Asked again only once it has moved a hair, comes from another height, or the ground has changed
// (`ground`, a count the city raises whenever a tile's height, streets or decks do). The same answer otherwise: it
// goes by nothing else (streets.js footing()). It holds numbers only, no tile.
// B1837: `ground` is the count of the tile it stands on (serials()), so a tile built ahead does not ask for all again.
// B1837: slack: metres it may move before it is asked again, for what is seen from afar (slackAt()).
// B1837: a count for each tile (its middle x, z), raised when its height, streets or decks are new: of(x,z) answers that of
// the tile a point lies on.
// B1982: raises: how many there have been and where the last of them were, the n-th in place n%64, for one who keeps heights of
// many places and forgets only those of the tiles that are new (lamps.js).
export const raises={n:0,x:new Float64Array(64),z:new Float64Array(64)}
export function serials(){
  const by=new Map(),at=(x,z)=>Math.round(x/300)*65536+Math.round(z/300)
  return {raise(x,z){const k=at(x,z),i=raises.n++&63;raises.x[i]=x;raises.z[i]=z;by.set(k,(by.get(k)||0)+1)},of:(x,z)=>by.get(at(x,z))||0}
}
// B1982: the box [min x, max x, min z, max z] in which a way along these legs asks for houses (city.js walls.along()).
export function reachOf(legs){
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  for(let i=0;i<legs.length;i++){
    const {from,to,width}=legs[i],r=width/2+4
    minX=Math.min(minX,from[0]-r,to[0]-r);maxX=Math.max(maxX,from[0]+r,to[0]+r);minZ=Math.min(minZ,from[1]-r,to[1]-r);maxZ=Math.max(maxZ,from[1]+r,to[1]+r)
  }
  return [minX,maxX,minZ,maxZ]
}
// Whether a house, fence or stall counts there: not what is small, nor doors. box: as above.
export const inReach=(b,[minX,maxX,minZ,maxZ])=>!(b.key||(b.line?b.minX>maxX||b.maxX<minX||b.minZ>maxZ||b.maxZ<minZ:Math.max(b.w,b.d)<1.5||b.x-b.w-b.d>maxX||b.x+b.w+b.d<minX||b.z-b.w-b.d>maxZ||b.z+b.w+b.d<minZ))
// The box round a tile's own ground and all of its houses, which may stand out over its edge; was: the one it had before.
export function groundOf(t,was){
  let [minX,maxX,minZ,maxZ]=was||[t.x-150,t.x+150,t.z-150,t.z+150]
  for(const b of t.solids||[]){
    if(b.key||!b.line&&Math.max(b.w,b.d)<1.5)continue
    const r=b.w+b.d
    if(b.line){minX=Math.min(minX,b.minX);maxX=Math.max(maxX,b.maxX);minZ=Math.min(minZ,b.minZ);maxZ=Math.max(maxZ,b.maxZ)}
    else{minX=Math.min(minX,b.x-r);maxX=Math.max(maxX,b.x+r);minZ=Math.min(minZ,b.z-r);maxZ=Math.max(maxZ,b.z+r)}
  }
  return [minX,maxX,minZ,maxZ]
}
const apart=(a,b)=>a[0]>b[1]||a[1]<b[0]||a[2]>b[3]||a[3]<b[2]
// Whether one of the changes [version, x, z] (a tile's middle) after version `since` lies by one of a way's legs. B1982: a
// change with its groundOf() counts only where that meets the way: the houses of the next tile seldom stand by it, and to plan
// all the ways round them again was the most a walker costs.
export function changedBy(changes,since,legs){
  let reach=null
  for(let i=changes.length-1;i>=0;i--){
    const c=changes[i];if(c[0]<=since)break // they come in order
    if(c[3]&&apart(c[3],reach??=reachOf(legs)))continue
    for(let k=0;k<legs.length;k++){
      const a=legs[k].from,b=legs[k].to
      if(Math.abs(a[0]-c[1])<270&&Math.abs(a[1]-c[2])<270||Math.abs(b[0]-c[1])<270&&Math.abs(b[1]-c[2])<270)return true
    }
  }
  return false
}
// The name of the tile (i, j) in the city's list, 'i,j', made once: every height asks for it, thousands of times a frame.
const names=new Map()
export function tileKey(i,j){
  const n=i*65536+j
  let k=names.get(n)
  if(k===undefined)names.set(n,k=[i,j].join(','))
  return k
}
export function standing(heightAt){
  let ground=-1,x=NaN,z=NaN,from=NaN,height=0
  return (g,X,Z,y,heading,slack=0)=>{
    // Starting out (no height yet) it goes by the heading as well.
    if(!Number.isFinite(y))return heightAt(X,Z,y,heading)
    if(slack&&g===ground&&(y===height||y===from)&&(X-x)*(X-x)+(Z-z)*(Z-z)<slack*slack)return height
    if(g!==ground||X!==x||Z!==z||y!==from){height=heightAt(X,Z,y,heading);ground=g;x=X;z=Z;from=y}
    return height
  }
}
// B1982: the heights last asked for, by the exact spot and height they were asked from: a dozen modules ask for the ground
// under the player in every frame, and whoever stands still asks the same again in the next. ask(x,z,y): the height;
// ground(): the count that is another one once any tile's ground is; forget(): all of them, now and then (city.js).
const SLOTS=1024,ANY=-1e300 // ANY: asked without a height of one's own
export function recent(ask,ground){
  const kept=new Float64Array(SLOTS*4).fill(NaN)
  let count=NaN
  const height=(x,z,y)=>{
    const now=ground(),from=y??ANY
    if(now!==count){count=now;kept.fill(NaN)}
    const i=((Math.imul(x*512|0,73856093)^Math.imul(z*512|0,19349663)^Math.imul(from*64|0,83492791))>>>9&SLOTS-1)*4
    if(kept[i]===x&&kept[i+1]===z&&kept[i+2]===from)return kept[i+3]
    const h=ask(x,z,y)
    kept[i]=x;kept[i+1]=z;kept[i+2]=from;kept[i+3]=h
    return h
  }
  height.forget=()=>{count=NaN}
  return height
}
// How it lies there (ground-contact-rules.js lie), from the four heights under it: at(x,z) asks one.
export function lying(lie){
  let ground=-1,x=NaN,z=NaN,yaw=NaN,from=NaN,lies=null
  return (g,type,X,Z,a,y,at,slack=0)=>{
    if(slack&&lies&&g===ground&&Math.abs(a-yaw)<.12&&(X-x)*(X-x)+(Z-z)*(Z-z)<slack*slack)return lies
    if(g!==ground||X!==x||Z!==z||a!==yaw||y!==from){lies=lie(type,X,Z,a,at);ground=g;x=X;z=Z;yaw=a;from=y}
    return lies
  }
}
// B1837: how far something d metres from the player may move on one answer: not at all near by, where every kerb and
// slope shows, up to 1.2 m from 110 m on, where the few centimetres it can be off by are not seen.
export const slackAt=d=>d>40?Math.min(1.2,.2+(d-40)/70):0
