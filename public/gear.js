// B1623 (B917c): the page's side of the gear the server keeps per identity (server/gear.mjs, gear-rules.js).
// - Kept: after the identity (who) the server sends {gear:{on:true,have}}: the identity's gear from its last visit
//   or another open tab. A page takes it the first time when it has nothing newer: a tab that resumed its own
//   snapshot (resume.js, the same tab's reload) keeps that, and so does a page whose gear already changed.
// - Bought: with the server on and the purse synced, a purchase is a request; the server prices it from the game's own
//   tables, charges the purse and answers; only then is the gear handed over here (the same rule, gear-rules.js
//   purchase). One purchase at a time.
//   B2236: it carries a number of its own. When the connection breaks before the answer, the server's last kept number
//   ({gear:{on,bought}}) says whether it went through; if not, it is asked again. Without the server (offline, GEAR_SERVER=off, an older server) the page buys
//   itself as before (local).
// - Reported: what the page holds goes to the server when it changes (at most every 1.5 s, and when the tab is hidden
//   or closed) and with every pickup; the server keeps it and, in shadow mode, only checks it.
import {gearOf,purchase,cleanGear,startKit,sameGear} from './gear-rules.js'

const notes={late:'Pood ei vastanud · ütlen, kui selgub, kas ost läks läbi',made:t=>'Ost läks siiski läbi · '+t,none:'Ost jäi tegemata · raha on alles',busy:'Eelmine ost on veel pooleli',short:n=>'Raha ei jätku · €'+n}
const newId=()=>Array.from({length:16},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random()*36|0]).join('')
const patience=8000,rounds=3 // how long a purchase waits, and how many times that while the connection is away
export function makeGear({wait=globalThis.setTimeout}={}){
  let on=false,link=null,stats=null,purse=null,resumed=()=>false,seq=0,last='',pending=null,lost=null,first=true,notice=()=>{}
  const live=()=>on&&!!link?.online()
  const fill=g=>Object.assign(stats,{owned:[...g.owned],ammo:g.ammo,rounds:[...g.rounds],grenades:g.grenades,drone:g.drone,bombs:g.bombs,armour:g.armour})
  const mark=()=>{last=JSON.stringify(gearOf(stats))}
  // The bought gear is handed over: {ok, text, gun?}. Not possible here any more: the server's record is taken.
  function hand(q,o={},have=null){
    const r=purchase(gearOf(stats),q.at,q.item)
    if(r.why){if(have)fill(have);return {ok:!!have,text:have?q.text:r.why}}
    // What changed here since it was asked is still to be reported.
    const same=q.sent===JSON.stringify(gearOf(stats))
    fill(r.gear);if(same)mark()
    const gun=o.gun??r.gun
    return {ok:true,text:String(o.text||r.text),...gun!==undefined&&{gun}}
  }
  function ask(q){
    if(!q.again||!live()||!purse?.ready)return
    const have=gearOf(stats)
    q.again=false;q.sent=JSON.stringify(have)
    link.send({gear:{seq:q.seq,have,buy:{at:q.at,item:q.item,id:q.id}}})
  }
  function patient(q,left){
    wait(()=>{
      if(pending!==q)return
      if(left>1&&(q.again||!link?.online()))return patient(q,left-1)
      pending=null;lost=q;q.resolve({ok:false,text:notes.late})
    },patience)
  }
  const me={
    get on(){return on},
    get pending(){return !!pending},
    // The gear part of a packet that also asks for something (a pickup): {have, sel}, or undefined without the server.
    wire(sel){
      if(!live())return undefined
      const have=gearOf(stats);mark()
      if(pending)pending.sent=''
      return {have,...Number.isInteger(sel)&&{sel}}
    },
    report(force=false){
      if(!live())return
      if(pending?.again)return ask(pending) // its report is from before the purchase
      if(pending)return
      const have=gearOf(stats),t=JSON.stringify(have)
      if(t===last&&!force)return
      last=t;link.send({gear:{have}})
    },
    // A purchase at (gear-rules.js purchase) item. local() is the page's own purchase, used without the server; it
    // returns whether it went through. Resolves {ok, text, gun?, local?}.
    buy(at,item,local){
      if(!live()||!purse?.ready)return Promise.resolve({ok:!!local(),local:true,text:''})
      if(pending)return Promise.resolve({ok:false,text:notes.busy})
      const pre=purchase(gearOf(stats),at,item)
      if(pre.why)return Promise.resolve({ok:false,text:pre.why})
      if(purse.cash<pre.cost)return Promise.resolve({ok:false,text:notes.short(pre.cost)})
      mark()
      return new Promise(resolve=>{
        pending={seq:++seq,at,item,id:newId(),text:pre.text,again:true,resolve}
        ask(pending)
        // No answer: the server may have charged and kept it; the next {gear:{on}} (a reconnect) or a late answer tells.
        patient(pending,rounds)
      })
    },
    receive(o){
      if(!o||typeof o!=='object')return
      if(o.on===true){
        on=true
        const have=cleanGear(o.have),q=pending||lost
        if(q&&typeof o.bought==='string'){
          // The connection broke before the answer: made already, or asked again (a lost one is only told about).
          const made=o.bought===q.id
          if(made){const r=hand(q,{},have);if(pending){pending=null;q.resolve(r)}else notice(notes.made(r.text))}
          else if(pending)q.again=true
          else notice(notes.none)
        }else{
          // An older server: its record says it.
          if(pending){pending=null;q.resolve({ok:false,text:notes.late})}
          if(have&&(q||first&&!resumed()&&sameGear(gearOf(stats),startKit())))fill(have)
        }
        first=false;lost=null
        me.report(true)
      }
      if(Number.isSafeInteger(o.ack)&&pending?.seq===o.ack){
        const q=pending
        if(o.wait===true){q.again=true;return} // not looked at yet: the next report round asks again
        pending=null
        q.resolve(o.ok?hand(q,o):{ok:false,text:String(o.text||'')})
      }else if(Number.isSafeInteger(o.ack)&&lost?.seq===o.ack){
        // The answer after all, later than the page waited.
        const q=lost;lost=null
        notice(o.ok?notes.made(hand(q,o).text):notes.none)
      }
    },
    bind(l,{stats:s,purse:p,resumed:r,notice:n}={}){link=l;if(n)notice=n;if(s)stats=s;if(p)purse=p;if(r)resumed=r}
  }
  return me
}

export const gear=makeGear()
// main.js: the socket, the game's stats, the purse and whether this page resumed its own tab.
export function bindNet(net,{stats,purse,resumed,notice}){
  gear.bind({send:o=>net.send(o),online:()=>net.online},{stats,purse,resumed,notice})
  net.onGear=o=>gear.receive(o)
  net.resumed=resumed // B2008: net.js tells the server that this page holds a state from before
  setInterval(()=>gear.report(),1500)
  globalThis.addEventListener?.('pagehide',()=>gear.report())
  globalThis.document?.addEventListener?.('visibilitychange',()=>{if(globalThis.document.visibilityState==='hidden')gear.report()})
}
