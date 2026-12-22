// B1735: the height under something that stands: a car at a red light and the four spots under its wheels, a walker who
// stops at a window. Asked again only once it has moved a hair, comes from another height, or the ground has changed
// (`ground`, a count the city raises whenever a tile's height, streets or decks do). The same answer otherwise: it
// goes by nothing else (streets.js footing()). It holds numbers only, no tile.
// B1837: slack: metres it may move before it is asked again, for what is seen from afar (slackAt()).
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
