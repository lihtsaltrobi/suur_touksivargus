// B1241 (M176): how worn a street's asphalt is. B1446 gave every carriageway the same sealed cracks, small patches and
// lids; now a street's age decides how much of it there is: a main road or a new quarter's street is resurfaced often
// and stays dark and clean, an old street in a Soviet-era district is pale and grey, its cracks run across it every few
// metres and along its middle joint, the wheel paths craze into alligator cracks, and it is patched in lane-long
// sections, trenches across it and rings round its lids.
// B1278 (M222): what lies along the kerbs. A street with pavements has a 30 cm concrete gutter at its kerbs with a drain
// grate every 27 m and one just past each junction (before its crossing), round cast-iron lids in the middle of its
// lanes and none in a junction or on its crossings; at a zebra crossing the kerb drops flush with a strip of studded
// warning tiles behind it.
// All of it is drawn by the road shader (winter.js) in the tile's one road surface mesh, from a number per vertex the
// asphalt carries anyway (its `paving`, 0 until now): no texture, no new geometry but the dropped kerbs' pads, which
// are surface pieces of the same mesh (road-layers.js rank), no draw call. Pure, for streets.js, winter.js and tests.

import {roadClass} from './jams-rules.js'
import {newQuarters} from './housing-rules.js'
import {lift,rank,rankOf} from './road-layers.js'
import {surfaces} from './road-surface.js'

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// B1712: what a worn street's asphalt pales to, as the factor on new asphalt's linear colour (road-surface.js color
// to worn, docs/art-direction.md): none up to PALE.from, all of it at PALE.to of the street's wear.
const linear=(hex,k)=>{const c=(hex>>16-8*k&255)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4}
export const PALE={rgb:[0,1,2].map(k=>+(linear(surfaces.asphalt.worn,k)/linear(surfaces.asphalt.color,k)).toFixed(3)),from:.35,to:.96}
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
// The kerbs of a piece of carriageway from its edges (road-joins.js: 4 the pavement on the right, side -1, 8 on the
// left, side +1): bit 1 the right, 2 the left. A gutter only where there is a pavement, so a kerb.
export const kerbsOf=edges=>(edges&4?1:0)|(edges&8?2:0)
// The number the shader reads: minus one, minus the kerbs, minus the wear (kept off whole numbers, so a float32 that
// arrives a hair off still floors to its kerbs). Other surfaces keep their positive pattern number (road-surface.js),
// plain asphalt without a street 0.
// B981: and minus four times the edges that meet a fork partner's asphalt (overlap-rules.js; bit 1 the right, 2 the
// left), where the shader draws no kerb bank and no dark edge, for they lie inside the fork's one surface.
export const code=(w,kerbs=0,meets=0)=>-(1+kerbs+4*meets+clamp(w,.02,.96))
export function decode(v){
  if(!(v<-.5))return null
  const c=-v-1,bits=Math.floor(c)
  return {kerbs:bits&3,meets:bits>>2,wear:c-bits}
}
// Whether side (-1 right, +1 left) of a piece with these kerbs has one.
export const kerbed=(kerbs,side)=>side<0?(kerbs&1)===1:(kerbs&2)===2

// ---- What the shader draws, as numbers it is built with (winter.js) and the tests check.
// The gutter: metres of concrete channel at the kerb. The white edge line (streets.js) lies clear of it.
export const GUTTER=.3
export const EDGE_LINE=.4 // its middle, metres from the kerb; .13 wide, so 3.5 cm of asphalt between
// Drain grates in the gutter: one every `every` metres along each kerb, the first `first` (right, left side) into
// each piece of the street's line, a frame of `half` metres (along, across) whose middle lies `at` from the kerb.
// And one `corner` metres past each junction's patch (junctions.js), just before its crossing, where the water runs.
// The periodic ones keep `clear` metres from a junction's patch, off its crossing and stop line.
export const GRATE={every:27,first:[-7,6.5],at:.15,half:[.25,.12],corner:1.6,clear:9}
// Grates along one kerb (side) of a piece from metre `from` to `to` of its line, junction patches [{at, r}] in metres
// along the same line: the shader's rule, laid out.
export function grates(from,to,side,junctions=[]){
  const out=[],first=GRATE.first[side<0?0:1],{every}=GRATE
  for(let s=Math.ceil((from-first-every/2)/every)*every+first+every/2;s<=to;s+=every){
    const near=junctions.some(j=>Math.abs(s-j.at)<j.r*1.3+GRATE.clear)
    if(s>=from&&!near)out.push(s)
  }
  for(const j of junctions)for(const k of [-1,1]){const s=j.at+k*(j.r*1.3+GRATE.corner);if(s>=from&&s<=to)out.push(s)}
  return out.sort((a,b)=>a-b)
}
// Manhole lids: at most one in each `lot` metre square of the world (at a random spot in its middle 60%), kept where
// that spot falls in the middle of a lane (lanes of about `lane` metres) and `clear` metres past any junction's
// patch, so never in a junction, on a zebra crossing or its stop line. `r` the lid's radius.
export const LID={lot:21,chance:.55,lane:3.3,band:.24,clear:10,r:.33,ring:.7}
// Whether a lid whose middle lies `a` (0 the middle of the road, 1 its kerb) across a carriageway `half` metres wide
// each way, and `junction` metres from the edge of the nearest junction patch, would be drawn.
export function lidFits(a,half,junction=Infinity){
  const lanes=Math.max(1,Math.floor(half/LID.lane+.5)),f=(a*lanes)%1
  return a<.93&&Math.abs(f-.5)<LID.band&&junction>LID.clear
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
// A dropped kerb at a zebra crossing: from the carriageway's edge the granite runs flush for `flush` metres, then
// `tactile` metres of warning tiles, over `long` metres along the street (the crossing's stripes and a margin).
// Laid as a surface piece over the kerb and the pavement and under the asphalt, so it takes the surface's rank.
export const DROP={flush:.3,tactile:.6,margin:.3,h:.069,color:0xa3a29d,code:6.2,scale:.1}
export const dropRank=()=>rank(DROP.h,'surface')
export const dropFits=()=>DROP.h>.067&&DROP.h<lift.surface&&dropRank()===rankOf.surface
