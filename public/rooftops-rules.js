// B1026: the quiet tune on the roofs of the old town. Pure rules: when it plays, how it fades and the
// tune itself, written for this game and tested in rooftops.test.mjs. rooftops.js plays it.
import {inOldTown} from './oldtown-rules.js'

// A roof is at least this far above the street, so a step, a kerb or a market stall is none.
export const high=3
// Feet on a roof inside the old town. q: {x,z,y,street}, street is the ground's height there.
export const onRoof=q=>!!q.grounded&&q.y-q.street>high&&inOldTown(q.x,q.z)
// Leaping from roof to roof does not stop the tune: it holds this long after the last roof underfoot.
export const hold=3
const rise=2.5,fall=3.5 // seconds from silence to full, and back
export function fade(level,since,dt){
  const to=since<hold?1:0
  return to>level?Math.min(1,level+dt/rise):Math.max(to,level-dt/fall)
}

// Sixteen bars in G for a fingerpicked guitar, with a whistle over the second half; 84 beats a minute.
// B1935: with the permission of the owners the song itself plays there, streamed only when somebody is on a roof.
// Until it plays, or when it cannot, the game's own tune does.
export const tune={file:'/katused.mp3',name:'Smilers · Käime katuseid mööda'}
export const step=15/84,bars=16
const G=[43,50,55,59,62],D=[42,50,57,62,66],E=[40,47,55,59,64],C=[48,52,55,62,64],A=[45,52,55,60,64],B=[47,54,57,62,66]
const chords=[G,D,E,C, G,D,C,C, A,B,C,G, A,B,C,D]
// Which string on which sixteenth; the thumb takes strings 0 and 1.
const picking=[[0,0],[3,3],[4,2],[6,4],[8,1],[10,3],[12,2],[14,4]]
// [bar, sixteenth, note, sixteenths long]
const whistle=[[8,0,76,6],[8,8,72,4],[8,12,74,4],[9,0,78,6],[9,8,74,8],[10,0,79,4],[10,4,76,4],[10,8,74,8],[11,0,71,10],
  [12,0,76,4],[12,4,79,4],[12,8,81,6],[13,0,78,8],[13,8,74,6],[14,0,76,6],[14,6,74,2],[14,8,72,8],[15,0,74,12]]
export function events(n){
  const at=((n%(bars*16))+bars*16)%(bars*16),bar=Math.floor(at/16),s=at%16,chord=chords[bar],out=[]
  for(const [when,string] of picking)if(when===s)out.push({v:'pluck',n:chord[string],g:string<2?.3:.2,d:string<2?10:6})
  if(s===0)out.push({v:'pad',n:chord.slice(2),g:.05,d:15})
  for(const [b,when,note,d] of whistle)if(b===bar&&when===s)out.push({v:'whistle',n:note,g:.09,d})
  return out
}
// A player's own song: an audio file of a sane size. It stays in this browser and is never sent anywhere.
export const most=40*1024*1024
export function refuse(file){
  if(!file)return 'Faili ei valitud'
  if(!/^audio\//.test(file.type||'')&&!/\.(mp3|m4a|ogg|oga|opus|wav|flac|aac)$/i.test(file.name||''))return 'See ei ole helifail'
  return file.size>most?'Fail on liiga suur, kuni 40 MB':''
}
