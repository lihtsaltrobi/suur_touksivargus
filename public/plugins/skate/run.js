export const tricks={KeyQ:'Kickflip',KeyF:'360 shove-it'}
export const slope=.31
export const floor=z=>.16+Math.max(0,4-Math.abs(z))*slope
export const rider=x=>({x,y:floor(14),z:14,speed:0,vy:0,flight:null})
const clamp=(v,n)=>Math.max(-n,Math.min(n,v))

export function jump(s,ramp=false){
  if(s.flight)return
  s.vy=ramp?9:7.6
  s.flight={ramp,age:0,moves:[],until:0}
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
  if(f.bail||f.age<f.until){s.speed*=.3;return {points:0,label:'Bail'}}
  const base=(f.ramp?100:50)+f.moves.length*100
  return {points:base*Math.max(1,f.moves.length),label:[f.ramp?'Ramp':'Ollie',...f.moves.map(k=>tricks[k])].join(' + ')}
}