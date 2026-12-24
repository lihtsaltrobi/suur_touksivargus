// B1407: inside Tallinna bussijaam. The main door on Odra and three glass doors from the platforms lead into
// the waiting hall (busstation-hall-rules.js): ticket machines and the Kassa by the street door, the big
// departures board over the seats with the coaches' real next departures, the Ootepaus kiosk and café, the WC,
// and through the glass the platforms with coaches at their bays. Walking into a door goes out through it.
import {T,box,group,sign,batch,figure} from './art.js'
import {hall,street,gates,furniture,spots,spotAt,doorAt,board,wc,departures,bayStop,toWorld as roomToWorld} from './busstation-hall-rules.js'
import {bays,canopy,platform,within} from './busstation-rules.js'
import {build as coach} from './coach-art.js'
import {shopOf} from './shop-rules.js'
import {onCounter} from './shops.js'
import {lay} from './counter-goods.js'
import {station} from './busstation.js'
import {solid} from './city.js'
import {enter,exit} from './rooms.js'
import {toast} from './hud.js'
import {G,onPrompt,testApi,ask,p,w,ui,town,distance} from './game.js'
import {releaseMouse} from './input.js'
import {place} from './furniture-model.js'
import {counter,shelves,wares} from './furniture-set.js'

const ID='busstation-hall',orange=0xf2601b,black=0x1c1f22,frame=0x2a2f35,render=0xeceae4
let world=null,drawn='',boardMap=null
const bayLabel=b=>'PERROONID '+b.join('–')
// Glass of its own, see-through: batch() would merge a box into the opaque instanced parts.
let glassMat=null
function pane(g,x,y,z,w,h,d){
  glassMat=glassMat||new T.MeshStandardMaterial({color:0xcfe3ec,transparent:true,opacity:.22,roughness:.1,depthWrite:false})
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),glassMat);m.position.set(x,y,z);m.userData.tileGeometry=true;g.add(m);return m
}
// The tiles of the floor and the light grey ceiling, drawn once.
let floorMap=null
function tiles(){
  if(floorMap)return floorMap
  const c=document.createElement('canvas');c.width=c.height=128
  const x=c.getContext('2d');x.fillStyle='#cfccc6';x.fillRect(0,0,128,128)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.fillStyle=(i*3+j*5)%7===0?'#bdb9b2':(i+j)%2?'#d6d3cd':'#c9c5bf';x.fillRect(i*32+1,j*32+1,30,30)}
  floorMap=new T.CanvasTexture(c);floorMap.colorSpace=T.SRGBColorSpace;floorMap.wrapS=floorMap.wrapT=T.RepeatWrapping;floorMap.anisotropy=4
  return floorMap
}
function plane(g,map,x,y,z,w,d,rx,repeat,roughness=.85){
  const m=map.clone();m.needsUpdate=true;m.repeat.set(w/repeat,d/repeat)
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map:m,roughness}))
  mesh.rotation.x=rx;mesh.position.set(x,y,z);mesh.receiveShadow=true;g.add(mesh);return mesh
}
// The departures board: time, destination, operator, bay and a remark, nine rows, the clock in the corner.
function drawBoard(list,now){
  const c=boardMap.image,x=c.getContext('2d'),W=c.width,H=c.height
  x.fillStyle='#0b0d10';x.fillRect(0,0,W,H)
  x.fillStyle='#f2601b';x.fillRect(0,0,W,58)
  x.textBaseline='middle';x.fillStyle='#fff';x.font='900 34px DM, Arial';x.fillText('VÄLJUVAD BUSSID',20,30)
  x.textAlign='right';x.font='800 32px DM, Arial';x.fillText(now,W-20,30);x.textAlign='left'
  x.fillStyle='#8c9196';x.font='700 17px DM, Arial'
  for(const [t,u] of [['AEG',20],['SIHTKOHT',125],['VEDAJA',420],['PERROON',705],['MÄRKUS',850]])x.fillText(t,u,76)
  x.font='800 25px DM, Arial'
  list.forEach((d,i)=>{
    const y=106+i*32
    if(i%2){x.fillStyle='#14171c';x.fillRect(0,y-16,W,32)}
    x.fillStyle='#ffb347';x.fillText(d.time,20,y)
    x.fillStyle='#f4f4f0';x.fillText(d.to.toUpperCase(),125,y,280)
    x.fillStyle='#c9ccd0';x.fillText(d.company,420,y,270)
    x.fillStyle='#ff7a2a';x.textAlign='center';x.fillText(String(d.bay),750,y);x.textAlign='left'
    x.fillStyle=d.status==='PARDALE'?'#7ee06a':'#ffd34a';x.fillText(d.status,850,y,160)
  })
  if(!list.length){x.fillStyle='#8c9196';x.fillText('Ootame sõiduplaani…',20,130)}
  boardMap.needsUpdate=true
}
const clock=()=>town.transit?.clock?.()
const list=()=>{const now=clock();return now==null?[]:departures(town.transit.network?.routes,now)}
function refresh(){
  const now=clock(),l=list(),text=JSON.stringify(l)+(now!=null?Math.floor(now/60):'')
  if(text===drawn||!boardMap)return
  drawn=text;drawBoard(l,now!=null?new Intl.DateTimeFormat('et-EE',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(now*1000)):'')
}
function screen(g,x,y,z,a,w,h,sides=1){
  const s=group(g,x,y,z,a)
  box(s,black,0,0,-.05,w+.2,h+.2,.1)
  for(let k=0;k<sides;k++){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:boardMap}))
    m.userData.own=m.userData.sharedMap=true;m.rotation.y=k?Math.PI:0;m.position.z=k?-.11:.01;s.add(m)
  }
  return s
}
// Orange seats in pairs of rows back to back on a grey beam.
function seats(g,f){
  let n=0
  for(let u=-f.w/2+.3;u<f.w/2-.2;u+=.58,n++){
    place(g,'seats',{x:f.x+u,z:f.z,colours:{seat:orange,metal:0x5b6068}})
    if(n%3===1)place(g,'seatfoot',{x:f.x+u,z:f.z,colours:{metal:0x5b6068}})
  }
}
function table(g,f){
  place(g,'cafetable',{x:f.x,z:f.z,scale:[.72,1.005,.8],colours:{edge:0x9a9fa5,iron:frame}})
  for(const d of [-1,1])place(g,'shellchair',{x:f.x+d*.75,z:f.z,a:-d*Math.PI/2,colours:{seat:orange,metal:frame}})
}
// The platforms seen through the glass: paving under the roof, columns, bays and three coaches.
function platforms(g){
  const z0=hall.z0,L=hall.x1-hall.x0+80
  box(g,0xa9a49c,0,-.05,z0-4,L,.1,8)
  box(g,0x55585c,0,-.25,z0-40,L+40,.1,64)
  box(g,0x44484d,0,4.6,z0-4,L,.4,8);box(g,0xb98450,0,4.38,z0-4,L,.05,8);box(g,orange,0,4.6,z0-8.02,L,.45,.06)
  for(let x=-44;x<50;x+=8)box(g,black,x,2.2,z0-7,.45,4.4,.45)
  for(const s of [6,17,28]){const x=s-platform.l/2;box(g,orange,x,.45,z0-1.6,1.9,.08,.45);box(g,orange,x,.8,z0-1.4,1.9,.55,.06)}
  const local=(wx,wz)=>{const ux=wx-platform.x,uz=wz-platform.z;return {x:ux*platform.dx+uz*platform.dz-platform.l/2,z:z0-(ux*platform.nx+uz*platform.nz)}}
  for(const b of bays){
    const q=local(b.x,b.z),e=local(b.x+b.dx,b.z+b.dz),dx=e.x-q.x,dz=e.z-q.z
    if(q.z<z0-30||Math.abs(q.x)>60)continue
    const post=group(g,q.x-dx*1.3,0,q.z-dz*1.3,Math.atan2(dx,dz))
    box(post,black,0,1.6,0,.1,3.2,.1);sign(post,String(b.n),0,2.85,-.06,.62,.62,'#f2601b','#ffffff').rotation.y=Math.PI
    // Coaches at three of the bays, backed up to the platform as in the yard, in their operator's colours.
    const ref={9:'KT',7:'IT',5:'SK'}[b.n]
    if(ref){const c=coach(g,ref,{KT:'Tartu',IT:'Narva',SK:'Rakvere'}[ref]);c.position.set(q.x+dx*7.2,0,q.z+dz*7.2);c.rotation.y=Math.atan2(dx,dz)+Math.PI}
  }
}
function build(v){
  const g=v.root,{x0,x1,z0,z1,h}=hall,cx=(x0+x1)/2,L=x1-x0,D=z1-z0
  boardMap=boardMap||Object.assign(new T.CanvasTexture(Object.assign(document.createElement('canvas'),{width:1024,height:384})),{colorSpace:T.SRGBColorSpace,anisotropy:4})
  drawn=''
  plane(g,tiles(),cx,.002,0,L,D,-Math.PI/2,2.4,.32);box(g,0x9a958d,cx,-.13,0,L+1,.24,D+1)
  box(g,0xf1f0ec,cx,h+.05,0,L+1,.1,D+1)
  for(let x=x0+3;x<x1-1;x+=4)for(const z of [-3.5,0,3.5])box(g,0xffffff,x,h-.02,z,2.4,.04,.35)
  // The inner wall: white render with a grey band; the end walls; the glass to the platforms.
  v.wall(cx,z1,L,.4,h,render);box(g,0x9a9fa5,cx,h-.5,z1-.21,L,.8,.02)
  v.wall(x0,0,.4,D,h,render);v.wall(x1,0,.4,D,h,render)
  v.solids.push(solid(cx,z0,L,.3,h))
  box(g,frame,cx,.2,z0,L,.4,.2);pane(g,cx,2.2,z0,L,3.6,.05)
  box(g,frame,cx,4.1,z0,L,.4,.2)
  for(let x=x0+2.4;x<x1;x+=2.4)if(!gates.some(q=>Math.abs(x-q.x)<1.3))box(g,frame,x,2.2,z0,.1,3.6,.14)
  for(const q of gates){
    box(g,frame,q.x,3.75,z0,q.w+.4,.3,.26);for(const d of [-1,1])box(g,frame,q.x+d*(q.w/2+.05),1.95,z0,.12,3.9,.24)
    for(const d of [-1,1]){pane(g,q.x+d*q.w/4,1.4,z0+.05,q.w/2-.06,2.7,.03);box(g,frame,q.x+d*q.w/4,.08,z0+.05,q.w/2-.06,.16,.06)}
    box(g,0xdddddd,q.x,1.1,z0+.08,.04,.3,.04)
    sign(g,bayLabel(q.bays)+' →',q.x,3.4,z0+.2,2.6,.44,'#f2601b','#ffffff')
  }
  sign(g,'VÄLJUVAD BUSSID · PERROONID 2–13',cx-4,4.15,z0+.16,7,.4,'#1c1f22','#ff7a2a')
  // The street door: glass double doors in the end wall, the stairs down to Odra beyond.
  const s=group(g,x0+.22,0,0,Math.PI/2)
  box(s,frame,0,1.55,0,street.w+.4,3.1,.08);for(const d of [-1,1])box(s,0x8fb4c6,d*street.w/4,1.4,.05,street.w/2-.08,2.7,.03)
  sign(s,'VÄLJAPÄÄS · ODRA TÄNAV',0,3.4,.06,3.4,.42,'#12565a','#ffffff')
  // Ticket machines, the Kassa with two windows and clerks, the PILETID sign.
  for(const f of furniture){
    v.solids.push(solid(f.x,f.z,f.w,f.d,f.h))
    if(f.kind==='machine'){
      place(g,'ticketmachine',{x:f.x,z:f.z,a:Math.PI,colours:{body:0x2e3f5c,head:orange}})
    }else if(f.kind==='kassa'){
      counter(g,f.x,f.z,f.w,f.d,f.h+.045,{a:Math.PI,body:0x8f5a32,top:0xf4f1ea,trim:orange,till:0})
      for(const d of [-1,1]){pane(g,f.x+d*1.5,1.85,f.z-.3,2.2,1.4,.03);const c=figure(g,d<0?1:3,{model:d<0?1:0,hair:d+2,skin:d+1});c.position.set(f.x+d*1.5,0,6.05)}
      sign(g,'KASSA · PILETID',f.x,3.25,z1-.24,4,.55,'#f2601b','#ffffff').rotation.y=Math.PI
    }else if(f.kind==='kiosk'){
      counter(g,f.x,f.z,f.w,f.d,f.h+.06,{a:Math.PI,body:0xf2b705,top:0x1d3f8f,trim:0x1d3f8f,till:1.6})
      const o=group(g,f.x,0,f.z,Math.PI);goods.kiosk=lay(o,shopOf('ootepaus').menu,{y:f.h+.06,z:.42,from:-1.6,to:1,most:.6});goods.kiosk.talk=group(o,-2.1,f.h+.15,.2)
      let n=0;const paints=[0xc8202a,0x2f7fd6,0xf2c230,0x3f9a4a,0xffffff]
      shelves(g,f.x,6.18,f.w-.4,2.4,.44,{a:Math.PI,levels:[.6,1.1,1.6,2.1],frame:0xd9dde2,back:0xf1f2f2,board:0xe9e6df,rail:0xf2b705,goods:wares(()=>(n=n*137%1009+7)%1009/1009,()=>paints[n++%5])})
      const c=figure(g,2,{model:1,hair:1,skin:0});c.position.set(f.x-1,0,5.95)
      sign(g,'OOTEPAUS · KIOSK',f.x,2.85,z1-.24,4.4,.6,'#1d3f8f','#ffd21a').rotation.y=Math.PI
    }else if(f.kind==='seats')seats(g,f)
    else if(f.kind==='screen'){pane(g,f.x,f.h/2,f.z,f.w,f.h,f.d);box(g,frame,f.x,f.h,f.z,.1,.08,f.d)}
    else if(f.kind==='cafe'){
      const bar=counter(g,f.x,f.z,f.d,f.w,f.h+.045,{a:-Math.PI/2,body:0x6a4a30,top:0xf4f1ea,trim:orange,till:-.5});place(bar,'coffee',{x:-1.6,y:f.h+.045})
      const o=group(g,f.x,0,f.z,-Math.PI/2);goods.cafe=lay(o,shopOf('ootepaus').menu,{y:f.h+.045,z:.42,from:.1,to:2.1,most:.5});goods.cafe.talk=group(o,-1,f.h+.15,.2)
      pane(g,f.x-.3,1.35,f.z+1.2,.4,.4,1.6)
      const c=figure(g,4,{model:0,hair:4,skin:3});c.position.set(25.5,0,.4);c.rotation.y=Math.PI/2
      sign(g,'OOTEPAUS · KOHVIK',x1-.22,3.1,0,4.6,.62,'#1d3f8f','#ffd21a').rotation.y=-Math.PI/2
    }else if(f.kind==='table')table(g,f)
  }
  // The WC door and its sign on the inner wall.
  box(g,0x5b6068,wc.x,1.1,z1-.22,wc.w,2.2,.06);box(g,0xd8d8d8,wc.x+.4,1.05,z1-.27,.06,.22,.05)
  sign(g,'WC',wc.x,2.55,z1-.25,.9,.5,'#12565a','#ffffff').rotation.y=Math.PI
  // The big board over the seats, and a smaller one by the street door facing whoever comes in.
  screen(g,board.x,board.y,board.z-.26,Math.PI,board.w,board.h)
  screen(g,x0+7,3.25,0,-Math.PI/2,2.9,1.09,2);box(g,black,x0+7,4.1,0,.04,.7,.04)
  // A few travellers waiting.
  for(const [x,z,a,k] of [[-6.4,2.6,Math.PI,0],[-4.2,3,Math.PI-.4,5],[-13,3.6,Math.PI,6],[3,-5.2,0,7],[19.5,-2.2,-1,3]]){
    const f=figure(g,k%4,{model:k%2,hair:k%5,skin:k%4});f.position.set(x,0,z);f.rotation.y=a
  }
  platforms(g)
  batch(g)
  refresh()
}
// Leaving through a door: back in the city at its outer side.
function leave(to){
  if(!world||world.going)return
  world.going=true
  const y=within(canopy,to.x,to.z)&&station.y!=null?station.y+.15:town.height(to.x,to.z)
  setTimeout(()=>{if(w.game?.id!==ID)return;w.back={x:to.x,y,z:to.z,a:to.a};exit()})
}
function tickets(title){
  releaseMouse()
  const l=list()
  ui.choose('Tallinna bussijaam · '+title,'Pilet maksab bussi uksel. Vali reis ja mine otse perroonile.',l.map(d=>[
    d.time+' · '+d.to+' · '+d.company+' · perroon '+d.bay+' · €'+d.fare+(d.status?' · '+d.status.toLowerCase():''),
    ()=>{if(p.room!==ID)return;toast('Perroon '+d.bay+' · '+d.company+' → '+d.to+' väljub '+d.time+' · pilet €'+d.fare+' bussi uksel');leave(bayStop(d.bay))}]),{here:true})
  if(!l.length)toast('Sõiduplaan alles laeb')
}
// B1972: the wares stand on the counter of the kiosk and of the café, each in its counter's own frame.
let goods={}
const kiosk=k=>()=>{let got=false;if(goods[k])onCounter({...shopOf('ootepaus'),here:()=>p.room===ID},(key,t,f)=>{got=ask(key,t,f)},goods[k]);return got}
const act={
  kassa:()=>ask('E','Kassa · reisid ja perroonid',()=>tickets('Kassa')),
  machine:()=>ask('E','Piletiautomaat',()=>tickets('Piletiautomaat')),
  kiosk:kiosk('kiosk'),
  cafe:kiosk('cafe'),
  wc:()=>ask('E','WC',()=>toast('WC · tasuta ja puhas. Käed pestud, buss ootab.')),
  board:()=>{const d=list()[0];return d&&ask('E','Järgmine: '+d.time+' '+d.to+' · perroon '+d.bay,()=>tickets('Väljumised'))}
}
function hallRoom(door){
  return {id:ID,manifest:{name:'Tallinna bussijaam',peaceful:true},
    enter(v){world=v;v.going=false;const at=door.inside;v.warp(at.x,at.z,at.a);build(v)},
    tick(){
      const {x,z}=world.p,d=doorAt(x,z)
      if(d)leave(d.leave)
      else{const s=spotAt(x,z);if(s)act[s.kind]()}
      refresh()
      return 'Tallinna bussijaam · ooteala · E kassas ja kioskis · uks perroonile või tänavale'
    },
    exit(){world=null;goods={}}
  }
}
// The doors from the city: the main one on Odra, and the glass ones on the platform.
const doors=[street,...gates]
onPrompt(166,()=>{
  if(w.game||p.ride||p.seat||p.carry||p.room!=='city'||station.y==null)return false
  const d=doors.find(q=>distance(q.at)<2.2)
  return !!d&&ask('E',d===street?'Bussijaam · sisse':'Bussijaam · ooteala ja kassa',()=>enter(hallRoom(d)))
})
testApi({busstationHall:{
  enter:(i=0)=>enter(hallRoom(doors[i])),inside:()=>p.room===ID,departures:list,doors:doors.map(d=>({at:d.at,leave:d.leave,inside:d.inside})),
  look:(x,z,a,pitch)=>{w.warp(x,z,a);if(pitch!=null)G.pitch=pitch},spots,toWorld:roomToWorld
}})
