// B2011: the parties ("brigaad", public/party-rules.js): who is in which, whose place is kept, the invitations. In memory,
// and each one on disk as it is now (mission-book.mjs), so that the next server takes it up when its members come back. Not
// the players' gangs (crew.mjs). A member's number m (1 to 6) is what the pages and the missions call them by.
import {randomBytes} from 'node:crypto'
import {P} from '../public/party-rules.js'

export function partyDesk({book,pack=()=>null,unpack=()=>null}){
  const parties=new Map(),by=new Map(),asks=new Map(),blocked=new Map()
  const on=q=>!q.gone
  const save=(o,now)=>{o.saved=now;book.save(o.id,[...o.members.keys()],{lead:o.lead,made:o.made,members:[...o.members.values()].map(({uid,m,name})=>({uid,m,name})),run:pack(o)},now)}
  const pending=(uid,now)=>(asks.get(uid)||[]).filter(a=>a.until>now&&parties.has(a.id))
  const add=(o,uid,name)=>{let m=1;while([...o.members.values()].some(q=>q.m===m))m++;o.members.set(uid,{uid,m,name:name||'?',gone:0});by.set(uid,o.id)}
  // Somebody alone in a party that does nothing is free to come into another one.
  const idle=uid=>{const o=parties.get(by.get(uid));return !o||o.members.size===1&&!o.run}
  function end(o){for(const uid of o.members.keys())by.delete(uid);parties.delete(o.id);book.drop(o.id)}
  const me={
    parties,save,
    of:uid=>parties.get(by.get(uid))||null,
    // Who may begin and throw out: the one who made it, or the first who is here while they are not.
    lead(o){const l=o.members.get(o.lead);return l&&on(l)?l.uid:[...o.members.values()].find(on)?.uid||o.lead},
    make(uid,name,now){
      if(by.has(uid))return me.of(uid)
      const o={id:randomBytes(8).toString('hex'),lead:uid,made:now,members:new Map(),run:null,saved:0}
      add(o,uid,name);parties.set(o.id,o);save(o,now);return o
    },
    // {party} or {error}; q: the one asked, its peer.
    invite(uid,name,q,now){
      if(!q?.uid)return {error:'away'}
      if(q.uid===uid)return {error:'self'}
      if(!idle(q.uid))return {error:'other'}
      const o=me.of(uid)
      if(o&&o.members.size>=P.most)return {error:'full'}
      if(blocked.get(uid+' '+q.uid)>now)return {error:'refused'}
      const list=pending(q.uid,now),old=list.find(a=>a.id===o?.id)
      if(old&&old.until-P.invite+P.again>now)return {error:'invited'}
      if(!old&&list.length>=P.pending)return {error:'many'}
      const party=o||me.make(uid,name,now)
      asks.set(q.uid,[...list.filter(a=>a!==old),{id:party.id,by:name||'?',from:uid,until:now+P.invite}])
      return {party}
    },
    asks:(uid,now)=>pending(uid,now).map(({id,by,until})=>({id,by,until})),
    answer(uid,name,id,yes,now){
      const list=pending(uid,now),a=list.find(a=>a.id===id)
      asks.set(uid,list.filter(x=>x!==a))
      if(!a)return {error:'gone'}
      if(!yes){blocked.set(a.from+' '+uid,now+P.refused);return {no:true}}
      if(!idle(uid))return {error:'mine'}
      const o=parties.get(id)
      if(o.members.size>=P.most)return {error:'full'}
      me.leave(uid,now)
      add(o,uid,name);asks.delete(uid);save(o,now)
      return {party:o}
    },
    // uid is out of its party, which ends with the last one. The party, ended or not.
    leave(uid,now){
      const o=me.of(uid)
      if(!o)return null
      const next=o.lead===uid&&[...o.members.values()].find(q=>q.uid!==uid&&on(q))
      o.members.delete(uid);by.delete(uid)
      if(!o.members.size)end(o)
      else{if(o.lead===uid)o.lead=(next||[...o.members.values()][0]).uid;save(o,now)}
      return o
    },
    // A page of this player is here (hello, and once a second). From the disk when this server does not know the party yet.
    // {party, back}: back when they had been away.
    here(uid,name,now,fresh=false){
      let o=me.of(uid),back=false
      if(!o&&fresh){
        const f=book.find(uid,now)
        if(f?.members?.length&&!parties.has(f.id)){
          o={id:f.id,lead:f.lead,made:f.made,members:new Map(),run:null,saved:now}
          for(const q of f.members)if(!by.has(q.uid)){o.members.set(q.uid,{uid:q.uid,m:q.m,name:q.name,gone:now});by.set(q.uid,o.id)}
          parties.set(o.id,o);o.run=unpack(f.run,o,now)
        }
      }
      const q=o?.members.get(uid)
      if(!q)return {party:null,back}
      if(q.gone){q.gone=0;back=true}
      if(name)q.name=name
      return {party:o,back}
    },
    // The connection is gone: the place is kept.
    away(uid,now){const o=me.of(uid),q=o?.members.get(uid);if(!q||q.gone)return null;q.gone=now;return o},
    // Whose place is no longer kept, and the parties whose evening is over: [{uid, party}] have to be told.
    sweep(now){
      const out=[]
      for(const o of [...parties.values()]){
        for(const q of [...o.members.values()])if(q.gone&&now-q.gone>=P.held){out.push({uid:q.uid,party:o});me.leave(q.uid,now)}
        if(!parties.has(o.id))continue
        if(!o.run&&now-o.made>=P.evening){for(const uid of o.members.keys())out.push({uid,party:o});end(o)}
        else if(now-o.saved>60e3)save(o,now) // still together: the next server finds it fresh
      }
      for(const [uid] of asks)if(!pending(uid,now).length)asks.delete(uid)
      for(const [k,t] of blocked)if(t<now)blocked.delete(k)
      return out
    },
    saveAll(now){for(const o of parties.values())save(o,now)}
  }
  return me
}
