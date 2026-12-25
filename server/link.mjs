// B2008: the codes that tie another device to a player (public/link-rules.js). A code lives in memory only, for five
// minutes, works once, and an identity has one at a time: a new one ends the old. It is 8 of 31 signs (39.6 bits), and
// wrong ones are counted per connection (a few, then it is closed), per address and over all; past a limit a right code is
// refused too, so guessing on tells nothing. At the most allowed, 2000 wrong tries in five minutes against 100 living
// codes, a hit comes about once in 40 years.
import {randomInt} from 'node:crypto'
import {isIPv6} from 'node:net'
import {LIFE,LENGTH,signs,cleanCode} from '../public/link-rules.js'

export const tries={conn:5,address:20,all:2000,span:5*60e3}
// One home has a whole /64 of IPv6 addresses.
const net=ip=>{
  if(!isIPv6(ip||''))return String(ip||'?')
  const [a,b]=ip.toLowerCase().split('::'),head=a?a.split(':'):[],tail=b?b.split(':'):[]
  const all=b===undefined?head:[...head,...Array(Math.max(0,8-head.length-tail.length)).fill('0'),...tail]
  return all.slice(0,4).map(s=>s.replace(/^0+(?=.)/,'')).join(':')
}
export function linkDesk({life=LIFE,limit=tries}={}){
  const byCode=new Map(),byId=new Map(),wrong=new Map();let all=[]
  const recent=(list,now)=>list.filter(t=>now-t<limit.span)
  const end=id=>{const o=byId.get(id);if(o){byId.delete(id);byCode.delete(o.code)}}
  const full=(who,ip,now)=>who.wrong>=limit.conn||recent(wrong.get(net(ip))||[],now).length>=limit.address||recent(all,now).length>=limit.all
  // who: the connection's own counter {wrong}. Returns the code's entry, or {error:'limit'|'code'}.
  function find(text,who,ip,now){
    if(full(who,ip,now))return {error:'limit'}
    const code=cleanCode(text),o=code&&byCode.get(code)
    if(o&&now<o.until)return o
    who.wrong=(who.wrong||0)+1
    const k=net(ip);wrong.set(k,[...recent(wrong.get(k)||[],now),now]);all=[...recent(all,now),now]
    return {error:full(who,ip,now)?'limit':'code'}
  }
  return {
    // A code for this identity; card: {name,look,profile}, what the other device is shown and given.
    make(id,card,now){
      end(id)
      let code
      do code=Array.from({length:LENGTH},()=>signs[randomInt(signs.length)]).join('');while(byCode.has(code))
      const o={id,code,until:now+life,card};byId.set(id,o);byCode.set(code,o)
      return {code,left:life}
    },
    look:find,
    // Uses the code up. ok(entry): a last word before that ({error} keeps the code).
    take(text,who,ip,now,ok=()=>null){
      const o=find(text,who,ip,now)
      if(o.error)return o
      const no=ok(o)
      if(no)return no
      end(o.id);return o
    },
    end,
    sweep(now){
      for(const [id,o] of byId)if(now>=o.until)end(id)
      for(const [k,t] of wrong)if(!recent(t,now).length)wrong.delete(k)
      all=recent(all,now)
    },
    size:()=>byCode.size
  }
}
