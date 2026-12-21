// B1660: Tulika 9/11 in Kristiine, where hard techno plays round the clock and a few people dance before the
// door. Pure rules, so node tests can import them: where the door is, how loud the loop is at a distance, who
// dances where, and the loop's events on the clock everybody shares, so every client hears the same bar and
// sees the same step. techno.js builds the door and the dancers and makes the sound.
import {project} from './projection.js'

export const name='Tulika 9/11',who=name+' · techno'
// Maa- ja Ruumiamet's In-ADS reference point of Tulika tn 11 (the 9/11 pair shares the yard), WGS84 lon, lat.
export const lonLat=[24.718685,59.430460]
const [x,z]=project(lonLat)
export const venue={x,z}
export const bpm=145,beat=60/bpm,step=beat/4 // sixteenths
// Built within build metres of the door, heard within hear, the sound nodes let go beyond quiet, dropped beyond drop;
// the dancers move only within watch.
export const reach={build:220,hear:90,quiet:130,drop:280,watch:120}
// How loud the loop is at a distance: full by the door, gone at reach.hear, a club through a wall rather than a stadium.
export const loudness=m=>m>=reach.hear?0:m<=8?1:(reach.hear-m)/(reach.hear-8)
// Who dances: a ring of figures before the door, each with a look, a move and a phase of their own.
export const crowd=6
export function dancers(seed=7){
  const out=[]
  for(let i=0;i<crowd;i++){
    const a=i/crowd*2*Math.PI+.4,r=2.2+(i%2)*.9
    out.push({x:venue.x+Math.sin(a)*r,z:venue.z+Math.cos(a)*r,a:a+Math.PI,seed:seed*31+i*7,move:1+i%3,phase:i*.37})
  }
  return out
}
// The loop's events between two clock times, in seconds, each with the time it sounds: the kick on every beat,
// a hat on every sixteenth (open on the off-beat), a clap on two and four, a saw bass between the kicks that
// jumps an octave every fourth bar, and a rumble on the first beat of every fourth bar. Steps count from the
// clock's zero, so the events never depend on who asks.
const notes=[33,33,45,33,36,33,40,38]
export function due(from,to){
  const out=[]
  for(let s=Math.ceil(from/step);s*step<to;s++){
    const t=s*step,bar=Math.floor(s/16),k=s%16
    if(k%4===0)out.push({when:t,v:'kick'})
    out.push({when:t,v:'hat',open:k%4===2,g:k%4===2?.3:k%2?.08:.14})
    if(k===4||k===12)out.push({when:t,v:'clap'})
    if(k%2===1)out.push({when:t,v:'bass',n:notes[(k-1)/2]+(bar%8>=4?12:0)})
    if(k===0&&bar%4===0)out.push({when:t,v:'rumble'})
  }
  return out
}
