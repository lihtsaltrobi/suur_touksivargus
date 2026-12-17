export const recharge=8000
export function popPoint(p){
  return {x:p.x-6*Math.sin(p.a),z:p.z-6*Math.cos(p.a),y:p.y+1}
}
export function caught(q,at){
  return q.room==='city'&&!q.chill&&!q.away&&!q.ride&&!q.seat&&Math.hypot(q.x-at.x,q.z-at.z,q.y+1-at.y)<3.15
}