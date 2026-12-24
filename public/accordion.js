// The accordion player's figure and playing, shared by Balti jaama tunnel (B885) and the spot before the
// waiting pavilion (B1080). The instrument hangs on the body, so it moves with it.
import {box,cyl,group,pedestrian,batch,white} from './art.js'
import {stand} from './bystanders.js' // B1528
import {folk} from './folk.js'

export function accordionist(g){
  const body=stand(pedestrian(g,3,{model:0,skin:2,hair:1,hairColor:3,outfit:3})),hold=group(body,0,0,0)
  const left=box(hold,0xa3202b,-.3,1.22,-.36,.16,.46,.26),right=box(hold,0xa3202b,.3,1.22,-.36,.16,.46,.26),bellows=box(hold,0x23262c,0,1.22,-.36,.44,.4,.2)
  box(right,white,.52,0,-.2,.1,.86,.7)
  folk(body,{name:'Akordionist',talk:false}) // B1920
  return {body,parts:{left,right,bellows}}
}
// The hat for the money.
export function hat(g,x=0,y=0,z=0){
  const o=group(g,x,y,z)
  cyl(o,0x2f3440,0,.03,0,.62,.04,.62);cyl(o,0x2f3440,0,.13,0,.36,.2,.36);cyl(o,0xe8b93c,0,.2,0,.28,.06,.28)
  batch(o) // B1837: one draw
  return o
}
// The bellows open and close with the arms while the tune plays; t null is a rest.
export function squeeze({body,parts},t){
  const {arms,forearms}=body.userData.joints,open=.5+.5*Math.sin((t??0)*2.1)
  parts.left.position.x=-.22-.16*open;parts.bellows.scale.x=.38+.16*open;parts.bellows.position.x=-.08*open
  arms.forEach((h,i)=>{h.rotation.x=.75;h.rotation.z=(i?1:-1)*(.08+.1*open)});forearms.forEach(h=>h.rotation.x=1.05)
  body.rotation.z=t==null?0:.035*Math.sin(t*2.7)
}
