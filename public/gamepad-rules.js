// B1587: a game controller through the browser's Gamepad API (standard mapping: a PS5 DualSense or an Xbox pad).
// Pure rules for gamepad.js and the tests: what each button presses, and the sticks with a dead zone.
import {pedals} from './pedal-rules.js'
import {B} from './pad-buttons.js'
import {streetKey} from './pad-street-rules.js'
export {B}
// The key a button holds down while pressed, the same code the keyboard sends (touch.js does the same); outside a window
// it comes from pad-street-rules.js, by what the player is doing (mode). B1614: in a menu (any open window) the D-pad, ✕,
// □, △ and ○ hold no key: gamepad.js moves the focus and presses with them. Options opens the ☰ menu (Tab).
export function keyOf(i,{modal=false,map=false,mode='foot',...now}={}){
  if(modal&&(menuMove(i)||menuPress(i)||i===B.triangle))return null
  if(map&&(i===B.l1||i===B.r1||i===B.l3||i===B.r3))return null // B2024: the big map takes these itself (gamepad.js)
  return streetKey(i,mode,now)
}
export const dead=.15
// A stick axis pair as a move vector: up is forward, a dead zone round the middle, rescaled to 0..1 beyond it.
// B1175: d is the dead zone the player chose in the settings (camera-settings.js), 0.15 unless set.
export function stick(x,y,d=dead){
  const len=Math.hypot(x,y)
  if(!(len>d))return {forward:0,side:0,amount:0,sprint:false}
  const amount=(Math.min(1,len)-d)/(1-d)
  return {forward:-y/len*amount,side:x/len*amount,amount,sprint:len>.95}
}
// The right stick as a turn of the view, in the mouse's pixels for look(): about 3 rad/s at full tilt
// (look() turns .005 rad a pixel), the square of the tilt so small moves aim finely.
export function turn(x,y,dt,d=dead){
  const f=v=>Math.abs(v)>d?Math.sign(v)*((Math.abs(v)-d)/(1-d))**2:0
  return [f(x)*600*dt,f(y)*420*dt]
}
// Driving: R2 is the throttle, L2 the brake and reverse, the left stick steers.
// B1700: the brake wins over the throttle when both are pressed (pedal-rules.js pedals).
export const drive=(r2,l2,x,d=dead)=>({forward:pedals(r2||0,l2||0),side:Math.abs(x)>d?x:0})
// B1887: on skis the left stick also leans: forwards skates and flips, back brakes; the triggers still work.
export const skis=(r2,l2,x,y,d=dead)=>{const t=pedals(r2||0,l2||0),s=stick(x,y,d);return {forward:t||(Math.abs(s.forward)>.3?s.forward:0),side:Math.abs(x)>d?x:0}}

// The left stick and the triggers. rise: up (+) and down (-), for what flies; a plane's nose comes up with the stick
// pulled back, as in every flying game.
export function sticks(mode,{r2=0,l2=0,x=0,y=0,zone}){
  const s=stick(x,y,zone),gas=pedals(r2,l2)
  if(mode==='drive')return {...drive(r2,l2,x,zone),amount:1,sprint:false,rise:0}
  if(mode==='ski')return {...skis(r2,l2,x,y,zone),amount:1,sprint:false,rise:0}
  if(mode==='boat')return {forward:gas,side:s.side,amount:1,sprint:false,rise:0}
  if(mode==='plane')return {forward:gas,side:s.side,amount:1,sprint:false,rise:-s.forward||0}
  if(mode==='sub'||mode==='heli'||mode==='jet'||mode==='drone')return {...s,sprint:false,rise:r2-l2}
  return {...s,rise:0}
}

// B1614: in a menu the D-pad and the left stick go to the nearest choice that way, ✕ and □ take it, ○ goes back.
export const menuMove=i=>i===B.up?'up':i===B.down?'down':i===B.left?'left':i===B.right?'right':null
export const menuPress=i=>i===B.cross||i===B.square?'take':i===B.circle?'back':null
// The left stick as a direction, only pushed well over to one side.
export function stickDir(x,y,d=.6){
  const ax=Math.abs(x||0),ay=Math.abs(y||0)
  if(Math.max(ax,ay)<d)return null
  return ay>=ax?(y<0?'up':'down'):(x<0?'left':'right')
}
// Holding a direction: one step at once, the next after 0.4 s, then one every 0.13 s.
export const hold={first:.4,every:.13}
export const steps=t=>t<0?0:t<hold.first?1:2+Math.floor((t-hold.first)/hold.every)
const ways={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}
// The choice to go to from the focused one: boxes are {x,y,w,h} on the screen, from the focused box or null (then the
// first). A box counts as that way when it lies past the focused box's edge (B2035: up to a quarter of the lower or narrower
// of the two may overlap, as the rows of a list do on the phone tilted in the hand); the nearest wins, its middle's
// distance plus three times the gap beside (0 when they overlap across), so a list goes to the next line and a grid
// keeps to its row or column. B2140: left and right take another row's only when their own has none, however far. With none that way, up and down go round to the far end (the furthest the other way,
// nearest in line); left and right stay (-1).
export function nearest(from,boxes,dir){
  if(!boxes.length)return -1
  if(!from)return 0
  const [ux,uy]=ways[dir],mid=b=>[b.x+b.w/2,b.y+b.h/2],[fx,fy]=mid(from),slack=b=>Math.max(2,Math.min(ux?b.w:b.h,ux?from.w:from.h)/4)
  const ahead=b=>{const e=slack(b);return ux>0?b.x>=from.x+from.w-e:ux<0?b.x+b.w<=from.x+e:uy>0?b.y>=from.y+from.h-e:b.y+b.h<=from.y+e}
  const behind=b=>{const e=slack(b);return ux>0?b.x+b.w<=from.x+e:ux<0?b.x>=from.x+from.w-e:uy>0?b.y+b.h<=from.y+e:b.y>=from.y+from.h-e}
  const measure=b=>{
    const [cx,cy]=mid(b)
    return {along:(cx-fx)*ux+(cy-fy)*uy,off:uy?Math.abs(cx-fx):Math.abs(cy-fy),
      gap:uy?Math.max(0,b.x-from.x-from.w,from.x-b.x-b.w):Math.max(0,b.y-from.y-from.h,from.y-b.y-b.h)}
  }
  let best=-1,score=Infinity
  boxes.forEach((b,i)=>{if(!ahead(b))return;const m=measure(b),s=m.along+3*m.gap+.1*m.off+(ux&&(m.gap>0||m.off>Math.max(b.h,from.h)/2)?1e4:0);if(s<score){score=s;best=i}})
  if(best>=0||!uy)return best
  boxes.forEach((b,i)=>{if(!behind(b))return;const m=measure(b),s=m.along*1e4+m.gap*10+m.off*.1;if(s<score){score=s;best=i}})
  return best
}
