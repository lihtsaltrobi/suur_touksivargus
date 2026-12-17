// B923: phone camera photos on a shared wall. Pure rules for the server, the client and tests.
// Only the game's own rendered canvas is ever captured: no device camera, no screen recording.
export const photo={width:480,quality:.7,bytes:60*1024,caption:60,keep:48,show:24,gap:20000,body:100000}
// A data URL carries base64: four characters per three bytes, plus the prefix.
export const prefix='data:image/jpeg;base64,'
photo.chars=prefix.length+Math.ceil(photo.bytes/3)*4
// Election adverts name fictional game parties only.
export const parties=[
  {id:'tousk',name:'Tõukside Liit',color:'#59f7ac'},
  {id:'seapraad',name:'Seapraadi Erakond',color:'#ffb347'},
  {id:'kass',name:'Vanalinna Kasside Partei',color:'#c58cff'},
  {id:'ratas',name:'Rattarahva Ühendus',color:'#5ab8ff'}
]
export const partyOf=id=>parties.find(q=>q.id===id)
// Other clients draw the caption: no control or format characters, spaces collapsed, 60 code points.
export const caption=s=>typeof s==='string'?[...s.replace(/\p{C}/gu,' ').replace(/\s+/g,' ').trim()].slice(0,photo.caption).join('').trim():''
// The photo of the day follows the calendar in Tallinn.
export const dayOf=now=>new Date(now).toLocaleDateString('sv-SE',{timeZone:'Europe/Tallinn'})
// Most liked photo taken today; a tie goes to the earlier one. Needs at least one like.
export function photoOfDay(list,today){
  let best=null
  for(const q of list)if(q.day===today&&q.likes>0&&(!best||q.likes>best.likes||q.likes===best.likes&&(q.at<best.at||q.at===best.at&&q.id<best.id)))best=q
  return best?.id??null
}
