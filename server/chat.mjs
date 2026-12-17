// B1051: the in-game chat box. The server cleans the text the way phone messages are cleaned
// (control and format characters out, 200 code points), signs it with the name from this
// connection's own snapshot, never one the message carries, and relays it to the same place only.
import {messageText} from '../public/phone.js'

export const chatBurst=5,chatWindow=10000
export const chatText=messageText
// Five messages in any ten seconds per connection; a refused one does not count.
export function chatLimiter(burst=chatBurst,span=chatWindow){
  const sent=[]
  return now=>{
    while(sent.length&&now-sent[0]>=span)sent.shift()
    if(sent.length>=burst)return false
    sent.push(now);return true
  }
}
// The players who share the world: the same room, as room events reach. Every flat is private
// (each player sees only their own), so the home room is a place of one.
export const chatPlace=q=>q.room==='home'?'home:'+q.id:q.room
// {by,name,text,at} to relay, {error} for the sender alone, or null to drop silently.
export function chatMessage(p,raw,now,allow){
  const text=chatText(raw)
  if(!text||!p.name)return null
  if(!allow(now))return {error:'Liiga palju sõnumeid · oota paar sekundit'}
  return {by:p.id,name:p.name,text,at:now}
}
