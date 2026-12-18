// B1613: Eesti Rahva Muuseum (erm.js) is walked into as B1529's rooms and B1612's waiting room are, with no loading:
// inside it, or on the strip in front of its doors, it is the player's room in the city (G.indoor): its floor and the
// ramp up to it at the doors, the camera kept under its sloping ceiling, the rooms' light eased in through the door.
// Its walls are the museum's own solids, so nothing of the city gives way. A place's room (interiors.js) and the
// station's waiting room win where they are.
import {G,onFrame,testApi,p,w,town} from './game.js'
import {local,world,zone,floorAt,depthAt,ceilingAt,doors,halls,pieces,panels,east} from './erm-rules.js'
import {built} from './erm.js'

const street=(u,v)=>town.height(...world(u,v))
// place: what interiors.js's test hooks read of a room.
const rec={id:'erm',place:{id:'erm',name:'Eesti Rahva Muuseum'},where:'',lit:0,y0:0,h:10,houses:new Set(),solids:[],door:null,
  text:'Eesti Rahva Muuseum · fuajee, kassa ja kohvik · püsinäitus Eesti ajaloost',
  floor(x,z){const [u,v]=local(x,z);return floorAt(u,v,this.y0,street)}}
// After interiors.js (195) and the station (196), before the walls are picked (rides.js, 200).
onFrame(197,()=>{
  if(G.indoor&&G.indoor!==rec)return
  const [u,v]=local(p.x,p.z),y0=built.y0
  // The ceiling slopes with the roof: the room's height is the one over where the player stands.
  rec.h=ceilingAt(Math.min(east,Math.max(-110,u)))
  const where=w.game||p.ride||y0==null||u<-120||u>east+10||v<-10||v>85||p.y>y0+rec.h-1.2?'':zone(u,v)
  rec.where=where;rec.lit=where?depthAt(u,v):0;rec.y0=y0??0
  G.indoor=where?rec:null
})
testApi({erm:{
  get where(){return rec.where},get y0(){return built.y0},
  // Spots for the browser check: a point in game metres from the museum's own u, v; its doors, halls and pieces.
  at:(u,v)=>{const [x,z]=world(u,v);return {x,z}},doors,halls,
  panels:()=>pieces.filter(q=>q.kind==='panel').map(q=>({hall:q.hall,u:q.u,v:q.v,face:q.face,title:panels[q.text].title}))
}})
