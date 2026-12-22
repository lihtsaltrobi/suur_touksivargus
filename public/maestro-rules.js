// B1516: Maestro Mart, a made-up music lover, rides his bicycle round and round the ruupor (the loudspeaker of the
// sculpture "Noormees jalgrattal muusikat kuulamas", Aivar Simson and Paul Mänd 2010, on Rakvere keskväljak: the
// young Arvo Pärt rode round the square's loudspeaker to hear the music) with a boombox on his rack playing
// classical music, loud. Pure rules: where the ruupor is, where he is on the shared clock, when he is out, what he
// plays and how loud it is. The scores are written here from the public-domain compositions; no recording is used.
import {headingOf} from './facing.js'
import {project} from './projection.js'
import {tune,due as notesOf} from './tunes.js'
import {fall} from './distance-rules.js'

// OpenStreetMap node 1300472222, tourism=artwork "Noormees jalgrattal muusikat kuulamas" (© OpenStreetMap
// contributors, ODbL 1.0, 2026-12-18), in the middle of the pedestrian square (relation 15870078).
export const lonLat=[26.3614435,59.3482215]
const [rx,rz]=project(lonLat)
export const ruupor={x:rx,z:rz}
export const who='Maestro Mart'
// The loop: a circle round the ruupor on the paving of the square. The nearest tree of the square stands 15 m from
// it and the nearest house 32 m, so 8 m keeps him clear of both.
export const radius=8,speed=3.4
export const lap=2*Math.PI*radius/speed
// Out from 9:00 to 21:00 city time (minutes of the city day, main.js G.minutes); at night he is at home.
export const day={from:9*60,to:21*60}
export const out=minutes=>minutes>=day.from&&minutes<day.to
// Built within this many metres of the ruupor and dropped beyond the second; his music within the third, and the
// sound nodes are let go beyond the fourth.
export const reach={build:200,drop:230,hear:80,quiet:90,talk:4.5}

// Where he is when he has ridden s metres: anticlockwise seen from above, heading the way he rides (a, like the
// walkers: atan2 of the way + π, as the figures face their own -z).
export function along(s){
  const t=s/radius,x=ruupor.x+Math.sin(t)*radius,z=ruupor.z+Math.cos(t)*radius
  const dx=Math.cos(t),dz=-Math.sin(t)
  return {x,z,a:headingOf(dx,dz),laps:Math.floor(s/(2*Math.PI*radius))}
}
// On the clock everybody shares (seconds): the same spot for every player. lag: metres this browser held him back
// (a talk, a fall), which he makes up by riding a little faster afterwards (catchUp).
export const at=(t,lag=0)=>along((((t%lap)+lap)%lap)*speed-lag)
// On a loop a lag of more than half a lap is a lead: he then eases off instead of chasing a whole lap.
export function catchUp(lag,dt,hold=false){
  if(hold)return lag+speed*dt
  const C=2*Math.PI*radius,step=speed*.6*dt
  let l=((lag%C)+C)%C;if(l>C/2)l-=C
  return Math.abs(l)<=step?0:l-Math.sign(l)*step
}

// Now and then he lets go of the handlebar and conducts with his right hand: 6 s of every 17, eased in and out.
export const beat={every:17,lasts:6}
export function conducting(t){
  const k=((t%beat.every)+beat.every)%beat.every
  if(k>=beat.lasts)return 0
  return Math.min(1,k/.6,(beat.lasts-k)/.6)
}

// ---- The music. Both pieces are long in the public domain: the composers died more than 70 years ago, which is the
// longest term in Estonia (Autoriõiguse seadus § 38) and the EU. The notes are written here from the scores.
export const pieces={
  grieg:{composer:'Edvard Grieg',died:1907,title:'Mäekuninga koopas',work:'"In the Hall of the Mountain King", Peer Gynt op. 23 (1875)',
    line:'Kas kuulete? Grieg! „Mäekuninga koopas“!'},
  beethoven:{composer:'Ludwig van Beethoven',died:1827,title:'Ood rõõmule',work:'"Ode to Joy", Symphony No. 9 op. 125, 4th mvt (1824)',
    line:'Kas kuulete? Beethoven! „Ood rõõmule“!'},
}
export const publicDomain=(piece,year)=>year>piece.died+70

// Grieg: the theme in B minor, then a fifth higher, each round faster and louder, as in the piece.
const king=`b3:.5 c#4:.5 d4:.5 e4:.5 f#4:.5 d4:.5 f#4:1 | f4:.5 c#4:.5 f4:1 e4:.5 c4:.5 e4:1 |
  b3:.5 c#4:.5 d4:.5 e4:.5 f#4:.5 d4:.5 f#4:.5 b4:.5 | a4:.5 f#4:.5 d4:.5 f#4:.5 a4:2 |
  f#4:.5 g#4:.5 a4:.5 b4:.5 c#5:.5 a4:.5 c#5:1 | c5:.5 g#4:.5 c5:1 b4:.5 g4:.5 b4:1 |
  f#4:.5 g#4:.5 a4:.5 b4:.5 c#5:.5 a4:.5 c#5:.5 f#5:.5 | e5:.5 c#5:.5 a4:.5 c#5:.5 e5:2`
// Plucked low strings on every beat, short.
const kingBass=`b2:.4 -:.6 f#2:.4 -:.6 b2:.4 -:.6 f#2:.4 -:.6 | b2:.4 -:.6 f#2:.4 -:.6 b2:.4 -:.6 f#2:.4 -:.6 |
  b2:.4 -:.6 f#2:.4 -:.6 b2:.4 -:.6 f#2:.4 -:.6 | d3:.4 -:.6 a2:.4 -:.6 d3:.4 -:.6 a2:.4 -:.6 |
  f#2:.4 -:.6 c#3:.4 -:.6 f#2:.4 -:.6 c#3:.4 -:.6 | f#2:.4 -:.6 c#3:.4 -:.6 f#2:.4 -:.6 c#3:.4 -:.6 |
  f#2:.4 -:.6 c#3:.4 -:.6 f#2:.4 -:.6 c#3:.4 -:.6 | a2:.4 -:.6 e3:.4 -:.6 a2:.4 -:.6 e3:.4 -:.6`
const up=(text,octaves)=>text.replace(/([a-g]#?)(-?\d)/g,(m,n,o)=>n+(+o+octaves))
// The rounds: [bpm, level, the melody doubled an octave up, timpani on the first beats].
const rounds=[[100,.13,false,false],[120,.16,false,false],[144,.19,true,false],[172,.22,true,true],[206,.26,true,true]]
const kingRounds=rounds.map(([bpm,level,high,drums])=>tune(bpm,[
  ['violin',level,king],['bass',level*1.3,kingBass],
  ...high?[['violin',level*.8,up(king,1)]]:[],
  ...drums?[['drums',level*1.6,'tom:4 tom:4 tom:4 tom:4 tom:4 tom:4 tom:4 tom:4']]:[],
]))
// The last chord, struck hard.
const kingEnd=tune(206,[['violin',.3,'b3+d4+f#4+b4:3'],['bass',.4,'b1+b2:3'],['drums',.5,'kick:1 tom:2']])

// Beethoven: the tune of the finale in D major, twice, the second time with the octave above.
const joy=`f#4 f#4 g4 a4 | a4 g4 f#4 e4 | d4 d4 e4 f#4 | f#4:1.5 e4:.5 e4:2 |
  f#4 f#4 g4 a4 | a4 g4 f#4 e4 | d4 d4 e4 f#4 | e4:1.5 d4:.5 d4:2 |
  e4 e4 f#4 d4 | e4 f#4:.5 g4:.5 f#4 d4 | e4 f#4:.5 g4:.5 f#4 e4 | d4 e4 a3:2 |
  f#4 f#4 g4 a4 | a4 g4 f#4 e4 | d4 d4 e4 f#4 | e4:1.5 d4:.5 d4:2`
const joyBass=`d3:2 a2:2 | a2:2 a2:2 | d3:2 d3:2 | a2:2 a2:2 | d3:2 a2:2 | a2:2 a2:2 | d3:2 a2:2 | d3:2 d3:2 |
  a2:2 d3:2 | a2:2 d3:2 | a2:2 a2:2 | d3:2 a2:2 | d3:2 a2:2 | a2:2 a2:2 | d3:2 a2:2 | d3:2 d3:2`
const joyChords=`d4+f#4+a4:4 | c#4+e4+a4:4 | d4+f#4+a4:4 | c#4+e4+a4:4 | d4+f#4+a4:4 | c#4+e4+a4:4 | d4+f#4+a4:2 c#4+e4+a4:2 | d4+f#4+a4:4 |
  c#4+e4+a4:4 | d4+f#4+a4:2 c#4+e4+a4:2 | d4+f#4+a4:2 c#4+e4+a4:2 | d4+f#4+a4:2 c#4+e4+a4:2 |
  d4+f#4+a4:4 | c#4+e4+a4:4 | d4+f#4+a4:2 c#4+e4+a4:2 | d4+f#4+a4:4`
const joyRounds=[false,true].map(high=>tune(112,[
  ['violin',high?.17:.15,up(joy,1)],['bass',.2,joyBass],['choir',high?.06:.045,joyChords],
  ...high?[['violin',.1,joy]]:[],
]))

// The programme on the shared clock: pieces back to back with a few seconds' rest, round and round.
export const rest=5
const parts=[...kingRounds.map(t=>['grieg',t]),['grieg',kingEnd],[null,rest],...joyRounds.map(t=>['beethoven',t]),[null,rest]]
export const programme=[];let clock=0
for(const [piece,t] of parts){
  const seconds=typeof t==='number'?t:t.seconds
  programme.push({piece,tune:typeof t==='number'?null:t,start:clock,seconds});clock+=seconds
}
export const cycle=clock
// What plays t seconds into the shared clock: the part, the piece (null in a rest) and how far into it.
export function playing(t){
  const k=((t%cycle)+cycle)%cycle
  const part=programme.find(q=>k>=q.start&&k<q.start+q.seconds)||programme[programme.length-1]
  return {part,piece:part.piece,into:k-part.start}
}
// The piece that plays now, or the next one in a rest: what he talks about.
export function current(t){
  const i=programme.indexOf(playing(t).part)
  for(let n=0;n<programme.length;n++){const q=programme[(i+n)%programme.length];if(q.piece)return q.piece}
  return 'grieg'
}
// The notes that begin in [from, to) seconds of the shared clock, each with when (s, on that clock) and seconds.
export function due(from,to){
  const out=[]
  for(let loop=Math.floor(from/cycle);loop*cycle<to;loop++)for(const q of programme){
    if(!q.tune)continue
    const start=loop*cycle+q.start,end=start+q.seconds
    if(end<=from||start>=to)continue
    for(const n of notesOf(q.tune,Math.max(0,from-start),Math.min(q.tune.seconds,to-start)))out.push({...n,when:start+n.when})
  }
  return out
}

// Loud: a boombox turned all the way up is heard across the square and a good way beyond, gone at 85 m.
export const loudness=metres=>fall(metres,10,85)
// What he says about your verdict, and when he has been knocked off his bicycle.
export const verdicts=[['Võimas!',5,'Bravo! Te olete kultuurne inimene!'],['Päris kena',3,'Kuulake veel, see kasvab teis!'],['Liiga vali!',1,'Klassika peabki olema vali!']]
export const barbar=['Barbar!','Barbar! Kas te Griegi ei tunne?','Barbar! Siin kuulatakse muusikat!']
export const complaint=n=>barbar[((n%barbar.length)+barbar.length)%barbar.length]
// He lies this long after a fall, then gets up and rides on.
export const fallen=5
