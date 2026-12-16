// The E/F prompts the player sees in the city.

import {local,barber} from './city.js'
import {nearby} from './rail.js'
import {DRINKS,drinkUntil} from './boost.js'
import {enclosed,vehicles} from './physics.js'
import {armory,buyRounds,buyWeapon,buyGrenade,buyDrone,buyBomb} from './weapons.js'
import {statue,quips} from './dish.js'
import {visit} from './places.js'
import {carefulTrip} from './courtesy.js'
import {wallSpot} from './graffiti.js'
import {toast} from './hud.js'
import {workshop} from './jobs.js'
import {G,p,stats,w,net,town,plugins,ui,comments,cab,help,seats,slope,acts,talk,distance,roof,down} from './game.js'
import {visitHome,enter} from './rooms.js'
import {learnSprint} from './movement.js'
import {setTrip,dismount,travel,pickup,steal} from './rides.js'
import {releaseMouse} from './input.js'
const {keys,actors,blocks}=G

export function interact(){
  if(down())return
  if(p.seat)return w.prompt('E','Get out',()=>seats.out())
  if(cab.prompt(w))return
  if(p.ride&&p.wear===3)return w.prompt('E','Wrecked · get out',()=>dismount())
  if(enclosed(p.ride)&&!p.turbo&&distance(workshop)<5&&Math.abs(p.y)<3&&Math.abs(p.speed)<1){
    return w.prompt('U','Turbo · €75 · E välju',()=>{
      if(stats.money<75)return toast('Turbo maksab €75')
      if(!p.ride||p.turbo)return
      p.turbo=true;stats.money-=75;toast('Turbo paigaldatud · kiirendus +35%')
    })
  }
  if(G.passenger)return w.prompt('E','Passenger · '+G.passenger.r.ref+' to the next stop',()=>{})
  const bus=!p.carry&&town.transit.live.find(v=>v.wait>1&&distance(v)<7.5&&Math.abs(v.y-p.y)<1.5)
  if(bus)return w.prompt('E','Board '+bus.k.title+' '+bus.r.ref+' → '+bus.r.to,()=>{G.passenger=bus;bus.rider=true;bus.boarded=bus.next})
  if(slope.prompt())return
  if(p.ride)return w.prompt('E',p.wear?'Get out · damage '+p.wear+'/3':(p.turbo?'Dismount · Turbo':'Dismount'),()=>dismount())
  if(p.carry)return talk.prompt()||w.prompt('F','Place crate',pickup)
  if(help.prompt())return
  if(G.leader&&distance(G.leader)<3&&Math.abs(G.leader.y-p.y)<2)return w.prompt('E','Räägi · '+G.leader.actor.name,()=>{
    releaseMouse()
    ui.mayor(G.leader)
  })
  const school=Array.from(town.tiles.values()).find(t=>t.schools.some(d=>distance(d)<2.4&&Math.abs(d.y-p.y)<2))
  if(school)return w.prompt('E',G.trained?'Kool · harjuta':'Sisene kooli · viktoriin',()=>{
    releaseMouse();ui.school(learnSprint)
  })
  const stop=nearby(p.x,p.z,5)
  if(stop&&G.grounded&&!G.rescue)return w.prompt('E','Rong · '+stop.label,()=>travel(stop))
  if(p.y<1&&distance(barber)<2.1)return w.prompt('E','Juuksur 62',()=>{
    releaseMouse()
    ui.barber(()=>comments.changed(G.elapsed))
  })
  if(p.y<2&&distance(armory)<2.4)return w.prompt('E','Relvapood',()=>{
    releaseMouse()
    ui.arms(i=>{
      const ok=i==='grenade'?buyGrenade(stats):i==='drone'?buyDrone(stats):i==='bomb'?buyBomb(stats):stats.owned.includes(i)?buyRounds(stats,i):buyWeapon(stats,i)
      if(ok&&Number.isInteger(i))G.selected=i
      return ok
    })
  })
  const game=plugins.find(g=>distance(local(...g.manifest.at))<2.1)
  if(game&&(!game.manifest.door||p.y<1))return w.prompt('E',game.manifest.name,()=>game.manifest.door?visitHome(game):enter(game))
  if(G.venueDoor&&distance(G.venueDoor)<2.4)return w.prompt('E',G.venueDoor.places[0].name,()=>{
    const door=G.venueDoor
    if(!door)return
    releaseMouse()
    ui.place(door.places,door.info?null:place=>{
      if(!w.game&&distance(door)<2.4)enter(visit(place))
    })
  })
  const v=G.rides.filter(v=>distance(v)<(enclosed(v.type)?3:2.55)).sort((a,b)=>distance(a)-distance(b))[0]
  // E on a free vehicle drives it; a passenger seat is offered when the occupied one is nearer.
  // Beside another player's vehicle, riding along wins over stealing a traffic car.
  const lift=seats.offer()
  if(lift&&!(v&&distance(v)<lift.d))return w.prompt('E','Ride with '+w.name(lift.with),()=>seats.board(lift))
  // The nearest vehicle counts, so traffic driving past does not replace the parked one beside the player.
  const gap=c=>distance(c.actor.position)
  const passing=[...town.tiles.values()].flatMap(t=>t.cars).filter(c=>!c.stolen&&gap(c)<3).sort((a,b)=>gap(a)-gap(b))[0]
  if(passing&&(!v||gap(passing)<distance(v)))return w.prompt('E','Steal car',()=>steal(passing))
  if(v?.wear===3)return w.prompt('E','Repair · €15',()=>{
    if(stats.money<15)return toast('Need €15')
    net.change({['ride:'+v.id]:{...v,wear:0,tyres:0}},()=>{stats.money-=15})
  })
  if(v)return w.prompt('E',vehicles[v.type].label,()=>{
    net.change({['ride:'+v.id]:{...v,owner:net.id}},()=>{
      setTrip(v.type==='Bolt'?carefulTrip():null)
      p.ride=v.type;G.rideId=v.id;Object.assign(p,{x:v.x,z:v.z,a:v.a,wear:v.wear||0,tyres:v.tyres||0,speed:0,turbo:!!v.turbo,color:v.color,cab:!!v.taxi})
    },()=>toast('Ride unavailable'))
  })
  // Pet an animal only when no vehicle action applies.
  const friend=[...town.tiles.values()].flatMap(t=>t.animals).find(a=>(a.kind==='cat'||a.kind==='dog')&&distance(a.actor.position)<1.6)
  if(friend)return w.prompt('E','Pet the '+friend.kind,()=>{
    friend.until=net.now()/1000+3
    toast(friend.kind==='cat'?'Purr':'Woof')
  })
  if([...blocks.values()].some(o=>distance(o.position)<2.7))return w.prompt('F','Pick up crate',pickup)
  if(G.wall&&G.wall.h-p.y>1.3&&!keys.has('KeyT')){
    const metres=Math.ceil(roof(G.wall,p.x,p.z)-p.y)
    if(keys.has('Space')||!G.grounded)return w.prompt('Space','Ronin · '+metres+' m katuseni',()=>{})
  }
  const spot=G.grounded&&net.online&&wallSpot(p,G.walls)
  if(spot)return w.prompt('T',G.wall?'Graffiti · hoia Space, et ronida':'Graffiti',()=>{
    releaseMouse()
    ui.graffiti((text,color)=>{
      net.send({pos:p,spray:{...spot,text,color}})
      acts.spray(actors.get('me'),G.elapsed);net.emit({act:'spray'})
    })
  })
  if(talk.prompt())return
  // B746: the office coffee machine and the KOHV kiosk on the street make sprinting faster for a while
  for(const [kind,x,z,msg] of [['coffee',-6,0,'The coffee machine accepts pull requests.'],['energy',9.3,3.77,'']]){
    const d=DRINKS[kind]
    if(distance(local(x,z))<2.7)return w.prompt('E',d.label+(d.price?' · €'+d.price:''),()=>{
      if(stats.money<d.price)return toast('Need €'+d.price)
      stats.money-=d.price;w.boostUntil=drinkUntil(w.boostUntil,performance.now(),kind)
      toast((msg?msg+' ':'')+'Faster sprint with Shift for '+d.seconds+' s')
    })
  }
  if(!w.game&&distance(statue)<statue.r+2.6)return w.prompt('E','Legendaarne seapraad',()=>toast(quips[Math.floor(Math.random()*quips.length)]+' Tellimiseks astu söögikohta.'))
  for(const [x,z,msg] of [[-14,-2,'KHB has eyes only for the Škoda.'],[0,17,'The last train left at 06:02.']]){
    if(distance(local(x,z))<2.7)return w.prompt('E','Inspect',()=>toast(msg))
  }
}
