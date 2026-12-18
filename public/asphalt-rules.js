// B1241 (M176): how worn a street's asphalt is. B1446 gave every carriageway the same sealed cracks, small patches and
// lids; now a street's age decides how much of it there is: a main road or a new quarter's street is resurfaced often
// and stays dark and clean, an old street in a Soviet-era district is pale and grey, its cracks run across it every few
// metres and along its middle joint, the wheel paths craze into alligator cracks, and it is patched in lane-long
// sections, trenches across it and rings round its lids. All of it is drawn by the road shader (winter.js) in the
// tile's one road surface mesh, from a number per vertex the asphalt carries anyway (its `paving`, 0 until now): no
// texture, no geometry, no draw call. Pure, for streets.js, winter.js and the tests.

import {roadClass} from './jams-rules.js'
import {newQuarters} from './housing-rules.js'

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// Districts and quarters (areas.js labelsAt: county, town, district, quarter) whose streets were laid in Soviet
// times and are patched more than they are renewed.
export const OLD_DISTRICTS=new Set(['Lasnamäe linnaosa','Mustamäe linnaosa','Haabersti linnaosa','Põhja-Tallinna linnaosa'])
export const OLD_QUARTERS=new Set(['Kopli','Sitsi','Pelguranna','Karjamaa','Paljassaare','Väike-Õismäe','Annelinna','Kreenholmi','Pähklimäe'].map(q=>q+' asum'))
// How worn each class of road is to begin with (jams-rules.js roadClass): the main roads are resurfaced every few
// years, an arterial road now and then, a street when it falls apart.
export const BASE={main:.12,arterial:.3,street:.46}
// The share of wear a street's own history adds or takes away, the same for every player.
const spread=.22
// A whole number from a street's name or first point.
function seedOf(way){
  const s=way?.name||(way?.line?.[0]||[0,0]).map(v=>Math.round(v)).join(',')
  let h=2166136261
  for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619)
  return (h>>>0)/4294967296
}
// How worn a carriageway is, .02 (just laid) to .96 (crazed and patched all over); labels as areas.js gives them.
export function wear(way,labels=[]){
  const [,,district='',quarter='']=labels
  let w=BASE[roadClass(way)]??BASE.street
  if(way&&way.width<6)w+=.12 // a narrow side street or yard road
  if(OLD_DISTRICTS.has(district)||OLD_QUARTERS.has(quarter))w+=.3
  if(newQuarters.has(quarter))w-=.3
  return clamp(w+(seedOf(way)-.5)*spread,.02,.96)
}
// The number the shader reads: minus one, minus the kerbs (a whole number, kept for the kerb's gutter), minus the
// wear (kept off whole numbers, so a float32 that arrives a hair off still floors to its kerbs). Other surfaces keep
// their positive pattern number (road-surface.js), plain asphalt without a street 0.
export const code=(w,kerbs=0)=>-(1+kerbs+clamp(w,.02,.96))
export function decode(v){
  if(!(v<-.5))return null
  const c=-v-1,kerbs=Math.floor(c)
  return {kerbs,wear:c-kerbs}
}
// The share of the street's pieces of 11 m with a small patch (a dug-up and filled cut), its 41 m stretches with
// one lane resurfaced, its 53 m stretches with a trench across, its 6 m stretches with a crack across, and how much
// of a lane's wheel path crazes (alligator cracks): all from its wear.
export const PATCH={every:11,base:.06,wear:.5}
export const SECTION={every:41,base:.06,wear:.36}
export const TRENCH={every:53,base:.03,wear:.24}
export const TRANSVERSE={every:6,from:.25,to:.85,most:.75}
export const ALLIGATOR={from:.55,to:.85}
// Where the noise of B1446's crack network starts to show (lower: more of it), by wear.
export const NETWORK={at:.75,wear:.3}
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const chances=w=>({
  patch:PATCH.base+PATCH.wear*w,
  section:SECTION.base+SECTION.wear*w,
  trench:TRENCH.base+TRENCH.wear*w,
  transverse:TRANSVERSE.most*smooth(TRANSVERSE.from,TRANSVERSE.to,w),
  alligator:smooth(ALLIGATOR.from,ALLIGATOR.to,w),
  network:1-clamp((NETWORK.at-NETWORK.wear*w-.5)/.5), // the rough share of the street the noise network reaches
  ringed:smooth(.3,.7,w), // a lid in a ring of newer asphalt
})
