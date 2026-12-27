// B1303 + B1304: the tone mapping as a choice in the Controls panel (H). Pure, for tone.js, view.js, main.js and the
// tests. Four curves from the lit (linear) colour to the screen:
//   soft    B1573's highlight roll-off (light-rules.js), the default: colours below 0.76 keep value and hue, only
//           the bright end is compressed. The city's bright cartoon colours stay as they were made.
//   filmic  three.js AgX: a film-like log curve. Highlights fade to white along their own hue, so lamps, the sun and
//           wet sheen keep their colour; by itself it greys and flattens the mid-tones, so it gets a little more
//           exposure and colour here.
//   aces    three.js ACES Filmic (Narkowicz/Hill fit): more contrast, a darker toe and warm-shifted highlights.
//   off     no curve (three.js Linear at the same exposure): the bright end clips.
// The sky dome, clouds, lamp halos, wet light streaks and LED walls are drawn untone-mapped in every mode, and the
// fog is mixed in after the tone mapping (three.js r182 fog_fragment), so the horizon matches the sky in each.
import {exposureAt} from './light-rules.js'
import {fixed4} from './round.js' // B1982

export const modes=['soft','filmic','aces','off']
export const labels={soft:'Tavaline',filmic:'Filmic',aces:'ACES',off:'Väljas'}
export const fallback='soft'
export const storeKey='toneMap'
export const known=v=>modes.includes(v)?v:fallback
// The three.js constant for each.
export const mappings={soft:'CustomToneMapping',filmic:'AgXToneMapping',aces:'ACESFilmicToneMapping',off:'LinearToneMapping'}
// The exposure each curve needs on top of B1573's (light-rules.js exposureAt), by day, at night and in the rooms
// (mostly dim, lamp-lit), so the mean brightness stays where it is in the soft default (metered in the game on
// frozen street views by day and night and in Triinu baar), and the colour it gets back (1 = as the curve gives
// it). ACES's toe darkens the dim views most, so it gets more exposure at night and indoors. The metered exposure
// (B1307, exposure.js) then sees the same brightness in every mode and adds nothing of its own.
export const gains={soft:{day:1,night:1,room:1},filmic:{day:.95,night:1,room:1.15},aces:{day:1.03,night:1.45,room:1.5},off:{day:1,night:1,room:1}}
export const saturation={soft:1,filmic:1.05,aces:.82,off:1}
const clamp=v=>Math.max(0,Math.min(1,v))
export function exposureFor(mode,day,room=false){
  const g=gains[known(mode)],d=clamp(day)
  return fixed4(exposureAt(day,room)*(room?g.room:g.night+(g.day-g.night)*d))
}
// The colour given back after ACES and AgX, put into three.js's own functions (main.js). Returns the chunk unchanged
// when it does not have them (a newer three.js), and tells which were changed.
const sat=s=>`color = clamp( mix( vec3( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ) ), color, ${s.toFixed(3)} ), 0.0, 1.0 );`
const ends={
  aces:['color = ACESOutputMat * color;\n\treturn saturate( color );','color = ACESOutputMat * color;\n\tcolor = saturate( color );\n\t'],
  filmic:['color = LINEAR_REC2020_TO_LINEAR_SRGB * color;\n\tcolor = clamp( color, 0.0, 1.0 );\n\treturn color;','color = LINEAR_REC2020_TO_LINEAR_SRGB * color;\n\tcolor = clamp( color, 0.0, 1.0 );\n\t']
}
export function patch(chunk){
  let out=chunk;const done=[]
  for(const [mode,[from,to]] of Object.entries(ends)){
    if(saturation[mode]===1||!out.includes(from))continue
    out=out.replace(from,to+sat(saturation[mode])+'\n\treturn color;');done.push(mode)
  }
  return {chunk:out,done}
}

// The same curves in JavaScript, for the tests and for tuning: linear [r,g,b] in, linear [r,g,b] out.
const mat=(m,c)=>[0,1,2].map(i=>m[0][i]*c[0]+m[1][i]*c[1]+m[2][i]*c[2]) // three.js mat3 columns
const fit=v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081)
const resat=(c,s)=>{const y=.2126*c[0]+.7152*c[1]+.0722*c[2];return c.map(v=>clamp(y+(v-y)*s))}
export function aces(rgb,exposure=1,s=saturation.aces){
  const inM=[[.59719,.076,.0284],[.35458,.90834,.13383],[.04823,.01566,.83777]]
  const outM=[[1.60475,-.10208,-.00327],[-.53108,1.10813,-.07276],[-.07367,-.00605,1.07602]]
  const c=mat(outM,mat(inM,rgb.map(v=>v*exposure/.6)).map(fit)).map(clamp)
  return s===1?c:resat(c,s)
}
export function agx(rgb,exposure=1,s=saturation.filmic){
  const toRec=[[.6274,.0691,.0164],[.3293,.9195,.088],[.0433,.0113,.8956]],toSrgb=[[1.6605,-.1246,-.0182],[-.5876,1.1329,-.1006],[-.0728,-.0083,1.1187]]
  const inset=[[.856627153315983,.137318972929847,.11189821299995],[.0951212405381588,.761241990602591,.0767994186031903],[.0482516061458583,.101439036467562,.811302368396859]]
  const outset=[[1.1271005818144368,-.1413297634984383,-.14132976349843826],[-.11060664309660323,1.157823702216272,-.11060664309660294],[-.016493938717834573,-.016493938717834257,1.2519364065950405]]
  const lo=-12.47393,hi=4.026069
  const curve=x=>{const x2=x*x,x4=x2*x2;return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232}
  let c=mat(inset,mat(toRec,rgb.map(v=>v*exposure))).map(v=>clamp((Math.log2(Math.max(v,1e-10))-lo)/(hi-lo))).map(curve)
  c=mat(toSrgb,mat(outset,c).map(v=>Math.max(0,v)**2.2)).map(clamp)
  return s===1?c:resat(c,s)
}
// The screen's mean luma and saturation (HSV) of 8-bit sRGB RGBA bytes, as the comparison shots report them.
export function metered(bytes){
  let l=0,s=0;const n=bytes.length>>2
  for(let i=0;i<bytes.length;i+=4){
    const r=bytes[i],g=bytes[i+1],b=bytes[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b)
    l+=.2126*r+.7152*g+.0722*b;s+=hi?(hi-lo)/hi:0
  }
  return n?{luma:+(l/n/255).toFixed(4),saturation:+(s/n).toFixed(4)}:{luma:NaN,saturation:NaN}
}
