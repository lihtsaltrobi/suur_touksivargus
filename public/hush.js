// B1322: how much of a sound at (x,z) the player hears past the houses in between (hush-rules.js). Each sound
// asks with its own key; the answer is kept for a quarter of a second, or until the player or the sound moves on,
// so a dozen sounds cost a few hundred box checks a second. Rooms and games have no houses in between.
// B1201: the way is propagation-rules.js path(): round one corner a sound is only partly muffled, behind a block
// fully, and from inside a house (not a passage under one) the street comes through its walls. One-shot sounds of
// sound.js (shots, booms, horns, clangs) ask here too, keyed by their place to the metre.
import {path,open,margin} from './propagation-rules.js'
import {under} from './reverb-rules.js'
import {inside} from './hush-rules.js'
import * as sound from './sound.js'
import {p,town,testApi} from './game.js'

const kept=new Map()
let asked=0,worked=0
// The houses of the tiles round the segment from a to b, out as far as a way round one corner can go, and the
// passages under houses there.
function gather(ax,az,bx,bz){
  const m=margin(Math.hypot(bx-ax,bz-az)),minX=Math.min(ax,bx)-m,maxX=Math.max(ax,bx)+m,minZ=Math.min(az,bz)-m,maxZ=Math.max(az,bz)+m
  const houses=[],ways=[]
  for(const t of town.tiles?.values?.()||[]){
    if(t.x+170<minX||t.x-170>maxX||t.z+170<minZ||t.z-170>maxZ)continue
    for(const s of t.solids||[])if(s.line&&!(s.maxX<minX||s.minX>maxX||s.maxZ<minZ||s.minZ>maxZ))houses.push(s)
    for(const w of t.ways||[])if(w.passage)ways.push(w)
    for(const l of t.under?.over.values()||[])ways.push(...l) // B1751
  }
  return {houses,ways}
}
// The way between two points of the city; a listener in a passage under a house is out in the street.
export function between(ax,az,bx,bz,o={}){
  worked++
  const {houses,ways}=gather(ax,az,bx,bz),free=ways.length&&under(ax,az,ways)
  return path(free?houses.filter(h=>!inside(h.line,ax,az)):houses,ax,az,bx,bz,o)
}
export function heard(key,x,z,o,now=performance.now()/1000){
  asked++
  if(p.room!=='city')return open
  const k=kept.get(key)
  if(k&&now-k.at<.25&&Math.abs(k.px-p.x)+Math.abs(k.pz-p.z)<1.5&&Math.abs(k.x-x)+Math.abs(k.z-z)<1.5)return k.damp
  const d=between(p.x,p.z,x,z,o)
  kept.set(key,{at:now,px:p.x,pz:p.z,x,z,damp:d})
  if(kept.size>200)for(const [id,o] of kept)if(now-o.at>5)kept.delete(id)
  return d
}
sound.through(at=>heard('at:'+Math.round(at.x)+','+Math.round(at.z),at.x,at.z,{indoors:!!at.indoors}))
testApi({propagation:{between:(a,b,o)=>between(a.x,a.z,b.x,b.z,o),here:(b,o)=>p.room==='city'?between(p.x,p.z,b.x,b.z,o):open,get kept(){return kept.size},get asked(){return asked},get worked(){return worked}}})
