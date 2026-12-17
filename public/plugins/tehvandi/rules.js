// Distances run down the hill, with the lip at 0. Metres, seconds.
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
export const ramp=s=>62-.16*s+.0058*s*s
export const hill=s=>s<85?59-.24*s-.003*s*s:Math.max(0,16.925-.75*(s-85)+.00831*(s-85)**2)*(s<130?1:0)
export const slope=s=>Math.atan((s<0?ramp(s+.1)-ramp(s):hill(s+.1)-hill(s))*10)
export const windAt=time=>Math.round(22*Math.sin(Math.floor(time/30000)*12.75))/10
export const fresh=wind=>({stage:'ready',s:-62,y:ramp(-62),speed:0,vy:0,wind,lean:0,effort:null,landing:null,time:0,error:0})
export const target=j=>.2+j.wind*.18+.28*Math.sin(j.time*1.6)
export const gap=j=>j.y-hill(j.s)
export function press(j){
  if(j.stage==='ready')j.stage='run'
  else if(j.stage==='run'&&j.effort==null)j.effort=clamp(1-Math.abs(j.s+2.2)/5.5,0,1)
  else if(j.stage==='air'&&j.s>12&&j.landing==null)j.landing=gap(j)
}
function tick(j,dt,control){
  if(j.stage==='run'){
    j.speed+=dt*(-9.81*Math.sin(slope(j.s))-.002*j.speed**2)
    j.s=Math.min(0,j.s+dt*j.speed*Math.cos(slope(j.s)))
    j.y=ramp(j.s)
    if(j.s===0){
      j.stage='air'
      j.vy=-.16*j.speed+3.45*(j.effort||0)
    }
  }else if(j.stage==='air'){
    j.time+=dt
    j.lean=clamp(j.lean+control*dt*1.35,-1,1)
    const error=Math.abs(j.lean-target(j))
    j.error+=error*dt
    const lift=clamp(1-.8*error,0,1)*(j.landing==null?1:.28)
    j.vy+=dt*(-9.81+lift*(j.speed+j.wind)**2*.0066)
    j.speed-=dt*(.24+.38*error)
    j.s+=dt*j.speed;j.y+=dt*j.vy
    if(gap(j)<=0){
      j.stage='out';j.y=hill(j.s)
      const metres=Math.round(Math.hypot(j.s,62-j.y)*2)/2
      const telemark=j.landing!=null&&j.landing>.4&&j.landing<5
      const style=Math.round(10*clamp(6*(j.effort||0)+8*(1-j.error/j.time)+(telemark?6:0),0,20))/10
      const points=Math.round(10*Math.max(0,60+2*(metres-90)+3*style-2*j.wind))/10
      j.result={metres,style,points,telemark}
    }
  }else if(j.stage==='out'){
    j.speed=Math.max(0,j.speed-5*dt)
    j.s+=dt*j.speed;j.y=hill(j.s)
    if(!j.speed)j.stage='done'
  }
}
export function step(j,dt,control){
  for(let t=dt;t>0;t-=1/120)tick(j,Math.min(1/120,t),control)
}
export function leaders(rows,add){
  const valid=Array.isArray(rows)?rows.filter(r=>typeof r?.name==='string'&&Number.isFinite(r.points)&&Number.isFinite(r.metres)):[]
  if(add)valid.push(add)
  const best=new Map()
  for(const r of valid.sort((a,b)=>b.points-a.points))if(!best.has(r.name))best.set(r.name,r)
  return [...best.values()].slice(0,8)
}