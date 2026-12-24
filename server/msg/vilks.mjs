// B1798: the short-video app's asks (public/vilks.js), kept by server/vilks.mjs. {vilks:{feed:true}} the list, {get:id} the
// numbers of a player's clip, {seen:id}, {like:id,on}, {talk:id} the comments, {say:{id,n}} one of the ready ones,
// {send:{id,to}} to a player who is online, {post:{…}} and {drop:id}. Only these fields are read; a name, a look, a sum or
// a count in the packet is ignored. Money goes through the purse here; the maker, if online, hears of it at once.
import {tell} from './money.mjs'
import {R,keyOf} from '../../public/vilks-rules.js'

const sent=new Map() // from, to and clip -> when
// The reputation is the page's own book (public/stats.js), so what is owed is handed over to it once.
function paid(w,got,now){
  if(!got||!got.money&&!got.fame)return
  if(got.state)tell(w,got.who,got.state)
  for(const [s,q] of w.peers)if(q.uid===got.who){w.send(s,{vilks:{paid:{money:got.money,fame:w.vilks.owed(got.who,now)}}});break}
}
export function vilksHello(w,s,p,now){
  const fame=p.uid&&w.vilks?w.vilks.owed(p.uid,now):0
  if(fame)w.send(s,{vilks:{paid:{money:0,fame,away:true}}})
}
export const vilksField={
  vilks(m,{s,p,now,c,w}){
    const o=m.vilks,{vilks}=w
    if(!o||typeof o!=='object'||!vilks)return
    const answer=v=>w.send(s,{vilks:v}),uid=p.uid||'',busy=c.vilks??={next:0,send:0}
    if(typeof o.seen==='string'){const r=vilks.seen(uid,o.seen,now);if(r){answer({n:r.n});paid(w,r.got,now)}return}
    if(typeof o.get==='string'){c.credits-=1;return answer({tape:vilks.tape(o.get)||{id:o.get,gone:true}})}
    if(now<busy.next)return answer({error:'Rahulikult…'})
    busy.next=now+150
    if(o.feed===true){c.credits-=2;return answer({feed:vilks.view(uid,now)})}
    if(typeof o.like==='string'){
      const r=vilks.like(uid,o.like,o.on!==false,now)
      if(r.error)return answer({error:r.error,like:o.like,on:false})
      answer({n:r.n,like:o.like,on:r.on});return paid(w,r.got,now)
    }
    if(typeof o.talk==='string'){const r=vilks.talk(o.talk);return r&&answer({talk:r})}
    if(o.say&&typeof o.say==='object'){
      const r=vilks.say(uid,p.name,o.say.id,o.say.n,now)
      return answer(r.error?{error:r.error}:{n:r.n,talk:vilks.talk(o.say.id)})
    }
    if(o.send&&typeof o.send==='object'){
      const {id,to}=o.send,clip=keyOf(id)&&vilks.find(id),t=Number.isInteger(to)&&[...w.peers].find(([,q])=>q.id===to&&q!==p&&q.name)
      if(!uid||!p.name)return answer({error:'Vali enne nimi'})
      if(!clip)return answer({error:'Seda klippi enam pole'})
      if(!t)return answer({error:'See mängija läks ära'})
      if(now<busy.send)return answer({error:'Oota hetk enne järgmist'})
      const key=uid+'\n'+(t[1].uid||t[1].id)+'\n'+clip.key
      if(now-(sent.get(key)??-Infinity)<R.again)return answer({error:'Selle juba saatsid'})
      busy.send=now+R.sendGap;sent.set(key,now)
      if(sent.size>500)for(const [k,at] of sent)if(now-at>=R.again)sent.delete(k)
      w.send(t[0],{vilks:{got:{id:clip.key,by:p.name}}});return answer({sent:{id:clip.key,name:t[1].name}})
    }
    if(o.post&&typeof o.post==='object'){
      c.credits-=5
      const r=vilks.post(uid,p.name,p.look,p.profile,o.post,now)
      return answer(r.error?{error:r.error,post:false}:{posted:r.id,feed:vilks.view(uid,now)})
    }
    if(typeof o.drop==='string'){const r=vilks.drop(uid,o.drop);return answer(r.error?r:{...r,feed:vilks.view(uid,now)})}
  }
}
