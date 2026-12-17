// Fictional premises on vacant plots beside streets in the bundled map (B1058).
// Local +z faces the road. Map pins, interaction and respawn all use the same
// pavement point 2.6 m beyond the front wall, looking away from the building.
function site(name,cx,cz,angle,w,d,h){
  const at=v=>({x:cx+Math.sin(angle)*v,z:cz+Math.cos(angle)*v})
  return {name,cx,cz,angle,w,d,h,door:at(d/2),...at(d/2+2.6),a:angle-Math.PI,y:.1}
}
export const hospital=site('Haigla · Vana-Kalamaja',209.62,-720.27,1.3541,12,10,7.8)
export const armory=site('Relvapood',-947.31,-1536.73,2.4518,9,7,4.2)
export const shelter=site('Varjupaik',-1428.09,-2776.39,.8522,11,8,4.7)
export const services=[hospital,armory,shelter]
