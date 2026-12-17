// B923: phone camera photos on a shared wall. Pure rules for the server, the client and tests.
// Only the game's own rendered canvas is ever captured: no device camera, no screen recording.
export const photo={width:480,quality:.7,bytes:60*1024,caption:60,keep:48,show:24,gap:20000,body:100000}
// A data URL carries base64: four characters per three bytes, plus the prefix.
export const prefix='data:image/jpeg;base64,'
photo.chars=prefix.length+Math.ceil(photo.bytes/3)*4
// Election adverts name fictional game parties only (parody-names.js, shared with B903 and B918).
export {parties,partyOf} from './parody-names.js'
// Other clients draw the caption: no control or format characters, spaces collapsed, 60 code points.
export const caption=s=>typeof s==='string'?[...s.replace(/\p{C}/gu,' ').replace(/\s+/g,' ').trim()].slice(0,photo.caption).join('').trim():''
// The photo of the day follows the calendar in Tallinn.
// Asked in every frame (canvass.js), so the answer is kept for the minute.
let asked=NaN,answer=''
export const dayOf=now=>{
  const minute=Math.floor(now/60000)
  if(minute!==asked){answer=new Date(now).toLocaleDateString('sv-SE',{timeZone:'Europe/Tallinn'});asked=minute}
  return answer
}
// Most liked photo taken today; a tie goes to the earlier one. Needs at least one like.
export function photoOfDay(list,today){
  let best=null
  for(const q of list)if(q.day===today&&q.likes>0&&(!best||q.likes>best.likes||q.likes===best.likes&&(q.at<best.at||q.at===best.at&&q.id<best.id)))best=q
  return best?.id??null
}
