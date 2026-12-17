// B1294, B1325: what is under the feet, how a step on it sounds and where it leaves a print. Pure rules.
import {surfaces} from './road-surface.js'
// raised: on a floor, a roof or a bridge instead of the ground. road counts the pavement too: true, or its
// class (road-surface.js, B1411), so cobbles rumble and gravel crunches; loose ground keeps its snow.
export function under({city=true,raised=false,ice=false,road=false,snow=false,rain=0}){
  if(!city||raised)return 'floor'
  if(ice)return 'ice'
  const kind=road===true?'asphalt':surfaces[road]?.sound
  if(kind)return snow?(surfaces[road]?.paved===false?'snow':'slush'):kind==='asphalt'&&rain>.2?'wet':kind
  return snow?'snow':'grass'
}
// Each step is one or two short grains of noise: [delay s, pitch Hz, spread Hz, narrowness, loudness, length s].
// Running is brighter and louder (fast).
export const steps={
  // B1411: cobbles knock twice, gravel crunches, dirt thuds.
  cobbles:[[0,1150,380,1.5,.25,.045],[.018,560,160,1.3,.14,.05]],
  gravel:[[0,1700,900,.8,.22,.09],[.035,2700,800,.9,.13,.08]],
  dirt:[[0,360,130,.9,.28,.08]],
  asphalt:[[0,750,350,1.2,.24,.07]],
  // Snow creaks: a bright crunch and a lower one as the foot sinks in.
  snow:[[0,2300,700,.9,.2,.1],[.055,1250,300,1.6,.24,.12]],
  grass:[[0,430,160,.7,.26,.09],[.03,1900,600,.7,.06,.07]],
  slush:[[0,820,260,.7,.19,.1],[.04,2500,700,.8,.1,.1]],
  wet:[[0,900,300,1,.22,.07],[.035,3100,900,.8,.12,.09]],
  ice:[[0,2900,500,3.2,.27,.045]],
  floor:[[0,390,90,2.6,.55,.06],[.004,1850,400,2,.07,.03]],
}
export const fast={pitch:1.4,loud:1.3}
// Prints: one every stride, left and right in turn, for a minute and a half and then they fade.
export const prints={most:420,keep:60,fade:30,apart:speed=>Math.min(1.15,.55+.09*speed)}
export const leaves=kind=>kind==='snow'
