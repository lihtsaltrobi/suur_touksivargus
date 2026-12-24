import {drums} from './tunes.js'
// Playing along with a song by pressing lanes 1 to 4 in time: the rehearsal room (B884) and the
// song festival (B894). Pure rules, shared with the tests. Times are in seconds from the start.

// What the player of one voice presses: one press for each chord or note, in four lanes. Within a
// bar a higher note lies further right. Notes closer together than the gap ride on the press before.
export const gap=.25
export function lanes(song,voice,bar=4){
  const beat=60/song.bpm,own=song.notes.filter(n=>n.voice===voice),out=[],beaten=drums.includes(own[0]?.n)
  const pitch=n=>beaten?drums.indexOf(n.n):n.n
  for(const n of own){
    const at=n.at*beat,prev=out.at(-1),note={...n,when:at,seconds:n.len*beat}
    if(prev&&at-prev.at<gap-1e-6)prev.notes.push(note)
    else out.push({at,bar:Math.floor(n.at/bar),lane:0,notes:[note]})
  }
  // A drum press goes by its loudest drum: snare, tom, kick, then the hat.
  const drum=c=>['snare','tom','kick','hat'].find(d=>c.notes.some(n=>n.when===c.at&&n.n===d))
  const top=c=>Math.max(...c.notes.filter(n=>n.when===c.at).map(pitch))
  const lowest=beaten?0:Math.min(...out.map(top)),range=beaten?1:Math.max(...out.map(top))-lowest||1
  for(const c of out){
    if(beaten){c.lane=drums.indexOf(drum(c));continue}
    const tones=[...new Set(out.filter(o=>o.bar===c.bar).map(top))].sort((a,b)=>a-b),n=Math.min(4,tones.length)
    const base=Math.round((tones[0]-lowest)/range*(4-n)),i=tones.indexOf(top(c))
    c.lane=base+(tones.length>4?Math.floor(i*4/tones.length):i)
  }
  return out
}

// One player's run through a chart, from the moment they joined in.
export const window_=.16,perfect=.07
export const run=(chart,from=0)=>({chart:chart.filter(c=>c.at>=from),next:0,marks:[],points:0,streak:0,best:0,strays:0})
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
  r.held=r.chart[found].hold?found:null
  return {c:r.chart[found],mark}
}
// B1928: a long note (c.hold seconds) is held. Letting go of it costs the share that was not sung, up to half of the
// note; within slack of its end is well done. Returns {c, kept}, or null when nothing was held.
export const slack=.25
export function letGo(r,t){
  if(r.held==null)return null
  const i=r.held,c=r.chart[i],left=c.at+c.hold-t;r.held=null
  if(left<=slack)return {c,kept:true}
  r.points-=(r.marks[i]==='perfect'?.5:.35)*Math.min(1,left/c.hold);r.marks[i]='short';r.streak=0
  return {c,kept:false}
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
