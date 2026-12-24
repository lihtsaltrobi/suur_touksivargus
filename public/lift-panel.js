// The buttons in a lift's car, whichever house it is in: which one is looked at. Pure (office-core-rules.js, mall-lift-rules.js).
// A panel {u,v,y,w,h} hangs on the wall at u and looks along +u; a button {v,y} is told from its middle, v to the right
// as one faces it (that is towards -v of the house).
export const reachOf=.2 // how near to a button's middle the look has to fall
// The button the look falls on: from (u,v,y) in the direction (du,dv,dy), y above the car's floor.
export function lookedOn(panel,buttons,u,v,y,du,dv,dy){
  if(du>-.05)return null
  const t=(panel.u-u)/du,pv=v+dv*t-panel.v,py=y+dy*t-panel.y
  let best=null,d=reachOf
  for(const b of buttons){const e=Math.hypot(pv+b.v,py-b.y);if(e<d){d=e;best=b}}
  return best
}
// How far behind the player at (u,v) the camera may stand inside the box, going out along (du,dv).
export function room({u0,u1,v0,v1},u,v,du,dv,gap=.14){
  const to=(d,lo,hi,s)=>d>1e-3?(hi-s)/d:d<-1e-3?(lo-s)/d:9
  return Math.max(.24,Math.min(to(du,u0+gap,u1-gap,u),to(dv,v0+gap,v1-gap,v)))
}
