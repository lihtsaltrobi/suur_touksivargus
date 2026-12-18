// B1123 (M041), B1124 (M042): which shoulder the on-foot camera looks over. 1 is the right shoulder (the character
// on the left third, as before), -1 the left. The player picks one (middle mouse button or the full stop key);
// when a wall is close on that side and the other side is open, the camera goes over the other shoulder until the
// way is clear again. Pure rules for shoulder-side.js and view.js.
export const clear=.6,open=.9
// chosen: the player's side; right, left: the share of the wanted sideways room that is free on each side (0..1);
// now: the side used last frame, so it does not flick back and forth at the edge of a wall.
export function pick(chosen,right,left,now=chosen){
  const mine=chosen>0?right:left,other=chosen>0?left:right
  if(now!==chosen)return mine>=open?chosen:now   // gone over: come back once the own side is well open
  return mine<clear&&other>=open?-chosen:chosen
}
export const swap=side=>side>0?-1:1
export const label=side=>side>0?'Kaamera parema õla taga':'Kaamera vasaku õla taga'
