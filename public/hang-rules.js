// B1104 (M019): hanging from an edge. A climber whose hands reach a roof's or a wall's edge takes hold of it and hangs
// there, the hands on the edge and the feet down the face: when there is no room on top to pull up onto, when Space is
// let go of on the way up, or when a jump or a fall at a wall comes up to its edge. Space pressed again pulls up onto
// the top (climb-rules.js mantle), S lets go and he drops down the face, which a fall from that low never hurts.
// Pure rules for movement.js, sync.js and the tests.
const mix=(a,b,t)=>a+(b-a)*t
// reach: the edge over the feet while hanging (the arms straight up); low..high: how far over the feet an edge is
// caught from the air; safe: a drop from hanging (feet reach lower) no higher than this does no harm.
export const hang={reach:2.05,low:1.55,high:2.3,safe:4.5,rise:1}
// Whether an edge rise metres over the feet is caught by someone in the air going up at vy (m/s) or falling.
export const catches=(rise,vy)=>rise>=hang.low&&rise<=hang.high&&vy<=hang.rise
// Where the feet hang below an edge `top` high.
export const hangY=top=>top-hang.reach
// What a hanging player does with the keys: up is a new press of Space (the one that brought him up does not count),
// down is S. up wins when both are held.
export function hold(state,jump,back){
  const ready=state.ready||!jump
  if(jump&&ready)return {...state,ready,act:'up'}
  if(back)return {...state,ready,act:'drop'}
  return {...state,ready,act:null}
}
// A let-go drop of `drop` metres to the ground does no harm.
export const safeDrop=drop=>drop<=hang.safe
// The figure hanging at time t (s): the arms straight up to the edge, the body hanging from them with the legs a little
// bent and a slow swing; w (0..1) blends it in.
export function hangPose(joints,t,w=1){
  const {body,legs,shins,arms,forearms}=joints,swing=Math.sin(t*2.2)*.08
  body.rotation.x=mix(body.rotation.x,.05+swing*.5,w)
  for(let i=0;i<2;i++){
    arms[i].rotation.x=mix(arms[i].rotation.x,3.05,w)
    if(forearms)forearms[i].rotation.x=mix(forearms[i].rotation.x,.1,w)
    legs[i].rotation.x=mix(legs[i].rotation.x,.18+swing+(i?.12:0),w)
    shins[i].rotation.x=mix(shins[i].rotation.x,-.35-(i?.2:0),w)
  }
}
