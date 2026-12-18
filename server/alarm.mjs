// B1525: the Hädaolukorra Hüüdja's city-wide alert (public/alarm-rules.js). Only the server's own handlers call
// raise() with what they judged themselves (the euros it moved, the knockout it ruled, the heist it let through, the
// sea boss caught); no packet from a client raises an alert. Limits are kept in memory: one alert per
// alarm.global for the city, one per alarm.perPlayer for a player (by the server identity, which never leaves the
// server; a player without one by the name). A restart forgets them, which is fine for a joke siren.
import {alarm,crazy,alertText} from '../public/alarm-rules.js'

export function alarmDesk({rand=Math.random}={}){
  let last=-Infinity
  const told=new Map() // player key -> when their last alert went out
  const streaks=new Map() // player key -> times of their knockouts within alarm.ko.window
  const keyOf=o=>typeof o.key==='string'&&o.key?o.key:typeof o.by==='string'&&o.by.trim()?'n:'+o.by.trim().toLowerCase():null
  return {
    // kind and o (o.key, names, the server's numbers) from a server handler. A knockout ('ko') counts towards the
    // player's streak and raises only at alarm.ko.n within the window. Returns the alert to send to everyone, or null.
    raise(kind,o={},t=Date.now()){
      const key=keyOf(o)
      if(!key)return null
      const seen={...o}
      if(kind==='ko'){
        const list=(streaks.get(key)||[]).filter(at=>t-at<alarm.ko.window)
        list.push(t);streaks.set(key,list)
        seen.n=list.length
        if(streaks.size>500)for(const [k,v] of streaks)if(!v.some(at=>t-at<alarm.ko.window))streaks.delete(k)
      }
      if(!crazy(kind,seen))return null
      if(t-last<alarm.global)return null
      if(t-(told.get(key)??-Infinity)<alarm.perPlayer)return null
      const a=alertText(kind,seen,rand)
      if(!a)return null
      last=t;told.set(key,t)
      if(kind==='ko')streaks.delete(key)
      if(told.size>500)for(const [k,at] of told)if(t-at>=alarm.perPlayer)told.delete(k)
      return {id:t,at:t,kind,text:a.text,who:a.who,secs:alarm.siren}
    }
  }
}
