// B1109 (M027): the head turns to whoever one talks with, on a joint of its own at the neck (person-art.js joints.head).
// Pure rules for eyes.js. Yaw + turns to the figure's left, pitch + tips the face up, as the other joints do.
export const neck=1.53,side=1.05,up=.38,down=.45
// One who stands further round than `lose` is not followed over the shoulder: the head comes back to the front. It turns
// to somebody new only within `find`, so at the edge it does not go to and fro.
export const find=1.55,lose=1.85,reach=7,ease=7,fast=4.5
// Where somebody `right`, `rise` and `ahead` of the figure's eyes (metres, in its own frame) is for the head: [yaw, pitch],
// or null when there is nothing to turn to. was: the head was on them just before.
export function towards(right,rise,ahead,was=false){
  const d=Math.hypot(right,ahead)
  if(d<.3||d>reach)return null
  const yaw=Math.atan2(-right,ahead)
  if(Math.abs(yaw)>(was?lose:find))return null
  return [Math.max(-side,Math.min(side,yaw)),Math.max(-down,Math.min(up,Math.atan2(rise,Math.max(.8,d))))]
}
// How much of that a figure on the move does: a runner keeps the face mostly on the way. speed in m/s.
export const share=speed=>1-.6*Math.max(0,Math.min(1,(speed-2)/3))
// The head's angles s: {yaw,pitch} on their way to [yaw,pitch] (null: to the front), never faster than a neck turns.
export function step(s,to,dt){
  const k=1-Math.exp(-dt*ease),most=fast*dt,go=(from,want)=>{
    const by=(want-from)*k,next=from+Math.max(-most,Math.min(most,by))
    return !want&&Math.abs(next)<1e-3?0:next
  }
  s.yaw=go(s.yaw,to?to[0]:0);s.pitch=go(s.pitch,to?to[1]:0);return s
}
// Which way one who stands and talks has the feet: they stay while the head can follow, and step round to the other one
// (at heading `to`) only when he is further to a side than the neck goes. was: the stance until now, null at the start.
export function stance(was,to){
  return was==null||Math.abs(Math.atan2(Math.sin(to-was),Math.cos(to-was)))>side?to:was
}
// Turns the joint about the neck: it stands at the figure's feet like the body, so that its pieces keep their places.
export function setHead(head,yaw,pitch){
  if(head.rotation.y===yaw&&head.rotation.x===pitch)return
  const s=Math.sin(pitch)
  head.rotation.set(pitch,yaw,0,'YXZ')
  head.position.set(-neck*s*Math.sin(yaw),neck*(1-Math.cos(pitch)),-neck*s*Math.cos(yaw))
}
