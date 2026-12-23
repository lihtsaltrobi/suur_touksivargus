// B1780: the mouse wheel (or two fingers) moves the view nearer to or further from the player, on foot and in a
// vehicle each on its own. Pure rules for camera-zoom.js and view.js.
// How far: a factor on the usual distance; a wheel notch, a pinch's ratio; how fast the view follows.
export const zoom={near:.6,far:2.2,notch:1.12,follow:10,done:.002}
export const clampZoom=k=>Number.isFinite(k)?Math.min(zoom.far,Math.max(zoom.near,k)):1
// One wheel step: down (deltaY>0) pulls out, up brings in. Big smooth touchpad deltas count as part of a notch.
export function wheelZoom(k,deltaY,mode=0){
  if(!Number.isFinite(deltaY)||!deltaY)return clampZoom(k)
  const notches=mode===0?Math.max(-3,Math.min(3,deltaY/100)):Math.sign(deltaY)
  return clampZoom(k*zoom.notch**notches)
}
// Two fingers: apart brings the view in, together takes it out.
export const pinchZoom=(k,before,after)=>before>0&&after>0?clampZoom(k*before/after):clampZoom(k)
// The view eases to the chosen factor instead of jumping.
export function easeZoom(now,want,dt){
  const next=now+(want-now)*(1-Math.exp(-dt*zoom.follow))
  return Math.abs(want-next)<zoom.done?want:next
}
// What the wheel does: while aiming, with Shift or with the tower rifle's scope it keeps changing the weapon or the
// scope's level as before; otherwise it zooms the view.
export const wheelDoes=({aiming,shift})=>aiming||shift?'weapon':'view'
// Saved choice: {foot,ride}, anything odd falls back to 1.
export function readZoom(text){
  let v=null
  try{v=JSON.parse(text||'null')}catch{}
  return {foot:clampZoom(+v?.foot||1),ride:clampZoom(+v?.ride||1)}
}
