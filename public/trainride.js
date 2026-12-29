// B1438: riding a Vikerrong train the long way. Boarding, stops, T (choose a station) and K (fast-forward) are the
// bus ride (busride.js); standing and walking are buswalk.js. This adds the seat you sit in with its window view,
// C (or G) to stand up beside it and to sit down again at a free seat, the inside of the car you are in, doors that
// open on the platform side, the screens with the next stop and the arrival time, and stepping out through an
// open door. Rules in trainride-rules.js, the cars in trainride-art.js.
import {isTrain,trainSets,boardSeat,seatEye,carAt,atDoor,opens,openAt,floor as F,gap} from './trainride-rules.js'
import {cabin,toWorld,freeSeat} from './buswalk-rules.js'
import {seatIn,standing,up,sit} from './buswalk.js'
import {board,names} from './busride.js'
import {at,upcoming} from './busride-rules.js'
import {until} from './coach-rules.js'
import {inside,slide,screen,lights} from './trainride-art.js'
import {dispose} from './art.js'
import {running,trip,start,point} from './transit.js'
import {daylightAt,cityTime,citySpan as span} from './clock.js'
import {toast} from './hud.js'
import {G,onKey,onFrame,onPrompt,onUi,onSetup,ask,testApi,p,w,net,town,camera,ui,seldom,afar} from './game.js'
import {clear,cleared} from './train-fare-rules.js'
import {seatPeople,businessPeople,leave,nearest,bottle,speaker,party} from './train-crowd.js'
import {temperature,degrees,kmh,line,pause} from './train-inside-rules.js'
import {now as today} from './season.js'
import {crimes} from './chase.js'
import {offend} from './police-play.js'
import {releaseMouse} from './pointer.js'
import {firstCar,intruder,cheek,say} from './conductor-rules.js'
import {call} from './conductor.js'

let crowd=null,free2=false,clearing=0,told=0,seat=null,ridden=null,room=null,display=null,doors=0,was=null,extra=null,button=null
const riding=()=>{const v=G.passenger;return v&&!w.game&&isTrain(v.kind)?v:null}
// Others' spots in the same train, seated or standing, so their seat is not free.
const others=v=>net.players.filter(q=>q.id!==net.id&&q.bus===v.id&&q.stand).map(q=>q.stand)
const take=s=>{seat=s;seatIn(s)}
// The free seat nearest a cabin spot within reach, else null.
const near=(v,x,z,reach=1.3)=>freeSeat(cabin(v.kind),x,z,others(v),reach)
function stand(){
  const v=riding()
  if(!v||standing()||!seat)return
  // Facing the way the seat did, in the aisle beside it.
  G.vehicleLook=seat.face<0?0:Math.PI
  const from=seat;take(null);up({x:from.side*.2,z:from.z+from.face*.45})
  toast('Seisad · WASD kõnnib, C või E vabal istmel istub, avatud uksest saad välja')
}
// B1552: the party props and the loop, gone with the ride.
function startParty(s){
  stopParty()
  crowd={loop:party(),props:[]}
  const hand=G.actors.get('me')?.body?.userData.joints?.forearms?.[1]
  if(hand){const b=bottle();b.position.set(0,-.33,.06);hand.add(b);crowd.props.push(b)}
  if(room&&s){const q=carAt(trainSets[room.v.kind],s.z),sp=speaker();sp.position.set(s.x+.3,F,q.z+.3);room.g.add(sp);crowd.props.push(sp)}
}
function stopParty(){if(!crowd)return;crowd.loop.stop();for(const o of crowd.props){o.parent?.remove(o);dispose(o)}crowd=null}
// B1502: a 2nd class car is full. A seat is yours only once you clear one (train-fare-rules.js clear).
const full=()=>G.trainClass===2&&!free2
// B1560: on a 2nd class ticket, or none, in the 1st class car: every seat there is taken, and getting cheeky calls
// the ticket inspector (conductor.js).
const cheeky=()=>!!room?.first&&intruder(G.trainClass,room.i)
function offerCheek(){
  releaseMouse()
  ui.choose('1. klass · sinu pilet on 2. klassi','Siin istuvad ärimehed läpakatega ja kõik kohad on võetud. Piletitädi käib siin tihti.',cheek.map(([label,id])=>[label,()=>{
    const v=riding(),s=standing()
    if(!v||!s||!room?.first)return
    if(id==='back')return toast('Lähed tagasi 2. klassi poole')
    if(id==='punch'){
      offend(crimes.assault)
      const q=carAt(trainSets[v.kind],s.z),o=room.people&&nearest(room.people,s.x,q.z)
      if(o){room.people=room.people.filter(x=>x!==o);leave([o],900)}
      toast('Virutad ärimehele, ta komberdab koos läpakaga vestibüüli.')
    }else{startParty(s);toast('Avad õlle ja keerad muusika põhja. Ärimehed tõstavad pilgu läpakatelt.')}
    const g=room.g,i=room.i
    setTimeout(()=>{if(riding()===v&&room?.g===g)call(v,g,i)},1500)
  },id==='punch'&&!!p.chill]),{here:true})
}
function offerClear(){
  if(cheeky())return offerCheek()
  if(clearing>performance.now())return toast('Oota, reisijad alles korjavad oma asju')
  releaseMouse()
  ui.choose('2. klass · kõik kohad on täis','Vagun on rahvast täis ja kõik istuvad.',clear.map(([label,id])=>[label,()=>{
    const r=cleared(id,!!p.chill)
    toast(r.text)
    if(!r.ok)return
    if(r.crime)offend(crimes.assault)
    const v=riding(),s=standing()
    if(r.after){
      // B1552: the beer in hand, the speaker on the floor and its loop; the car empties when the time is up.
      clearing=performance.now()+r.after;startParty(s)
      setTimeout(()=>{if(!riding())return;if(room?.people){leave(room.people,2500);room.people=[]}free2=true;toast('Ümberringi on nüüd vabu kohti · C istub')},r.after)
    }else{
      // The punched passenger gets up and goes; you take that very seat.
      const q=room?.people&&s&&carAt(trainSets[v.kind],s.z),o=q&&nearest(room.people,s.x,q.z)
      free2=true
      if(o){room.people=room.people.filter(x=>x!==o);leave([o],900);const at=near(v,o.userData.seat.x,s.z-q.z+o.userData.seat.z,1);if(at&&standing()){sit();take(at);G.vehicleLook=0;return}}
      sitDown()
    }
  },id==='punch'&&!!p.chill]),{here:true})
}
function sitDown(){
  const v=riding(),s=standing()
  if(!v||!s)return
  if(full()||cheeky())return offerClear()
  const free=near(v,s.x,s.z)
  if(!free)return toast('Siin pole vaba istet')
  sit();take(free);G.vehicleLook=0
}
// Before buswalk.js (44), which would stand you up in the middle of the first car; before the wardrobe (20).
onKey(15.5,e=>{
  if((e.code!=='KeyC'&&e.code!=='KeyG')||e.repeat||!riding())return
  standing()?sitDown():stand()
  return true
})
// A train standing at its station: board by any of its cars. Before the bus prompt (60) and the station menu (130).
let ended=null
onPrompt(59,()=>{
  ended=null
  if(p.carry||G.passenger)return
  for(const v of town.transit.live){
    // B1558: a train at the end of its line stands there for its layover with the doors shut: say so.
    // B2160: nor does anybody get on at its last station.
    const end=v.state==='end'||v.next>=v.r.stops.length
    if(!isTrain(v.kind)||(!end&&v.wait<=1)||Math.abs(v.y+F-.5-p.y)>1.6)continue
    for(const b of v.boxes.slice(0,v.k.sections)){
      const dx=p.x-b.x,dz=p.z-b.z,s=Math.sin(b.a),c=Math.cos(b.a),along=-dx*s-dz*c,across=dx*c-dz*s
      // B2160: between two cars as well, which is where the middle of a train stops, by the station's own spot.
      if(Math.abs(along)<v.k.length/2+.6&&Math.abs(across)<4.2){
        if(!end)return ask('E','Rongile · '+v.r.ref+' → '+v.r.to,()=>board(v))
        ended??=v
      }
    }
  }
})
// B2160: after the station's menu, which such a train must not keep from whoever came with it.
onPrompt(130.3,()=>{
  if(ended&&!G.trainWait)return ask('E','Rong lõpetas sõidu · ei sõida edasi',()=>toast(ended.r.to+' on selle rongi lõpp-peatus, uksed jäävad kinni ja rong läheb depoosse. Järgmised rongid näitab jaama aken (E).'))
})
// Out through an open door: walking against it while the train stands at a station.
onPrompt(48,()=>{
  const v=riding(),s=standing()
  if(!v||!s||at(v)<0)return
  const side=v.r.sides?.[at(v)]??1
  if(atDoor(openAt(cabin(v.kind),v.r,at(v)),s,side))return ask('E','Välju · '+names(v)[at(v)],()=>{v.off=true})
})
function unfurnish(){
  if(!room)return
  stopParty()
  dispose(room.g)
  const t=room.v.parts[room.i]?.userData.train
  if(t)t.skin.visible=true
  room=null
}
// Whether a seat of car i (in the car's own frame) is where you or another player is: left empty for you. view:
// the seat across the table from yours stays empty too, so the window is yours to look out of.
const mine=(v,i,s,reach=.35,view=false)=>{
  const z=s.z+i*(trainSets[v.kind].L+gap)
  return [seat,...others(v)].some(q=>q&&(Math.hypot(q.x-s.x,q.z-z)<reach||view&&q===seat&&Math.abs(q.x-s.x)<.1&&Math.abs(q.z-z)<1.4))
}
// The inside of the car you are in, and that car's outside hidden around you. B1556: the 1st class car has its
// seats full of people at their laptops. B1560: that is the front car (conductor-rules.js).
let heard=0,talk=8
function furnish(v,i){
  const first=i===firstCar
  if(room?.v===v&&room.i===i&&room.first===first)return
  unfurnish()
  display??=screen()
  const g=inside(v.kind,i,display,first)
  v.parts[i].add(g)
  v.parts[i].userData.train.skin.visible=false
  room={v,i,g,first}
  if(first)room.people=businessPeople(g,v.kind,i,i*17,s=>mine(v,i,s,.35,true))
  if(first&&intruder(G.trainClass,i)&&G.trainClass)toast(say.enter)
  else if(!first&&full())room.people=seatPeople(g,v.kind,i,i*17)
}
// After movement (220) has carried you: a new ride seats you, the room follows the car you are in.
onFrame(230,dt=>{
  lights.on=daylightAt(G.minutes)<.6
  const v=riding()
  if(!v){if(seat||ridden)take(null);ridden=null;unfurnish();stopParty();return seldom} // boarding wakes it
  const c=cabin(v.kind),s=standing()
  if(ridden!==v){
    ridden=v;free2=false;clearing=0;told=0
    // B1502: 1st class sits at a table; 2nd class stands in the full car until a seat is cleared.
    if(!s){take(boardSeat(c,net.id,others(v)));toast('Istud aknakohal · C tõuseb püsti · T sihtjaam · K kiirkeri')}
  }
  // B1502: the class is picked at the door after the seat is given: 1st class sits at the table, and a full
  // 2nd class car puts you back on your feet in the aisle until a seat is cleared.
  // B1560: a 1st class ticket seats you in the 1st class car at the front.
  if(G.trainClass!==told){told=G.trainClass;if(told===1){if(seat&&!s)take(boardSeat({...c,n:1,seats:c.seats.filter(q=>carAt(trainSets[v.kind],q.z).i===firstCar)},net.id,others(v)));toast('1. klass · istud laua taga · kohvi tuuakse')}}
  if(seat&&!s&&full()){stand();toast('2. klass · rong on täis, seisad · C otsib istekohta')}
  // Sat down with G or E (buswalk.js): the seat you sat on, or back on your feet in a full 2nd class car.
  if(was&&!s&&!seat&&(full()||cheeky())){up(was);offerClear()}
  else if(was&&!s&&!seat)take(near(v,was.x,was.z,2)||boardSeat(c,net.id,others(v)))
  if(s&&seat)take(null)
  was=s&&{x:s.x,z:s.z}
  const here=s||seat
  if(here)furnish(v,carAt(trainSets[v.kind],here.z).i)
  // B1552: the class is picked after the car is built: a full 2nd class car fills its seats then.
  if(room&&!room.first&&full()&&!room.people&&!clearing)room.people=seatPeople(room.g,room.v.kind,room.i,room.i*17)
  // B1556: in 1st class nobody sits where you sit down, and now and then a line drifts over from the next table.
  if(room?.first){
    for(const o of room.people||[])o.visible=!mine(v,room.i,o.userData.seat,.3)
    talk-=dt
    if(talk<=0){toast('Kõrvallauas: „'+line(heard)+'“');talk=pause(heard++)}
  }
  // The doors slide open on the platform side while it stands at a station.
  const stop=at(v),side=stop>=0?v.r.sides?.[stop]??1:1
  doors=Math.max(0,Math.min(1,doors+(stop>=0&&v.wait>1.2?dt:-dt)*1.6))
  if(room)slide(room.g,doors,side,n=>stop<0||opens(v.r,stop,room.i*2+n))
  if(display){
    const all=names(v),i=upcoming(v),dest=v.dest??v.r.stops.length-1,now=town.transit.clock(true),on=town.transit.clock()
    display.draw('Vikerrong '+v.r.ref+' → '+v.r.to+' · '+all[dest]+' '+cityTime(on+until(v.r,v.dep,dest,now)),
      (stop>=0?'':'Järgmine: ')+(all[i]||v.r.to),cityTime(on+until(v.r,v.dep,i,now)),kmh(v.speed)+'  ·  '+degrees(temperature(today.season,G.minutes)))
  }
})
// After view.js (500): the camera in your seat, turned with the free look.
onFrame(505,()=>{
  const v=riding()
  if(!v)return seldom
  if(!seat||standing())return
  const c=cabin(v.kind),e=seatEye(seat,G.vehicleLook,G.pitch),q=toWorld(c,v.boxes,e.x,e.z)
  camera.position.set(q.x,q.y-F+e.y,q.z);camera.rotation.set(e.pitch,q.a+e.yaw,0,'YXZ')
  G.cabin=true
  const me=G.actors.get('me');if(me)me.visible=false
})
// Pedestrians bump into a train's cars instead of walking through them.
onFrame(203,()=>{
  if(w.game)return seldom
  let least=Infinity
  for(const v of town.transit.live)if(isTrain(v.kind)&&v!==G.passenger)for(const b of v.boxes.slice(0,v.k.sections)){
    const d=Math.hypot(b.x-p.x,b.z-p.z);if(d<least)least=d
    if(d>60)continue
    G.walls.push({x:b.x,z:b.z,w:2.86,d:v.k.length,h:b.y+4.1,a:b.a,c:Math.cos(b.a),s:Math.sin(b.a)})
  }
  return afar(least,60)
})
onSetup(()=>{
  const hud=document.getElementById('busride')
  extra=document.createElement('span');extra.className='coach'
  button=document.createElement('button');button.type='button';button.className='coach'
  button.onclick=()=>{button.blur();standing()?sitDown():stand()}
  hud.append(extra,button)
})
// The station you go to (else the end of the line) and its time, in place of the bus line's "Sihtpeatus …".
onUi(464,()=>{
  if(!extra)return
  const v=riding()
  extra.hidden=button.hidden=!v
  if(!v)return
  const dest=extra.parentNode.querySelectorAll('span')[1]
  if(dest&&!dest.hidden)dest.hidden=true
  const i=v.dest??v.r.stops.length-1,now=town.transit.clock(true),s=until(v.r,v.dep,i,now)
  const text=names(v)[i]+' '+span(s)+' · kell '+cityTime(town.transit.clock()+s)+(at(v)===v.dest?' · E väljub':'')
  if(extra.textContent!==text)extra.textContent=text
  const label='<kbd>C</kbd>'+(standing()?'Istu':'Tõuse')
  if(button.innerHTML!==label)button.innerHTML=label
})
testApi({trainride:{
  get seat(){return seat&&{...seat}},stand,sit:sitDown,get full(){return full()},get people(){return room?.people?.length??0},get party(){return !!crowd},
  get car(){return room?{id:room.v.id,i:room.i}:null},
  get doors(){return doors},
  // The nearest train standing at a station with at least min seconds left, for checks: id, where and how long.
  waiting(min=20){
    const now=town.transit.clock(true)
    for(const r of town.transit.network.routes)if(isTrain(r.mode))for(const k of running(r,now)){
      const s=trip(r,now-start(r,k))
      if(s?.wait>min&&s.next<r.stops.length){const q=point(r,s.d-trainSets[r.mode].length/2);return {id:r.index+':'+k,x:q.x,z:q.z,wait:s.wait,side:r.sides[s.next-1],ref:r.ref,to:r.to}}
    }
  },
  view:()=>({x:camera.position.x,y:camera.position.y,z:camera.position.z})
}})
