// B2160: which trains call at a station and how one gets from one station to another by them, from the shared timetable
// (transit.js). Stations are named by their label (rail-stops.js), as the lines name them. Pure, for station-window.js,
// the departure board on the platform (stop-times.js) and tests.
import {start,timetable,wait,arrivals,point} from './transit.js'
import {toLocal,nearAt,farAt} from './platform-rules.js'
import {isTrain,trainSets} from './trainride-rules.js'
import {find} from './trip-rules.js'

export const trains=routes=>routes.filter(r=>isTrain(r.mode)&&r.names)
// B2161: the lines one looks for a station by, each by the trains that call at every one of it: [name, [[ref, end]…]].
export const directions=[['Turba',[['T5','Turba']]],['Paldiski',[['T4','Paldiski'],['L2','Kloogaranna']]],['Viljandi',[['T3','Viljandi']]],['Tartu',[['L1','Tartu']]],
  ['Narva',[['T2','Narva']]],['Valga',[['T6','Valga']]],['Koidula',[['T7','Koidula'],['L3','Piusa']]]]
export function along(routes,name){
  const list=trains(routes),own=directions.find(s=>s[0]===name)?.[1]||[]
  return [...new Set(own.flatMap(([ref,to])=>list.find(r=>r.ref===ref&&r.to===to)?.names||[]))]
}
// Where a ticket from `from` can go, the nearest first: by what is typed, else the stations of a line, else the nearest `most`.
export function places(stops,routes,from,{line='',typed='',most=8}={}){
  const far=s=>Math.hypot(s.x-from.x,s.z-from.z),list=stops.filter(s=>s.label!==from.label).sort((a,b)=>far(a)-far(b))
  if(typed.trim())return find(list.map(s=>({name:s.label,s})),typed,most).map(q=>q.s)
  if(!line)return list.slice(0,most)
  const names=new Set(along(routes,line));return list.filter(s=>names.has(s.label))
}
// What a train calls at, in one sentence: a long list is cut in the middle.
export function callsText(calls){
  if(calls.length<=8)return 'Peatub: '+calls.join(', ')+'.'
  return 'Peatub: '+calls.slice(0,5).join(', ')+' ja veel '+(calls.length-6)+' kohas, lõpuks '+calls.at(-1)+'.'
}
// The next trains from a station, soonest first: [{r, i: the stop, at, leaves: server seconds, id, calls: where it goes on to}].
export function trainsFrom(routes,label,now,n=6,each=2){
  const out=[]
  for(const r of trains(routes)){
    const i=r.names.indexOf(label);if(i<0||i===r.names.length-1)continue
    for(const a of arrivals(r,i,now,each))out.push({r,i,...a,calls:r.names.slice(i+1)})
  }
  return out.sort((a,b)=>a.leaves-b.leaves).slice(0,n)
}
// The way that is there first, with one change at most: [{r, i, j, at, leaves, comes}], or null. change: seconds to walk over to
// the next train; a way without a change is taken when it is there at most `patience` seconds later.
export function journey(routes,from,to,now,{change=60,patience=900}={}){
  if(from===to)return null
  const list=trains(routes);let direct=null,best=null
  const legs=(r,i,now)=>{const a=arrivals(r,i,now,1)[0];return {at:a.at,leaves:a.leaves,comes:j=>a.at-timetable(r).arrive[i]+timetable(r).arrive[j]}}
  for(const r of list){
    const i=r.names.indexOf(from);if(i<0||i===r.names.length-1)continue
    const a=legs(r,i,now),j=r.names.indexOf(to)
    if(j>i&&(!direct||a.comes(j)<direct[0].comes))direct=[{r,i,j,at:a.at,leaves:a.leaves,comes:a.comes(j)}]
    for(let m=i+1;m<r.names.length;m++)for(const q of list){
      const k=q.names.indexOf(r.names[m]),l=q.names.indexOf(to);if(q===r||k<0||l<=k)continue
      // The next one a passenger has time for: arrivals() counts one that stands there, which must not leave before.
      const b=legs(q,k,a.comes(m)+change),comes=b.comes(l)
      if(!best||comes<best[1].comes||comes===best[1].comes&&a.leaves>best[0].leaves)best=[{r,i,j:m,at:a.at,leaves:a.leaves,comes:a.comes(m)},{r:q,i:k,j:l,at:b.at,leaves:b.leaves,comes}]
    }
  }
  return direct&&(!best||direct[0].comes<=best[1].comes+patience)?direct:best
}
// B2261: the trains of one platform by the side of it they stop at, for its board, which shows to each side the trains of the
// track there: [those at its near edge, those at its far edge], each as trainsFrom() gives them. list: the platforms of the
// station; deck: this one with its middle line (platform-rules.js). One with trains on one side only shows them to both.
export function sidesOf(trains,list,deck){
  const own=trains.filter(q=>list.length<2||platformAt(list,q.r,q.i).name===deck.id),near=[],far=[]
  for(const q of own){
    const at=point(q.r,q.r.stops[q.i]-trainSets[q.r.mode].length/2),[u,v]=toLocal(deck,at.x,at.z)
    ;(v<(nearAt(deck,u)+farAt(deck,u))/2?near:far).push(q)
  }
  return near.length&&far.length?[near,far]:[own,own]
}
// The other platform of a halt: which of its platforms {x,z}, in metres, the train of a line stands at.
export const platformAt=(list,r,i)=>list.reduce((m,s)=>Math.hypot(s.x-r.platforms[i][0],s.z-r.platforms[i][1])<Math.hypot(m.x-r.platforms[i][0],m.z-r.platforms[i][1])?s:m)
