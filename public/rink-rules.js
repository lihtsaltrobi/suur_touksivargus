// B1474: the Harju tänav ice rink in the sunken lot between Niguliste and Vabaduse väljak (the block bombed
// in March 1944). Pure rules: where it lies, when it is open, the rent, skating on the ice and the music.
import {season} from './season.js'

// The rink lies along Harju tänav (local +z runs south with the street), its gate faces Niguliste up the slope.
export const rink={x:524,z:350,a:-.13,w:18,l:36,gate:1.6}
const c=Math.cos(rink.a),s=Math.sin(rink.a)
// World point of a local one, and back: x across the rink (east +), z along it.
export const world=(lx,lz)=>({x:rink.x+lx*c+lz*s,z:rink.z-lx*s+lz*c})
export const local=(x,z)=>{const dx=x-rink.x,dz=z-rink.z;return [dx*c-dz*s,dz*c+dx*s]}
// The rental hut stands beside the gate path, its counter facing it.
export const hut={...world(-12.5,-4.5),a:rink.a,w:3.2,d:2.4}
export const counter=world(-12.5,-2.6)
export const price=4
// Ice from December to February, the months the city's season calls winter.
export const open=(name=season())=>name==='winter'
// Inside the boards (r: metres of margin, negative keeps clear of them).
export const onIce=(x,z,r=0)=>{const [u,v]=local(x,z);return Math.abs(u)<rink.w/2+r&&Math.abs(v)<rink.l/2+r}
// Trees, benches and parked scooters keep off the rink and the hut's corner.
export const cleared=(x,z)=>onIce(x,z,3)||Math.hypot(x-hut.x,z-hut.z)<4.5

// Blades: push builds speed slowly, the ice barely slows it, the heading turns slower the faster one goes,
// and the path bends toward the heading only as fast as the edges grip. A hard turn at speed can throw you.
export const ice={push:3.2,top:7.5,friction:.1,brake:3,turn:2.6,grip:1.5,hard:5.5,risk:1.6,side:.35,bounce:.3}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// One step. k: {x,z,a,vx,vz}; aim is where the player wants to face (mouse and arrows). rnd decides a fall.
export function skate(k,{forward=0,side=0},aim,dt,rnd=Math.random){
  const speed=Math.hypot(k.vx,k.vz),rate=ice.turn/(1+speed*.15)
  const turn=Math.max(-rate*dt,Math.min(rate*dt,wrap(aim-k.a)))
  k.a=wrap(k.a+turn)
  const fx=-Math.sin(k.a),fz=-Math.cos(k.a),rx=Math.cos(k.a),rz=-Math.sin(k.a)
  // The path follows the blades: the velocity turns toward the heading (or straight behind it, skating backwards).
  if(speed>.05){
    const way=Math.atan2(-k.vx,-k.vz),back=Math.cos(way-k.a)<0,target=back?wrap(k.a+Math.PI):k.a
    const bend=Math.max(-ice.grip*dt,Math.min(ice.grip*dt,wrap(target-way))),now=wrap(way+bend),kept=1-.2*Math.abs(bend)
    k.vx=-Math.sin(now)*speed*kept;k.vz=-Math.cos(now)*speed*kept
  }
  if(forward>0&&k.vx*fx+k.vz*fz<ice.top){k.vx+=fx*ice.push*forward*dt;k.vz+=fz*ice.push*forward*dt}
  if(side){k.vx+=rx*ice.push*ice.side*side*dt;k.vz+=rz*ice.push*ice.side*side*dt}
  const v=Math.hypot(k.vx,k.vz),slow=v>0?Math.max(0,v-(forward<0?ice.brake*dt:0))*Math.exp(-ice.friction*dt)/v:0
  k.vx*=slow;k.vz*=slow
  k.x+=k.vx*dt;k.z+=k.vz*dt
  // Sideways pull: speed times the turn rate, like a car's lateral g.
  const pull=Math.hypot(k.vx,k.vz)*Math.abs(turn)/dt
  const fell=pull>ice.hard&&rnd()<ice.risk*(pull-ice.hard)/ice.hard*dt
  if(fell){k.vx*=.6;k.vz*=.6}
  return {fell,pull}
}
// After a fall the body slides on and slows faster than the blades would.
export function sprawl(k,dt){const f=Math.exp(-1.6*dt);k.vx*=f;k.vz*=f;k.x+=k.vx*dt;k.z+=k.vz*dt}
// The boards bounce a skater back; the gate lets one out. Returns 'out' when off the ice through the gate.
export function boards(k){
  let [u,v]=local(k.x,k.z)
  const hw=rink.w/2-.35,hl=rink.l/2-.35
  if(u< -hw&&Math.abs(v)<rink.gate-.3)return u< -rink.w/2-.2?'out':''
  let vu=k.vx*c-k.vz*s,vv=k.vz*c+k.vx*s,hit=false
  if(Math.abs(u)>hw){u=Math.sign(u)*hw;if(vu*u>0)vu=-vu*ice.bounce;hit=true}
  if(Math.abs(v)>hl){v=Math.sign(v)*hl;if(vv*v>0)vv=-vv*ice.bounce;hit=true}
  if(!hit)return ''
  const q=world(u,v);k.x=q.x;k.z=q.z
  k.vx=vu*c+vv*s;k.vz=vv*c-vu*s
  return 'board'
}

// The rink plays its own made-up disco, louder once the street lights come on.
export const bpm=124,stepSeconds=15/bpm
export const evening=minutes=>minutes>=17*60&&minutes<23*60
export function loudness(metres,minutes){
  const near=Math.max(0,Math.min(1,1-(metres-22)/110))
  return near*(evening(minutes)?1:.55)
}
// D major, a made-up four-bar turn: D A Bm G with a tune picked from the pentatonic by a fixed hash.
const chords=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],roots=[38,33,35,31],scale=[74,76,78,81,83,86]
const lead='x.x.x..x.x.xx.x.',bassline='x..x..x.x..x..x.'
const pick=(bar,step)=>((bar*7919+step*104729)>>>3)%scale.length
export function beat(n){
  const bar=Math.floor(n/16),step=((n%16)+16)%16,i=((bar%4)+4)%4,part=((bar%32)+32)%32,out=[]
  const drop=part>=24&&part<28 // a four-bar breakdown without drums
  if(!drop&&step%4===0)out.push({v:'kick',g:.9})
  if(!drop&&step%4===2)out.push({v:'hat',g:.22})
  if(!drop&&(step===4||step===12))out.push({v:'snare',g:.35})
  if(bassline[step]==='x')out.push({v:'bass',n:roots[i],d:2,g:drop?.25:.5})
  if(step===0)out.push({v:'pad',n:chords[i],d:16,g:.1})
  if(part>=8&&part<24&&lead[step]==='x')out.push({v:'pluck',n:scale[pick(bar%8,step)],d:2,g:.16})
  if(drop&&step%8===0)out.push({v:'whistle',n:scale[pick(bar,step)]-12,d:6,g:.08})
  return out
}
