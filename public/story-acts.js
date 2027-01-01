// B2013: the acts of the main story (docs/story.md), for the map's „Missioonid“. A mission's `act` is a number here; a side
// mission has `side` instead, whose it is. Pure.
import {shown,mayBegin} from './missions.js'
import {seriesOf} from './series-rules.js' // B2394: the regions' stories have sections of their own (story-rows.js)
export const acts=['Vale tõuks','Keegi ei usu','Udu','Neli tuhat','Viimane laeng'].map((title,i)=>({n:i+1,title:['I','II','III','IV','V'][i]+' vaatus · '+title}))
// A mission can be begun once those it needs are done. book: the player's own (mission-book.mjs view).
export const openTo=(def,book,debug)=>shown(debug).includes(def)&&mayBegin(def,debug)&&(debug||(def.needs||[]).every(id=>book.done[id]))
// The sections of the list: the acts that have missions by now, in the order of the story, never by what they pay.
// Of those that cannot be begun yet only the number is told, never a name.
export function chapters(list,book,debug){
  const of=(title,l)=>({title,done:l.filter(d=>book.done[d.id]).length,all:l.length,open:l.filter(d=>book.done[d.id]||openTo(d,book,debug)),later:l.filter(d=>!book.done[d.id]&&!openTo(d,book,debug)).length})
  return [...acts.map(a=>of(a.title,list.filter(d=>!d.side&&d.act===a.n))),of('Proovimiseks',list.filter(d=>d.debug&&!d.act&&!d.side)),of('Kõrvalmissioonid',list.filter(d=>d.side&&!seriesOf(d.side)))].filter(a=>a.all)
}
