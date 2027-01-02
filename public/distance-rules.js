// B1506: how far a place is, the same everywhere: the straight line on the ground (x and z, world metres) from
// where the player is now, written in one way. The big map's lists and legend, the minimap, the phone and the HUD
// all use these, so the map's "110 m" is the HUD's "110 m". A route along the streets is longer and is always
// named as one ("teed mööda").
export const straight=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// B2392: whole numbers put together: toFixed() took a third of a millisecond of each picture on a console, where the way's sign asks every time.
export function distanceText(d){
  if(!(d>=995))return Math.round(d/10)*10+' m'
  if(!(d<19950))return Math.round(d/1000)+' km'
  const n=Math.round(d/100);return Math.floor(n/10)+','+n%10+' km'
}
export const farText=(a,b)=>distanceText(straight(a,b))

// B1321: how loud and how bright a sound arrives over a distance. Pure, for sound.js and the tests.
// Within `near` metres a sound keeps its loudness; beyond it, it falls 6 dB with each doubling of the distance
// (the inverse distance law); towards `reach` it fades smoothly to nothing, so a sound does not stop at an edge.
export function fall(metres,near,reach){
  const d=Math.abs(metres)
  if(!Number.isFinite(d)||d>=reach)return 0
  const edge=1-(d/reach)**2
  return Math.min(1,near/Math.max(d,near))*edge*edge
}
// The air takes the highs: the highest frequency still heard well at `metres` (Hz, for a low-pass). Close by
// nothing is lost; at 100 m a sound is noticeably duller, at a few hundred metres only its rumble is left.
export const air=metres=>{const d=Math.abs(metres);return Number.isFinite(d)?Math.max(900,20000/(1+d/25)):20000}
// Each kind of sound: within how many metres it keeps its loudness, and how far it carries at all.
export const carries={
  shot:{near:4,reach:120},
  boom:{near:12,reach:300},
  clang:{near:3,reach:80},
  shatter:{near:3,reach:70},
  pop:{near:4,reach:110},
  bark:{near:4,reach:60},
  horn:{near:5,reach:90},
}
export const loudness=(kind,metres)=>{const c=carries[kind];return c?fall(metres,c.near,c.reach):0}
