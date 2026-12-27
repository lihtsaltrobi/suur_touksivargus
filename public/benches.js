// Sitting down on a bench: the festival audience (B1020), and since B1077 the city's street benches, bus
// shelters, the bus station, the sea view, the camp's logs and the works-bus stops. Rules: bench-rules.js.
import {benches as audience,place as arch} from './song-arch.js'
import {nearest,way,ahead,heading,extras,sitters} from './bench-rules.js'
import {inside} from './city.js'
import {toast} from './hud.js'
import {G,w,p,town,net,ask,onPrompt,onFrame,testApi,down,distance,floor,seldom} from './game.js'

let seat
function free(){
  return !w.game&&p.room==='city'&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!down()&&
    !G.boat&&!G.heli&&!G.rescue&&!G.passenger
}
// Every bench a step or two away. Those of the tiles come with the tile.
function around(){
  const list=[]
  const add=b=>{if(Math.abs(b.x-p.x)<5&&Math.abs(b.z-p.z)<5)list.push(b)}
  for(const t of town.tiles.values())if(Math.abs(t.x-p.x)<156&&Math.abs(t.z-p.z)<156)t.benches?.forEach(add)
  for(const l of extras.values())l.forEach(add)
  if(distance(arch)<78)for(const b of audience)if(distance(b)<4.4&&town.current(b.x,b.z)?.built)
    list.push({...b,y:town.height(b.x,b.z)+.505,view:'vaade laulukaarele'})
  return list
}
// B1157: nobody is put through a wall or a fence onto a bench.
const clear=at=>way(p,at,(x,z)=>G.walls.some(b=>b.h>p.y+.4&&!(b.base>p.y+1.6)&&inside(b,x,z,0)))
function stand(step){
  const s=seat
  seat=null;delete p.bench
  // E puts the feet on the ground before the bench; walking off just goes on from the seat.
  const at=step&&ahead(s,(x,z)=>G.walls.some(b=>b.h>s.y+.1&&!(b.base>s.y+2)&&inside(b,x,z,.3))||G.props.some(b=>b.h>s.y&&inside(b,x,z,.3)))
  if(at){p.x=at.x;p.z=at.z;p.y=Math.max(floor(at.x,at.z)+.09,s.y-.5);G.vy=0}
  net.update()
}
const sitting=onFrame(225,()=>{
  if(!seat)return seldom
  if(!free()||p.moving||p.jump||distance(seat)>.45)return stand(false)
  // Most benches are nothing to stand on, so the seat itself holds the sitter.
  p.y=seat.y;G.vy=0;G.grounded=true
})
onPrompt(131,()=>!!seat&&ask('E','Tõuse pingilt',()=>stand(true)))
// After the doors and animals; before robbing (196), so that one can sit down beside somebody, before
// graffiti on the wall behind (220) and the timetable of the stop (232).
onPrompt(195,()=>{
  if(!free()||!G.grounded)return false
  const spot=nearest(around(),p,[...w.others.filter(o=>o.bench),...[...sitters].flatMap(f=>f())],clear)
  if(!spot)return false
  return ask('E','Istu'+(spot.view?' · '+spot.view:' pingile'),()=>{
    const {view,...at}=spot
    seat=at;sitting()
    Object.assign(p,at,{bench:heading(at.a),moving:false})
    G.vy=0;net.update()
    if(view==='merevaade')toast('Laine loksub, kajakad kisavad. Põhjas paistab Aegna · pikksilm on kai otsas.')
  })
})
testApi({benches:{around,get seat(){return seat},all:()=>[...[...town.tiles.values()].flatMap(t=>t.benches||[]),...[...extras.values()].flat()]}})
