// B1629 (docs/architecture-review.md step 10): the page's side of the arrest the server makes (server/arrest.mjs).
// The police chase and the grab that makes the catch stay in police-play.js; the rules are shared (arrest-rules.js).
// - With ARREST_SERVER=on and this page's who arrest:1 the server says {arrest:{on:true}}: from then on a catch is a
//   request ({arrest:{seq}}); the server's answer says whether there was an arrest at all and what it took (the bail
//   comes as the purse, purse.js). One request at a time; no answer within patience lets the police try again.
// - Otherwise (shadow, off, an older server, offline) the page arrests itself as before and, online, tells the server
//   what it did ({arrest:{seq,bail,took,lv}}), before its own money and gear changes go out.
// Free of the browser for tests; police-play.js binds it to the socket.
export function makeArrest({wait=globalThis.setTimeout,patience=5000}={}){
  let link=null,seq=0,pending=null
  const me={
    // Whether the server makes the arrest now.
    get on(){return !!link?.on()},
    get pending(){return !!pending},
    // A catch, for the server to decide: done(answer) once it answers ({ok, why, bail, took}). False while one is on its way.
    ask(done,gave=false){
      if(pending||!link)return false
      const n=++seq
      pending={seq:n,done}
      link.send({arrest:{seq:n,...gave&&{gave:true}}})
      wait(()=>{if(pending?.seq===n)pending=null},patience)
      return true
    },
    // The page's own arrest, told to a server in shadow.
    told(bail,took,lv,gave=false){
      if(!link?.online())return
      link.send({arrest:{seq:++seq,bail,...Array.isArray(took)&&{took},...Number.isFinite(lv)&&{lv:Math.round(lv*100)/100},...gave&&{gave:true}}})
    },
    receive(o){
      if(!o||typeof o!=='object'||!Number.isSafeInteger(o.ack)||pending?.seq!==o.ack)return
      const {done}=pending;pending=null
      done({ok:o.ok===true,why:String(o.why||''),bail:Number.isSafeInteger(o.bail)&&o.bail>=0?o.bail:0,took:Array.isArray(o.took)?o.took:null})
    },
    bind(l){link=l}
  }
  return me
}

export const arrests=makeArrest()
// police-play.js: the socket and the game's state (no server arrest inside a minigame).
export function bindNet(net,w){
  arrests.bind({send:o=>net.send(o),online:()=>!!net.online,on:()=>!!net.arrestOn&&!!net.online&&!w.game})
  net.onArrest=o=>arrests.receive(o)
}
