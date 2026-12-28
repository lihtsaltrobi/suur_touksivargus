// B1982: whether the shadow of a thing can fall on anything in the picture. The sun's near map holds what stands round the player, and the
// camera sees the half of it: a car behind it with the sun behind too was drawn into the map in every picture, for nobody. What its ball
// darkens is the ball drawn along the light down to the lowest thing there; where all of that lies beyond one side of the picture, nothing
// that is seen asks the map there. Only for a map drawn anew for this very picture and read by nobody else. Pure numbers, no three.js.
const FROM=1.5,SIDE=.03 // room: metres, and of the distance (the smoothing moves the picture by less than a pixel; the map's soft edge)
export const shade={on:true,open:false,low:-Infinity,left:0,asked:0}
const side=new Float64Array(20),eye=new Float64Array(3),way=new Float64Array(3)
// planes: the picture's (three.js Frustum: normals inwards), its four sides and the near one; along: the way the light goes, of length 1.
// far: how long it can go at the most.
let far=0
export function open(planes,at,along,longest){
  shade.open=shade.on&&along.y<-.05;shade.left=shade.asked=0;if(!shade.open)return
  let n=0
  for(let i=0;i<6;i++){
    if(i===4)continue // (the far one: three.js r182 has it before the near one)
    const {normal:q,constant}=planes[i];side[n]=q.x;side[n+1]=q.y;side[n+2]=q.z;side[n+3]=constant;n+=4
  }
  eye[0]=at.x;eye[1]=at.y;eye[2]=at.z;way[0]=along.x;way[1]=along.y;way[2]=along.z;far=longest
}
export const close=()=>{shade.open=false}
export function lost({center:{x,y,z},radius}){
  if(!shade.open)return false
  shade.asked++
  const long=Math.min(far,Math.max(0,(y+radius-shade.low)/-way[1])),dx=x-eye[0],dy=y-eye[1],dz=z-eye[2]
  const r=radius+FROM+SIDE*(Math.sqrt(dx*dx+dy*dy+dz*dz)+long)
  for(let i=0;i<20;i+=4){
    const a=side[i]*x+side[i+1]*y+side[i+2]*z+side[i+3]
    if(a<-r&&a+(side[i]*way[0]+side[i+1]*way[1]+side[i+2]*way[2])*long<-r){shade.left++;return true}
  }
  return false
}
