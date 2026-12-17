// The physics owns player height. Bend the limbs relative to the hips, then
// lower the hips briefly to absorb the landing without moving the collider.
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function jumpPose(actor,q,now){
  if(!q.jump||q.ride||q.climb||q.swimming||q.bench||q.seat||q.bus||q.heli||q.boat)return
  const age=(now-q.jump)/1000
  if(age<=0||age>3)return
  const down=q.landed>=q.jump?(now-q.landed)/1000:-1
  if(down>=.21)return
  const flying=smooth(age/.12)*(1-smooth(down/.07))
  const tuck=flying*(1-smooth((age-.36)/.39))
  const bend=down>0?smooth(down/.065)*(1-smooth((down-.065)/.145)):0
  const weight=Math.max(flying,bend)
  const {body,legs,shins,arms,forearms}=actor.userData.joints
  actor.position.y=-.12*bend
  body.rotation.x=-.11*flying-.19*bend
  for(let i=0;i<2;i++){
    const side=i?1:-1
    legs[i].rotation.x=legs[i].rotation.x*(1-weight)+.21*flying+(i ? .81 : .08)*tuck+.58*bend
    shins[i].rotation.x=shins[i].rotation.x*(1-weight)-.29*flying-(i ? .92 : .78)*tuck-1.16*bend
    if(q.carry)continue
    arms[i].rotation.x=arms[i].rotation.x*(1-weight)-side*(.4*flying+.45*tuck)+.47*bend
    arms[i].rotation.z+=side*(.55*flying+.24*bend)
    forearms[i].rotation.x=.64*flying+.24*bend
  }
}
