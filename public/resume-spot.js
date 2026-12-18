import {inside} from './city.js'
import {nearby} from './shoulder.js'

// Match the clearance for walking, including open storeys and sloping roofs.
// Only a wall enclosing the restored player can trigger a move.
export function blocked(walls,x,y,z,r){
  return walls.some(b=>(!b.base||y+1.9>b.base)&&b.h>y+.32&&inside(b,x,z,r)&&(b.roofAt?.(x,z)??b.h)>y+.32)
}
// dry (B1482, a chosen start): standing in the sea or a pond counts as blocked too.
export function freeLanding(p,town,solids,props,vehicles,dry=false){
  if(!blocked(solids,p.x,p.y,p.z,.32)&&!(dry&&town.water(p.x,p.z)))return
  const walls=nearby(solids,p.x,p.z,121),obstacles=props.concat(vehicles())
  // Search from the saved door outwards. Leave enough room to step
  // away, including when a second building touches the first one.
  for(let r=.75;r<=120;r+=r<12?.75:2){
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a)
      if(!town.current(x,z)?.built||town.water(x,z))continue
      const y=town.height(x,z,p.y)+.09
      if(!blocked(walls,x,y,z,.85)&&!obstacles.some(b=>inside(b,x,z,.75)))return {x,y,z}
    }
  }
}
