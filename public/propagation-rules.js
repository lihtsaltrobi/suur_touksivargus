// B1201 (rob M136): how a sound carries through the city. Pure, for hush.js, sound.js, reverb.js and the tests.
// A sound reaches the ears by one of three ways, the best one wins:
//  open    nothing in between: only the distance (loudness, distance-rules.js) and the air (air(), the highs fade).
//  corner  a house in the straight line, but the sound bends round one corner of it: the longer the detour, the
//          duller and quieter, never as dull as through the house (diffraction; low tones bend, high ones less).
//  walls   no way round one corner (behind a block): through the houses, damp() of hush-rules.js (B1322).
// On top, a shell: the listener inside a house hears the street through its walls and windows, and a sound marked as
// indoors (a club, a flat) is heard from the street the same way. Far loud sounds arrive late (343 m/s).
import {inside,walls,damp} from './hush-rules.js'
import {air} from './distance-rules.js'

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const open={level:1,hz:20000,via:'open',walls:0,detour:0,shell:0}
// Speed of sound in air (m/s). Below `prompt` metres the lag (under 60 ms) is left out: what the player does near
// by should answer at once.
export const speed=343,prompt=20
export const lag=metres=>Number.isFinite(metres)&&Math.abs(metres)>=prompt?Math.abs(metres)/speed:0
// Round one corner: a detour of 0 m (the corner just touches the line) takes a little, `full` metres or more take as
// much as one house (damp(1)). Level goes straight, the low-pass by octaves.
export const bendFull=12
export function bend(detour){
  const s=clamp(detour/bendFull),one=damp(1)
  return {level:.9+(one.level-.9)*s,hz:6000*(one.hz/6000)**s}
}
// What a shell (a house's walls and windows) leaves of a sound passing it.
export const shellDamp={level:.4,hz:800}
// A corner point of house h, `out` metres out from its middle so that a line to it passes outside the walls, or null
// where that point falls inside a house (a corner where two houses of a row meet is no way round).
const middle=h=>h.mid??=(()=>{let x=0,z=0;const l=h.line;for(const [u,v] of l){x+=u;z+=v}return [x/l.length,z/l.length]})()
// Whether nothing in `houses` stands between a and b (a house with either end inside it does not count: hush-rules.js).
export const clear=(houses,ax,az,bx,bz)=>walls(houses,ax,az,bx,bz,1)===0
const box=(h,x,z)=>x>=h.minX&&x<=h.maxX&&z>=h.minZ&&z<=h.maxZ
// The shortest way from a to b round one corner of the houses, as its detour (metres longer than the straight line),
// or Infinity when there is none within `most` metres. Corners are tried shortest first, so the first one clear
// both ways is the answer and the rest are not looked at.
export function around(houses,ax,az,bx,bz,most=bendFull,out=.6){
  const d=Math.hypot(bx-ax,bz-az),tries=[]
  for(const h of houses){
    const [mx,mz]=middle(h)
    for(let k=0;k<h.line.length;k++){
      const x=h.line[k][0],z=h.line[k][1]
      // B1982: this corner's way is at least that of the wall's own corner less twice what it stands out; most are far too long.
      if(Math.sqrt((x-ax)*(x-ax)+(z-az)*(z-az))+Math.sqrt((bx-x)*(bx-x)+(bz-z)*(bz-z))-d>most+out*2+1e-6)continue
      const ux=x-mx,uz=z-mz,l=Math.hypot(ux,uz)||1,cx=x+ux/l*out,cz=z+uz/l*out
      const detour=Math.hypot(cx-ax,cz-az)+Math.hypot(bx-cx,bz-cz)-d
      if(detour<=most)tries.push([detour,cx,cz])
    }
  }
  tries.sort((a,b)=>a[0]-b[0])
  for(const [detour,cx,cz] of tries){
    if(houses.some(h=>box(h,cx,cz)&&inside(h.line,cx,cz)))continue
    if(clear(houses,ax,az,cx,cz)&&clear(houses,cx,cz,bx,bz))return detour
  }
  return Infinity
}
// How many shells the way crosses: houses with the listener (a) inside and the sound outside, and, for a sound that
// is indoors (`indoors`), the house it is in when the listener is not in the same one.
export function shells(houses,ax,az,bx,bz,indoors=false){
  let n=0
  for(const h of houses){
    const a=box(h,ax,az)&&inside(h.line,ax,az),b=box(h,bx,bz)&&inside(h.line,bx,bz)
    if(a&&!b)n++
    else if(b&&!a&&indoors)n++
  }
  return Math.min(n,2)
}
// The way from the listener (a) to a sound (b) past `houses` (city.js solids with `line` and a box): its level
// (0 to 1), the highest frequency still heard (Hz, a low-pass), and how: via, walls, detour, shell.
export function path(houses,ax,az,bx,bz,{indoors=false}={}){
  const n=walls(houses,ax,az,bx,bz)
  let way=open
  if(n){
    const detour=around(houses,ax,az,bx,bz),through=damp(n)
    if(detour<Infinity){const b=bend(detour);way=b.level>=through.level?{...b,via:'corner',walls:n,detour,shell:0}:{...through,via:'walls',walls:n,detour,shell:0}}
    else way={...through,via:'walls',walls:n,detour:Infinity,shell:0}
  }
  const s=shells(houses,ax,az,bx,bz,indoors)
  return s?{...way,level:way.level*shellDamp.level**s,hz:Math.min(way.hz,shellDamp.hz/(s>1?1.5:1)),shell:s}:way
}
// How far round a way can bend at most for `metres` between the ends: houses further than this from the straight line
// cannot give a corner within bendFull, so the caller need not gather them.
export const margin=(metres,most=bendFull)=>Math.sqrt(most*(2*metres+most))/2+1
// What arrives of a sound `metres` away by way `way`: its level, its low-pass (the air and the way, whichever is
// duller) and its lag (s).
export const arrive=(metres,way=open)=>({level:way.level,hz:Math.min(air(metres),way.hz),lag:lag(metres)})
// How shut in the listener is, 0 (open field, the shore) to 1 (a narrow street of high houses), from the rays of
// reverb.js (each {d, high} or null): the share of the round closed by near high walls, and by walls facing each other.
export function enclosure(hits){
  const n=hits.length
  if(!n)return 0
  const weight=h=>h?Math.min(1,h.high/12)*Math.max(0,1-h.d/50):0
  let closed=0,both=0
  for(let i=0;i<n;i++){closed+=weight(hits[i]);if(i<n/2)both+=Math.min(weight(hits[i]),weight(hits[i+n/2]))}
  return clamp((closed/n+both/(n/2))/2)
}
// Most one-shot sounds of the world playing at once; a new one past it is left out (it would be lost in the din).
export const voices=24
