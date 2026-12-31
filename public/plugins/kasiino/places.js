// B2084: the casino's tables and machines as the games need them (docs/casino.md, "For the games"): B2080 roulette, B2081 blackjack, B2082 machines
// and the wheel of fortune, B2070 poker. Pure. A place looks along -sin a, -cos a, as a player does.
// {id, kind, name, x, z, a, y: the cloth's or the screen's height, seats: [{x, z, a, low, stand}], dealer: {x, z, a} | null, camera: {from: [x,y,z], to:
// [x,y,z], fov}, chips: {x, y, z, w, d} | null (where the dealer's chips lie, w along the table), bets: {x, y, z} | null (the middle of the
// cloth the players bet on), theme (machines: 0 Tõuksiralli, 1 Kuldkilu, 2 Viimane tramm, 3 Laulupidu)}
import {L,sea,put,rouletteSeats,rouletteDealer,jackSeats,jackDealer,pokerSeats,pokerDealer,machines} from './plan.js'

const at=(t,u,y,v)=>{const q=put(t,u,v);return [q.x,y,q.z]},spot=(t,u,y,v)=>{const q=put(t,u,v);return {x:q.x,y,z:q.z}}
const table=(kind,name,n,t,{seats,dealer,eye,look,chips,bets,fov=48})=>({id:kind+'-'+n,kind,name,x:t[0],z:t[1],a:t[2],y:.92,seats:seats(t),dealer:dealer(t),camera:{from:at(t,...eye),to:at(t,...look),fov},chips:{...spot(t,chips[0],.93,chips[1]),w:chips[2],d:chips[3]},bets:spot(t,bets[0],.93,bets[1])})
export const themes=['Tõuksiralli','Kuldkilu','Viimane tramm','Laulupidu']
export const places=[
  ...L.roulette.map((t,i)=>table('rulett','Rulett',i+1,t,{seats:rouletteSeats,dealer:rouletteDealer,eye:[.3,2.75,2.3],look:[-.1,.9,-.15],chips:[-.46,-.58,.6,.26],bets:[.6,-.02]})),
  ...L.jack.map((t,i)=>table('blackjack','Blackjack',i+1,t,{seats:jackSeats,dealer:jackDealer,eye:[0,2.35,2.1],look:[0,.9,.05],chips:[0,-.45,.9,.2],bets:[0,.45]})),
  ...L.poker.tables.map((t,i)=>table('pokker','Pokker',i+1,t,{seats:pokerSeats,dealer:pokerDealer,eye:[0,2.35,2],look:[0,.9,-.05],chips:[-.02,-.62,.8,.16],bets:[0,.2]})),
  ...machines.map((m,i)=>({id:'automaat-'+(i+1),kind:'automaat',name:themes[m.theme],x:m.x,z:m.z,a:-m.s*Math.PI/2,y:1.18,seats:[{...m.seat,low:true}],dealer:null,camera:{from:[m.x-m.s*1.25,1.5,m.z],to:[m.x,1.22,m.z],fov:46},chips:null,bets:null,theme:m.theme})),
  {id:'onneratas-1',kind:'onneratas',name:'Õnneratas',x:L.foyer.wheel.x,z:L.foyer.wheel.z,a:0,y:L.foyer.wheel.y,seats:[{x:L.foyer.wheel.x,z:L.foyer.wheel.z+2.1,a:0,stand:true}],dealer:null,camera:{from:[0,1.9,L.foyer.wheel.z+3.6],to:[0,2.1,L.foyer.wheel.z],fov:50},chips:null,bets:null,near:2.3},
  // B2234: the VIP floor's own (vip: other stakes, casino-rules.js, and only a VIP may sit there); numbered on after the hall's.
  ...[...sea.roulette.map((t,i)=>table('rulett','Rulett',L.roulette.length+i+1,t,{seats:rouletteSeats,dealer:rouletteDealer,eye:[.3,2.75,2.3],look:[-.1,.9,-.15],chips:[-.46,-.58,.6,.26],bets:[.6,-.02]})),
    ...sea.jack.map((t,i)=>table('blackjack','Blackjack',L.jack.length+i+1,t,{seats:jackSeats,dealer:jackDealer,eye:[0,2.35,2.1],look:[0,.9,.05],chips:[0,-.45,.9,.2],bets:[0,.45]})),
    ...sea.poker.map((t,i)=>table('pokker','Pokker',L.poker.tables.length+i+1,t,{seats:pokerSeats,dealer:pokerDealer,eye:[0,2.35,2],look:[0,.9,-.05],chips:[-.02,-.62,.8,.16],bets:[0,.2]})),
    ...sea.machines.map((m,i)=>({id:'automaat-'+(machines.length+i+1),kind:'automaat',name:themes[m.theme],x:m.x,z:m.z,a:m.a,y:1.18,seats:[{...m.seat,low:true}],dealer:null,camera:{from:[m.x,1.5,m.z+1.25],to:[m.x,1.22,m.z],fov:46},chips:null,bets:null,theme:m.theme}))
  ].map(p=>({...p,vip:true}))
]
export const placeOf=id=>places.find(p=>p.id===id)
// The games that are in: kind -> {label, start(place, seat), busy?}. While a kind has none, its tables say that they open soon.
export const games=new Map()
export const addGame=(kind,game)=>{games.set(kind,game)}
// The place whose seat is nearest to somebody at x,z on the ground floor, within r metres: {place, seat (its number), d}, or null. A table is also reached from
// behind a taken chair, so r is a stride more than the chair itself.
const found={place:null,seat:0,d:0}
export function reach(x,z,r=1.55){
  found.place=null;found.d=r
  for(const p of places){if(Math.abs(p.x-x)>5||Math.abs(p.z-z)>5)continue;for(let i=0;i<p.seats.length;i++){const s=p.seats[i],d=Math.hypot(s.x-x,s.z-z);if(d<found.d||p.near&&d<p.near&&!found.place){found.d=d;found.place=p;found.seat=i}}}
  return found.place&&found
}
