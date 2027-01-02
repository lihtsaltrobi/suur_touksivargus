import {board} from './boards.js'
import {group,box,sign,white} from './art.js'
import {replaced as modelled} from './jogeva-rules.js'
import {replaced as tartuJaam} from './tartu-jaam-rules.js'

export {stops,second,nearby} from './rail-stops.js'
import {stops,second} from './rail-stops.js'
import {topAt,nearAt,farAt,shelterAt,toWorld,DEEP} from './platform-rules.js'
import {platforms} from './platform-art.js'

// B1813: v, how far towards the track one stands where the platform is a narrow island (rail-stops.js).
export function arrival({x,z,a,v=0},id){
  const shift=(id%5-2)*.82
  return {x:x+shift*Math.cos(a)+v*Math.sin(a),z:z-shift*Math.sin(a)+v*Math.cos(a),a}
}

export {reach} from './platform-rules.js'
export function platform(t,solid){
  for(const stop of [...stops,...second])if(Math.round(stop.x/300)*300===t.x&&Math.round(stop.z/300)*300===t.z)standing(t,stop,solid)
}
function standing(t,stop,solid){
  // B1438: the Vikerrong trains call here now, so no carriage waits on the track. At Balti jaam the full platforms come from balta.js.
  // B1813: the platform is one plane over the rails with ramps and stairs (platform-rules.js), what stands on it on that plane.
  const {x,z,label,a}=stop,deck=stop!==stops[0]&&t.decks?.find(d=>d.id===stop.name),y=deck?topAt(deck,0):t.height(x,z),g=group(t.g,x,y,z,a)
  if(deck){platforms(t,[deck]);station(t,g,stop,deck,solid)}
  // B2444: a post on the platform; its name is on the shelter and at both ends, and where there is no platform on the post too.
  const call=stop.halt||!second.includes(stop)
  if(call||!deck){
    if(call)board(g,'RONG',2.2,3.05,0,1.5,.42,'#ff681e','#172233',{post:'one',wood:0x3c4a57})
    if(!deck)board(g,label,2.2,call?2.48:3.05,0,2.4,.46,'#172233','#ffffff',{post:'one',wood:0x3c4a57})
    const [X,Z]=toWorld({x,z,a},2.2,-.08);t.solids.push(solid(X,Z,.14,.14,y+3.2,a))
  }
}

// A shelter with the station name, name boards at both platform ends and, where OSM maps a
// station house, the name on its wall facing the platform.
function station(t,g,{x,z,a,label},deck,solid){
  const L=deck.u1-deck.u0,sx=shelterAt(deck),glass=0x9fc6d8,frame=0x3c4a57,up=u=>deck.k*u,y=topAt(deck,sx)
  // B1813: on an island between two tracks all of it stands further in.
  // B2160: on a broad one between two tracks it stands in the middle, with room on both sides.
  const back=u=>{const v=Math.min(...[-3,0,3].map(d=>farAt(deck,u+d)))-DEEP;return v>0?v/2:v},by=back(sx)
  const wide=Math.min(...[-3,0,3].map(d=>farAt(deck,sx+d)-nearAt(deck,sx+d)))>=2.6 // else no room for it
  const shelter=group(wide?g:group(t.g).removeFromParent(),sx,up(sx),by)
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
  // B2260: whatever stands on the platform stops who walks into it: the shelter's back, its two glass sides and its bench, the boards' posts.
  const stands=(u,v,w,d,top)=>{const [X,Z]=toWorld({x,z,a},u,v);t.solids.push(solid(X,Z,w,d,top,a))}
  if(wide){
    stands(sx,1.85+by,6.2,.3,y+2.6);stands(sx,1.5+by,4.6,.5,y+.52)
    for(const d of [-1,1])stands(sx+d*3.05,1+by,.12,1.7,y+2.5)
  }
  for(const u of [deck.u0+1,deck.u1-1]){
    const v=1.6+back(u)
    box(g,frame,u,1.3+up(u),v,.12,2.6,.12);stands(u,v,.12,.12,topAt(deck,u)+2.6)
    {const o=group(g,0,up(u));board(o,label,u,2.9,v,2.8,.6,'#172233','#ffffff',{post:'',wood:frame}).name='station-board'}
  }
  const house=second.some(s=>s.name===deck.id)?null:t.station?.house // B1875: the name is on it by the first platform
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
