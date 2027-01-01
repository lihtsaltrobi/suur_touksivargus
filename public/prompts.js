// The E/F prompts the player sees in the city, and graffiti.
import {local,barber} from './city.js'
import {platformNear} from './rail-stops.js'
import {nearby as wallsBy} from './shoulder.js'
import {DRINKS,drinkUntil} from './boost.js'
import {price} from './policy.js'
import {gunShops} from './service-places.js'
import {buyRounds,buyWeapon,buyGrenade,buyDrone,buyBomb} from './weapons.js'
import {gear} from './gear.js'
import {statue,quips} from './dish.js'
import {visit,doorway} from './places.js'
import {choose} from './door-plates.js'
import {openNow,openText} from './daypart.js' // B1197
import {wallSpot} from './graffiti.js'
import {still} from './hushed-rules.js' // B2378
import {toast} from './hud.js'
import {salon,haircut,upstairs} from './office-rules.js'
import {G,ask,onPrompt,onEvent,p,stats,w,net,town,plugins,ui,comments,cab,help,seats,slope,acts,talk,distance,down} from './game.js'
import {visitHome,enter} from './rooms.js'
import {learnSprint} from './movement.js'
import {travel} from './rides.js'
import {releaseMouse} from './input.js'
import {doorLabel} from './scores.js'
import {isDown} from './folk.js'
import {chooser,mark} from './nearest.js'
const {actors}=G
// B1156: where several gun counters or rooms are within reach, the one the player faces (nearest.js); their spots
// stand in a house's walls, so no sight line is asked.
const shops=chooser('gun shops'),games=chooser('rooms'),xz=q=>({x:q.x,z:q.z})

// Each hook shows at most one prompt with ask() and returns true; the first one
// in order wins. Vehicle and crate prompts live in rides.js, climbing in movement.js.
onPrompt(0,()=>down())
onPrompt(10,()=>{
  if(!p.seat)return
  const why=seats.held() // B2079: not out of a helicopter in the air
  return ask('E',why||'Välju',()=>why?toast(why):seats.leave(),true)
})
onPrompt(20,()=>cab.prompt(w))
onPrompt(70,()=>slope.prompt())
onPrompt(100,()=>help.prompt())
onPrompt(110,()=>G.leader&&!isDown(G.leader.actor)&&distance(G.leader)<3&&Math.abs(G.leader.y-p.y)<2&&ask('E','Räägi · '+G.leader.actor.name,()=>{
  releaseMouse()
  ui.mayor(G.leader)
}))
onPrompt(120,()=>{
  const school=Array.from(town.tiles.values()).find(t=>t.schools.some(d=>distance(d)<2.4&&Math.abs(d.y-p.y)<2))
  if(school)return ask('E','Sisene kooli · viktoriin või eksam',()=>{
    releaseMouse();ui.school(learnSprint)
  })
})
onPrompt(130,()=>{
  const stop=platformNear(p.x,p.z,5)
  if(stop&&G.grounded&&!G.rescue)return ask('E','Rong · '+stop.label,()=>travel(stop))
})
// B910: Lokilind on street level of Toompuiestee 35; a new style costs the fee once.
onPrompt(140,()=>p.y<1&&distance(barber)<2.1&&ask('E','Juuksur '+salon.name+' · €'+salon.fee,()=>{
  releaseMouse()
  ui.barber(changed=>{
    const cut=haircut(stats,changed)
    if(!cut.ok){toast('Uus soeng maksab €'+salon.fee);return false}
    if(cut.paid){comments.changed(G.elapsed);toast(salon.name+' · uus soeng · −€'+cut.paid)}
    return true
  })
}))
// B1449: every gun counter (Kopli, Balti jaama turg) opens the same list at the same prices.
onPrompt(150,function gunShop(){
  const shop=shops.pick(gunShops.filter(s=>distance(s)<2.4&&Math.abs(p.y-town.height(s.x,s.z))<2),{walls:false})
  return !!shop&&ask('E',shop.name,()=>{
  releaseMouse()
  // B1623: priced and charged by the server when it keeps gear (gear.js); the page's own purchase otherwise.
  ui.arms(i=>gear.buy('arms',i,()=>i==='grenade'?buyGrenade(stats):i==='drone'?buyDrone(stats):i==='bomb'?buyBomb(stats):stats.owned.includes(i)?buyRounds(stats,i):buyWeapon(stats,i)).then(r=>{
    if(r.ok&&Number.isInteger(i))G.selected=i
    if(!r.ok&&r.text)toast(r.text)
    return r.ok
  }),shop.name)
})&&mark(shop)})
onPrompt(160,()=>{
  const at=games.pick(plugins.map(g=>({key:g.id,...xz(local(...g.manifest.at)),g})).filter(c=>distance(c)<2.1),{walls:false}),game=at?.g
  if(!game||game.manifest.door&&p.y>=1)return
  net.watch(game.id)
  // B924: a locked room (Prangli maja) says who holds it instead of opening.
  const shut=game.manifest.lock?.()
  // B966: the game's leader on its shared board stands by the name.
  return ask('E',shut||game.manifest.name+doorLabel(game.id),()=>shut?toast(shut):game.manifest.door?visitHome(game):enter(game))&&mark(at)
})
// B1969: a door that several places share has their name plates beside it: E goes into the one looked at.
onPrompt(169,()=>{
  const door=G.venueDoor
  return !!door&&!door.live&&doorway(door)==='choose'&&distance(door)<2.4&&choose(door,place=>{if(!w.game&&distance(door)<2.4)enter(visit(place))})
})
// B1453: E at a place's door goes straight in, and an information post, which has no door, shows its record. B1529: a door with its room built behind it
// (interiors.js) is walked through instead.
onPrompt(170,()=>G.venueDoor&&!G.venueDoor.live&&distance(G.venueDoor)<2.4&&ask('E',G.venueDoor.places[0].name,()=>{
  const door=G.venueDoor
  if(!door)return
  const go=place=>{if(!w.game&&distance(door)<2.4)enter(visit(place))}
  const kind=doorway(door)
  // B1197: a shut place (daypart.js opening hours) says when it opens instead.
  if(kind==='enter'&&!openNow(door.places[0]))return toast(door.places[0].name+': '+openText(door.places[0]))
  if(kind==='enter')return go(door.places[0])
  releaseMouse()
  ui.place(door.places)
}))
onPrompt(220,()=>{
  const spot=G.grounded&&net.online&&!G.indoor&&!G.tower&&!G.cellar&&!still(p.x,p.z)&&wallSpot(p,wallsBy(G.walls,p.x,p.z,3.1)) // B1529: not on a room's walls inside a house
  if(spot)return ask('T',G.wall?'Graffiti · hoia Space, et ronida':'Graffiti',()=>{
    releaseMouse()
    ui.graffiti((text,color)=>{
      net.send({pos:p,spray:{...spot,text,color}})
      acts.spray(actors.get('me'),G.elapsed);net.emit({act:'spray'})
    })
  })
})
onEvent(140,(e,by)=>{if(e.act==='spray'&&!w.game)acts.spray(actors.get(by),G.elapsed)})
onPrompt(230,()=>talk.prompt())
// B746: the office coffee machine and the KOHV kiosk on the street make sprinting faster for a while
onPrompt(240,()=>{
  // The office machine is on the 3rd floor (B910), the kiosk on the street.
  for(const [kind,x,z,msg,up] of [['coffee',-5.8,-3,'The coffee machine accepts pull requests.',true],['energy',9.3,3.77,'',false]]){
    const d={...DRINKS[kind],price:DRINKS[kind].price&&price('drink',DRINKS[kind].price)} // B918: drinks follow the city policy; free stays free
    if(upstairs(p.y)===up&&distance(local(x,z))<2.7)return ask('E',d.label+(d.price?' · €'+d.price:''),()=>{
      if(stats.money<d.price)return toast('Raha ei jätku · vaja €'+d.price)
      stats.money-=d.price;w.boostUntil=drinkUntil(w.boostUntil,performance.now(),kind)
      toast((msg?msg+' ':'')+'Jooksed kiiremini · '+d.seconds+' s')
    })
  }
})
onPrompt(250,()=>!w.game&&distance(statue)<statue.r+2.6&&ask('E','Legendaarne seapraad',()=>toast(quips[Math.floor(Math.random()*quips.length)]+' Tellimiseks astu söögikohta.')))
onPrompt(260,()=>{
  for(const [x,z,msg] of [[-14,-2,'KHB-l on silmi ainult Škoda jaoks.'],[0,17,'Viimane rong läks kell 06.02.']]){
    if(distance(local(x,z))<2.7)return ask('E','Uuri',()=>toast(msg))
  }
})
