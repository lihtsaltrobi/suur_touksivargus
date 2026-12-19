// B1622 (B917b): the page's side of the progress the server keeps per identity (server/progress.mjs, the keys and
// their checks in progress-rules.js). name-store.js and the modules with their own keys read and write through here.
//
// - Reading: once the server has sent this identity's progress and it has moved there, a named player reads the
//   server's copy, whatever the name; before that (no server yet, offline, or the move still on its way) the old
//   per-name copy in localStorage, as before B1622.
// - Writing: always also into localStorage in the old form (the offline copy, and what an older page would read),
//   and for a named player to the server, sent after a short pause, by sequence number until the server acks it. A
//   write that has not been acked is sent again after a reconnect and wins over the server's copy then, since it
//   is newer. A player without a name (the welcome screen) never writes to the server.
// - The move: the first time an identity's progress is asked for and the server has none (migrated false), the page
//   sends what this browser kept for the current name, once, in packets under the socket's limit; the server marks
//   the identity moved with the last one. If it had been moved already (another tab got there first), the server's
//   copy wins and the upload is only logged as a conflict.
// - Another tab of the same identity writing: the server passes the change on and it replaces this tab's copy.
// Each key has a version that changes when what it reads changes under it (the server's copy came, another tab
// wrote); a module that caches its state checks stale(key) and loads again.
import {progressKeys,knownKey,cleanText,legacyRead,kept,legacyWrite,keyCap} from './progress-rules.js'

const packet=12000 // the socket takes 16 kB a message
export function makeProgress({storage=()=>globalThis.localStorage,delay=1500,timer=globalThis.setTimeout}={}){
  let snap=null,migrated=false,moving=false,link=null,name=()=>'',seq=0,waiting=null
  const pending=new Map(),unacked=new Map(),ver={},seen={}
  const server=who=>!!who&&!!snap&&migrated
  const text=v=>{try{return JSON.stringify(v)}catch{return undefined}}
  // What a module reading key for this name gets now, as JSON text (for spotting a change).
  const current=(key,who)=>server(who)?snap.get(key):cleanText(key,kept(storage(),key,who))
  function changing(fn){
    const who=name(),before=Object.fromEntries(Object.keys(progressKeys).map(k=>[k,current(k,who)]))
    fn()
    for(const k in before)if(current(k,who)!==before[k])ver[k]=(ver[k]||0)+1
  }
  function schedule(){if(!waiting&&pending.size){waiting=timer(flush,delay);waiting?.unref?.()}}
  function flush(){
    waiting=null
    if(!link?.online()||!server(name())||!pending.size)return
    let set={},size=0
    const send=()=>{if(size){link.send({progress:{seq,set}});set={};size=0}}
    seq++
    for(const [k,t] of pending){
      if(size&&size+t.length>packet){send();seq++}
      set[k]=JSON.parse(t);size+=t.length+k.length;unacked.set(k,{seq,t})
    }
    send();pending.clear()
  }
  function migrate(){
    const who=name()
    if(!snap||migrated||moving||!who||!link?.online())return
    moving=true
    const parts=[];let part={},size=0
    for(const k of Object.keys(progressKeys)){
      const t=cleanText(k,kept(storage(),k,who))
      if(t===undefined)continue
      if(size&&size+t.length>packet){parts.push(part);part={};size=0}
      part[k]=JSON.parse(t);size+=t.length+k.length
    }
    parts.push(part)
    pending.clear() // all of it is in the upload; what is written from now on waits for the answer
    parts.forEach((p,i)=>link.send({progress:{migrate:p,...i===0&&{first:true},...i===parts.length-1&&{last:true}}}))
  }
  const me={
    // The value for this key: the server's for a named player once moved, else this browser's for the name.
    get(key,who){
      seen[key]=ver[key]||0
      if(!server(who)){
        if(who)migrate()
        return legacyRead(storage(),key,who)
      }
      const t=snap.get(key)
      return t===undefined?undefined:JSON.parse(t)
    },
    set(key,who,value){
      legacyWrite(storage(),key,who,value)
      if(!who||!knownKey(key))return
      const t=text(value)
      if(t===undefined)return
      if(t.length>keyCap){console.warn('progress: '+key+' is too big for the server, kept in this browser only');return}
      if(server(who)){
        if(snap.get(key)===t&&!pending.has(key)&&!unacked.has(key))return
        snap.set(key,t)
      }else migrate()
      pending.set(key,t);schedule()
    },
    // True when the key's value changed under a module since it last read it.
    stale:key=>(seen[key]??-1)!==(ver[key]||0),
    // The server's messages: the whole progress ({v,migrated}), another tab's change ({set}), an ack or a refusal.
    receive(o){
      if(!o||typeof o!=='object')return
      if(o.v&&typeof o.v==='object'&&typeof o.migrated==='boolean')changing(()=>{
        snap=new Map()
        for(const [k,v] of Object.entries(o.v))if(knownKey(k)){const t=text(v);if(t!==undefined)snap.set(k,t)}
        migrated=o.migrated;moving=false
        // Not acked yet: the server may not have it, and it is newer than what the server sent.
        for(const [k,{t}] of unacked)if(!pending.has(k))pending.set(k,t)
        unacked.clear()
        if(migrated)for(const [k,t] of pending)snap.set(k,t)
      })
      if(o.set&&typeof o.set==='object'&&snap)changing(()=>{
        for(const [k,v] of Object.entries(o.set))if(knownKey(k)&&!pending.has(k)&&!unacked.has(k)){const t=text(v);if(t!==undefined)snap.set(k,t)}
      })
      if(Number.isSafeInteger(o.ack))for(const [k,u] of unacked)if(u.seq<=o.ack)unacked.delete(k)
      if(Array.isArray(o.refused)&&o.refused.length)console.warn('progress: the server did not take',o.refused.join(', '))
      if(snap&&!migrated)migrate()
      if(migrated)schedule()
    },
    bind(l,{name:n}={}){link=l;if(n)name=n},
    // Tests: what is waiting and whether the identity has moved.
    get state(){return {migrated,moving,snap:snap&&Object.fromEntries(snap),pending:Object.fromEntries(pending),unacked:Object.fromEntries([...unacked].map(([k,u])=>[k,u.t]))}},
    flush
  }
  return me
}

export const progress=makeProgress()
// main.js: the socket and the player's name.
export function bindNet(net,{name}){
  progress.bind({send:o=>net.send(o),online:()=>net.online},{name})
  net.onProgress=o=>progress.receive(o)
  // A tab closed or hidden within the pause still sends what it has (best effort; the browser copy has it anyway).
  globalThis.addEventListener?.('pagehide',()=>progress.flush())
  globalThis.document?.addEventListener?.('visibilitychange',()=>{if(globalThis.document.visibilityState==='hidden')progress.flush()})
}
