// B1084: the torso group sits at the feet, but the legs hang from the hips at
// .91 m. Shift it so a lean or a roll turns it about the hips and the waist stays
// on the legs; the walk bob (position.y) is kept. Yaw alone moves nothing.
export const hipHeight=.91
export function hinge(body,h=hipHeight){
  const {x,y,z,w}=body.quaternion
  body.position.x=-h*2*(x*y-w*z)
  body.position.z=-h*2*(y*z+w*x)
  body.position.y+=h*2*(x*x+z*z)
}
// B1962: a sway to the sides about the hips, for one who sways by an angle only: set anew each frame, nothing adds up. The trunk
// of a swaying figure used to turn about its feet and slid 5 cm off its skirt or trousers.
export function sway(body,z){
  const {y}=body.rotation,off=hipHeight*Math.sin(z)
  body.rotation.z=z;body.position.x=off*Math.cos(y);body.position.z=-off*Math.sin(y)
}
