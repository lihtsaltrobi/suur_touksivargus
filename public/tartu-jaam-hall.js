// B1612: the waiting room of Tartu raudteejaam (tartu-jaam.js) is walked into as B1529's rooms are, with no loading:
// inside it, or on the strip in front of its doors, it is the player's room in the city (G.indoor): its floor and the
// ramp up to it at the doors, the camera kept under its ceiling, the rooms' light eased in through the door. Its walls
// are the house's own solids, so nothing of the city gives way. A place's room (interiors.js) wins where both are.
import {G,onFrame,testApi,p,w,town} from './game.js'
import {local,world,zone,floorAt,depthAt,hall,doors} from './tartu-jaam-rules.js'
import {built} from './tartu-jaam.js'

const street=(u,v)=>town.height(...world(u,v))
const rec={id:'tartu-jaam',where:'',lit:0,y0:0,h:hall.h,houses:new Set(),solids:[],door:null,
  text:'Tartu raudteejaam · ootesaal · uksed väljakule ja perroonile',
  floor(x,z){const [u,v]=local(x,z);return floorAt(u,v,this.y0,street)}}
// After interiors.js (195) has set its own, before the walls are picked (rides.js, 200).
onFrame(196,()=>{
  if(G.indoor&&G.indoor!==rec)return
  const [u,v]=local(p.x,p.z),y0=built.y0
  const where=w.game||p.ride||y0==null||p.y>y0+hall.h-1.2||Math.abs(u)>40||Math.abs(v)>30?'':zone(u,v)
  rec.where=where;rec.lit=where?depthAt(u,v):0;rec.y0=y0??0
  G.indoor=where?rec:null
})
testApi({tartuJaam:{
  get where(){return rec.where},get y0(){return built.y0},
  // Spots for the browser check: a point in game metres from the house's own u, v and the doors.
  at:(u,v)=>{const [x,z]=world(u,v);return {x,z}},doors,hall
}})
