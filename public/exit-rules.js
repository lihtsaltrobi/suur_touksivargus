// B1152 (M083): on which side of a vehicle one gets in and out, where there is room. Pure rules.
// Where one who gets out of v {x,z,a} stands: the first free of the driver's side (first: -1 left, 1 right), the other
// side, behind and in front; {x, z, side}, side 0 at the ends. Null when it is walled in all round.
// beside, end: how far from its middle, to a side and past either end. free(x,z): nothing stands there.
export function exitSpot(v,beside,end,free,first=-1){
  const s=Math.sin(v.a),c=Math.cos(v.a)
  // right: to the right of the nose, ahead: along it (a figure at a=0 looks along -z).
  const at=(right,ahead)=>[v.x+right*c-ahead*s,v.z-right*s-ahead*c]
  for(const [right,ahead,side] of [[first*beside,0,first],[-first*beside,0,-first],[0,-end,0],[0,end,0]]){
    // Half way there too: past a thin fence against the door is not out of the car.
    const [x,z]=at(right,ahead),[mx,mz]=side?at(right*.82,ahead):at(right,ahead*.92)
    if(free(x,z)&&free(mx,mz))return {x,z,side}
  }
  return null
}
// The door one goes in by: that on the side one stands at (right: metres to the right of its middle), or the other one
// when only that has room. free(side): somebody can stand at that door.
export function doorSide(right,free=()=>true){
  const side=right>0?1:-1
  return free(side)||!free(-side)?side:-side
}
