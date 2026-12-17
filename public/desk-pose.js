// B1056: someone working at a desk: sitting on an office chair and typing, with a pause now and then to read.
// Pure timing first (desk-pose.test.mjs); the pose itself moves the joints of a person from art.js.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// How busy the hands are at t seconds, 0 to 1: eight seconds of typing, three of reading, eased over.
export function busy(t){
  const s=((t%11)+11)%11
  return s<8?Math.min(1,s/.5):Math.max(0,1-(s-8)/.5)
}
// How far to turn round to a visitor at angle a from straight ahead: the chair and the neck only go so far.
export const turn=a=>a==null?0:Math.max(-1.1,Math.min(1.1,wrap(a)))

export function seated(o){o.userData.hip=o.position.y=-.4}
export function typing(o,t,visitor=null){
  const {body,arms,forearms,legs,shins}=o.userData.joints
  o.userData.animate(t,false)
  const on=visitor==null?busy(t):0
  o.userData.look=(o.userData.look??0)+(turn(visitor)-(o.userData.look??0))*.08
  body.rotation.y=o.userData.look+.05*Math.sin(t*.7);body.rotation.x=-.06-.05*(1-on)
  legs.forEach((l,i)=>{l.rotation.x=1.5;l.rotation.z=(i?1:-1)*.1;shins[i].rotation.x=-1.5})
  arms.forEach((a,i)=>{
    const tap=on*.07*Math.sin(t*(17+i*3)+i*2)
    a.rotation.x=.62+.1*on;a.rotation.z=(i?1:-1)*.06;forearms[i].rotation.x=.75+tap
  })
}
