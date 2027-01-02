// B2079: life aboard the yacht (yacht.js, yacht-rules.js): who may come, climbing aboard out of the water or a boat, the wheel, places to
// sit (the hot tub, the sofas, the bar, the beds), the bar and the rubber boat at the side. Who may be aboard is the server's to say
// (server/msg/yacht.mjs): the owner, whom they asked, and everybody while they are aboard themselves.
import {toShip,toWorld,helm,gangway,tender,bar,seats,seatWords,besideHull,floorAt,level} from './yacht-rules.js'
import {ships,near,take,stand,letGo,sailing,put,moor} from './yacht.js'
import {waters} from './own-craft.js'
import {nearestOf,bearing,farText} from './own-place-rules.js'
import {craftKey} from './autod-rules.js'
import {garage as shared} from './garage-state.js'
import {boatModel,embarkTender,aboardFrom,water} from './boats.js'
import {boats,ride,surface} from './boat-rules.js'
import {heading} from './bench-rules.js'
import {ready} from './vessel-model.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,onUi,onKey,onPrompt,onSetup,ask,testApi,p,w,net,camera,down,phoneApp,seldom,doHint} from './game.js'

const mine=id=>!!shared.view()?.crafts?.some(c=>c.id===id)
const send=o=>net.online?net.send({yacht:o}):toast('Ühendus puudub')
const onDeck=()=>p.deck&&ships.get(p.deck.id)||null
const afoot=()=>!w.game&&p.room==='city'&&!p.ride&&!p.seat&&!p.carry&&!down()&&!G.heli&&!G.passenger&&!G.rescue

// ---- Invitations. asks: those to this player, shown in the phone's „Sõidukid“ (autod.js).
export const asks=[]
const sent=new Map()
export const invited=id=>sent.get(id)>Date.now()
export const invite=(id,to)=>send({invite:to,id})
export const shut=id=>{sent.clear();send({shut:id})}
export const goAboard=id=>send({go:id})
export function answer(a,yes){const i=asks.indexOf(a);if(i>=0)asks.splice(i,1);phoneApp?.mark?.('autod',asks.length);if(yes)goAboard(a.id)}
// Whom the server has let aboard this time, and what was asked of it: {id, t, then}.
let allowed='',asked=null,looked=0
// Where one comes aboard: not all on the same spot.
const step=()=>({...gangway,x:(net.id%5-2)*1.1})
// ---- B2187: those nobody asked aboard, once the owner has left. going: {id, at (when)}.
const grace=45,sudden=12
let going=null
function sendOff(){
  const s=ships.get(going.id);if(!s?.pose||!afoot()||G.boat)return
  if(sailing()?.id===going.id)moor()
  G.wheel=false;leave();allowed='';going=null
  // Beside the hull, each at a place of their own, on the side where there is water.
  const z=[14,6,-2,-10][net.id%4],at=[-8.2,8.2].map(x=>toWorld(s.pose,{x,y:0,z,a:0})).find(q=>water(q.x,q.z))||toWorld(s.pose,{x:0,y:0,z:31,a:Math.PI})
  const to=nearestOf(at,waters);p.deck=undefined;embarkTender(s.id,at,'Kummipaat on sinu · W/S gaas · A/D rool · lähim sadam: '+to.name+' · '+farText(to.d)+' '+bearing(at,to));G.vy=0
}
// ---- B2187: aboard again after a reload (resume.js): one stays at the place until the ship is in the city's state, which may take
// the owner's page some seconds after a restart of the server. If it does not come, a rubber boat waits there and not the open sea.
let back=null
export const onBoard=()=>p.deck&&!w.game?{...p.deck}:back?.deck||null
export function reboard(deck){back={deck,x:p.x,y:p.y,z:p.z,a:p.a,until:performance.now()+25000}}
onFrame(287,()=>{
  if(!back)return seldom
  const s=net.online&&net.uid&&ships.get(back.deck.id),late=performance.now()>back.until
  if(s?.pose&&afoot()){const {id,...q}=back.deck;back=null;put(s,q);return}
  if(!late){Object.assign(p,{x:back.x,y:back.y,z:back.z,moving:false,swimming:false});G.vy=0;G.grounded=true;return}
  const {deck,...at}=back;back=null
  if(water(at.x,at.z)&&afoot()&&!G.boat)embarkTender(deck.id,{x:at.x,y:0,z:at.z,a:at.a},'Jahti pole enam siin · kummipaat viib su kaldale · W/S gaas · A/D rool')
})
function got(m){
  if(m.error)toast(m.error)
  if(m.invited!=null){sent.set(m.invited,Date.now()+60000);toast((m.name||'Mängija')+' on kutsutud')}
  if(m.asked){if(!asks.some(a=>a.id===m.asked))asks.push({id:m.asked,by:m.by});phoneApp?.mark?.('autod',asks.length);sound.ping?.();toast(m.by+' kutsub sind jahile · vasta telefonis, äpp Sõidukid')}
  if(m.shut)toast('Kutsed on tagasi võetud')
  if(m.board){
    const s=ships.get(m.board),q=asked?.id===m.board?asked:null;asked=null
    if(m.ok){if(going){going=null;toast('Võid pardale jääda')}allowed=m.board;q?.then?.()}
    else{
      if(p.deck?.id!==m.board||!s?.pose){allowed='';toast('Sind pole siia jahile kutsutud')}
      else if(going?.id!==m.board){
        // B2187: aboard already, and the owner has gone, or took the invitation back: a word first, then the rubber boat.
        const wait=allowed===m.board?grace:sudden;going={id:m.board,at:G.elapsed+wait};sound.ping?.()
        toast((allowed===m.board?'Omanik lahkus jahilt':'Sind pole siia jahile kutsutud')+' · '+wait+' s pärast viib kummipaat su siit ära')
      }
    }
  }
  if(m.go&&!m.error&&ships.get(m.go)?.pose){leave();allowed=m.go;put(ships.get(m.go),step());toast('Pardal · trepist üles, rool on ülemisel tekil')}
  asks.changed?.()
}
onSetup(()=>{net.onYacht=got})
// Aboard only when allowed: asked before climbing, and of whoever comes some other way.
const come=(id,then)=>{if(mine(id)||allowed===id)return then();asked={id,t:G.elapsed,then};send({board:id})}
onFrame(289.5,()=>{
  if(!ships.size)return seldom
  const id=p.deck?.id
  if(!id){
    going=null;if(!asked)allowed=''
    // In the water where the hull is (back after a reload, a ship that came over a swimmer): its owner aboard, others to its side.
    const s=p.swimming&&afoot()&&!G.boat&&near(2);if(!s?.pose)return
    const l=toShip(s.pose,p.x,p.y,p.z);if(l.y>.6||besideHull(l.x,l.z)>-.4)return
    if(mine(s.id))put(s,step())
    else{Object.assign(p,toWorld(s.pose,{x:(l.x<0?-1:1)*7,y:l.y,z:l.z,a:0}),{a:p.a});G.vy=0;net.update()}
    return
  }
  if(mine(id)){going=null;return}
  // Asked when one comes aboard, and every few seconds after it: the owner may have left.
  if(net.online&&(!asked||G.elapsed-asked.t>3)&&(allowed!==id||G.elapsed-looked>6)){looked=G.elapsed;asked={id,t:G.elapsed};net.send({yacht:{board:id}})}
  if(going&&G.elapsed>going.at)sendOff()
})

// ---- Sitting. The seat is a place on the ship; the others are told by p.bench as on a street bench, here turned with the ship.
let seat=null
function leave(out){
  if(!seat)return
  const s=seat,ship=ships.get(s.ship);seat=null;delete p.bench
  if(out&&ship?.pose){
    const q=s.out||{x:s.x-Math.sin(s.a)*.7,z:s.z-Math.cos(s.a)*.7}
    Object.assign(p,toWorld(ship.pose,{...q,y:(floorAt(q.x,q.z,s.y+.2)??s.y)+.03,a:s.a}));G.vy=0
  }
  net.update()
}
onFrame(288,()=>{
  if(!seat)return seldom
  const ship=ships.get(seat.ship)
  if(!ship?.pose||!afoot()||p.moving||p.jump||p.deck?.id!==seat.ship)return leave()
  const {x,y,z}=toWorld(ship.pose,seat);Object.assign(p,{x,y,z,moving:false,bench:heading(seat.a)});G.vy=0;G.grounded=true
})
function freeSeat(l,id){
  let best=null,d=1.25
  for(const s of seats){
    const e=Math.hypot(s.x-l.x,s.z-l.z)
    if(e>=d||Math.abs(s.y-l.y)>.9||w.others.some(q=>q.deck?.id===id&&q.bench&&Math.hypot(q.deck.x-s.x,q.deck.z-s.z)<.5))continue
    best=s;d=e
  }
  return best
}

// ---- What E does aboard and beside it.
const drinks=['Rabarberilimonaad jääga','Kasemahl sidruniga','Külm kohv kookosega','Astelpajumahl','Mustikasmuuti','Mullivesi kurgiga']
const underway=()=>G.wheel?ask('E','Lahku roolist',()=>{letGo();net.update()},true):false
onPrompt(5.4,()=>!!G.wheel&&underway())
onPrompt(130.6,()=>!!seat&&ask('E','Tõuse püsti',()=>leave(true)))
onPrompt(5.6,()=>{ // from a boat that lies at its side
  if(!G.boat||w.game||Math.abs(G.boat.speed)>4||G.boat.dive?.depth>.35)return false
  const s=near(14);if(!s?.pose)return false
  const l=toShip(s.pose,G.boat.x,0,G.boat.z);if(besideHull(l.x,l.z)>boats[G.boat.type].beam/2+3||Math.abs(s.v)>3)return false
  return ask('E','Astu jahile',()=>come(s.id,()=>{if(!G.boat)return;aboardFrom({...toWorld(s.pose,gangway),ship:true});put(s,step())}),true)
})
onPrompt(169.4,()=>{
  if(!ships.size||!afoot()||G.boat||seat)return false
  const s=onDeck()
  if(!s){
    if(!p.swimming)return false
    const q=near(8);if(!q?.pose)return false
    const l=toShip(q.pose,p.x,0,p.z)
    return besideHull(l.x,l.z)<3.5&&ask('E','Roni jahile',()=>come(q.id,()=>put(q,step())))
  }
  const l=toShip(s.pose,p.x,p.y,p.z),by=(x,z,r,y)=>Math.hypot(l.x-x,l.z-z)<r&&Math.abs(l.y-y)<.7
  if(by(helm.x,helm.z,1.2,helm.y)){
    const own=sailing()?.id===s.id,held=net.state[craftKey(s.id)]?.owner,busy=!own&&held!=null&&held!==net.id&&net.players.some(q=>q.id===held&&q.yacht)
    return busy?ask('E','Keegi teine tüürib',()=>{}):ask('E','Võta rool',()=>come(s.id,()=>own?stand(s):take(s)))
  }
  if(by(tender.x+1.6,tender.z,2.6,level.platform)&&!away(s.id))return ask('E','Võta kummipaat',()=>{
    if(Math.abs(s.v)>3)return toast('Peata enne jaht')
    embarkTender(s.id,toWorld(s.pose,{x:tender.x-.7,y:0,z:tender.z,a:tender.a}))})
  if(by(bar.x+.65,bar.z,1.1,level.main)&&l.x>bar.x)return ask('E','Sega jook',()=>{sound.tick?.();toast(drinks[Math.floor(Math.random()*drinks.length)]+' · terviseks!')})
  const free=freeSeat(l,s.id)
  return free&&ask('E',seatWords[free.kind],()=>{
    seat={...free,ship:s.id};Object.assign(p,toWorld(s.pose,seat),{moving:false,bench:heading(seat.a)});G.vy=0;net.update()
    if(free.kind==='tub')toast('Vesi on 38 kraadi. Mullid töötavad.')
  })
})
// At the wheel the keys are the ship's.
onKey(26.4,e=>{
  if(!G.wheel||e.code==='Digit8'||e.code==='KeyB')return
  G.keys.add(e.code)
  if(e.code==='KeyE'&&G.action){e.preventDefault();doHint()}
  return true
})
onFrame(306.5,()=>{
  const b=sailing();if(!b)return seldom
  if(w.game)return
  const lever=Math.round(b.lever*100)
  G.goal('yacht','Jaht Merineitsi · '+Math.round(Math.abs(b.speed)*1.944)+' sõlme · käsi '+(lever>0?lever+'% edasi':lever<0?-lever+'% tagasi':'seis')+(G.wheel?' · W/S käsi · A/D rool · E lahku roolist':' · laev hoiab kurssi'))
})
// From behind and above, the whole ship in the picture; the mouse looks round it.
onFrame(505.7,()=>{
  if(!G.wheel||G.bino||w.game)return seldom
  const s=ships.get(p.deck?.id);if(!s?.pose)return
  const yaw=s.pose.a+G.vehicleLook,d=46,dx=Math.sin(yaw),dz=Math.cos(yaw)
  camera.position.set(s.pose.x+dx*d,Math.max(s.pose.y+2,s.pose.y+9+d*Math.tan(G.pitch)),s.pose.z+dz*d);camera.rotation.set(-G.pitch,yaw,0,'YXZ')
})

// ---- The rubber boat at the side; while somebody is out with it, it is not there.
const away=id=>G.boat?.tender===id||net.players.some(q=>q.tender===id&&q.boat==='rib')
onFrame(483.6,()=>{
  if(!ships.size)return seldom
  for(const s of ships.values()){
    if(!s.g||!s.close){if(s.rib)s.rib.visible=false;continue}
    if(!s.rib){if(!ready('ships'))continue;s.rib=boatModel(s.g,'rib',0x2b3038)}
    s.rib.visible=!away(s.id)
    s.rib.position.set(tender.x,ride-surface+Math.sin(G.elapsed*1.4)*.04,tender.z);s.rib.rotation.set(0,tender.a,0)
  }
})
testApi({yachtPlay:{asks,goAboard,invite,shut,answer,seats,get seat(){return seat},get allowed(){return allowed}}})
