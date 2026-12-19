// B1587: a game controller through the browser's Gamepad API (standard mapping: a PS5 DualSense or an Xbox pad).
// Pure rules for gamepad.js and the tests: what each button presses, and the sticks with a dead zone.
// Button indexes of the standard mapping, named after the PlayStation pad (Xbox: A, B, X, Y in their place).
export const B={cross:0,circle:1,square:2,triangle:3,l1:4,r1:5,l2:6,r2:7,create:8,options:9,l3:10,r3:11,up:12,down:13,left:14,right:15,ps:16,touchpad:17}
// The keys a button holds down while pressed, the same codes the keyboard sends (touch.js does the same).
// Circle is the way back: Esc in a menu, X (leave a game or a ride's job) otherwise.
export function keyOf(i,{modal=false}={}){
  // B1614: in an open menu the d-pad moves between the choices and cross picks one (B1155: arrows, E/Enter).
  if(modal){
    if(i===B.up)return 'ArrowUp'
    if(i===B.down)return 'ArrowDown'
    if(i===B.left)return 'ArrowLeft'
    if(i===B.right)return 'ArrowRight'
    if(i===B.cross)return 'Enter'
  }
  switch(i){
    case B.cross:return 'Space'
    case B.square:return 'KeyE'
    case B.triangle:return 'KeyE'
    case B.circle:return modal?'Escape':'KeyX'
    case B.l3:return 'ShiftLeft'
    case B.r3:return 'KeyV'
    case B.up:return 'KeyB'
    case B.down:return 'KeyR'
    case B.left:return 'KeyQ'
    case B.right:return 'KeyZ'
    case B.options:return 'Escape'
    case B.create:return 'KeyO'
    case B.touchpad:return 'KeyM'
    default:return null
  }
}
export const dead=.15
// A stick axis pair as a move vector: up is forward, a dead zone round the middle, rescaled to 0..1 beyond it.
// B1175: d is the dead zone the player chose in the Controls panel (camera-settings.js), 0.15 unless set.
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
export const drive=(r2,l2,x,d=dead)=>({forward:Math.max(-1,Math.min(1,(r2||0)-(l2||0))),side:Math.abs(x)>d?x:0})
