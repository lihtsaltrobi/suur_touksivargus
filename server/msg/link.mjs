// B2008: one player on several devices. Two parts:
// - the page's link window (public/link.js) talks over a socket of its own, opened with ?link=1. It is no player and no
//   place in the world, so the welcome screen can use it too. The page sends {op:…}:
//     hi {token,name}           who asks; answered {me:{name},devices} or {me:null}
//     code {flat,phone,…}       a new code for this player; answered {code,left}
//     cancel                    ends it
//     look {code}               whose player it is; answered {look:{name}}
//     take {code,device}        uses it: {taken:{token,name,look,profile}}, a new token for this device only
//     drop {n}                  removes a device
//     leave                     this device leaves the player itself (back to its own)
// - arrive(), asked by who (server/msg/social.mjs): only one device plays at a time. What two pages of one identity do at
//   once was measured (tests/link.test.mjs): money and progress agree, but each page reports the gear it holds as a whole,
//   and a grenade bought on one is gone after a shot on the other. So the newest device takes over and the one before
//   is told (public/link-live.js). Tabs of one browser are left as they were.
import {validToken} from '../identity.mjs'
import {validKey,hashKey} from '../apartment.mjs'
import {playerName} from '../state.mjs'
import {appearance} from '../../public/appearance.js'
import {deviceOf} from '../../public/link-rules.js'

export const isLink=url=>new URLSearchParams(String(url||'').split('?')[1]||'').get('link')==='1'
const most=200,idle=15*60e3
const socks=new Map() // link socket -> {me:{id,n}|null}
const lower=s=>s.toLowerCase()
export const phoneKind=name=>'phone:'+lower(playerName(name))
const bye=(s,why)=>{s.close(1008,why);setTimeout(()=>s.terminate(),500).unref?.()}

function listOf(w,id,n){
  const live=new Set([...w.peers.values()].filter(q=>q.uid===id&&!q.stale).map(q=>q.dev))
  return w.ids.devices(id).map(d=>({n:d.n,name:d.name,seen:d.seen,...d.n===n&&{me:true},...live.has(d.n)&&{live:true}}))
}
// Everyone of this player hears of a new or a removed device: the open link windows and the games.
function show(w,id,extra={}){
  for(const [t,o] of socks)if(o.me?.id===id)w.send(t,{...extra,devices:listOf(w,id,o.me.n)})
}
function unlink(w,id,n){
  const r=w.ids.drop(id,n)
  if(r.error)return r
  w.links.end(id) // a code the removed device may have seen
  for(const [t,q] of w.peers)if(q.uid===id&&q.dev===n)expel(w,t)
  for(const [t,o] of socks)if(o.me?.id===id&&o.me.n===n){o.me=null;w.send(t,{unlinked:true});bye(t,'unlinked')}
  show(w,id)
  return r
}
export function expel(w,s){w.send(s,{unlinked:true});bye(s,'unlinked')}

const words={limit:'Liiga palju valesid koode. Proovi mõne minuti pärast uuesti.',
  code:'See kood ei kehti: see on vale, juba kasutatud või üle viie minuti vana. Küsi teisest seadmest uus.',
  same:'See seade on selle mängijaga juba seotud.',many:'Sellel mängijal on juba kümme seadet. Eemalda enne mõni.',
  last:'See on selle mängija ainus seade. Kui see eemaldada, ei pääse mängija juurde enam keegi.',none:'Seda seadet enam nimekirjas ei ole.',
  new:'Mängi selles seadmes enne korra, siis saab selle siduda.',me:'Selles seadmes pole veel mängijat.'}
export function linkSocket(s,ip,w,left=()=>{}){
  const c={me:null,wrong:0,n:0,since:Date.now()}
  if(socks.size>=most){left();return bye(s,'full')}
  socks.set(s,c)
  const old=setTimeout(()=>bye(s,'idle'),idle);old.unref?.()
  s.on('error',()=>s.terminate())
  s.on('close',()=>{clearTimeout(old);socks.delete(s);left()})
  const no=why=>{w.send(s,{error:words[why]||why,why});if(why==='limit')bye(s,'limit')}
  const ops={
    hi(m,now){
      const d=w.ids.device(m.token,now,m.device)
      c.me=d&&!d.gone?{id:d.id,n:d.n}:null
      w.send(s,c.me?{me:true,devices:listOf(w,d.id,d.n)}:{me:null})
    },
    code(m,now){
      if(!c.me)return no('me')
      const {id,n}=c.me,name=playerName(m.name)
      // What a browser still keeps from before the server kept it goes up when it first plays (progress.js, purse.js).
      if(!name||w.progress&&!w.progress.migrated(id,now))return no('new')
      // The flat and the phone number are proved by secrets of this browser; the player holds them from now on.
      if(validKey(m.flat)&&!w.ids.held(id,'flat')&&w.flats.get(hashKey(m.flat)))w.ids.hold(id,'flat',hashKey(m.flat))
      const phone=validToken(m.phone)&&w.texts.owner(m.phone)
      if(phone&&!w.ids.held(id,phoneKind(phone.name)))w.ids.hold(id,phoneKind(phone.name),phone.id)
      if(!w.ids.last(id))w.ids.setLast(id,n)
      const look=Number.isInteger(m.look)?m.look&3:0
      w.send(s,w.links.make(id,{name,look,profile:m.profile&&typeof m.profile==='object'?appearance(m.profile,look):null},now))
    },
    cancel(){if(c.me)w.links.end(c.me.id)},
    look(m,now){
      const o=w.links.look(m.code,c,ip,now)
      if(o.error)return no(o.error)
      if(c.me?.id===o.id)return no('same')
      w.send(s,{look:{name:o.card.name}})
    },
    take(m,now){
      let made
      const o=w.links.take(m.code,c,ip,now,o=>{
        if(c.me?.id===o.id)return {error:'same'}
        made=w.ids.link(o.id,m.device,now)
        return made.error?made:null
      })
      if(o.error)return no(o.error)
      w.send(s,{taken:{token:made.token,...o.card}})
      const name=deviceOf(m.device)
      show(w,o.id,{linked:name})
      for(const [t,q] of w.peers)if(q.uid===o.id)w.send(t,{linked:name})
    },
    drop(m){
      if(!c.me)return no('me')
      if(m.n===c.me.n)return no('last')
      const r=unlink(w,c.me.id,m.n)
      if(r.error)no(r.error)
    },
    leave(){
      if(!c.me)return w.send(s,{left:true})
      const r=w.ids.drop(c.me.id,c.me.n)
      if(r.error)return no(r.error)
      w.links.end(c.me.id)
      const {id}=c.me;c.me=null
      w.send(s,{left:true});show(w,id)
    }
  }
  s.on('message',raw=>{
    if(s.readyState!==1)return
    const now=Date.now()
    if(now-c.since>60e3){c.since=now;c.n=0}
    if(++c.n>60)return bye(s,'rate')
    let m
    try{m=JSON.parse(raw)}catch{}
    if(!m||typeof m!=='object'||!Object.hasOwn(ops,m.op))return
    try{ops[m.op](m,now)}catch(e){w.linkFault?.(e);no('Midagi läks valesti. Proovi uuesti.')}
  })
}

// A game connection has proved its identity (who). m.fresh===false: the page still holds a state of its own from before (a
// resumed tab, or a connection come back). Returns {stop} when this page may not play on, else {moved}: another device of
// the player played last, so what the page finds in its browser is older than the server's.
// p.stale: 1 played until now and may still hand in its last progress, 2 comes with an old state and may hand in money only.
export function arrive(w,s,p,me,m,now){
  const d=w.ids.device(me.token||m.who,now)
  Object.defineProperty(p,'dev',{value:d?.n||'',enumerable:false})
  Object.defineProperty(p,'stale',{value:0,writable:true,enumerable:false})
  if(!d)return {}
  const others=[...w.peers].filter(([t,q])=>t!==s&&q.uid===me.id&&q.dev!==p.dev&&!q.stale)
  const last=w.ids.last(me.id),moved=!!last&&last!==p.dev
  // A page whose connection came back by itself does not take the game from the device that plays.
  if(m.again===true&&others.length){p.stale=2;retire(w,s,nameOf(w,me.id,others[0][1].dev));return {stop:true}}
  if(moved&&m.fresh===false){p.stale=2;w.send(s,{reload:true});close(s);return {stop:true}}
  for(const [t,q] of others){
    try{w.keeper?.save([q],now)}catch{}
    q.stale=1;retire(w,t,d.name)
  }
  if(last!==p.dev)w.ids.setLast(me.id,p.dev)
  show(w,me.id)
  return {moved}
}
const nameOf=(w,id,n)=>w.ids.devices(id).find(d=>d.n===n)?.name||'Seade'
// The page has a moment to send what is on its way, then it is closed.
function close(s){setTimeout(()=>bye(s,'taken'),3000).unref?.()}
function retire(w,s,by){w.send(s,{taken:{by}});close(s)}
export function gone(w,p,now){if(p.dev)w.ids.seen(p.dev,now);if(p.uid)show(w,p.uid)}
