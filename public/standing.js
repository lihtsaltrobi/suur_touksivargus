// B1735: the height under something that stands: a car at a red light and the four spots under its wheels, a walker who
// stops at a window. Asked again only once it has moved a hair, comes from another height, or the ground has changed
// (`ground`, a count the city raises whenever a tile's height, streets or decks do). The same answer otherwise: it
// goes by nothing else (streets.js footing()). It holds numbers only, no tile.
// B1837: `ground` is the count of the tile it stands on (serials()), so a tile built ahead does not ask for all again.
// B1837: slack: metres it may move before it is asked again, for what is seen from afar (slackAt()).
// B1837: a count for each tile (its middle x, z), raised when its height, streets or decks are new: of(x,z) answers that of
// the tile a point lies on.
export function serials(){
  const by=new Map(),at=(x,z)=>Math.round(x/300)*65536+Math.round(z/300)
  return {raise(x,z){const k=at(x,z);by.set(k,(by.get(k)||0)+1)},of:(x,z)=>by.get(at(x,z))||0}
}
// Whether one of the changes [version, x, z] (a tile's middle) after version `since` lies by one of a way's legs.
export function changedBy(changes,since,legs){
  for(let i=changes.length-1;i>=0;i--){
    const c=changes[i];if(c[0]<=since)break // they come in order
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
