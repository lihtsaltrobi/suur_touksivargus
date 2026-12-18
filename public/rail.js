import {group,box,sign,white} from './art.js'
import {replaced as modelled} from './jogeva-rules.js'
import {replaced as tartuJaam} from './tartu-jaam-rules.js'

export {stops,nearby} from './rail-stops.js'
import {stops} from './rail-stops.js'

export function arrival({x,z,a},id){
  const shift=(id%5-2)*.82
  return {x:x+shift*Math.cos(a),z:z-shift*Math.sin(a),a}
}

export function platform(t,solid){
  const stop=stops.find(s=>Math.round(s.x/300)*300===t.x&&Math.round(s.z/300)*300===t.z)
  if(!stop)return
  const {x,z,label,a}=stop,y=t.height(x,z),g=group(t.g,x,y,z,a)
  // B1438: the Vikerrong trains call here now, so no carriage waits on the track. At Balti jaam the full platforms come from balta.js.
  const L=stop===stops[0]?16:reach(t.rails,stop,t.station?.platform||16)
  if(stop!==stops[0]){
    box(g,0xb7b2aa,0,-.21,0,L,.68,4.2)
    box(g,0xffbd22,0,.14,-1.7,L,.03,.19)
    station(t,g,stop,L,solid)
  }
  t.solids.push(solid(x,z,L,4.2,y+.13,a))
  sign(g,label,0,3.97,-2.14,4.1,.78,'#172233','#fff',true)
  sign(g,'RONG',0,4.65,-2.14,2.27,.64,'#ff681e','#172233',true)
}

// B908: how far the platform can run along the stop's heading before the mapped track bends
// more than 0.7 m away from it. want is the mapped platform length; 16 m is the least.
export function reach(rails,{x,z,a},want){
  const tx=x-3.6*Math.sin(a),tz=z-3.6*Math.cos(a),c=Math.cos(a),s=Math.sin(a)
  const off=(u,v)=>Math.min(Infinity,...rails.flatMap(line=>line.slice(1).map(([p,q],k)=>{
    const [m,n]=line[k],dx=p-m,dz=q-n,f=Math.max(0,Math.min(1,((u-m)*dx+(v-n)*dz)/(dx*dx+dz*dz||1)))
    return Math.hypot(m+f*dx-u,n+f*dz-v)
  })))
  for(let L=Math.min(Math.round(want),120);L>16;L-=4){
    let ok=true
    for(let d=-L/2;d<=L/2&&ok;d+=2)ok=off(tx+d*c,tz-d*s)<.7
    if(ok)return L
  }
  return 16
}
// A shelter with the station name, name boards at both platform ends and, where OSM maps a
// station house, the name on its wall facing the platform.
function station(t,g,{x,z,a,label},L,solid){
  const sx=Math.max(4.6,L/4),glass=0x9fc6d8,frame=0x3c4a57,y=t.height(x,z)
  const shelter=group(g,sx,0,0)
  shelter.name='station-shelter'
  box(shelter,frame,0,1.25,1.85,6.2,2.5,.12)
  box(shelter,glass,0,1.35,1.78,5.9,2,.05)
  for(const d of [-1,1]){
    box(shelter,glass,d*3.05,1.35,1,.05,2,1.6)
    box(shelter,frame,d*3.05,1.25,.2,.12,2.5,.12)
  }
  box(shelter,frame,0,2.56,.95,6.6,.14,2.3)
  box(shelter,0x7a5236,0,.48,1.45,4.6,.08,.5)
  for(const dx of [-2,-1,0,1,2]){
    box(shelter,frame,dx,.29,1.45,.091,.37,.325)
    box(shelter,frame,dx,1.343,1.715,.045,2.23,.043)
  }
  for(const h of [.706,.88])box(shelter,0x976440,0,h,1.667,4.6,.139,.068)
  for(const dx of [-2.57,2.57]){
    box(shelter,frame,dx,1.58,1.681,.69,.879,.064)
    box(shelter,white,dx,1.56,1.641,.592,.714,.021)
    for(let i=0;i<5;i++)box(shelter,i?frame:0xfa8435,dx,1.796-.121*i,1.62,.47,.043,.027)
    box(shelter,0xffedb5,dx,2.459,.944,.257,.075,1.605)
  }
  box(shelter,0xffae33,0,2.575,-.219,6.6,.084,.042)
  sign(shelter,label,0,2.92,-.2,4.6,.62,'#172233','#fff').rotation.y=Math.PI
  sign(shelter,label,0,2.92,2.1,4.6,.62,'#172233','#fff')
  const c=Math.cos(a),s=Math.sin(a)
  t.solids.push(solid(x+sx*c+1.85*s,z-sx*s+1.85*c,6.2,.3,y+2.6,a))
  for(const d of [-1,1]){
    box(g,frame,d*(L/2-1),1.3,1.6,.12,2.6,.12)
    sign(g,label,d*(L/2-1),2.9,1.6,2.8,.6,'#172233','#fff',true).name='station-board'
  }
  const house=t.station?.house
  // B1431: a house built by hand carries its own name board (B1612: Tartu's too).
  if(!house||modelled(house.line)||tartuJaam(house.line))return
  // The footprint edge nearest the stop, its outward normal and the ground there.
  let best
  for(let i=1;i<house.line.length;i++){
    const [p,q]=house.line[i-1],[u,v]=house.line[i],len=Math.hypot(u-p,v-q)
    if(len<3)continue
    const mx=(p+u)/2,mz=(q+v)/2,d=Math.hypot(mx-x,mz-z)
    if(!best||d<best.d)best={d,mx,mz,nx:(v-q)/len,nz:-(u-p)/len,len}
  }
  if(!best)return
  const cx=house.line.reduce((s,p)=>s+p[0],0)/house.line.length,cz=house.line.reduce((s,p)=>s+p[1],0)/house.line.length
  if((best.mx-cx)*best.nx+(best.mz-cz)*best.nz<0){best.nx*=-1;best.nz*=-1}
  const block=(t.blocks||[]).find(b=>b.line.some(([u,v])=>Math.hypot(u-best.mx,v-best.mz)<best.len))
  const h=Math.max(3.2,Math.min((block?.h||6.4)-.9,5.2)),gy=t.height(best.mx,best.mz)
  const plate=sign(t.g,(house.name||label).toUpperCase(),best.mx+best.nx*.12,gy+h,best.mz+best.nz*.12,Math.min(best.len-1,7),.9,'#f4efe2','#172233')
  plate.rotation.y=Math.atan2(best.nx,best.nz)
  plate.name='station-house-sign'
}
