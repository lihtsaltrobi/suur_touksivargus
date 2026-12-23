// B1799 (Rob): the phone comes up in 3D in the hand. Pure: when it does, where it stands, the matrix that lays the page
// (the phone's HTML) on the glass, how it sways, who may be seen holding one. phone-view.js puts it on the screen,
// phone-hand.js draws hand and phone, phone-hold.js the figure in the street; tests: phone-view.test.mjs.

// The page's width in px; the phone model has 5000 px to a metre (tools/blender/phone_hand.py: 74.4 mm wide).
export const wide=372,perMetre=5000
export const rise=.22,sink=.2 // seconds
// How far the eye stands from the glass, px: the smaller, the stronger the perspective.
export const eye=1700
// At rest the phone is turned this much (radians) about x, y and z, a little lean only: the text must stay sharp.
export const rest=[-.05,.13,.03]
// Beside the phone: room for the fingertips on the left, for the thumb on the right.
const fingers=52,thumb=180,least=250

// Where the 3D phone stands: {x,y (the middle, px from the top left), w,h (the page), k (scale), left (where it begins)},
// or null: then the plain view is used. hud: {left: where the logo and the map end, right: where the money and health begin};
// driving: lower and smaller; touch: the on-screen buttons need the place.
export function layout({width,height,hud,driving=false,touch=false,able=true}){
  if(!able||touch||width<1000||height<600)return null
  const room=height-110,h=Math.min(720,room),k=Math.min(1.4,1+(room/h-1)*.4)*(driving?.86:1) // a little larger on a high screen
  const right=Math.min(hud.right-14,width-thumb),x=right-wide*k/2,left=x-wide*k/2-fingers*k
  if(left-hud.left<least)return null
  const spare=Math.max(0,room-h*k),low=86+(driving?0:spare*.35)
  return {x,y:height-low-h*k/2,w:wide,h,k,left}
}
// The messages and hints in the middle of the screen move into the free part beside the phone.
export const aside=({left},hud)=>({mid:Math.round((hud.left+left)/2),room:Math.round(left-hud.left-24)})

// The CSS matrix that takes a page of w x h px with its origin at the top left of the screen to four corners [x,y]: top left,
// top right, bottom right, bottom left. (The projective map of a rectangle to a quadrilateral.)
export function cornerMatrix(w,h,[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]){
  const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,det=dx1*dy2-dx2*dy1
  if(!det)return null
  const g=(dx3*dy2-dx2*dy3)/det,i=(dx1*dy3-dx3*dy1)/det
  return [(x1-x0+g*x1)/w,(y1-y0+g*y1)/w,0,g/w, (x3-x0+i*x3)/h,(y3-y0+i*y3)/h,0,i/h, 0,0,1,0, x0,y0,0,1]
}
export const through=(m,x,y)=>{const q=m[3]*x+m[7]*y+m[15];return [(m[0]*x+m[4]*y+m[12])/q,(m[1]*x+m[5]*y+m[13])/q]}
// fine: the page is drawn that much larger (CSS zoom) and laid down smaller by as much: a tilted page is resampled, and from
// a finer one its small letters stay as sharp as on the plain phone. A dense screen needs none.
export const css=(m,fine=1)=>(fine===1?'':'scale('+ +(1/fine).toFixed(6)+') ')+'matrix3d('+m.map(v=>+v.toFixed(9)).join()+')'
export const finer=dpr=>dpr<1.5?1.5:1

// Up from below in `rise` seconds and down again: t 0..1 goes on by dt; how far below its place it is, 1..0.
export const step=(t,up,dt,still)=>still?+up:Math.max(0,Math.min(1,t+dt/(up?rise:-sink)))
export const below=t=>(1-t)**3
// The sway: s keeps {x,y,z (px, px, radians), calm, phase}. turn: how fast the view turns [yaw, pitch] (rad/s); pace: steps
// (m/s on foot); busy: typing or pressing, then it comes to rest at once. A resting phone moves by nothing at all, so that
// its page is not drawn anew.
export const fresh=()=>({x:0,y:0,z:0,calm:1,phase:0})
const lim=(v,m)=>Math.max(-m,Math.min(m,v))
export function sway(s,{turn=[0,0],pace=0,busy=false,still=false},dt){
  if(still)return Object.assign(s,{x:0,y:0,z:0,calm:0})
  s.calm+=((busy?0:1)-s.calm)*Math.min(1,dt*(busy?18:3))
  s.phase=pace>.3?(s.phase+dt*(4.2+pace*1.15))%(Math.PI*2):0
  const walk=Math.min(1,pace/4),to=[lim(turn[0]*9,14)+Math.sin(s.phase)*3.5*walk,lim(turn[1]*9,10)+Math.abs(Math.sin(s.phase))*5*walk,lim(turn[0]*.012,.018)+Math.sin(s.phase)*.004*walk]
  const f=Math.min(1,dt*9)
  for(const [i,k] of ['x','y','z'].entries()){s[k]+=(to[i]*s.calm-s[k])*(busy?Math.min(1,dt*18):f);if(Math.abs(s[k])<(i===2?2e-5:.02)&&!to[i])s[k]=0}
  return s
}

// B1958 (Rob): with the phone in the hand one looks through the character's eyes (first-person.js throughEyes). Worked out
// anew every frame from how things stand, so that nothing can leave the view behind. Not where the game has no such view
// (a passenger, a seat, a boat, an aircraft, binoculars, the drone), not for the camera app, which pictures the player's
// own view, nor while down, caught, hanging on a wall or in a film.
export const eyesUp=({open=false,tilted=false,app='home',down=false,caught=false,hanging=false,film=false,aboard=false,craft=false,drone=false,bino=false})=>
  open&&tilted&&app!=='camera'&&!down&&!caught&&!hanging&&!film&&!aboard&&!craft&&!drone&&!bino

// The keys that still walk with the phone up: it is held in one hand and only the letters of a text field are taken.
export const walkKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight'])

// May this player be seen holding a phone? q: a player's snapshot, the same on every page and on the server. Only on foot in
// the city with the right hand free: a weapon, an umbrella, a blow, a load, food, a wall or water comes first.
const lately=(t,ms,now)=>t>0&&now-t<ms
export const fits=(q,now)=>!!q&&q.room==='city'&&!q.ride&&!q.seat&&!q.bus&&!q.stand&&!q.heli&&!q.boat&&q.glide==null&&!q.swimming
  &&!q.climb&&!q.hang&&!q.hide&&!q.dead&&!lately(q.fall,1700,now)&&!lately(q.mantle,900,now)
  &&!q.aim&&!(q.weapon>0)&&!q.act&&!q.carry&&!q.food&&!q.drone&&!q.umbrella&&!q.bench
export const allowed=(on,q,now)=>on===true&&fits(q,now)||undefined
