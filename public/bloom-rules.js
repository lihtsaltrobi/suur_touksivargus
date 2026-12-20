// B1309: a moderate bloom. Only the truly bright spots glow softly: street lamps, lit windows and adverts at night,
// car lights, neon, LED walls, the sun on glossy paint, wet-road streaks. Pure, for bloom.js and the tests.
// bloom.js draws the city into a picture of its own exactly as it would go to the screen (tone mapped, sRGB), takes
// the bright parts of it, blurs them at half size and below, and adds them back. The brightness is judged on the
// screen's own values (0..1), so it works the same with every tone mapping (tone-rules.js) and with the parts drawn
// untone-mapped (sky, halos, LED walls), which reach 1 there. By day only near-white glows, a little; at night the
// threshold drops and a coloured light with a channel at full counts too, so a red neon glows as a white lamp does,
// while a lit orange cycle lane or a warm window, which stop short of full, stay sharp.
export const modes=['off','moderate','strong']
export const labels={off:'Väljas',moderate:'Mõõdukas',strong:'Tugev'}
export const storeKey='bloom'
// The quality level (quality.js) from which the picture is kept cheap, as unseen.js and contact-rules.js LOW.
export const LOW=2
// A stored choice, or null when there is none (or it is unknown): then the default for the device holds.
export const known=v=>modes.includes(v)?v:null
export const defaultFor=(level=0)=>level>=LOW?'off':'moderate'
export const active=(choice,level=0)=>known(choice)??defaultFor(level)

// threshold, knee: where the glow starts on the screen's brightness and how softly. strength: how much of the blurred
// light is added (linear light). colour: how much a channel at full counts though the luma is low (a red neon, a
// blue LED); 0 judges by luma alone. spread: how much of each
// coarser (wider) level is added to the finer one.
export const looks={
  moderate:{
    day:{threshold:.93,knee:.05,strength:.5,colour:.2,spread:.7},
    night:{threshold:.68,knee:.16,strength:1.8,colour:.9,spread:.85},
    room:{threshold:.78,knee:.12,strength:.9,colour:.85,spread:.8}
  },
  strong:{
    day:{threshold:.9,knee:.06,strength:1,colour:.25,spread:.85},
    night:{threshold:.6,knee:.2,strength:3,colour:.95,spread:1},
    room:{threshold:.7,knee:.15,strength:1.6,colour:.9,spread:.95}
  }
}
const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:1))
const mix=(a,b,t)=>+(a+(b-a)*t).toFixed(4)
// The settings for a mode at this daylight (view.js: 1 noon, 0 night) and inside a room (w.game). null when off.
export function settings(mode,day=1,room=false){
  const look=looks[mode]
  if(!look)return null
  if(room)return {...look.room}
  const d=clamp(day),out={}
  for(const k of Object.keys(look.day))out[k]=mix(look.night[k],look.day[k],d)
  return out
}
// How near a channel is to full (1): a lamp, a neon or an LED wall reaches it, a lit orange cycle lane (0.89) does not.
export const gate=[.86,.98]
export const full=v=>{const t=Math.max(0,Math.min(1,(v-gate[0])/(gate[1]-gate[0])));return t*t*(3-2*t)}
// The bright part of a screen colour (sRGB 0..1), as the shader takes it: the share kept, 0 below the knee.
export function kept([r,g,b],{threshold,knee,colour}){
  const y=.2126*r+.7152*g+.0722*b,hi=Math.max(r,g,b),v=Math.max(y,colour*hi*full(hi))
  let s=Math.min(Math.max(v-threshold+knee,0),2*knee);s=s*s/(4*knee+1e-5)
  return Math.max(s,v-threshold)/Math.max(v,1e-5)
}
// The blur levels: half the drawing buffer, then halved again while both sides stay at least 8 pixels, at most five.
export function levels(width,height,most=5){
  const out=[];let w=Math.max(1,Math.round(width/2)),h=Math.max(1,Math.round(height/2))
  while(out.length<most){out.push([w,h]);w=Math.round(w/2);h=Math.round(h/2);if(w<8||h<8)break}
  return out
}
