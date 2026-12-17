// B1384, B1398: what the things of the street are made of. Every lamp post, sign, bench and bin has a weight and
// a blow it can take, in kilojoules. A car of 1300 kg carries 10 kJ at 14 km/h and 125 kJ at 50 km/h, so it drives
// on through all of them; a house or a tree has no entry here and stands still.
// No drawing in this file, so the tests can use it (things.js does the drawing).
export const things={
  lamp:{name:'Laternapost',kg:90,holds:10,made:'metal',glass:true},
  sign:{name:'Tänavasilt',kg:25,holds:3,made:'metal'},
  stop:{name:'Peatuse post',kg:35,holds:4,made:'metal'},
  shelter:{name:'Ootekoda',kg:420,holds:24,made:'glass',glass:true,apart:true},
  bench:{name:'Pink',kg:60,holds:5,made:'wood',apart:true},
  bin:{name:'Prügikast',kg:30,holds:3,made:'metal',litter:true}
}
// Seconds until the city has put a new one in its place.
export const mended=4*60

// One thing on the street: where it stands, what is drawn of it and what of it is in the way.
export const thing=(kind,x,y,z)=>({kind,x,y,z,meshes:[],parts:[],solids:[],lists:[]})
// Puts it on a tile. drawn: its groups and meshes. solids: posts and slabs (props-rules.js).
export function stand(t,q,drawn,...solids){
  for(const o of drawn)o.traverse(m=>{if(m.isMesh){m.userData.thing=q;q.meshes.push(m)}})
  for(const b of solids){b.thing=q;q.solids.push(b);if(t.props)keep(q,t.props,b)}
  t.things?.push(q)
  return q
}
// An entry of some list of the tile that goes when the thing breaks: its light, the seat on it.
export function keep(q,list,item){list.push(item);q.lists.push([list,item])}
export function clear(q){
  for(const [list,item] of q.lists){
    const i=list.indexOf(item)
    if(i>=0)list.splice(i,1)
    list.version=(list.version||0)+1
  }
}
export function restore(q){
  for(const [list,item] of q.lists){
    if(!list.includes(item))list.push(item)
    list.version=(list.version||0)+1
  }
  delete q.left
}
export const same=(q,k,x,z)=>q.kind===k&&Math.hypot(q.x-x,q.z-z)<1.5

// The two-wheelers have no weight in their driving model; here it is with the rider.
const light={Bolt:95,Moto:290}
export const weight=(type,spec)=>spec?.mass||light[type]||80
export const energy=(kg,speed)=>kg*speed*speed/2000
// What is left of the thing after a blow. An engine leaning on it counts too: a lamp post gives in after about
// a second, so a car that has stopped against one is never stuck there.
export const lean=power=>(power||0)*.11
export const hurt=(q,blow)=>q.left=Math.max(0,(q.left??things[q.kind].holds)-Math.max(0,blow))
// The speed a car drives on with: the breaking takes its energy, the thing takes its share of the push.
export function onward(kg,speed,kind){
  const {holds,kg:own}=things[kind]
  return Math.sqrt(Math.max(0,speed*speed-2000*holds/kg))*kg/(kg+own)
}

const g=9.81
// A number from 0 to 1 that is the same on every player's computer.
export const chance=(x,z,n=0)=>{const s=Math.sin(Math.round(x)*12.9898+Math.round(z)*78.233+n*37.719)*43758.5453;return s-Math.floor(s)}
// The way of one piece through the air. kg is its weight, high and lie how far its middle is above the ground
// when it stands and when it has come to rest, tall whether it has to fall over for that.
export function flight({kg,speed,high,lie,tall,luck=.5}){
  const v=Math.min(30,speed*(.95+.4*luck)*Math.min(1.15,(60/kg)**.15)+.8)
  const u=Math.min(9.5,(.6+speed*.3)*(.75+.5*luck)*Math.min(1.2,(60/kg)**.2))
  const fall=(u+Math.sqrt(u*u+2*g*Math.max(0,high-lie)))/g,u2=u*.3,hop=2*u2/g
  // A slow car pushes it over forwards. A fast one kicks the foot away, so the top comes down towards the car.
  const halves=Math.floor(speed/(tall?13:5)+luck*.7)
  const turn=speed<5?(tall?-.5:0):(tall?.5:0)+halves
  return {v,u,fall,hop,u2,high,lie,turn:turn*Math.PI,time:fall+hop+.5}
}
export function pose(f,t){
  t=Math.max(0,Math.min(f.time,t))
  const air=Math.min(t,f.fall),second=Math.max(0,Math.min(f.hop,t-f.fall)),drag=Math.max(0,t-f.fall-f.hop)/.5
  const go=f.v*air+f.v*.45*second+f.v*.45*.25*(1-(1-drag)**2)
  const up=t<f.fall?f.high+f.u*t-g*t*t/2:f.lie+f.u2*second-g*second*second/2
  const done=Math.min(1,t/(f.fall+f.hop))
  return {go,up:Math.max(f.lie*.5,up),turn:f.turn*(1-(1-done)**1.35)}
}
