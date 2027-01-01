// B1112 (M030): how a figure walks on what is under its feet (surface-rules.js under: 'ice', 'snow', 'slush',
// 'wet', and the dry kinds). On ice short careful steps with the arms out for balance and a slower pace; in snow
// off the paths higher steps and a slower pace; in slush a little slower; in the rain a hunch against it. The
// weight w eases in and out, so a step off the ice does not snap the arms down. Pure rules for footing.js.
// pace: times the speed on foot; stride: times the swing of the legs; lift: more knee when a leg comes forward;
// arms: out to the sides (radians); hunch: the torso forward (radians).
import {toward as share,linearRate} from './frame-rules.js'

export const ways={
  ice:{pace:.72,stride:.55,lift:0,arms:.5,hunch:.08},
  snow:{pace:.85,stride:1.15,lift:.45,arms:.12,hunch:.06},
  bog:{pace:.52,stride:.7,lift:.6,arms:.22,hunch:.05}, // B2321
  slush:{pace:.93,stride:1,lift:.15,arms:0,hunch:.03},
  wet:{pace:1,stride:1,lift:0,arms:0,hunch:.1}}
export const footing=kind=>ways[kind]||null
// B1636: at the rate of the old min(1,dt*ease) at 60 Hz, alike at any frame rate (frame-rules.js).
export const ease=3
const rate=linearRate(ease)
export const toward=(w,want,dt)=>w+(want-w)*share(rate,dt)
// The pace on foot for a weight w of a way (1 when none).
export const paceOf=(way,w)=>way?1+(way.pace-1)*w:1
// Lays the way on the joints of a figure already posed for this frame, at weight w (person-art.js: arms[0] is the
// left, - z lifts it out; + x is forward for a limb, - for the torso).
// legs: false leaves them alone.
export function lay(j,way,w,legs=true){
  if(!j?.legs||!way||!(w>0))return
  for(let i=0;i<2;i++){
    const l=j.legs[i],s=j.shins?.[i],x=l.rotation.x
    if(legs)l.rotation.x=x*(1+(way.stride-1)*w)
    if(legs&&way.lift&&s)s.rotation.x-=way.lift*w*Math.max(0,x)*2
    if(way.arms&&j.arms?.[i])j.arms[i].rotation.z+=(i?1:-1)*way.arms*w
  }
  if(j.body)j.body.rotation.x-=way.hunch*w
}
