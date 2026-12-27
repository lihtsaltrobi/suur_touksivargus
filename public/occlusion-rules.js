// B1349: a wall that hides what is behind it (occlusion.js), as facade-walls.js notes it.
export function edge([x,z],[u,v],bottom,top,width){
  return {x,z,tx:(u-x)/width,tz:(v-z)/width,width,bottom,top}
}
