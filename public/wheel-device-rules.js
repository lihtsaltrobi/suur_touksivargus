// B2114: a steering wheel with pedals on the table (a Gamepad that is not laid out as a controller). Every maker numbers its axes in his own
// way, so the player shows them once: turns the wheel left, presses the throttle, presses the brake, and pulls the two paddles if there are
// any. Pure; wheel-device.js reads it, keeps the answer in the browser and stands in the settings.
const names=/wheel|racing|driving force|\bg(?:25|27|29|920|923)\b|t(?:80|128|150|248|300|500)\b|tmx|fanatec|moza|simagic|cammus|simucube|rool/i
export const isWheel=g=>!!g&&g.connected!==false&&g.mapping!=='standard'&&g.axes?.length>0&&(names.test(g.id||'')||(g.buttons?.length||0)<=8)
export const steps=[
  ['steer','Keera rool lõpuni vasakule ja lase keskele tagasi.'],['gas','Vajuta gaas põhja ja lase lahti.'],['brake','Vajuta pidur põhja ja lase lahti.'],
  ['up','Tõmba laba, millega käik läheb üles.'],['down','Tõmba laba, millega käik läheb alla.']
]
export const optional=id=>id==='up'||id==='down'
// How far an axis has to go to be meant, how much of its way there and back it has to have gone (2: all), and how long it has to be still then.
export const MOVE=.45,BOTH=1.7,STILL=.35
// The one that is watched: call it each picture with the axes and the buttons; gives what was found, else null. A pedal says 0 until it is touched for
// the first time and then rests at one end of its way: its rest is where it comes back to, not where it began, and the way it has gone
// (not where it stands) tells whether it was only pressed or also let go.
export function watch(){return {ends:null,last:null,gone:null,first:null,still:0,held:-1}}
export function found(s,id,axes,buttons,dt){
  if(!s.ends){s.ends=axes.map(v=>[v,v]);s.from=[...axes];s.last=[...axes];s.gone=axes.map(()=>0);s.first=axes.map(()=>0);s.was=buttons.map(Boolean);return null}
  if(id==='up'||id==='down'){
    if(s.held>=0)return buttons[s.held]?null:{button:s.held}
    s.held=buttons.findIndex((v,i)=>v&&!s.was[i]);buttons.forEach((v,i)=>{if(!v)s.was[i]=false});return null
  }
  let best=-1,most=0,moved=false
  axes.forEach((v,i)=>{
    const e=s.ends[i];e[0]=Math.min(e[0],v);e[1]=Math.max(e[1],v);if(!s.first[i]&&Math.abs(v-s.from[i])>=MOVE)s.first[i]=Math.sign(v-s.from[i])
    if(Math.abs(v-s.last[i])>.02){moved=true;s.gone[i]+=Math.abs(v-s.last[i]);s.last[i]=v}
    if(e[1]-e[0]>most){most=e[1]-e[0];best=i}
  })
  s.still=moved?0:s.still+dt
  if(most<MOVE||s.still<STILL||s.gone[best]<most*BOTH)return null
  const [low,high]=s.ends[best],at=axes[best],to=id==='steer'?s.first[best]<0?low:high:at-low>high-at?low:high
  if(Math.abs(at-to)<most*.35)return null
  return {axis:best,rest:+at.toFixed(3),to:+to.toFixed(3)}
}
const part=(q,axes)=>{if(!q||!(q.axis<axes.length)||q.to===q.rest)return 0;return (axes[q.axis]-q.rest)/(q.to-q.rest)}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),free=(v,d)=>v<=d?0:Math.min(1,(v-d)/(1-d))
// The driving of a moment: side -1 (left) … 1, gas and brake 0…1. The whole lock of a wheel is a lot of turning: two thirds of it do all.
export function driving(map,axes){
  const s=-clamp(part(map.steer,axes)*1.5,-1,1),a=Math.abs(s)
  return {side:a<.025?0:Math.sign(s)*(a-.025)/.975,gas:free(part(map.gas,axes),.04),brake:free(part(map.brake,axes),.04)}
}
const axis=q=>!!q&&Number.isInteger(q.axis)&&q.axis>=0&&q.axis<32&&Number.isFinite(q.rest)&&Number.isFinite(q.to)&&Math.abs(q.to-q.rest)>.2
export const good=m=>!!m&&axis(m.steer)&&axis(m.gas)&&axis(m.brake)
export function read(text){try{const m=JSON.parse(text);return good(m)?m:null}catch{return null}}
