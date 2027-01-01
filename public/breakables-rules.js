// B1200 (M135, after B1384, B1398, B1546): what breaks at what speed, what is left lying and for how long, what one
// on foot can do with the loose things, and what the police make of it. The street things themselves, their weight
// and strength are in thing-rules.js and mass-rules.js; things.js and breakables.js do the drawing and the playing.
// No drawing and no game state here, so the tests can use it.
import {things,mended,chance} from './thing-rules.js'
import {masses,impact} from './mass-rules.js'
import {maxWanted} from './chase.js'
import {validWay} from './topple-rules.js'

export const loose=Object.keys(things).filter(k=>things[k].loose)

// The speed (m/s) from which a mover of kg breaks a thing off its foot: 0 for a loose one it simply knocks away,
// Infinity for one it never breaks. A car of 1300 kg: a bin at 2.8 m/s, a sign 7.8, a lamp post 17.5 (63 km/h).
export function breakSpeed(kind,kg=1300){
  const m=masses[kind]
  if(!m)return Infinity
  if(!m.fixed)return m.kg*4<=kg?0:Infinity
  return Math.sqrt(2000*m.strength/kg)
}
// The share of its speed a mover of kg loses on a thing at speed: a cone next to nothing, a lamp post all of it.
export const slowdown=(kind,kg,speed)=>speed>0?1-impact(kg,speed,kind).after/speed:0

// How long a broken thing stays broken: then it is put back where nobody near can see it come. Nobody within
// watch metres, or else at the latest after a second spell.
export const resetAfter=mended,watch=70
export const due=(until,now,nearest)=>now>=until&&(nearest>=watch||now>=until+resetAfter)

// What flies off besides the thing: glass splinters, litter out of a bin or a box, wooden splinters. count of
// pieces for a crash at speed m/s, never more than most; no more than sets of them at once in the whole town, and no
// more than bodies (whole things or their parts) lying about; the oldest go first.
export const most=14,sets=6,bodies=70
export const bitsOf=kind=>{const q=things[kind];return !q?null:q.glass?'glass':q.litter?'litter':q.made==='wood'?'splinters':null}
export function debris(kind,speed){
  const k=bitsOf(kind),v=Math.max(0,speed||0)
  if(!k)return 0
  return Math.min(most,Math.round((k==='glass'?8:k==='litter'?6:3)+v*(k==='splinters'?.25:.4)))
}

// Public property: the town's posts, shelters, benches, bins, boards and its traffic cones, not somebody's box.
export const property=kind=>!!things[kind]&&(!things[kind].loose||kind==='cone'||kind==='barrier')
// Breaking it where the police see it (within reach metres, in sight) is a little crime: a short first star, or a
// few seconds more on a chase that is on already. Far less than shooting (escalate() in chase.js: 10 and 7).
export const policeReach=40
export const vandalism=wanted=>Math.min(maxWanted,wanted>0?wanted+3:6)
// A row of cones mown down at once is one offence: no second bump within bumpGap seconds.
export const bumpGap=3

// On foot: E within reach of a bin or a loose thing kicks it over (it flies off at kick m/s), E at a loose thing
// light enough lifts it, E again throws it ahead at throwSpeed.
export const reach=1.6,kick=4.5,lift=12
export const kickable=kind=>kind==='bin'||!!things[kind]?.loose
export const liftable=kind=>!!things[kind]?.loose&&things[kind].kg<=lift
// m/s as flight() (thing-rules.js) takes it: a box lands some 6 m off, a crate 4.
export const throwSpeed=kind=>Math.max(3.5,Math.min(6,5.5*Math.sqrt(4/things[kind].kg)))
// Where a thrown thing flies from: in front of the chest. a: the way the thrower looks (0 is -z).
export const hands=(p,a)=>({x:p.x-Math.sin(a)*.45,y:p.y+1.05,z:p.z-Math.cos(a)*.45})

// The room state keeps what is broken, so that one who comes later sees it too: one entry a thing, at most MOST.
// k the kind, x,z its place, a and v how it flew off, until when it is put back (seconds of net.now()). B1997: end is how each
// of its pieces came to lie (topple-rules.js endOf), one after another.
export const MOST=40
export const keyOf=(k,x,z)=>'broke:'+k+':'+Math.round(x)+':'+Math.round(z)
export function validBroke(key,o){
  return !!o&&typeof o==='object'&&typeof o.k==='string'&&Object.hasOwn(things,o.k)&&key===keyOf(o.k,o.x,o.z)&&
    [o.x,o.z,o.a,o.v,o.until].every(Number.isFinite)&&o.v>=0&&o.v<=60&&o.until>0&&
    Object.keys(o).every(k=>['k','x','z','a','v','until','h','end'].includes(k))&&(o.h===undefined||o.h===true)&&(o.end===undefined||validWay(o.end,12,true))
}
// B1997: lying things a tumble pushed on, in an event: [kind, x, z, which piece, its way, and for one that was thrown (B2327) the place x,y,z
// its way counts from].
export const validPushed=l=>Array.isArray(l)&&l.length>0&&l.length<=5&&l.every(o=>Array.isArray(o)&&(o.length===5||o.length===6&&Array.isArray(o[5])&&o[5].length===3&&o[5].every(Number.isFinite))&&Object.hasOwn(things,o[0])&&Number.isFinite(o[1])&&Number.isFinite(o[2])&&Number.isInteger(o[3])&&validWay(o[4]))
// A thrown thing in an event: where it was taken from (k,x,z) and where it leaves the hands (X,Y,Z), way a, speed v.
// B1159: u its speed up; a dragged bin let go too (v 0, grab-rules.js classOf), and a drop with no speed at all.
export const validToss=o=>!!o&&typeof o==='object'&&Object.hasOwn(things,o.k)&&(liftable(o.k)||o.k==='bin')&&
  [o.x,o.z,o.X,o.Y,o.Z,o.a,o.v].every(Number.isFinite)&&Math.hypot(o.X-o.x,o.Z-o.z)<400&&o.v>=0&&o.v<=11&&
  [o.u,o.r].every(v=>v===undefined||Number.isFinite(v)&&Math.abs(v)<=12)

// Where the loose things stand along a street, beside the furniture of verges.js. kind: 0 lamp, 1 bench, 2 bin.
// Answers [kind of thing, u across, v along] in the frame of the piece (verges.js toWorld), the same on every computer.
export function strewn(kind,x,z){
  const r=chance(x,z,71),out=[]
  if(kind===0&&r<.16){
    // Cones left by the kerb after some works: one to three in a line.
    const n=1+Math.floor(chance(x,z,72)*3)
    for(let i=0;i<n;i++)out.push(['cone',-.8,1.2+i*1.3])
  }else if(kind===1&&r<.14)out.push(['chair',-1.05,.4+chance(x,z,73)*.6])
  else if(kind===2&&r<.3)out.push([r<.2?'box':'crate',.15,.85])
  if(kind===2&&r<.08)out.push(['box',.2,1.45])
  return out
}
