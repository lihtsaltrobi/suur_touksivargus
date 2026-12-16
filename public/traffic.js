// A traffic car's lap on one street segment: out on one lane, back on the
// other, joined at each end by a half circle so the car turns around
// instead of flipping in place.
//
// Positions are in the segment's own frame: d runs along the segment from 0
// to len and side is the offset to the right of the centre line. dir is the
// unit travel direction in the same frame.
export function lap(len,lane,speed,turnSpeed=speed*.45){
  const bend=Math.PI*lane/turnSpeed,leg=len/speed,total=2*(leg+bend)
  const turn=(t,d,sign)=>{
    const q=Math.PI*t/bend
    return {d:d+sign*lane*Math.sin(q),side:sign*lane*Math.cos(q),dir:[sign*Math.cos(q),-sign*Math.sin(q)]}
  }
  return function(time){
    let t=((time%total)+total)%total
    if(t<leg)return {d:t*speed,side:lane,dir:[1,0]}
    t-=leg
    if(t<bend)return turn(t,len,1)
    t-=bend
    if(t<leg)return {d:len-t*speed,side:-lane,dir:[-1,0]}
    return turn(t-leg,0,-1)
  }
}
