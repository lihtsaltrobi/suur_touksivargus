// B2066: cars of one's own (server/autod.mjs). {autod:{view:true}} answers the sender with their cars; {autod:{buy:{type,
// color,card?}}} buys one; {autod:{call:{id,x,z,a}}} brings one of theirs to the spot (within reach of the player, in the
// city), for a fee: the one standing in the city before is taken away for everybody, as a server flow's delete
// (server/msg/jasper.mjs), and the new one is made there whole, nobody driving it. A car someone drives is not taken.
import {tell} from './money.mjs'
import {spotOk,isOwn,atGate,exitAt,square,homeBays,homeGateAt,homeGate,kindOf,craftKey,craftSpot,apartOf,mostOut} from '../../public/autod-rules.js'
import {mayBoard,shipAt,whereIs,forget} from './yacht.mjs' // B2079
import {validDeck} from '../../public/yacht-rules.js'
import {validState} from '../state.mjs'
import {worn} from './tyres.mjs' // B2291
import {here,homeCars,garaged} from './homelock.mjs' // B2074
import {sold,placeOf,total} from '../../public/salon-rules.js' // B2343
import {known} from '../../public/tyre-rules.js'
import {standAt,padAt} from './salon.mjs'
import {wearOf,feeOf,brought,waits,wrecked,clear,costsDrove} from './costs.mjs' // B2254

const owned=(w,uid)=>w.homes?.owned(uid)||[] // B2074
const driving=(w,v)=>!!v?.owner&&[...w.peers.values()].some(x=>x.id===v.owner)
// A ride gone from the city, for everybody (as a server flow's delete, server/msg/jasper.mjs), or made there anew.
export function put(w,id,v,key='ride:'+id){
  const state=w.room('city'),values={...state.values}
  if(values[key]&&key.startsWith('ride:'))w.rides?.gone(id)
  if(v)values[key]=v;else delete values[key]
  state.values=values;state.rev++
  w.inRoom('city',{key:'city',state})
}
const fresh=(w,car,s)=>({type:car.type,id:car.id,x:s.x,z:s.z,a:s.a,wear:wearOf(w,car.id),tyres:0,color:car.color,turbo:false,...worn(car,Date.now())}) // car: a row of autod.get()
// B2069: helicopters and boats, 'craft:<id>' in the city's state. At most mostOut stand there: for one more, one whose owner is not
// playing goes home (it is brought again to where it was). False when there is no room.
const live=(w,uid)=>[...w.peers.values()].some(q=>q.uid===uid)
export function stand(w,craft,at){
  const key=craftKey(craft.id),values=w.room('city').values,round=n=>Math.round(n*100)/100
  const v={id:craft.id,type:craft.type,color:craft.color,x:round(at.x),y:round(at.y),z:round(at.z),a:round(at.a),...at.on&&{on:at.on}}
  const out=Object.keys(values).filter(k=>k.startsWith('craft:')&&k!==key)
  if(out.length>=mostOut){
    const idle=out.find(k=>!driving(w,values[k])&&!live(w,w.autod.craft(values[k].id)?.who))
    if(!idle)return false
    put(w,values[idle].id,null,idle)
  }
  if(!validState('city',{...w.room('city').values,[key]:v}))return false
  put(w,craft.id,v,key)
  return true
}
const taken=(w,id,s,type)=>Object.entries(w.room('city').values).some(([k,v])=>{
  if(!k.startsWith('craft:')||v.id===id||s.on?.id===v.id)return false
  const q=whereIs(w,v);return Math.hypot(q.x-s.x,q.z-s.z)<Math.max(apartOf(type),apartOf(v.type))
})
const shipOf=c=>{try{return c.ship?validDeck(JSON.parse(c.ship)):undefined}catch{return undefined}}
// One's own stand where they were left once their owner is back: after a restart, or when the city had emptied.
function back(w,uid){
  // The yachts first: a helicopter that stood on one comes back onto it, if it is in the water.
  const list=w.autod.crafts(uid);list.sort((a,b)=>(kindOf(b.type)==='yacht')-(kindOf(a.type)==='yacht'))
  for(const c of list){
    if(c.x==null||w.room('city').values[craftKey(c.id)])continue
    const on=shipOf(c);if(c.ship&&!(on&&shipAt(w,on.id)))continue
    const at={...c,on};if(!taken(w,c.id,at,c.type))stand(w,c,at)
  }
}
// Who may write 'craft:' keys of the city: nobody makes, mends, repaints or removes one from a page. One that nobody flies or sails
// may be taken by whoever stands by it (as a car: that is the theft), and only its pilot says where it is left and how worn.
// Returns why not, or ''.
export function craftChange(w,p,values,change){
  for(const [key,v] of Object.entries(change)){
    if(!key.startsWith('craft:'))continue
    const was=values[key],ship=was&&kindOf(was.type)==='yacht',near=(q,r)=>{const at=whereIs(w,q);return Math.hypot(at.x-p.x,at.z-p.z)<=(ship?130:r)}
    if(!was||!v||typeof v!=='object'||['id','type','color'].some(k=>v[k]!==was[k]))return 'shape'
    const by=driving(w,was)?was.owner:null
    if(by!=null&&by!==p.id)return 'driven'
    if(v.owner!=null){
      if(v.owner!==p.id||(was.wear||0)>=3||(v.wear||0)!==(was.wear||0)||['x','y','z','a'].some(k=>v[k]!==was[k])||by==null&&!near(was,20)||p.ride||JSON.stringify(v.on)!==JSON.stringify(was.on)||ship&&!mayBoard(w,p,was.id))return 'takeover'
    }else if(ship&&p.yacht&&Math.hypot(v.x-p.yacht.x,v.z-p.yacht.z)>40)return 'stranger'
    else if(v.on&&!shipAt(w,v.on.id))return 'ship'
    else if(by==null||!ship&&!near(v,30)||(v.wear||0)<(was.wear||0))return 'stranger'
  }
  return ''
}
// The change went in: a thing left somewhere is kept there (server/autod.mjs), a wreck nowhere.
export function craftLeft(w,change){
  for(const [key,v] of Object.entries(change))if(key.startsWith('craft:')&&v&&v.owner==null)w.autod.place(v.id,v.wear>=3?null:v)
}
// B2343: into one of the owner's garages: 'garaaz' or a home of theirs.
const theirs=(w,uid,to)=>to===square||typeof to==='string'&&!!homeBays(to)&&owned(w,uid).includes(to)
function house(w,uid,id,to){
  const r=to===square?w.autod.store(uid,id):w.autod.park(uid,id,to,homeBays(to))
  if(!r.error&&to!==square)homeCars(w,uid,to)
  return r
}
// Why a new car does not go there, or ''.
function noRoom(w,uid,to){
  if(!theirs(w,uid,to))return 'See garaaž pole sinu'
  const n=w.autod.list(uid).filter(c=>to===square?c.bay!=null:c.bay==null&&c.place===to).length
  return n<(to===square?w.autod.bays(uid):homeBays(to))?'':'Garaaž on täis · vali teine või jäta auto ukse ette'
}
const view=(w,uid)=>{
  const state=w.room('city')
  return {bays:w.autod.bays(uid),crafts:w.autod.crafts(uid).map(({y,a,ship,...c})=>{
    const e=state.values[craftKey(c.id)],v=e&&whereIs(w,e)
    return {...c,kind:kindOf(c.type),out:!!v,wreck:v?.wear>=3,used:driving(w,v),x:v?.x??c.x,z:v?.z??c.z,fee:feeOf(w,c,v)}
  }),cars:w.autod.list(uid).map(({place,slot,...c})=>{const v=c.bay==null?state.values['ride:'+c.id]:null,at=garaged(w,uid,{...c,place});return {...c,...at&&{place,slot},out:!!v,wreck:!!v&&(v.wear>=3||!!v.sank),x:v?.x,z:v?.z,fee:c.bay!=null?0:feeOf(w,c,v)}})}
}
// B2144: friends in the garage house. An owner invites a player who is on (by connection id); the invite holds for invited ms,
// in this server's memory only (a restart forgets it: invite again). Each garage has a public tag (never the owner's identity):
// p.garage, which the garage room (plugins/garaaz hidden) shows people by, so a host and the guests see each other there and
// nobody else. An invited player sees the host's bays and cars as they stand; driving one out stays the owner's (o.drive).
export const invited=30*60000
const invites=new Map(),tagOf=new Map(),hostOf=new Map() // host uid -> Map(guest uid -> until); host uid <-> tag
const garageTag=host=>{let t=tagOf.get(host);if(!t){do t='g'+Math.random().toString(36).slice(2,10);while(hostOf.has(t));tagOf.set(host,t);hostOf.set(t,host)}return t}
export const mayVisit=(host,guest,now)=>host===guest||(invites.get(host)?.get(guest)||0)>now
const peersOf=(w,uid)=>[...w.peers].filter(([,q])=>q.uid===uid)
function visitView(w,host,name){
  return {tag:garageTag(host),name,bays:w.autod.bays(host),cars:w.autod.list(host).filter(c=>c.bay!=null).map(({id,type,color,bay})=>({id,type,color,bay}))}
}
// B2069: a helicopter or a boat to the place the page found for it (public/own-place-rules.js). Returns the answer.
function bring(w,p,own,q,now){
  const no=error=>({...view(w,p.uid),error}),kind=kindOf(own.type),v=w.room('city').values[craftKey(own.id)]
  if(own.who!==p.uid)return no('See pole sinu oma')
  if(p.room!=='city'||p.ride||p.heli||p.boat)return no('Tule enne sõidukist välja ja mine õue')
  if(kind!=='heli')q={...q,on:undefined}
  else if(q.on){q={...q,on:validDeck(q.on)};const s=q.on&&shipAt(w,q.on.id);if(!s||!mayBoard(w,p,q.on.id))return no('Jahti pole siin');q={...q,...whereIs(w,q)}}
  if(!craftSpot(p,q,kind))return no('Liiga kaugel · see tuuakse sinu lähedale')
  if(driving(w,v))return no('Keegi on praegu sinu '+(kind==='heli'?'kopteriga õhus':kind==='yacht'?'jahi roolis':'paadiga vees'))
  if(taken(w,own.id,q,own.type))return no('Koht sai just täis · proovi uuesti')
  const rest=!(v?.wear>=3)&&waits(w,own);if(rest)return no(rest)
  const fee=feeOf(w,own,v),st=w.money.adjust(p.uid,-fee,now,'cash','bourse','car-fee')
  if(!st)return no('Remont ja toomine maksab €'+fee)
  if(!stand(w,own,q)){tell(w,p.uid,w.money.adjust(p.uid,fee,now,'cash','bourse','car-fee'));return no('Linnas on praegu liiga palju koptereid ja paate · proovi hiljem')}
  brought(w,own,fee);w.autod.place(own.id,q);tell(w,p.uid,st)
  return {...view(w,p.uid),called:own.id,fee}
}
// B2074: the door of a home's garage opens: everybody near its gate, in the street or in the house, is told.
const NEAR=160
function opened(w,home,but){
  const g=homeGate(home);if(!g)return
  for(const [t,q] of w.peers)if(t!==but&&(q.room==='city'||q.room==='maakler')&&Math.hypot(q.x-g.x,q.z-g.z)<NEAR)w.send(t,{luxury:{open:home}})
}
export const autod={
  autod(m,{s,p,now,c,w}){
    const o=m.autod
    if(!o||typeof o!=='object'||!w.autod||!p.uid)return
    // The owner drives near; at most every two seconds, and only from a car at one's own gate.
    if(typeof o.gate==='string'){
      if(now<(c.nextGate||0)||!p.ride||p.room!=='city'||homeGateAt(p,owned(w,p.uid),20)!==o.gate)return
      c.nextGate=now+2000;return opened(w,o.gate,s)
    }
    // B2144: from the garage room, into a garage: true is one's own, a tag a host's that invited p. Answers {visiting} or
    // {visiting:null} with the reason; p.garage is the tag of the garage p is in now.
    if(o.visit===true||typeof o.visit==='string'&&o.visit.length<=20){
      if(now<(c.nextVisit||0))return
      c.nextVisit=now+300
      if(p.room!=='garaaz')return w.send(s,{autod:{visiting:null,error:'Mine garaaži'}})
      const host=o.visit===true?p.uid:hostOf.get(o.visit)
      if(!host||!mayVisit(host,p.uid,now)){p.garage=garageTag(p.uid);return w.send(s,{autod:{visiting:null,tag:p.garage,error:'Sind ei ole sinna garaaži kutsutud'}})}
      p.garage=garageTag(host)
      if(host===p.uid)return w.send(s,{autod:{visiting:null,tag:p.garage}})
      const name=[...w.peers.values()].find(q=>q.uid===host)?.name||''
      return w.send(s,{autod:{visiting:visitView(w,host,String(name).slice(0,40))}})
    }
    if(now<(c.nextAutod||0))return
    c.nextAutod=now+300
    if(o.view===true){back(w,p.uid);return w.send(s,{autod:view(w,p.uid)})}
    // B2144: invite a player who is on into one's garage; they hear it at once.
    if(Number.isSafeInteger(o.invite)){
      const q=[...w.peers.values()].find(x=>x.id===o.invite)
      if(!q?.uid||q.uid===p.uid)return w.send(s,{autod:{...view(w,p.uid),error:'Seda mängijat praegu mängus pole'}})
      if(!w.autod.bays(p.uid))return w.send(s,{autod:{...view(w,p.uid),error:'Sul pole garaaži · osta see enne'}})
      if(!invites.has(p.uid))invites.set(p.uid,new Map())
      const list=invites.get(p.uid);for(const [g,t] of list)if(t<=now)list.delete(g)
      if(list.size>=10&&!list.has(q.uid))return w.send(s,{autod:{...view(w,p.uid),error:'Korraga saab kutsuda kuni 10 sõpra'}})
      list.set(q.uid,now+invited)
      for(const [t] of peersOf(w,q.uid))w.send(t,{autod:{invitedBy:{tag:garageTag(p.uid),name:String(p.name||'Sõber').slice(0,40),until:invited}}})
      return w.send(s,{autod:{...view(w,p.uid),inviteSent:String(q.name||'sõber').slice(0,40)}})
    }
    if(o.buy&&typeof o.buy==='object'){
      // B2343: what has a place of its own (public/salon-rules.js sales) is bought there and nowhere else, whatever a page says.
      const type=String(o.buy.type||''),no=error=>w.send(s,{autod:{...view(w,p.uid),error}}),sale=sold(type),site=sale&&placeOf(kindOf(type),p)
      if(sale&&!site)return no(sale.say)
      const tyre=site&&known(o.buy.tyre)?o.buy.tyre:'',to=site&&kindOf(type)==='car'&&o.buy.to||'',full=to&&noRoom(w,p.uid,to)
      if(full)return no(full)
      const r=w.autod.buy(p.uid,type,Number(o.buy.color),now,o.buy.card===true,{seen:o.buy.price,key:o.buy.key,tyre,cost:site?total(type,tyre):undefined})
      if(r.error)return no(r.error)
      tell(w,p.uid,r.money)
      if(!site)return w.send(s,{autod:{...view(w,p.uid),bought:r.car.id}})
      // B2344: a helicopter waits on a pad of the yard, B2345: a boat or a yacht at a berth of the quay; when all are taken it is owned all the same, and brought by the phone.
      if(kindOf(type)!=='car'){
        const on=padAt(w,site,kindOf(type),p.y),own=w.autod.craft(r.car.id);if(on&&own&&stand(w,own,on))w.autod.place(own.id,on)
        return w.send(s,{autod:{...view(w,p.uid),bought:r.car.id,site:site.id,...w.room('city').values[craftKey(r.car.id)]?{}:{to:'phone'}}})
      }
      // Into the garage that was chosen, else before the hall.
      if(!to||house(w,p.uid,r.car.id,to).error)put(w,r.car.id,fresh(w,w.autod.get(r.car.id),standAt(w,site)))
      return w.send(s,{autod:{...view(w,p.uid),bought:r.car.id,site:site.id,...w.room('city').values['ride:'+r.car.id]?{}:{to}}})
    }
    // B2069: sold back: whatever it is, it leaves the city (or its bay). Not while somebody drives it.
    if(typeof o.sell==='string'&&isOwn(o.sell)){
      const own=w.autod.get(o.sell)||w.autod.craft(o.sell),key=own&&(kindOf(own.type)==='car'?'ride:':'craft:')+own.id
      if(!own||own.who!==p.uid)return w.send(s,{autod:{...view(w,p.uid),error:'See pole sinu oma'}})
      const v=w.room('city').values[key]
      if(driving(w,v))return w.send(s,{autod:{...view(w,p.uid),error:'Seda ei saa müüa, kuni keegi sellega sõidab'}})
      const r=w.autod.sell(p.uid,own.id,now,!!v&&(v.wear>=3||!!v.sank)||wrecked(w,own.id))
      if(r.error)return w.send(s,{autod:{...view(w,p.uid),error:r.error}})
      clear(w,own.id)
      if(v)put(w,own.id,null,key)
      // B2079: what stood on a ship that is sold waits to be brought somewhere else.
      if(kindOf(own.type)==='yacht'){forget(own.id);for(const [k,q] of Object.entries(w.room('city').values))if(k.startsWith('craft:')&&q.on?.id===own.id&&!driving(w,q)){w.autod.place(q.id,null);put(w,q.id,null,k)}}
      tell(w,p.uid,r.money)
      return w.send(s,{autod:{...view(w,p.uid),sold:own.id,got:r.got}})
    }
    // B2073: a garage, or a bigger one.
    if(Number.isSafeInteger(o.garage)){
      const r=w.autod.buyGarage(p.uid,o.garage,now,o.card===true)
      if(r.error)return w.send(s,{autod:{...view(w,p.uid),error:r.error}})
      tell(w,p.uid,r.money)
      return w.send(s,{autod:{...view(w,p.uid),garage:r.bays}})
    }
    // Into the garage: the owner drives the car to the gate; it leaves the city and stands in a bay. (A driven ride's entry
    // keeps where it was got into until its driver gets out: where the driver is counts, as the server has it.)
    if(typeof o.store==='string'&&isOwn(o.store)){
      const car=w.autod.get(o.store),v=w.room('city').values['ride:'+o.store]
      if(!car||car.who!==p.uid)return w.send(s,{autod:{...view(w,p.uid),error:'See pole sinu auto'}})
      const home=v&&!atGate(p)?homeGateAt(p,owned(w,p.uid)):''
      if(!v||v.owner!==p.id||!home&&!atGate(p))return w.send(s,{autod:{...view(w,p.uid),error:'Sõida oma autoga garaaži väravasse'}})
      const r=home?w.autod.park(p.uid,car.id,home,homeBays(home)):w.autod.store(p.uid,car.id)
      if(r.error)return w.send(s,{autod:{...view(w,p.uid),error:r.error}})
      costsDrove(w,p,now);put(w,car.id,null)
      if(home){homeCars(w,p.uid,home);opened(w,home)}
      return w.send(s,{autod:{...view(w,p.uid),stored:car.id,...home?{home}:{bay:r.bay}}})
    }
    // B2074: which garage a car stands in, chosen in the phone: {move:{id, to: 'garaaz' or the id of a home of one's own}}. Free, as
    // bringing a car is; not while somebody drives it, and a wreck is repaired first.
    if(o.move&&typeof o.move==='object'&&typeof o.move.id==='string'&&isOwn(o.move.id)){
      const car=w.autod.get(o.move.id),to=o.move.to,no=error=>w.send(s,{autod:{...view(w,p.uid),error}})
      if(!car||car.who!==p.uid)return no('See pole sinu auto')
      if(!theirs(w,p.uid,to))return no('See garaaž pole sinu')
      const v=car.bay==null?w.room('city').values['ride:'+car.id]:null,was=v?'':garaged(w,p.uid,car)
      if(driving(w,v))return no('Keegi sõidab praegu selle autoga')
      if(v&&(v.wear>=3||v.sank)||wrecked(w,car.id))return no('Romu ei mahu garaaži · lase see enne ära parandada')
      const r=house(w,p.uid,car.id,to)
      if(r.error)return no(r.error)
      if(v)put(w,car.id,null)
      if(was&&was!==to&&was!==square)homeCars(w,p.uid,was)
      return w.send(s,{autod:{...view(w,p.uid),moved:car.id,to}})
    }
    // Out of the garage: from the garage room, the car stands at the gate, nobody driving it yet (the page then gets in).
    if(typeof o.drive==='string'&&isOwn(o.drive)){
      const car=w.autod.get(o.drive)
      // B2074: out of a home's garage from inside that home, to its own gate.
      const home=car?.who===p.uid&&car.bay==null&&!w.room('city').values['ride:'+car.id]?garaged(w,p.uid,car):'',at=here(p)
      if(!car||car.who!==p.uid||car.bay==null&&!home)return w.send(s,{autod:{...view(w,p.uid),error:'Seda autot pole garaažis'}})
      if(home?p.room!=='maakler'||at?.id!==home||at.guestOf||at.show:p.room!=='garaaz')return w.send(s,{autod:{...view(w,p.uid),error:'Mine garaaži'}})
      w.autod.unstore(p.uid,car.id)
      put(w,car.id,fresh(w,car,exitAt(home)))
      if(home){homeCars(w,p.uid,home);opened(w,home)}
      return w.send(s,{autod:{...view(w,p.uid),driven:car.id,...home&&{home}}})
    }
    const q=o.call
    if(q&&typeof q==='object'&&typeof q.id==='string'&&isOwn(q.id)){
      const own=w.autod.craft(q.id)
      if(own)return w.send(s,{autod:bring(w,p,own,q,now)})
      const car=w.autod.get(q.id)
      if(!car||car.who!==p.uid)return w.send(s,{autod:{...view(w,p.uid),error:'See pole sinu auto'}})
      if(p.room!=='city'||p.ride)return w.send(s,{autod:{...view(w,p.uid),error:'Välju enne autost ja mine tänavale'}})
      if(!spotOk(p,q))return w.send(s,{autod:{...view(w,p.uid),error:'Liiga kaugel · auto tuuakse sinu juurde'}})
      const state=w.room('city'),left=car.bay==null?state.values['ride:'+car.id]:null
      if(driving(w,left))return w.send(s,{autod:{...view(w,p.uid),error:'Keegi sõidab praegu sinu autoga'}})
      const fee=car.bay!=null?0:feeOf(w,car,left)
      const st=w.money.adjust(p.uid,-fee,now,'cash','bourse','car-fee')
      if(!st)return w.send(s,{autod:{...view(w,p.uid),error:'Toomine maksab €'+fee}})
      const was=left?'':garaged(w,p.uid,car)
      w.autod.unstore(p.uid,car.id);brought(w,car,fee)
      put(w,car.id,fresh(w,car,q))
      if(was)homeCars(w,p.uid,was)
      tell(w,p.uid,st)
      return w.send(s,{autod:{...view(w,p.uid),called:car.id,fee}})
    }
  }
}
