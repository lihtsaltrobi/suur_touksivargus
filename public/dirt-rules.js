// B891: how dirty a car gets. Pure, for tests. Dirt runs 0 (clean) to 1 (caked in slush).
// Salted winter streets throw slush up: about 1.2 km of driving fills it, snowy verges and
// yards splash less. Other seasons keep a car as it is; rain rinses it, Pesula cleans it at once.
export const levels=5,washPrice=4
const clamp=v=>Math.max(0,Math.min(1,v))
// B1411: muddy, a gravel or dirt road in the rain, dirties a car in any season.
export function grow(dirt,metres,season,road,muddy=false){
  if(muddy&&metres>0)return clamp((dirt||0)+metres/1500)
  if(season!=='winter'||!(metres>0))return dirt||0
  return clamp((dirt||0)+metres/(road?1200:3000))
}
// A full shower of rain (1) takes a fully dirty car clean in about 40 s. Snow does not.
export function rinse(dirt,seconds,rain,snow){
  if(snow||!(rain>.2)||!(seconds>0))return dirt||0
  return clamp((dirt||0)-seconds*rain/40)
}
// Two decimals for the wire; the drawing only needs a few steps.
export const wire=dirt=>Math.round(clamp(dirt||0)*100)/100
export const level=dirt=>Math.max(0,Math.min(levels-1,Math.ceil(clamp(dirt)*(levels-1)-.2)))
