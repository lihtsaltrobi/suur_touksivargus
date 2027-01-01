// B1040: the players list beside the big map, as plain data: what each one does, where, how far.
// Only fields every client already gets in the players broadcast; players.js draws the rows.
import {isBolt,brand} from './bolt-rules.js'
const cars={Bolt:'Tõukerattal',Moto:'Mootorrattal',Sidecar:'Külgkorviga rattal',Bike:'Jalgrattal',Cargo:'Kastirattal',Quad:'ATV-ga',Skate:'Rulal',Solo:'Ühe rattaga laual',Ski:'Suusatab',Board:'Lumelaual',Horse:'Ratsutab'}
// marker: the game or room the player is in (a plugin), name(id) for a driver's name.
export function doing(q,marker,name=id=>'P'+id){
  if(q.dead)return 'Pikali, ootab kiirabi'
  if(q.away)return 'Eemal'
  if(marker)return (marker.manifest.icon?marker.manifest.icon+' ':'')+marker.manifest.name
  if(q.venue)return 'Siseruumis'
  if(q.room!=='city')return 'Mujal'
  if(q.bus)return 'Ühistranspordis'
  if(q.seat?.with)return 'Sõidab kaasa · '+name(q.seat.with)
  if(q.heli)return q.heli.k===3?'Lendab jetpackiga':q.heli.k?'Lendab lennukiga':'Helikopteris'
  if(q.boat)return 'Paadiga'
  if(q.swimming)return 'Ujub'
  if(q.ride)return q.cab?isBolt(q.cab,q.color)?brand.of+' juht':'Taksojuht':q.patrol?'Politseiautos':q.mupo?'MUPO autos':cars[q.ride]||'Autoga'
  if(q.bench)return 'Istub pingil'
  return q.moving?'Jalgsi':'Seisab'
}
// The nearest town of the country map ([name,x,z,people]): its name inside it, else "Rapla (6 km)".
export function townAt(towns,x,z){
  let best=null,gap=Infinity
  for(const t of towns||[]){const d=Math.hypot(t[1]-x,t[2]-z)-600-Math.sqrt(t[3]||0)*12;if(d<gap){gap=d;best=t}}
  if(!best)return ''
  return gap<=0?best[0]:best[0]+' ('+(gap<9500?(gap/1000).toFixed(1).replace('.',','):Math.round(gap/1000))+' km)'
}
// The nearest named place ([name,x,z]) within r metres, for spots whose streets are not loaded.
export function placeAt(places,x,z,r=250){
  let best='',gap=r
  for(const q of places||[]){const d=Math.hypot(q[1]-x,q[2]-z);if(d<gap){gap=d;best=q[0]}}
  return best
}
// Rows for everyone but me, nearest first. at(q) gives where q stands on the map (a game's door, a venue).
export function roster(players,me,from,at){
  const rows=[]
  for(const q of players)if(q.id!==me){const pos=at(q);rows.push({q,x:pos.x,z:pos.z,d:Math.hypot(pos.x-from.x,pos.z-from.z)})}
  return rows.sort((a,b)=>a.d-b.d||a.q.id-b.q.id)
}
