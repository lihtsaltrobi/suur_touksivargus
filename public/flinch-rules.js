// B1046: how a person who is shot but stays up reacts, by where the bullet landed.
// Pure numbers so every client draws the same flinch from the same few values.

// Where a bullet landed, from its height above the feet.
export const hitPart=height=>height>=1.5?'head':height<.85?'leg':'body'
// The flinch lasts this long; a leg hit leaves a limp for a while longer.
export const FLINCH=.6,LIMP=2.2
// How strong the flinch is at age t: a quick snap, then a slow ease back.
export function strength(t){
  if(!(t>=0)||t>=FLINCH)return 0
  return t<.07?t/.07:((FLINCH-t)/(FLINCH-.07))**2
}
// Joint angles for the flinch at age t. side (+1 or -1) picks the arm or leg that was
// hit. lean > 0 tips the upper body back, < 0 doubles it over; drop lowers the body.
export function pose(part,t,side=1){
  const e=strength(t),i=side>0?1:0
  const out={lean:0,tilt:0,drop:0,arms:[null,null],forearms:[null,null],leg:null}
  if(!e)return out
  if(part==='head'){
    out.lean=.42*e;out.tilt=.12*side*e
    out.arms=[2.5*e,2.5*e];out.forearms=[1.1*e,1.1*e]
  }else if(part==='leg'){
    out.lean=-.12*e;out.tilt=.22*side*e;out.drop=.16*e
    out.leg={i,thigh:.55*e,shin:-1.05*e}
    out.arms[1-i]=.9*e
  }else{
    out.lean=-.38*e;out.drop=.05*e
    out.arms[i]=1.15*e;out.forearms[i]=1.3*e
    out.arms[1-i]=.35*e
  }
  return out
}
// Apply a pose to a person's joints (art.js person()), after their walk cycle. A positive
// x turn swings a limb forward and tips the body back (people face local -Z).
export function apply(actor,o){
  const j=actor.userData.joints
  if(!j)return
  j.body.rotation.x+=o.lean;j.body.rotation.z+=o.tilt;j.body.position.y-=o.drop
  o.arms.forEach((x,k)=>{if(x!=null)j.arms[k].rotation.x=x})
  o.forearms.forEach((x,k)=>{if(x!=null)j.forearms[k].rotation.x=x})
  if(o.leg){j.legs[o.leg.i].rotation.x+=o.leg.thigh;j.shins[o.leg.i].rotation.x=Math.min(j.shins[o.leg.i].rotation.x,o.leg.shin)}
}
// A limping officer keeps up at this share of their pace.
export const pace=(part,t)=>part==='leg'&&t<LIMP?.45+.55*t/LIMP:part&&t<.35?.2:1
// The yaw of a body that falls away from the shooter: people face local -Z.
export const awayFrom=(from,at)=>Math.atan2(-(at.x-from.x),-(at.z-from.z))
