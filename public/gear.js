// B1623 (B917c): the page's side of the gear the server keeps per identity (server/gear.mjs, gear-rules.js).
// - Kept: after the identity (who) the server sends {gear:{on:true,have}}: the identity's gear from its last visit
//   or another open tab. A page takes it the first time when it has nothing newer: a tab that resumed its own
//   snapshot (resume.js, the same tab's reload) keeps that, and so does a page whose gear already changed.
// - Bought: with the server on and the purse synced, a purchase is a request; the server prices it from the game's own
//   tables, charges the purse and answers; only then is the gear handed over here (the same rule, gear-rules.js
//   purchase). One purchase at a time. Without the server (offline, GEAR_SERVER=off, an older server) the page buys
//   itself as before (local).
// - Reported: what the page holds goes to the server when it changes (at most every 1.5 s, and when the tab is hidden
//   or closed) and with every pickup; the server keeps it and, in shadow mode, only checks it.
import {gearOf,purchase,cleanGear,startKit,sameGear} from './gear-rules.js'

const notes={late:'Pood ei vastanud · proovi uuesti',busy:'Eelmine ost on veel pooleli',short:n=>'Raha ei jätku · €'+n}
export function makeGear({wait=globalThis.setTimeout}={}){
  let on=false,link=null,stats=null,purse=null,resumed=()=>false,seq=0,last='',pending=null,lost=false,first=true
  const live=()=>on&&!!link?.online()
  const fill=g=>Object.assign(stats,{owned:[...g.owned],ammo:g.ammo,rounds:[...g.rounds],grenades:g.grenades,drone:g.drone,bombs:g.bombs,armour:g.armour})
  const mark=()=>{last=JSON.stringify(gearOf(stats))}
  const me={
    get on(){return on},
    get pending(){return !!pending},
    // The gear part of a packet that also asks for something (a pickup): {have, sel}, or undefined without the server.
    wire(sel){
      if(!live())return undefined
      const have=gearOf(stats);mark()
      return {have,...Number.isInteger(sel)&&{sel}}
    },
    report(force=false){
      if(!live())return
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
      const n=++seq,have=gearOf(stats);mark()
      link.send({gear:{seq:n,have,buy:{at,item}}})
      return new Promise(resolve=>{
        pending={seq:n,at,item,resolve}
        // No answer: the server may have charged and kept it, so the next {gear:{on}} (a reconnect) is taken as it is.
        wait(()=>{if(pending?.seq===n){pending=null;lost=true;resolve({ok:false,text:notes.late})}},8000)
      })
    },
    receive(o){
      if(!o||typeof o!=='object')return
      if(o.on===true){
        on=true
        // A purchase cut off by the reconnect counts as lost: the server's record says whether it went through.
        if(pending){const {resolve}=pending;pending=null;lost=true;resolve({ok:false,text:notes.late})}
        const have=cleanGear(o.have)
        if(have&&(lost||first&&!resumed()&&sameGear(gearOf(stats),startKit())))fill(have)
        first=false;lost=false
        me.report(true)
      }
      if(Number.isSafeInteger(o.ack)&&pending?.seq===o.ack){
        const {at,item,resolve}=pending;pending=null
        if(!o.ok)return resolve({ok:false,text:String(o.text||'')})
        const r=purchase(gearOf(stats),at,item)
        // Paid on the server but not possible here any more: take the server's record at the next reconnect.
        if(r.why){lost=true;return resolve({ok:false,text:r.why})}
        fill(r.gear);mark()
        resolve({ok:true,text:String(o.text||r.text),...r.gun!==undefined&&{gun:r.gun}})
      }
    },
    bind(l,{stats:s,purse:p,resumed:r}={}){link=l;if(s)stats=s;if(p)purse=p;if(r)resumed=r}
  }
  return me
}

export const gear=makeGear()
// main.js: the socket, the game's stats, the purse and whether this page resumed its own tab.
export function bindNet(net,{stats,purse,resumed}){
  gear.bind({send:o=>net.send(o),online:()=>net.online},{stats,purse,resumed})
  net.onGear=o=>gear.receive(o)
  net.resumed=resumed // B2008: net.js tells the server that this page holds a state from before
  setInterval(()=>gear.report(),1500)
  globalThis.addEventListener?.('pagehide',()=>gear.report())
  globalThis.document?.addEventListener?.('visibilitychange',()=>{if(globalThis.document.visibilityState==='hidden')gear.report()})
}
