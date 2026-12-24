// B1968: {houseLift:{id,call:n}} or {houseLift:{id,open:true}}: a button of a shared lift (server/lift.mjs). Everybody
// gets {houseLift:{[id]:leg}} when a leg or the calls change; whoever joins gets them all.
export const houseLiftField={
  houseLift(m,{p,now,c,w}){
    if(!m.houseLift||typeof m.houseLift!=='object'||now<(c.nextLift||0))return
    c.nextLift=now+150
    if(w.lifts.press(p,m.houseLift,now))send(w,[m.houseLift.id])
  }
}
const send=(w,ids)=>{const all=w.lifts.view();w.all({houseLift:Object.fromEntries(ids.map(id=>[id,all[id]]))})}
export function liftTick(w,now){
  const ids=w.lifts.tick(w.peers.values(),now)
  if(ids.length)send(w,ids)
}
