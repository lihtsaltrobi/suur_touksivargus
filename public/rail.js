import {project} from './projection.js'
import {group,box,cyl,sign,ink,white,batch} from './art.js'

// Boarding points 3.6 m beside the nearest OSM rail, and platform heading.
export const stops=[
  ['Tallinn',24.7369256,59.4402697,0.57954],
  ['Tartu',26.7066249,58.3736865,2.3076],
  ['Narva',28.1990496,59.3684526,-0.36083],
  ['Viljandi',25.5735887,58.3575062,-2.03132],
  ['Aegviidu',25.612795,59.2853405,2.55543],
  ['Elva',26.4222749,58.2248388,-1.87119],
  ['Jõgeva',26.3998236,58.7476313,-1.16029],
  ['Jõhvi',27.4036796,59.3556758,3.13397],
  ['Keila',24.4159595,59.3060886,-3.11486],
  ['Koidula',27.5720961,57.8369178,-3.00349],
  ['Paldiski',24.0599858,59.344532,2.34979],
  ['Põlva',27.0912359,58.0699998,2.65398],
  ['Rakvere',26.3653597,59.357781,-2.88723],
  ['Rapla',24.8327571,58.9936039,-0.97807],
  ['Tapa',25.9611607,59.2654657,-2.95006],
  ['Turba',24.241447,59.0764423,-2.64421],
  ['Türi',25.4241895,58.8048824,-0.05153],
  ['Valga',26.0530506,57.774184,-2.94072]
].map(([name,lon,lat,a])=>{
  const [x,z]=project([lon,lat])
  return {x,z,a,name,label:name==='Tallinn'?'Balti jaam':name}
})
export function nearby(x,z,r){
  return stops.find(s=>Math.abs(s.x-x)<r&&Math.abs(s.z-z)<r&&Math.hypot(s.x-x,s.z-z)<r)
}


export function arrival({x,z,a},id){
  const shift=(id%5-2)*.82
  return {x:x+shift*Math.cos(a),z:z-shift*Math.sin(a),a}
}

// The same route and server time drive the train on every client. Sample
// both wheelsets so the carriage turns gradually through a bend.
export function shuttle(line){
  const lengths=[0]
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1]
    lengths.push(lengths[i-1]+Math.hypot(line[i][0]-x,line[i][1]-z))
  }
  function at(d){
    let i=1
    while(i<line.length-1&&lengths[i]<d)i++
    const f=(d-lengths[i-1])/(lengths[i]-lengths[i-1])
    const [x,z]=line[i-1]
    return [x+f*(line[i][0]-x),z+f*(line[i][1]-z)]
  }
  return (time,offset=0)=>{
    const phase=time%48
    const f=Math.max(0,Math.min(1,(phase<26?phase-10:46-phase)/16))
    const d=26.5+offset+Math.min(141,lengths.at(-1)-50)*(.5-.5*Math.cos(Math.PI*f))
    const [x,z]=at(d-4.5),[u,v]=at(d+4.5)
    return {x:(x+u)/2,z:(z+v)/2,a:Math.atan2(v-z,x-u)}
  }
}

export function terminalTrack(rails){
  const {x,z,a}=stops[0],tx=x-3.6*Math.sin(a),tz=z-3.6*Math.cos(a)
  return rails.find(line=>{
    if(line.length<2)return false
    const [u,v]=line[0]
    return Math.hypot(u-26.5*Math.cos(a)-tx,v+26.5*Math.sin(a)-tz)<.5
  })
}

function carriage(train){
  const orange=0xff6419,glass=0x294158
  for(const d of [-1,1]){
    for(const i of [-5,-3.9,3.9,5])cyl(train,ink,i,.49,d*.92,.84,.19,.84).rotation.x=Math.PI/2
    box(train,orange,d*6.28,1.67,0,1.1,2.1,2.58).rotation.z=d*.22
    // Front glass follows the rake of the cab, outside the nose panel.
    box(train,glass,d*6.721,2.27,0,.145,1.064,2.465).rotation.z=d*.22
    box(train,ink,d*6.81,2.27,0,.045,1.066,.062).rotation.z=d*.22
    box(train,ink,d*6.927,.823,0,.25,.325,2.623)
    box(train,0x596378,d*7.064,.763,0,.22,.21,.56)
    box(train,ink,d*4.44,.563,0,2.32,.314,2.057)
    box(train,0xb7cbd4,d*3.93,3.54,0,2.53,.145,1.53)
    for(const side of [-1,1]){
      box(train,ink,d*3.617,2.284,side*1.371,5.301,1.23,.026)
      box(train,0xb0d5df,d*3.514,2.655,side*1.407,4.432,.064,.021)
      box(train,white,d*3.686,1.461,side*1.369,5.04,.119,.034)
      box(train,0x444a5a,d*3.653,.745,side*1.364,5.07,.293,.051)
      box(train,0xffc72b,d*.54,.715,side*1.42,1.04,.107,.116)
      box(train,white,d*.151,1.368,side*1.424,.076,.385,.053)
    }
    for(const side of [-1,1])box(train,white,d*6.966,1.24,side*.89,.12,.19,.45)
    for(let i=0;i<3;i++)box(train,glass,d*(2+i*1.52),2.29,0,1.38,1.13,2.79)
    box(train,ink,d*.54,1.84,0,1.055,2.48,2.81)
    box(train,0x88c8df,d*.54,2.24,0,.84,1.35,2.85)
  }
  box(train,orange,0,1.96,0,12.42,2.75,2.72)
  box(train,white,0,3.39,0,12.5,.19,2.64)
  box(train,ink,0,3.57,0,4,.24,1.77)
}

export function platform(t,solid,heightAt){
  const stop=stops.find(s=>Math.round(s.x/300)*300===t.x&&Math.round(s.z/300)*300===t.z)
  if(!stop)return
  const {x,z,label,a}=stop,y=t.height(x,z),g=group(t.g,x,y,z,a)
  const tx=x-3.6*Math.sin(a),tz=z-3.6*Math.cos(a)
  // The terminal track runs southwest from the buffers at Balti jaam.
  const line=stop===stops[0]&&terminalTrack(t.rails)
  if(line){
    const sample=shuttle(line)
    for(const offset of [0,14.4]){
      const car=group(t.dynamic),wall=solid(tx,tz,14,2.85,y+3.65,a)
      car.name='balti-train'
      carriage(car);batch(car)
      t.solids.push(wall)
      t.traffic.push(time=>{
        const q=sample(time,offset),h=heightAt(q.x,q.z)
        car.position.set(q.x,h,q.z);car.rotation.y=q.a
        Object.assign(wall,q,{h:h+3.65,c:Math.cos(q.a),s:Math.sin(q.a)})
      })
    }
  }else{
    carriage(group(g,0,0,-3.6))
    t.solids.push(solid(tx,tz,13.8,2.85,y+3.65,a))
  }
  // At Balti jaam the full platforms come from balta.js.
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
  if(!house)return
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
