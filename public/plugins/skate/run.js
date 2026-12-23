export const tricks={KeyQ:'Kickflip',KeyF:'360 shove-it',KeyE:'Heelflip',KeyR:'360 flip'}
// B968: how the board turns in each: round its length (z), flat round itself (y), or both.
export const turns={KeyQ:{z:1},KeyF:{y:1},KeyE:{z:-1},KeyR:{y:1,z:1}}
export const slope=.31
export const floor=z=>.16+Math.max(0,4-Math.abs(z))*slope
export const rider=x=>({x,y:floor(14),z:14,speed:0,vy:0,flight:null})
const clamp=(v,n)=>Math.max(-n,Math.min(n,v))

export function jump(s,ramp=false){
  if(s.flight)return
  s.vy=ramp?9:7.6
  s.flight={ramp,age:0,moves:[],until:0,speed:Math.abs(s.speed)}
}
export function trick(f,key){
  if(!f||!Object.hasOwn(tricks,key)||f.moves.includes(key))return false
  f.moves.push(key)
  f.until=Math.max(f.age,f.until)+.32
  return true
}
export function ride(s,dt,yaw,throttle){
  const old=s.z
  if(!s.flight){
    const braking=throttle*s.speed<0
    const target=throttle>0?12:throttle<0?-5:0
    const rate=braking?20:throttle?10:1.55
    s.speed+=clamp(target-s.speed,rate*dt)
  }
  s.x-=Math.sin(yaw)*s.speed*dt
  s.z-=Math.cos(yaw)*s.speed*dt
  if(Math.abs(s.x)>14.4||Math.abs(s.z)>21.4){
    s.x=clamp(s.x,14.4);s.z=clamp(s.z,21.4);s.speed=0
    if(s.flight)s.flight.bail=true
  }
  if(!s.flight&&old*s.z<=0&&Math.abs(old-s.z)>5*dt){
    s.y=floor(0)
    jump(s,true)
  }
  const f=s.flight
  if(!f){s.y=floor(s.z);return}
  f.age+=dt
  s.y+=dt*(s.vy-9*dt)
  s.vy-=18*dt
  if(s.y>floor(s.z))return
  s.y=floor(s.z);s.vy=0;s.flight=null
  if(f.bail||f.age<f.until){s.speed*=.3;return {points:0,label:'Kukkusid'}}
  const base=(f.ramp?100:50)+f.moves.length*100
  return {points:base*Math.max(1,f.moves.length),label:[f.ramp?'Ramp':'Ollie',...f.moves.map(k=>tricks[k])].join(' + '),moves:f.moves,speed:f.speed}
}

// B968: what a landing is worth in the round. The same trick again brings half each time until another one is landed on
// the move; different tricks in a row make a streak that adds a quarter each, up to double. A trick from a standstill
// brings a quarter and restores nothing. A fall, a repeat or standing still for `pause` seconds ends the streak.
export const goal=5000,rolling=3,pause=2.5
export const tally=()=>({seen:{},last:'',streak:0,still:0})
export const times=streak=>1+.25*Math.min(4,Math.max(0,streak-1))
export function land(t,{points,moves=[],speed=0}){
  if(!points){t.streak=0;return {points:0}}
  const trick=[...moves].sort().join(),again=t.seen[trick]||0,moving=speed>=rolling
  if(moving)t.seen={[trick]:again}
  t.seen[trick]=again+1
  if(!moving||again)t.streak=0
  else if(trick)t.streak++
  t.last=trick
  return {points:Math.round(points*.5**again*(moving?1:.25)*times(t.streak)),again,moving}
}
// True once when standing still has just ended a streak.
export function rest(t,s,dt){
  t.still=s.flight||Math.abs(s.speed)>1?0:t.still+dt
  if(t.still<pause||!t.streak)return false
  t.streak=0;return true
}
