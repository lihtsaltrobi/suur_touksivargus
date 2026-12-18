// B1181 (M113): passers-by remember what a player did to them. One who was hit (by a fist or a car) or frightened by
// the player's own shot keeps it in mind a while; meeting that player again close by, they shy away and say so. The
// walkers' ids stay the same when a tile is built again, so the memory outlasts it. Pure rules for grudge.js.
// for: how long it is remembered (s); fear: how strongly (a hit outweighs a fright and is not overwritten by one).
export const kinds={hit:{for:600,fear:1},scared:{for:300,fear:.5}}
export const near=7,again=15,cool=20
export const lines={
  hit:['Jälle sina!','Ära tule mulle ligi!','Mina mäletan sind!','Sina lõid mind!','Hoia eemale!'],
  scared:['See on see laskja!','Oi, see on tema!','Ära tulista!','Ma nägin sind!'],
}
// Keep what happened to walker id at time now (s) in book (a Map); a weaker thing does not wipe a stronger one.
export function remember(book,id,what,now){
  const k=kinds[what];if(!k||id==null)return book
  const old=recall(book,id,now)
  if(old&&kinds[old.what].fear>k.fear)return book
  book.set(id,{what,at:now,armed:true,met:-Infinity})
  return book
}
export function recall(book,id,now){
  const e=book.get(id)
  if(!e)return null
  if(now-e.at>kinds[e.what].for){book.delete(id);return null}
  return e
}
// Whether walker e at distance d shies away now; it waits till the player has been further than again metres off
// and cool seconds have gone since the last time.
export function shies(e,d,now){
  if(!e)return false
  if(d>again)e.armed=true
  return e.armed&&d<near&&now-e.met>=cool
}
export const line=(what,id,now)=>{const l=lines[what];let h=Math.floor(now)|0;for(const c of String(id))h=(h*31+c.charCodeAt(0))|0;return l[Math.abs(h)%l.length]}
