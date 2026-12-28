// B2064: the hall of Maakler Mõnus (office.js): its size, windows and who sits where. Pure, for the room and the tests.
// x to the right and z towards the street, metres from the middle. A person looks along -sin a, -cos a; a chair stands
// the other way round (its front is its +z), so it is placed at a+PI.
const R=Math.PI/2
export const hall={
  X:11,Z:9,H:6.2, // half width, half depth, height
  door:{half:1.35,top:3.7},
  street:{from:4.2,to:9.6,sill:.45,top:4.7}, // the windows beside the door, both sides alike
  west:[-8,-2.6], // the great window behind the broker, from z to z
  model:{x:0,z:.2,r:2},
  lounge:{x:-7,z:4.9},
  desk:{x:6.4,z:4.6}, // the reception
  meet:{side:5.6,front:-3.7,gap:[7.7,9.1],table:{x:8.3,z:-6.3}},
  columns:[[-4.6,2.7],[4.6,2.7],[-4.6,-3],[4.6,-3]],
  spawn:{x:0,z:6.4,a:0}
}
const sit=(x,z,a,sit)=>({x,z,a,sit})
const {x:lx,z:lz}=hall.lounge,{x:tx,z:tz}=hall.meet.table
export const seats={
  desk:{x:-7.6,z:-5.3},
  agent:sit(-8.65,-5.3,-R,-.31),
  chairs:[-.75,.75].map(d=>sit(-6.4,-5.3+d,R,-.36)), // the clients, facing the broker over the desk
  lounge:[sit(lx+.5,lz+1.62,0,-.42),sit(lx-.5,lz-1.62,Math.PI,-.42)],
  meeting:[-.8,0,.8].flatMap(u=>[sit(tx+u,tz-.92,Math.PI,-.36),sit(tx+u,tz+.92,0,-.36)]),
  reception:{x:hall.desk.x+.95,z:hall.desk.z,a:R}
}
// Where E opens the listings: between the clients' chairs.
export const ask={x:-6,z:-5.3,r:2.7}
