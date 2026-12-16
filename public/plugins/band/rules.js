import {tune,midi,drums} from '../../tunes.js'
// B884: the rehearsal room's instruments, its original song and the rhythm rules. No Three.js here.
const notes=names=>names.split(' ').map(midi)
// free: what keys 1 to 8 play outside the song. The scales fit together, so a jam never clashes.
export const parts=[
  {id:'guitar',name:'Kitarr',voice:'guitar',level:.15,ring:1.4,free:notes('a3 c4 d4 e4 g4 a4 c5 d5')},
  {id:'bass',name:'Bass',voice:'bass',level:.26,ring:.8,free:notes('a1 c2 d2 e2 g2 a2 c3 d3')},
  {id:'drums',name:'Trummid',voice:'drums',level:.34,ring:.3,free:drums},
  {id:'keys',name:'Klahvpill',voice:'keys',level:.13,ring:1.2,free:notes('a4 b4 c5 d5 e5 f5 g5 a5')},
]
export const partOf=id=>parts.find(p=>p.id===id)

// "Öine tõuks", written for this game: intro, verse, chorus, verse, chorus and one last chord.
const times=(n,text)=>Array(n).fill(text).join(' | ')
const line=(chords,bars)=>chords.split(' ').map(c=>bars[c]).join(' | ')
const verse='Am F C G Am F C G',chorus='F G Am Em F G Am Am'
const riff={Am:'a3:1 c4:.5 e4:.5 a4:1 e4:1',F:'f3:1 a3:.5 c4:.5 f4:1 c4:1',C:'c4:1 e4:.5 g4:.5 c5:1 g4:1',G:'g3:1 b3:.5 d4:.5 g4:1 d4:1'}
const power={F:'f3+c4+f4:1.5 f3+c4+f4:1.5 f3+c4+f4:1',G:'g3+d4+g4:1.5 g3+d4+g4:1.5 g3+d4+g4:1',Am:'a3+e4+a4:1.5 a3+e4+a4:1.5 a3+e4+a4:1',Em:'e3+b3+e4:1.5 e3+b3+e4:1.5 e3+b3+e4:1'}
const walk={Am:'a1:1.5 a1:.5 a1:1 e2:1',F:'f1:1.5 f1:.5 f1:1 c2:1',C:'c2:1.5 c2:.5 c2:1 g1:1',G:'g1:1.5 g1:.5 g1:1 d2:1'}
const drive={F:'f1:1 f1:.5 f1:.5 f1:1 c2:1',G:'g1:1 g1:.5 g1:.5 g1:1 d2:1',Am:'a1:1 a1:.5 a1:.5 a1:1 e2:1',Em:'e1:1 e1:.5 e1:.5 e1:1 b1:1'}
const pad={Am:'a3+c4+e4:2 a3+c4+e4:2',F:'a3+c4+f4:2 a3+c4+f4:2',C:'g3+c4+e4:2 g3+c4+e4:2',G:'g3+b3+d4:2 g3+b3+d4:2'}
const song_=`a4:1 c5:1 a4:.5 g4:.5 f4:1 | g4:1 b4:1 d5:1 b4:1 | c5:1.5 b4:.5 a4:2 | g4:1 e4:1 g4:1 b4:1 |
  a4:1 c5:1 f5:1 e5:1 | d5:1.5 c5:.5 b4:1 g4:1 | a4:2 c5:1 e5:1 | a5:2 e5:2`
const beat='kick+hat:1 snare+hat:1 kick+hat:.5 kick:.5 snare+hat:1',push='kick+hat:1 snare+hat:.5 hat:.5 kick+hat:.5 kick:.5 snare+hat:1',fill='kick:1 snare:1 tom:.5 tom:.5 snare:.5 snare:.5'
const rest=n=>times(n,'-:4'),last=c=>c+':4'
export const song=tune(112,[
  ['guitar',.15,[rest(2),riff.Am,riff.Am,line(verse,riff),line(chorus,power),line(verse,riff),line(chorus,power),last('a3+e4+a4')].join(' | ')],
  ['bass',.26,[rest(2),walk.Am,walk.Am,line(verse,walk),line(chorus,drive),line(verse,walk),line(chorus,drive),last('a1')].join(' | ')],
  ['drums',.34,[times(3,beat),fill,times(7,beat),fill,times(7,push),fill,times(7,beat),fill,times(7,push),fill,last('kick+hat')].join(' | ')],
  ['keys',.13,[pad.Am,pad.Am,pad.Am,pad.Am,line(verse,pad),song_,line(verse,pad),song_,last('a3+c4+e4')].join(' | ')],
])
export const title='Öine tõuks',lead=4 // seconds of count-in
const beatTime=60/song.bpm,bar=4

// What the player of a part presses: one press for each chord or note, in four lanes. Within a
// bar a higher note lies further right. Notes closer together than the gap ride on the press before.
export const gap=.25
export function chart(id){
  const voice=partOf(id).voice,own=song.notes.filter(n=>n.voice===voice),out=[]
  const pitch=n=>voice==='drums'?drums.indexOf(n.n):n.n
  for(const n of own){
    const at=n.at*beatTime,prev=out.at(-1),note={...n,when:at,seconds:n.len*beatTime}
    if(prev&&at-prev.at<gap-1e-6)prev.notes.push(note)
    else out.push({at,bar:Math.floor(n.at/bar),lane:0,notes:[note]})
  }
  // A drum press goes by its loudest drum: snare, tom, kick, then the hat.
  const drum=c=>['snare','tom','kick','hat'].find(d=>c.notes.some(n=>n.when===c.at&&n.n===d))
  const top=c=>Math.max(...c.notes.filter(n=>n.when===c.at).map(pitch))
  const lowest=voice==='drums'?0:Math.min(...out.map(top)),range=voice==='drums'?1:Math.max(...out.map(top))-lowest||1
  for(const c of out){
    if(voice==='drums'){c.lane=drums.indexOf(drum(c));continue}
    const tones=[...new Set(out.filter(o=>o.bar===c.bar).map(top))].sort((a,b)=>a-b),n=Math.min(4,tones.length)
    const base=Math.round((tones[0]-lowest)/range*(4-n)),i=tones.indexOf(top(c))
    c.lane=base+(tones.length>4?Math.floor(i*4/tones.length):i)
  }
  return out
}

// One player's run through the song, from the moment they picked the instrument up.
export const window_=.16,perfect=.07
export const begin=(id,from=0)=>({id,chart:chart(id).filter(c=>c.at>=from),next:0,marks:[],points:0,streak:0,best:0,strays:0})
// A press in a lane t seconds into the song. Returns {c, mark} for a hit or null for a stray press.
export function press(r,lane,t){
  let found=-1
  for(let i=r.next;i<r.chart.length&&r.chart[i].at<=t+window_;i++){
    if(r.marks[i]||r.chart[i].lane!==lane||Math.abs(r.chart[i].at-t)>window_)continue
    if(found<0||Math.abs(r.chart[i].at-t)<Math.abs(r.chart[found].at-t))found=i
  }
  if(found<0){r.strays++;r.streak=0;return null}
  const mark=Math.abs(r.chart[found].at-t)<=perfect?'perfect':'good'
  r.marks[found]=mark;r.points+=mark==='perfect'?1:.7;r.streak++;r.best=Math.max(r.best,r.streak)
  return {c:r.chart[found],mark}
}
// Passes notes nobody pressed in time. Returns how many were missed now.
export function pass(r,t){
  let n=0
  while(r.next<r.chart.length&&(r.marks[r.next]||r.chart[r.next].at<t-window_)){
    if(!r.marks[r.next]){r.marks[r.next]='miss';r.streak=0;n++}
    r.next++
  }
  return n
}
// Stray presses cost a little, so hammering every key does not pay.
export const percent=r=>r.chart.length?Math.max(0,Math.round(100*(r.points-.25*r.strays)/r.chart.length)):0
export const together=list=>list.length?Math.round(list.reduce((s,n)=>s+n,0)/list.length):0
export const verdict=n=>n>=90?'Telliskivi on teie':n>=70?'Naabrid plaksutavad':n>=45?'Juba peaaegu bänd':'Veel üks proov'

// Band names come from two short lists, so nobody has to type one.
const first=['Öised','Kollased','Tühjad','Kadunud','Vaiksed','Laetud','Viltused','Kohalikud'],second=['Kiivrid','Tõuksid','Akud','Seapraed','Pidurid','Munakivid','Tramminädalad','Kajakad']
export const names=first.length*second.length
export const bandName=n=>Number.isInteger(n)&&n>=0&&n<names?first[n%first.length]+' '+second[Math.floor(n/first.length)]:'Nimetu bänd'
export function choices(now,random=Math.random){
  const out=[];while(out.length<5){const n=Math.floor(random()*names);if(n!==now&&!out.includes(n))out.push(n)}
  return out
}
