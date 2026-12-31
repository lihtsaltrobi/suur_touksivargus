// B989: phone identity and messages, the chat box and own flats. Each of these ends the packet;
// the player identity (who, B1368) does not, as it runs first.
import {messageText} from '../../public/phone.js'
import {chatMessage,chatPlace} from '../chat.mjs'
import {validKey,hashKey,flatId} from '../apartment.mjs'
import {flatPrice,posted} from '../../public/plugins/home/layout.js'
import {korter} from '../../public/homelock-rules.js'
import {savedPieces} from './pieces.mjs'
import {homeChanged} from './homelock.mjs'
import {gifts,validGift} from '../../public/gift-rules.js'
import {tell} from './money.mjs'
import {hello as bagsHello} from './bags.mjs'
import {PROTOCOL} from '../../public/protocol.js'
import {tookassaHello} from './tookassa.mjs'
import {crewHello} from './crew.mjs'
import {explorerHello} from './explorer.mjs'
import {missionHello} from './mission.mjs'
import {wasteStoryHello} from './waste-story.mjs' // B2109
import {vilksHello} from './vilks.mjs'
import {fameHello} from './fame.mjs'
import {arrive,expel,phoneKind} from './link.mjs'
import {tiesHello} from './ties.mjs' // B2121
import {recordHello} from './record.mjs' // B2124

export const social={
  // B1368: the player's identity (server/identity.mjs). The first token a connection shows, or a
  // fresh one, is its identity for good: renaming or showing another token later changes nothing.
  // p.uid stays off the wire (not enumerable); the client learns its own public id here.
  who(m,{s,p,now,c,w}){
    c.credits-=2
    if(p.uid)return
    const me=w.ids.claim(m.who,now,m.dev)
    if(me.gone)return expel(w,s) // B2008: this device was removed from its player
    s.playerRows=m.playerRows===1 // B1427: only peers opting in understand compact snapshots
    s.voiceData=m.voiceData===1 // B2205: and only these a voice through the server
    Object.defineProperty(p,'uid',{value:me.id,enumerable:false})
    // B2008: one device of a player plays at a time, the newest. A page that may not play on only settles its purse.
    const {stop,moved}=arrive(w,s,p,me,m,now)
    if(stop)return w.send(s,{who:me,proto:PROTOCOL,idle:true})
    // B1620: where this identity last stood on foot and how it looked (server/players.mjs); a client from before ignores it.
    // The leap guard lets this connection go there once, within a minute, without the held jump's wait. A failed read
    // only leaves it out: the identity reply itself must always go.
    // B1794: back in peaceful mode if that is how this identity left; the others see it in the next snapshot.
    try{if(w.keeper?.chill(me.id,now))p.chill=true}catch{}
    let back=null
    try{back=w.keeper?.load(me.id,now,[...w.peers.values()].filter(q=>q!==p))}catch{}
    if(back?.t!=null)(c.leap??={}).home={x:back.x,z:back.z,until:now+60000}
    if(moved&&back)try{back.name=w.keeper.named(me.id,now)}catch{}
    w.send(s,{who:me,proto:PROTOCOL,...back&&{resume:back},...moved&&{moved:true}}) // B1621: the protocol this server speaks
    w.send(s,{election:w.elect.view(p,w.electNow())});w.send(s,{photos:w.wall.view(now,p)})
    if(w.reps)w.send(s,{taara:w.reps.view(me.id)}) // B1590: this identity's street rep (server/rep.mjs)
    try{tiesHello(w,s,p,now)}catch(e){console.error('ties',e.message)} // B2121
    try{recordHello(w,s,p,now)}catch(e){console.error('record',e.message)} // B2124
    try{fameHello(w,s,p,now)}catch(e){console.error('fame',e.message)} // B2118: the reputation
    // B1622: this identity's progress (server/progress.mjs); a failed read leaves it out, the page keeps its own copy.
    let kept=null
    try{kept=w.progress?.view(me.id,now)}catch{}
    if(kept)w.send(s,{progress:kept})
    try{tookassaHello(w,s,p,now)}catch(e){console.error('tookassa',e.message)} // B1698: the job and the health insurance
    try{crewHello(w,s,p,now)}catch(e){console.error('crew',e.message)} // B1740: the players' gangs and this one's own
    try{explorerHello(w,s,p)}catch(e){console.error('explorer',e.message)} // B2102: the badge of a town it knows whole
    try{wasteStoryHello(w,p)}catch(e){console.error('waste-story',e.message)} // B2109
    try{missionHello(w,s,p,now)}catch(e){console.error('mission',e.message)} // B2011: the party, its mission and the perks
    try{vilksHello(w,s,p,now)}catch(e){console.error('vilks',e.message)} // B1798: the reputation a clip brought while away
    // B1623: this identity's gear (server/gear.mjs); on:true also tells the page that purchases go through here.
    if(w.gear){
      let have=null,bought
      try{have=w.gear.view(c,me.id,now);bought=w.gear.bought(me.id)}catch{} // B2236: the last purchase kept
      w.send(s,{gear:{on:true,have,bought}})
    }
    // B1627: a page that applies the server's {hurt} says hurt:1; with HEALTH_SERVER=on it is told so (and the health
    // the server has for it), and from then on the server decides its PvP damage and death (server/health.mjs).
    const hello=w.health?.guard(()=>w.health.hello(p,m.hurt===1,now))
    if(hello)w.send(s,{health:hello})
    // B1628: a page that takes the server's wanted level says wanted:1; with WANTED_SERVER=on it is told so and the level
    // the server has for this identity (a reload keeps it: server/wanted.mjs).
    const chase=w.wanted?.guard(()=>w.wanted.hello(p,m.wanted===1,now))
    if(chase)w.send(s,{wanted:chase})
    // B1629: a page that asks the server for its arrest says arrest:1; with ARREST_SERVER=on it is told so
    // (server/arrest.mjs), and from then on the bail and the confiscation are the server's.
    const caught=w.arrests?.guard(()=>w.arrests.hello(p,m.arrest===1))
    if(caught)w.send(s,{arrest:caught})
    // B1633: a page that takes the server's minigame prizes says games:1; it is told which games' mode is on (server/minigames.mjs).
    const played=w.games?.guard(()=>w.games.hello(p,m.games===1))
    if(played)w.send(s,{games:played})
    bagsHello(m,{s,p,w}) // B1917: a page that knows the bags of dead players says bag:1
  },
  // B983: the phone's identity and stored conversations (server/messages.mjs). The hello's token
  // proves the identity; p.pid is its public id, which others use to message it. Text is never logged.
  phone(m,{s,p,now,c,w}){
    if(m.phone&&typeof m.phone==='object'){
      const o=m.phone,{texts}=w
      c.credits-=2
      if(o.hello&&!p.pid){
        // B2008: the player holds the phone number, whichever of its devices calls.
        const kind=phoneKind(o.hello.name),held=p.uid&&w.ids?.held(p.uid,kind)
        const me=held&&texts.known(held,o.hello.name,now)||texts.identify(o.hello.token,o.hello.name,now,c.made.may) // B1377: new IDs are capped
        if(me?.id&&p.uid&&held!==me.id)w.ids?.hold(p.uid,kind,me.id)
        if(me?.refused)w.send(s,{phone:{error:'Too many new phone numbers · try again later'}})
        else if(me){p.pid=me.id;w.send(s,{phone:{me,threads:texts.history(me.id,now)}});const waiting=w.gifts.pending(me.id,now);if(waiting.length)w.send(s,{gifts:waiting})}
      }else if(p.pid&&Number.isSafeInteger(o.del))texts.remove(p.pid,o.del)
      else if(p.pid&&typeof o.read==='string')texts.read(p.pid,o.read)
      return true
    }
  },
  // A phone message goes to one identity, online or a past contact. At most two a second.
  dm(m,{s,p,now,c,w}){
    if(m.dm&&typeof m.dm==='object'){
      const to=m.dm.to,text=messageText(m.dm.text)
      if(!text||!p.pid||typeof to!=='string'||to===p.pid||now<c.nextText)return true
      c.nextText=now+500;c.credits-=2
      const online=[...w.peers].filter(([,q])=>q.pid===to).map(([c])=>c)
      const sent=w.texts.send(p.pid,to,text,now,online.length>0)
      if(!sent){w.send(s,{dmFail:to});return true}
      for(const [c,q] of w.peers)if(q.pid===p.pid)w.send(c,{dm:sent.mine}) // every device of the sender
      for(const c of online)w.send(c,{dm:sent.theirs})
      return true
    }
  },
  // B1483: a Christmas gift to a phone identity (server/gifts.mjs). The sender pays on the server (B1496), or when giftSent comes back;
  // a receiver in the game gets it at once, others at their next phone hello. One a second at most.
  gift(m,{s,p,now,c,w}){
    if(m.gift&&typeof m.gift==='object'){
      if(!p.pid||now<c.nextGift)return true
      c.nextGift=now+1000;c.credits-=3
      const to=m.gift.to,name=typeof to==='string'&&w.texts.name(to),item=m.gift.item
      if(!name){w.send(s,{giftFail:'Saajat ei leitud'});return true}
      // B1496: a synced purse pays on the server before the gift is stored, and gets it back if storing fails.
      const price=s.money&&validGift(item)?gifts[item].price:0
      const paid=price?w.money.adjust(p.uid,-price,now,'cash','bourse',gifts[item].money?'envelope':'gift-send'):null
      if(price&&!paid){w.send(s,{giftFail:'Raha ei jätku'});return true}
      const r=w.gifts.send({id:p.pid,name:p.name},to,item,now)
      if(r.error){
        if(paid)tell(w,p.uid,w.money.adjust(p.uid,price,now,'cash','bourse',gifts[item].money?'envelope':'gift-send'))
        w.send(s,{giftFail:r.error});return true
      }
      if(paid)tell(w,p.uid,paid)
      w.send(s,{giftSent:{n:r.gift.n,to,name,item:r.gift.item,paid:!!paid||undefined}})
      for(const [c,q] of w.peers)if(q.pid===to)w.send(c,{gifts:[r.gift]})
      return true
    }
  },
  // The courier hands a parcel over: it opens once, on the device that asks first.
  giftOpen(m,{s,p,now,c,w}){
    if(m.giftOpen!==undefined){
      c.credits-=1
      const r=p.pid&&w.gifts.open(p.pid,m.giftOpen)
      // B1496: the envelope's euros go into a synced purse here, as the parcel opens only once.
      const euros=r&&s.money&&gifts[r.item]?.money
      if(euros){const st=w.money.adjust(p.uid,euros,now,'cash','bourse','envelope');if(st){tell(w,p.uid,st);r.paid=true}}
      w.send(s,r?{giftOpened:r}:{giftGone:m.giftOpen})
      return true
    }
  },
  // B1051: the chat box, to everyone in the same place (server/chat.mjs).
  chat(m,{s,p,now,c:conn,w}){
    if(m.chat!==undefined){
      const c=chatMessage(p,m.chat,now,conn.chatAllow),place=chatPlace(p)
      if(c?.error)w.send(s,{chat:c})
      else if(c)for(const [client,q] of w.peers)if(chatPlace(q)===place)w.send(client,{chat:c})
      return true
    }
  },
  // Own flats: open with the browser's secret key, then buy once and save layouts.
  apartment(m,{s,p,now,c,w}){
    if(m.apartment&&typeof m.apartment==='object'){
      const {open,buy,save}=m.apartment,{flats}=w
      c.credits-=3
      if(open!==undefined&&!validKey(open)){w.send(s,{apartment:{op:'error',error:'No key'}});return true}
      if(open){
        const held=p.uid&&w.ids?.held(p.uid,'flat') // B2008: the player's flat, on every device
        c.owner=held||hashKey(open);p.flat=flatId(c.owner)
        if(p.uid&&!held&&flats.get(c.owner))w.ids?.hold(p.uid,'flat',c.owner)
      }
      if(!c.owner){w.send(s,{apartment:{op:'error',error:'No key'}});return true}
      if(!buy&&!save){w.send(s,{apartment:{op:'open',flat:p.flat,layout:posted(flats.get(c.owner))}});return true}
      const op=buy?'buy':'save'
      if(p.room!=='home'){w.send(s,{apartment:{op,error:'Enter your flat first'}});return true}
      // B1624: a new flat costs flatPrice from a synced purse, paid before it is made and given back if making fails.
      const fee=buy&&s.money&&p.uid&&!flats.get(c.owner)?flatPrice:0
      const paid=fee?w.money.adjust(p.uid,-fee,now,'cash','bourse','flat'):null
      const done=fee&&!paid?{error:'Korteri jaoks on vaja €'+fee}:buy?flats.buy(c.owner,now,c.made.may):flats.save(c.owner,save,now,p.uid||''),{layout,error}=done
      if(paid)tell(w,p.uid,error?w.money.adjust(p.uid,fee,now,'cash','bourse','flat'):paid)
      if(buy&&p.uid&&!error&&!w.ids?.held(p.uid,'flat'))w.ids?.hold(p.uid,'flat',c.owner)
      w.send(s,{apartment:{op,flat:p.flat,error,layout:buy?posted(layout):undefined}})
      if(op==='save')savedPieces(w,{s,p,c,now},korter,done,()=>posted(flats.get(c.owner))) // B2075
      if(op==='save'&&!error)homeChanged(w,p,korter,posted(layout)) // B2068: those inside see it at once
      return true
    }
  },
}
