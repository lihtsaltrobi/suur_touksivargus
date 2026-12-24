import {frame} from '../../venues.js'
import {cityEpoch,dayMs,cityMinutes} from '../../clock.js'
import {songs,songOf,chartOf} from './songs.js'
// B1928: "Kõik koos ja mööda", a made-up evening where the whole hall sings along. When it is on, how full the hall
// sounds, what it pays; without Three.js or the DOM, as the server (server/singalong.mjs) judges by the same rules.
export const show='Kõik koos ja mööda',hostName='Litri-Leopold',hall='Kalamaja rahvamaja'
// The door: the south-west end of the old house of culture on Salme (OpenStreetMap footprint), where the footpath from
// the yard ends. The name on it is the game's own.
export const door=frame(-291.6,-684.5,-.607)
export const marker=door.world(0,3.9)

// ---- When. Every city day at 17:00 by the city clock (a city day is 45 real minutes), over well before NOEP at 20:00.
// Three of the five songs a show, others each time; between them the host talks and somebody is fetched on the stage.
export const startsAt=17*60,perShow=3
export const talk={hello:14,between:15,after:7} // seconds before the first song, before each other one, after each
const msPerMinute=dayMs/1440
export function programme(n){
  const out=[];let t=0
  for(let i=0;i<perShow;i++){
    const song=songs[(((n*perShow+i)%songs.length)+songs.length)%songs.length],from=t,at=t+(i?talk.between:talk.hello)
    t=at+song.seconds+talk.after;out.push({id:n*10+i,i,song:song.id,from:from*1000,at:at*1000,to:t*1000})
  }
  return out
}
export const lengthOf=n=>programme(n).at(-1).to
// The show of the city day around server ms: {n, start (server ms), into (ms)} from the hour on, over or not.
function today(ms,epoch){
  const m=cityMinutes(ms,epoch),start=ms-(m-startsAt)*msPerMinute
  return {start,n:Math.round((start-epoch)/dayMs),into:ms-start}
}
export function showAt(ms,epoch=cityEpoch){
  const s=today(ms,epoch)
  return s.into>=0&&s.into<lengthOf(s.n)?s:null
}
export function nextShow(ms,epoch=cityEpoch){const s=today(ms,epoch);return s.into<0?s.start:s.start+dayMs}
// The number of a show's song at a moment: {id, song, start (server ms), i}, or null before and after.
export function slotAt(ms,epoch=cityEpoch){
  const s=showAt(ms,epoch);if(!s)return null
  const q=programme(s.n).find(q=>s.into<q.to)
  return q?{id:q.id,i:q.i,song:q.song,from:s.start+q.from,start:s.start+q.at,show:true}:null
}
// Between shows anybody starts a song on their own; it must be over before the next show.
export const lead=8000 // ms from the choice to the first count
export const mayStart=(ms,song,epoch=cityEpoch)=>!!songOf(song)&&!showAt(ms,epoch)&&nextShow(ms,epoch)-ms>lead+(songOf(song).seconds+talk.after+5)*1000

// ---- How full the hall sounds, in voices out of 200. The hall carries the song by itself; good singers pull it up,
// every further good one more, and bad ones scatter it. It moves a quarter of the way each second.
export const seats=200,alone=45,least=10,from=60
export function aim(list){
  if(!list.length)return alone
  const q=list.reduce((s,v)=>s+Math.max(0,Math.min(1,v)),0)/list.length,more=q>.6?8*Math.min(5,list.length-1):0
  return Math.min(seats,least+155*q*q*(3-2*q)+more)
}
export const step=(voices,list)=>voices+(aim(list)-voices)*.25
// How the hall sounds at so many voices: 0 falls apart, 1 the hall alone, 2 good, 3 all of it.
export const mood=voices=>voices<44?0:voices<85?1:voices<130?2:3
export const words=['Saal on laiali','Saal ümiseb','Saal laulab','Terve saal laulab!']
// How well somebody sang lately: what a run gained between two looks at it. Null when nothing came by.
export function lately(now,was){
  const n=now.done-was.done
  return n>0?Math.max(0,Math.min(1,(now.points-was.points-.25*(now.strays-was.strays))/n)):null
}
export const look=r=>({done:r.next,points:r.points,strays:r.strays})
// Whoever has let this many go by in a row listens now, and the hall is not judged by them.
export const quiet=9
export const chart=(id,leading)=>chartOf(songOf(id),leading)
// On the board of the hall goes whoever sang the whole song with at least half of it right.
export const boardShare=50
// Euros for a song: for having sung most of it, by one's own part and a little by the hall.
export const pay=(percent,voices)=>percent<30?0:2+Math.floor(percent/25)+Math.floor(Math.max(0,voices)/50)
export const most=pay(100,seats)
// The words that everybody near the hall hears before the show, in seconds before it.
export const calls=[120,20],near=1200
export const callText=s=>'„'+show+'“ algab '+(s>=60?Math.round(s/60)+' min':s+' s')+' pärast · '+hall+', Salme tänav'
export const clock=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
