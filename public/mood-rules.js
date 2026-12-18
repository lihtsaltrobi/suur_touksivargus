// B1336: music that follows the situation. Pure rules for music.js (its 'auto' style) and mood.js.
// The game gives a tension from 0 to 1; a band of it picks the style and, within the band, how many layers play.

// How tense the moment is, from what the game knows: the wanted level (0–50, ten a star), seconds since the last
// shot, blast or blow heard near by, speed in a vehicle (m/s, null on foot) and health (0–100).
export function tension({wanted=0,fight=Infinity,speed=null,health=100}={}){
  const chase=wanted>0?.62+.38*Math.min(1,wanted/40):0
  const brawl=fight<12?.78-.2*Math.max(0,fight-4)/8:0
  const drive=Number.isFinite(speed)?.3+.28*Math.min(1,Math.abs(speed)/35):Math.min(.15,Math.abs(speed||0))
  const hurt=health<35?.12*(35-Math.max(0,health))/35:0
  return Math.min(1,Math.max(chase,brawl,drive)+hurt)
}
// Rises within about a second when things heat up and settles over about ten when they calm down.
export function follow(now,target,dt){
  if(!Number.isFinite(now))return target
  const tau=target>now?.8:10
  return now+(target-now)*(1-Math.exp(-Math.max(0,dt)/tau))
}
// The bands: calm (walking, sitting) is classical, on the move house, a chase or a fight hard rock.
export const bands=[{style:'classical',from:0,to:.25},{style:'house',from:.25,to:.6},{style:'rock',from:.6,to:1}]
export const styleFor=t=>(bands.find(b=>t<b.to)||bands[bands.length-1]).style
// Layers within a band: 1 the harmony and the bass, 2 with the kick, 3 everything. For a style still held
// while the tension has left its band, it plays thinly below the band and fully above it.
export function layersFor(t,style=styleFor(t)){
  const b=bands.find(b=>b.style===style)||bands.find(b=>t<b.to)||bands[bands.length-1]
  return Math.max(1,Math.min(3,1+Math.floor(3*(t-b.from)/(b.to-b.from))))
}
export const roles={pad:1,pluck:1,string:1,piano:1,guitar:1,bass:1,kick:2,hat:3,clap:3,snare:3}
export const heard=(voice,layers)=>(roles[voice]||3)<=layers
// When the style may change, only ever at the start of a bar: into a tenser style after two bars of the old one,
// back into a calmer one only after eight, so the music does not flip at every corner.
const rank={classical:0,house:1,rock:2}
export function change(current,wanted,bars){
  if(!current)return wanted
  if(wanted===current)return current
  return bars>=(rank[wanted]>rank[current]?2:8)?wanted:current
}
