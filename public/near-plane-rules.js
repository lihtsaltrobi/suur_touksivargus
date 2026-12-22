// B1748, B1791: how near the camera begins to see. The depth buffer's step grows with the square of the distance and
// shrinks with the near plane: from 5 cm it is 1.2 cm at 100 m and 7.5 cm at 250 m, so a picture a centimetre before its
// board, or a sill on its wall, flickered through from about 90 m. From 20 cm every step is four times finer. So the
// usual camera behind the player, with nothing close to it, begins at 20 cm; in first person, in a room or a cabin, or
// with a wall beside the camera it stays at 5 cm. Pure, for near-plane.js and the tests.
export const NEAR={close:.05,open:.2,
  // Metres round the camera that must be clear: the near plane's corner is up to 2.2 times as far as its middle (the
  // widest view, 75°, on a 2.4:1 screen).
  room:.45,
  body:1.4, // from the player's chest: nearer than this the camera is at the eyes, on a bonnet or against a back
  wait:.25} // seconds it must have been clear before the plane moves out again; it moves in at once
// How far a near plane at `near` metres reaches to its corner, for a view fov degrees high.
export const corner=(near,fov,aspect)=>near*Math.sqrt(1+Math.tan(fov*Math.PI/360)**2*(1+aspect*aspect))
// The depth buffer's step (24 bits) at a distance, in metres.
export const stepAt=(distance,near)=>distance*distance/(near*2**24)
// The near plane for this frame. s: {since: when something was last close}, kept by the caller. inside: a room, a cabin
// or first person; body: metres to the player's chest; blocked: a wall or a car within NEAR.room; now: seconds.
export function nearFor(s,{inside,body,blocked},now){
  if(inside||blocked||body<NEAR.body)s.since=now
  return now-s.since>=NEAR.wait?NEAR.open:NEAR.close
}
