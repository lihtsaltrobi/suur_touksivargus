// B2433: somebody in need, understood without a word over the head: what they do with their hands, when they see the player and
// what they say. Pure, for plea.js and the node tests. Distances in metres, times in seconds.
// far: nobody is moved beyond it · sees: they turn and wave · talks: they say one line · gone: a finished scene goes only past it
export const far=60,sees=25,talks=8,gone=90,build=220
// How long one line stays over the head, and how long they then keep quiet.
export const WAVE=2.4,SAY=t=>Math.max(3.2,1.6+t.length*.055),QUIET=9

// ---- The hands. A pose is 18 angles: the right arm x y z and its forearm x y z, the left ones, the body x y z, the head's yaw and
// pitch and how far they sit down (0 stands, 1 sits). Of an arm x lifts it forwards and z outwards, of a forearm x bends it up. What
// moves does so about its middle, so that one pose goes into the next by mixing them.
const arm=(x,z,fx=0,fz=0)=>[x,0,z,fx,0,fz],rest=arm(.03,.129)
const pose=(right,left=rest,body=[0,0,0],yaw=0,pitch=0,sit=0)=>[...right,left[0],0,-left[2],left[3],0,-left[5],...body,yaw,pitch,sit]
const sin=Math.sin
const lap=arm(.28,-.15,.74,-.07),brow=arm(1.91,.07,1.44,-.59)
export const gestures={
  stand:t=>pose(rest,rest,[0,0,0],.25*sin(t*.5),0),
  wave:t=>pose(arm(.1,2.5+.22*sin(t*7),.1,.25*sin(t*7)),rest,[0,0,-.04],0,.06),
  call:t=>pose(arm(.9,-.14,1.78,-.41),arm(.9,-.14,1.78,-.41),[.07+.05*sin(t*3),0,0],0,.14),
  scratch:t=>pose(arm(2.09,-.25,1.65+.16*sin(t*9),-.13),rest,[0,0,0],.2,-.14),
  point:t=>pose(arm(1.5+.06*sin(t*4),.02),rest,[-.05,0,0],0,0),
  back:t=>pose(arm(-.9,.3,.81,-1.05),rest,[.13+.03*sin(t*1.6),0,.05],0,.2),
  look:t=>pose(brow,rest,[-.06,0,0],.85*sin(t*.9),.03),
  squint:t=>pose(brow,rest,[-.16-.03*sin(t*1.3),0,0],.06*sin(t*2),.02),
  shrug:t=>{const k=.5+.5*sin(t*2.2);return pose(arm(.35,.3+.1*k,1.1,.5),arm(.35,.3+.1*k,1.1,.5),[0,0,0],.18*sin(t*1.1),-.05)},
  hips:t=>pose(arm(-.02,.95,.18,-1.54),arm(-.02,.95,.18,-1.54),[0,.06*sin(t*.8),0],.3*sin(t*.6),0),
  belly:t=>pose(arm(-.07,.12,1.29+.1*sin(t*3),-.72),arm(-.07,.12,1.29-.1*sin(t*3),-.72),[-.1,0,0],0,-.2),
  up:t=>pose(arm(2.09,-.25,1.65+.1*sin(t*8),-.13),rest,[.16,0,0],0,.38),
  plate:t=>pose(arm(.75,.16,.95+.1*sin(t*5)),arm(.75,.16,.95-.1*sin(t*5)),[-.04,0,0],.3*sin(t*.9),0),
  sit:t=>pose(lap,lap,[0,0,0],.3*sin(t*.5),0,1),
  map:t=>pose(arm(.62,-.06,.95),arm(.62,-.06,.95),[-.04,0,0],.25*sin(t*1.4),-.3,1),
  sulk:t=>pose(arm(1.02,-.43,1.81,-.33),arm(1.02,-.43,1.81,-.33),[-.3,0,0],.1*sin(t*.7),-.3,1),
  spy:t=>pose(brow,lap,[-.12,0,0],.1*sin(t*1.1),.02,1),
  sitwave:t=>pose(arm(.1,2.5+.22*sin(t*7),.1,.25*sin(t*7)),lap,[0,0,0],0,.06,1),
  thanks:t=>{const k=Math.max(0,sin(t*1.5));return pose(arm(.13,-.12,1.84,-.69),rest,[-.34*k,0,0],0,-.15*k)},
  cheer:t=>pose(arm(2.9+.12*sin(t*9),.3),arm(2.9-.12*sin(t*9),.3),[.04,0,0],0,.12),
}
export const names=Object.keys(gestures),SIZE=18
// The same gesture with the other hand: for those who hold a fork or a stick in the right one.
export const mirrored=q=>[q[6],-q[7],-q[8],q[9],-q[10],-q[11],q[0],-q[1],-q[2],q[3],-q[4],-q[5],q[12],-q[13],-q[14],-q[15],q[16],q[17]]
// From one pose towards another; now: the angles so far, kept.
export function blend(now,to,dt,speed=7){
  const k=1-Math.exp(-dt*speed)
  for(let i=0;i<SIZE;i++)now[i]+=(to[i]-now[i])*k
  return now
}
export const SEAT=.47 // how high they sit
// What they do before anybody is near, one after another, each for a while: what is wrong, and a look about for help.
const TURN=5
export const idleAt=(does,t)=>does[Math.floor(t/TURN)%does.length]

// ---- What they notice. s: {seen: since when the player is near, said: when the last line went up, n: how many} · d: how far the
// player is · free: whether they ask at all now (false while the work is on) · sits: they do not get up for it.
export const mind=()=>({seen:null,quiet:0,n:0})
// -> {face: turned to the player, does: a gesture or null for their own, says: whether a line goes up now}
export function notice(s,d,t,{sits=false}={}){
  if(d>sees+3)s.seen=null
  else if(d<sees&&s.seen===null)s.seen=t
  if(s.seen===null)return {face:false,does:null,says:false}
  const since=t-s.seen,k=(since-WAVE)%7.5
  // A wave, then by turns what is wrong and a wave again, as long as the player does not come.
  const waves=since<WAVE||d>talks&&k<1.6
  const says=d<talks&&since>.5&&t>=s.quiet
  return {face:true,does:waves?sits?'sitwave':'wave':null,says}
}
// The line said now, and quiet for a while after it; they go through them from one the place chooses.
export function line(s,lines,t,from=0){
  const text=lines[(from+s.n++)%lines.length];s.quiet=t+SAY(text)+QUIET;return text
}
// Whether the ground about x, z is in the picture of a camera at c looking along the heading a (its front at −sin a, −cos a):
// a wide guess, so that nothing goes or comes before anybody's eyes.
export function inView(c,a,x,z,half=1.15){
  const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz)
  return d<6||(-Math.sin(a)*dx-Math.cos(a)*dz)/d>Math.cos(half)
}
