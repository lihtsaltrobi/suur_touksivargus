// B2073: the garage house at Vabaduse väljak (autod-rules.js gate). Inside: the player's own garage, their cars in their
// bays (server/msg/autod.mjs keeps which car stands where). Walk round them; E beside one drives it out, to the gate.
// A car is driven in from the street by its owner (autod.js: the gate's prompt while driving an own car).
import {way} from '../../room-door.js'
import {box,cyl,group,sign,batch,white,ink,yellow} from '../../art.js'
import {aside} from '../../city.js'
import {spot,along} from '../../venues.js'
import {vehicle} from '../../vehicles-art.js'
import {gate,door,bayAt} from '../../autod-rules.js'
import {garage,friends,invitesNow} from '../../garage-state.js'
// B2144: a friend's garage when invited (friends.visiting, from the server) or one's own.
const garageView=()=>friends.visiting||garage.view(),askView=()=>garage.ask(),driveOut=id=>garage.drive(id)
let looked=0,want=null // want: the garage asked for (null: one's own), asked again until the server knows p is in the room
// Only those in the same garage are seen here: the host and the guests (the server's p.garage tag).
export const hidden=q=>!friends.tag||q.garage!==friends.tag

export const manifest={name:'Garaaž',at:along(door.x,door.z),icon:'🚗',color:0xff6b6b,peaceful:true}
let w,cars=null,shown=''
const floor=0x3a3f47,line=0xf2c94c,wall=0xe8e4dc
export function scenery(t){
  // On the street itself: a painted box to stop in and the sign high over it, nothing that stands in the traffic's way.
  // The marker is the door for those on foot; the gate lies a few metres off, on the street.
  const g=aside(t,spot(manifest.at)),q=group(t.g,gate.x,t.height(gate.x,gate.z),gate.z,gate.a)
  box(q,0xff6b6b,0,.02,0,5,.01,7)
  box(q,0x2b2f38,0,.025,0,4.4,.01,6.4)
  sign(q,'GARAAŽ · U',0,4.8,0,3.2,.7,'#ff6b6b','#ffffff')
  sign(g,'GARAAŽ',0,2.6,0,1.6,.4,'#1d2128','#ff6b6b')
}
function draw(){
  const v=garageView(),key=JSON.stringify(v&&[v.bays,v.cars.filter(c=>c.bay!=null).map(c=>[c.id,c.bay,c.type,c.color])])
  if(key===shown)return
  shown=key
  if(cars){w.root.remove(cars)}
  cars=group(w.root)
  const bays=v?.bays||0
  for(let i=0;i<bays;i++){
    const b=bayAt(i)
    for(const d of [-1,1])box(cars,line,b.x+d*1.45,.012,b.z,.08,.01,5)
    sign(cars,'KOHT '+(i+1),b.x,2.9,b.z+(b.z<0?-2.6:2.6),1.4,.35,'#2b2f38','#f2c94c')
  }
  for(const c of v?.cars||[]){
    if(c.bay==null||c.bay>=bays)continue
    const b=bayAt(c.bay),o=vehicle(cars,c.type,c.color)
    o.position.set(b.x,.09,b.z);o.rotation.y=b.a
  }
}
// The hall: a polished dark floor with yellow bay lines, white walls with a red band, round pillars between the bays,
// long lights over each row, a workbench with a tool wall, a two-post lift, tyre racks and a frame wall for pictures.
const red=0xff6b6b,steel=0x8a8d91,dark=0x2b2f38
function lift(g,x,z){
  for(const d of [-1,1]){cyl(g,steel,x+d*1.6,1.6,z,.2,3.2,.2);box(g,red,x+d*1.6,.04,z,.6,.08,.6)}
  box(g,steel,x,3.1,z,3.4,.18,.3)
  for(const d of [-1,1])for(const e of [-1,1])box(g,yellow,x+d*.9,.55,z+e*.7,1.2,.07,.12)
}
function tools(g,x,z,a){
  const t=group(g,x,0,z,a)
  box(t,0x6b4a2b,0,.9,0,3.2,.08,.8)
  box(t,dark,0,.45,0,3,.9,.7)
  box(t,0x5a6270,0,1.9,-.38,3.4,1.6,.04)
  for(let i=0;i<9;i++)box(t,[red,yellow,steel,0x0072ce][i%4],-1.4+i*.35,1.6+(i%3)*.35,-.34,.06,.42,.04)
  box(t,red,1.2,1.15,0,.5,.45,.4)
}
function tyres(g,x,z){
  box(g,steel,x,.9,z,.1,1.8,2.2)
  for(let r=0;r<2;r++)for(let i=0;i<3;i++)cyl(g,0x15171b,x+.4,.45+r*.9,z-.7+i*.7,.34,.26,.34).rotation.z=Math.PI/2
}
export function enter(world){
  w=world
  // In at the door, looking down the middle lane at the cars.
  w.warp(0,-10.6,Math.PI)
  shown='';cars=null
  const g=group(w.root)
  box(g,0x1e2329,0,-.08,0,24,.16,26)
  box(g,0x232a33,0,.003,0,23.6,.005,25.6)
  box(g,0x1a1d22,0,4.6,0,24,.2,26)
  for(const d of [-1,1]){
    w.wall(0,13*d,24,.3,4.6,0xeceae4)
    w.wall(12*d,0,.3,26,4.6,0xeceae4)
    box(g,red,0,1.1,13*d-.17*d,23.4,.35,.02)
    box(g,red,12*d-.17*d,1.1,0,.02,.35,25.4)
    // A row of lights over each line of bays and one down the lane.
    for(let i=-2;i<=2;i++){box(g,white,i*4,4.45,d*4.5,2.4,.06,.35);box(g,0xfff4d6,i*4,4.4,d*4.5,2.2,.02,.25)}
    // Pillars between the bays, with a band of the house colour.
    for(let i=-2;i<=3;i++){cyl(g,0xd9d6cf,i*4-2,2.3,d*7.6,.35,4.6,.35);box(g,red,i*4-2,1.3,d*7.6,.42,.3,.42)}
  }
  for(let i=-5;i<=5;i++)box(g,white,0,4.42,i*2.2,.3,.05,1.4)
  box(g,yellow,0,.012,0,.15,.01,22)
  // The far end: the lift, the workbench and the tyres; by the door the frames for pictures.
  lift(g,-6,10.4);tools(g,4.5,12.2,0);tyres(g,10.8,9)
  for(let i=0;i<4;i++){box(g,dark,-9+i*2.2,2.2,-12.75,1.6,1.1,.04);box(g,[red,0x0072ce,yellow,0x2e7d32][i],-9+i*2.2,2.2,-12.72,1.4,.9,.02)}
  sign(g,'SINU GARAAŽ',0,3.7,-12.8,5,.7,'#1d2128','#ff6b6b')
  sign(g,'TÖÖKODA',4.5,3.4,12.75,2.4,.5,'#1d2128','#f2c94c')
  batch(g)
  way(w,0,-12.8,0,{label:'TÄNAVALE'})
  friends.visiting=null;friends.tag=null;looked=Date.now()
  // Straight into the garage one was just invited to, else one's own.
  want=invitesNow().at(-1)?.tag||null
  garage.visit(want)
  askView()
  draw()
}
// The car the player stands beside, if any.
function near(){
  const v=garageView()
  let best=null,d0=3.2
  for(const c of v?.cars||[]){
    if(c.bay==null||c.bay>=(v.bays||0))continue
    const d=w.distance(bayAt(c.bay))
    if(d<d0){d0=d;best=c}
  }
  return best
}
// F goes round the garages one may look at: one's own, then each friend's that invited one.
function nextGarage(){
  const list=[null,...invitesNow().map(i=>i.tag)],i=list.indexOf(friends.visiting?.tag||null)
  return list[(i+1)%list.length]
}
export function tick(){
  draw()
  const v=garageView(),now=Date.now()
  // The first word may reach the server before the room does: again until it has answered with a garage.
  if(!friends.tag&&now-looked>1500){looked=now;garage.visit(want)}
  else if(friends.visiting&&now-looked>5000){looked=now;garage.visit(friends.visiting.tag)} // the host may drive one out
  const others=invitesNow().length
  if(others){
    const to=nextGarage(),name=to?invitesNow().find(i=>i.tag===to)?.name:''
    w.prompt('F',to?'Mine '+name+' garaaži':'Tagasi oma garaaži',()=>{looked=now;want=to;garage.visit(to)})
  }
  if(friends.visiting){
    const n=v.cars.filter(c=>c.bay!=null&&c.bay<v.bays).length
    return (v.name||'Sõbra')+' garaaž · külas · '+n+' / '+v.bays+' autot · välja sõidab ainult omanik, sina istud kõrvale · uks viib välja'
  }
  if(!v?.bays)return 'Garaaž · sul pole siin veel boksi: osta see telefoni äpist „Sõidukid“ · uks viib välja'
  const c=near()
  if(c&&!friends.visiting)w.prompt('E','Sõida välja · '+(c.name||c.type),()=>driveOut(c.id))
  return 'Sinu garaaž · '+v.cars.filter(c=>c.bay!=null).length+' / '+v.bays+' autot · E auto juures sõidab välja · uks viib välja'
}
export function exit(){w=null;cars=null;shown='';friends.visiting=null;friends.tag=null}
