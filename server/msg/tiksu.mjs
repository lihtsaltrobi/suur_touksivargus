// B1798: the short-video app's asks (public/tiksu.js), kept by server/tiksu.mjs. {tiksu:{feed:true}} the list, {get:id} the
// numbers of a player's clip, {seen:id}, {like:id,on}, {talk:id} the comments, {say:{id,n}} one of the ready ones,
// {send:{id,to}} to a player who is online, {post:{…}} and {drop:id}. Only these fields are read; a name, a look, a sum or
// a count in the packet is ignored. Money goes through the purse here; the maker, if online, hears of it at once.
import {tell} from './money.mjs'
import {R,keyOf} from '../../public/tiksu-rules.js'

const sent=new Map() // from, to and clip -> when
// The reputation is the page's own book (public/stats.js), so what is owed is handed over to it once.
function paid(w,got,now){
  if(!got||!got.money&&!got.fame)return
  if(got.state)tell(w,got.who,got.state)
  for(const [s,q] of w.peers)if(q.uid===got.who){w.send(s,{tiksu:{paid:{money:got.money,fame:w.tiksu.owed(got.who,now)}}});break}
}
export function tiksuHello(w,s,p,now){
  const fame=p.uid&&w.tiksu?w.tiksu.owed(p.uid,now):0
  if(fame)w.send(s,{tiksu:{paid:{money:0,fame,away:true}}})
}
export const tiksuField={
  tiksu(m,{s,p,now,c,w}){
    const o=m.tiksu,{tiksu}=w
    if(!o||typeof o!=='object'||!tiksu)return
    const answer=v=>w.send(s,{tiksu:v}),uid=p.uid||'',busy=c.tiksu??={next:0,send:0}
    if(typeof o.seen==='string'){const r=tiksu.seen(uid,o.seen,now);if(r){answer({n:r.n});paid(w,r.got,now)}return}
    if(typeof o.get==='string'){c.credits-=1;return answer({tape:tiksu.tape(o.get)||{id:o.get,gone:true}})}
    if(now<busy.next)return answer({error:'Rahulikult…'})
    busy.next=now+150
    if(o.feed===true){c.credits-=2;return answer({feed:tiksu.view(uid,now)})}
    if(typeof o.like==='string'){
      const r=tiksu.like(uid,o.like,o.on!==false,now)
      if(r.error)return answer({error:r.error,like:o.like,on:false})
      answer({n:r.n,like:o.like,on:r.on});return paid(w,r.got,now)
    }
    if(typeof o.talk==='string'){const r=tiksu.talk(o.talk);return r&&answer({talk:r})}
    if(o.say&&typeof o.say==='object'){
      const r=tiksu.say(uid,p.name,o.say.id,o.say.n,now)
      return answer(r.error?{error:r.error}:{n:r.n,talk:tiksu.talk(o.say.id)})
    }
    if(o.send&&typeof o.send==='object'){
      const {id,to}=o.send,clip=keyOf(id)&&tiksu.find(id),t=Number.isInteger(to)&&[...w.peers].find(([,q])=>q.id===to&&q!==p&&q.name)
      if(!uid||!p.name)return answer({error:'Vali enne nimi'})
      if(!clip)return answer({error:'Seda klippi enam pole'})
      if(!t)return answer({error:'See mängija läks ära'})
      if(now<busy.send)return answer({error:'Oota hetk enne järgmist'})
      const key=uid+'\n'+(t[1].uid||t[1].id)+'\n'+clip.key
      if(now-(sent.get(key)??-Infinity)<R.again)return answer({error:'Selle juba saatsid'})
      busy.send=now+R.sendGap;sent.set(key,now)
      if(sent.size>500)for(const [k,at] of sent)if(now-at>=R.again)sent.delete(k)
      w.send(t[0],{tiksu:{got:{id:clip.key,by:p.name}}});return answer({sent:{id:clip.key,name:t[1].name}})
    }
    if(o.post&&typeof o.post==='object'){
      c.credits-=5
      const r=tiksu.post(uid,p.name,p.look,p.profile,o.post,now)
      return answer(r.error?{error:r.error,post:false}:{posted:r.id,feed:tiksu.view(uid,now)})
    }
    if(typeof o.drop==='string'){const r=tiksu.drop(uid,o.drop);return answer(r.error?r:{...r,feed:tiksu.view(uid,now)})}
  }
}
