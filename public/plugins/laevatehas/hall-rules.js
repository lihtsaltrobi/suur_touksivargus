// B2091: the great hall of the submarine yard: sizes and places, pure, for the room (hall.js, index.js) and the tests. x to the right, z towards the
// water, metres from the middle; one comes in by the small door in the +z wall. The ship stands on the slip with its bow to the great gate.
export const hall={X:17,Z:14,H:12,
  ship:{x:3,z:-.6,keel:1.05},            // the ship's middle line, and how high its lowest point stands
  gate:{x:3,half:4,top:8.6},door:{x:-11,half:.75},
  office:{x0:-17,x1:-10.4,z0:-14,z1:2.6,floor:3.6,top:7.1},stairs:{x:-15.9,half:.95,z0:2.6,z1:10.6},
  desk:{x:-13.1,z:-3.4},board:{x:1.5,y:7.4,w:11,h:5.2},
  spawn:{x:-11,z:11.6,a:0},crane:10.4}
export const officeDesk={x:-14.9,z:-3.4,r:2.6}
// The floor: the hall, the stairs along the left wall and the office over the stores.
export function floor(x,z){
  const {office:o,stairs:s}=hall
  if(x<o.x1&&z<=o.z1)return o.floor
  if(x<s.x+s.half&&z<s.z1)return Math.min(o.floor,Math.max(0,o.floor*(s.z1-z)/(s.z1-s.z0-.25)))
  return 0
}
// Where the staff stand: at work by the hull of half width r, or waiting by the benches. a: which way they look (0 = -z).
export const workAt=(i,r)=>[{x:hall.ship.x-r-.62,z:-3.6,a:-Math.PI/2},{x:hall.ship.x+r+.62,z:1.4,a:Math.PI/2},{x:hall.ship.x-r-.62,z:3.4,a:-Math.PI/2}][i%3]
export const waitAt=i=>[{x:-7.2,z:-8.6,a:Math.PI-.6},{x:-5.6,z:-9.2,a:Math.PI+.2},{x:-8.6,z:-7.2,a:Math.PI-1}][i%3]
export const guestAt={x:-6.8,z:8.4,a:Math.PI-.9}
export const nearShip=(q,r,long)=>Math.abs(q.x-hall.ship.x)<r+2&&Math.abs(q.z-hall.ship.z)<long/2+1&&q.y<1
