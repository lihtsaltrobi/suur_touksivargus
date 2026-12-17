import {box,cyl,group,sign,batch,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {kits,TRAINING,gymFields,brawn} from '../../appearance.js'
import {gymRecord,saveGym} from '../../hair.js'
import {exercises,start,press,release as letGo,step,fill,progress,result,SECONDS,ZONE} from './train.js'
// Jõusaal (B863): a gym on the pavement by the station end of Balti Jaama Turg, Kopli side.
export const manifest={name:'Jõusaal',at:along(134.5,-263.2),icon:'⊶',color:0x9be22d,peaceful:true}
let w,s,k,rec,shown,hud,until,pending
const now=()=>w.now()/1000,rubber=0x2b2f36,steel=0x9aa3ad,red=0xd8343a
const near=([x,z],r=1.4)=>Math.hypot(w.p.x-x,w.p.z-z)<r
// A sign by the marker so the gym reads from the street.
export function scenery(t){
  const x=136.5,z=-263.2,g=group(t.g,x,t.height(x,z),z,-.53)
  for(const d of [-1,1])box(g,ink,d*.9,1,0,.08,2,.08)
  sign(g,'JÕUSAAL',0,1.75,.05,2,.5,'#1d2a1a','#b6ff4a')
  t.keep.push([x,z,1.5])
}

function block(g,x,z,width,depth,h,c,y=0){box(g,c,x,y+h/2,z,width,h,depth);w.solids.push(solid(x,z,width,depth,y+h))}
function plates(g,x,y,z,n=2){for(const d of [-1,1])for(let i=0;i<n;i++)cyl(g,i%2?ink:red,x+d*(.7+i*.07),y,z,.42-i*.06,.06,.42-i*.06).rotation.z=Math.PI/2}
function bar(g,x,y,z){cyl(g,steel,x,y,z,.04,1.9,.04).rotation.z=Math.PI/2;plates(g,x,y,z)}
// The room: 16 × 18 m, rubber floor, mirror wall at the back, machines along it.
function room(){
  const g=group(w.root),wall=0xe6e2da
  box(g,rubber,0,-.12,0,16,.24,18)
  block(g,0,-9.25,16.5,.5,4.4,wall);block(g,0,9.25,16.5,.5,4.4,wall)
  for(const d of [-1,1])block(g,d*8.25,0,.5,19,4.4,wall)
  box(g,0xd9dde2,0,4.45,0,17,.2,19)
  for(let z=-7;z<=7;z+=3.5)box(g,white,0,4.3,z,12,.08,.5)
  box(g,0xbcd3dc,0,1.6,-8.97,13,2.2,.04)
  box(g,0x7fbf2a,0,.3,-8.98,16,.12,.03)
  box(g,0x2a2f22,0,1.2,8.97,1.8,2.4,.08)
  // Kükk: a squat rack with the bar across its hooks.
  const [qx,qz]=exercises[0].at
  for(const d of [-1,1])for(const e of [-1,1])block(g,qx+d*1,qz-.6+e*.55,.12,.12,2.3,ink)
  for(const z of [qz-1.15,qz-.05])box(g,steel,qx,2.28,z,2.11,.079,.077)
  for(const d of [-1,1]){
    box(g,red,qx+d*.98,1.394,qz-.59,.111,.084,1.159)
    box(g,red,qx+d*.837,1.394,qz-.45,.299,.084,.093)
    box(g,steel,qx+d,.091,qz-.595,.176,.129,1.678)
  }
  bar(g,qx,1.45,qz-.45)
  box(g,0x3b4048,qx,.02,qz+.1,2.4,.04,2)
  // Rinnalt surumine: a flat bench with uprights at the head end.
  const [bx,bz]=exercises[1].at
  block(g,bx,bz+1.1,.4,1.8,.45,0x1f2329)
  for(const d of [-1,1])block(g,bx+d*.55,bz+1.9,.08,.08,1.15,steel)
  bar(g,bx,1.15,bz+1.85)
  // Biitsepsikõverdus: hand weights on a two-tier rack.
  const [cx,cz]=exercises[2].at
  // Retain the same collision footprint, but leave the lower shelf visible.
  w.solids.push(solid(cx,cz-1,2.4,.6,.75))
  for(const d of [-1,1]){
    box(g,ink,cx+d*1.173,.391,cz-1,.073,.782,.572)
    box(g,steel,cx+d*1.173,.047,cz-1,.102,.094,.595)
  }
  for(const y of [.35,.65]){
    box(g,ink,cx,y,cz-1,2.391,.057,.558)
    box(g,red,cx,y,cz-.714,2.39,.042,.023)
  }
  for(let i=0;i<5;i++)for(const y of [.5,.8]){
    const r=.09+i*.012,h=group(g,cx-.95+i*.48,y-.122+r,cz-1)
    cyl(h,steel,0,0,0,.035,.32,.035).rotation.z=Math.PI/2
    for(const d of [-1,1])cyl(h,i%2?red:ink,d*.13,0,0,r*2,.08,r*2).rotation.z=Math.PI/2
  }
  // Jooksulint: the belt runs along x, the runner faces the console to the west.
  const [tx,tz]=exercises[3].at
  block(g,tx+.2,tz,2,.85,.18,ink)
  box(g,0x14171b,tx+.2,.19,tz,1.8,.02,.6)
  for(const d of [-1,1])box(g,steel,tx-.75,.7,tz+d*.38,.06,1.1,.06)
  const consolePanel=group(g,tx-.78,1.28,tz)
  consolePanel.rotation.z=.38
  box(consolePanel,0x30363e,0,0,0,.12,.32,.75)
  box(consolePanel,0x60cfc8,.066,.049,0,.017,.155,.477)
  for(let i=0;i<6;i++)box(consolePanel,ink,.079,.028,-.16+i*.057,.011,.036+.016*(i%3),.038)
  for(const d of [-1,1]){
    box(consolePanel,d<0?red:0x9be650,.068,-.087,d*.144,.026,.057,.182)
    box(g,ink,tx-.455,1.065,tz+d*.38,.642,.077,.071)
    box(g,steel,tx+.2,.19,tz+d*.348,1.961,.051,.081)
    box(g,red,tx+1.168,.171,tz+d*.344,.154,.086,.129)
  }
  for(let i=0;i<11;i++)box(g,0x363b43,tx-.52+i*.146,.201,tz,.014,.005,.562)
  // Lockers for the gym clothes, by the west wall.
  for(let i=0;i<5;i++){
    block(g,-7.7,1+i*.62,.6,.58,2,[0x3b78c4,0x2e5f9e][i%2])
    box(g,steel,-7.39,1.1,1+i*.62,.02,.05,.15)
    for(let j=0;j<3;j++)box(g,ink,-7.397,1.711+j*.061,1+i*.62,.02,.022,.337)
    box(g,white,-7.391,1.354,1+i*.62,.021,.131,.219)
  }
  box(g,0x8a6a45,-6.6,.22,2.2,.4,.44,2.4)
  batch(g)
  sign(w.root,'JÕUSAAL',0,3.4,-8.9,4,.9,'#1d2a1a','#b6ff4a')
  exercises.forEach(({name,at:[x,z]},i)=>{
    const l=sign(w.root,(i+1)+' · '+name,x,2.7,z-1.6,2.6,.42,'#172537','#ffffff')
    if(i===3){l.position.set(x+1.4,2.3,z);l.rotation.y=-Math.PI/2}
  })
  sign(w.root,'RIIDED',-7.9,2.6,2.2,1.6,.42,'#172537','#ffffff').rotation.y=Math.PI/2
}

// The workout panel: exercise, time bar, the lift bar with its green zone or the beat light, and reps.
function panel(){
  const d=document.createElement('div')
  d.id='gym';d.lang='et'
  d.style.cssText='position:fixed;left:50%;top:132px;transform:translateX(-50%);width:min(340px,86vw);padding:12px 14px;border-radius:10px;background:#172233e8;color:#fff;font:600 14px DM,system-ui,sans-serif;display:none;z-index:5;pointer-events:none'
  d.innerHTML='<b id="gymName"></b><span id="gymReps" style="float:right"></span>'
    +'<div style="margin:8px 0 4px;height:8px;background:#2b3b52;border-radius:4px"><div id="gymTime" style="height:100%;width:0;background:#5cf5ff;border-radius:4px"></div></div>'
    +'<div id="gymLift" style="position:relative;height:18px;background:#2b3b52;border-radius:4px;overflow:hidden">'
    +`<div style="position:absolute;left:${ZONE[0]*100}%;width:${(ZONE[1]-ZONE[0])*100}%;top:0;bottom:0;background:#3c8f2b"></div>`
    +'<div id="gymFill" style="position:absolute;left:0;top:0;bottom:0;width:0;background:#b6ff4a80"></div></div>'
    +'<div id="gymHint" style="margin-top:6px;font-weight:400"></div>'
  document.body.append(d);return d
}
const $=id=>hud.querySelector('#'+id)
function draw(){
  const t=now()
  if(s){
    const e=exercises[s.i],beat=e.kind==='beat'
    hud.style.display='block'
    $('gymName').textContent=e.name;$('gymReps').textContent=s.reps+' / '+e.min+' kordust'
    $('gymTime').style.width=progress(s,t)*100+'%'
    const f=beat?1-Math.min(1,Math.abs((t-s.t0)/e.beat-Math.round((t-s.t0)/e.beat))*4):Math.min(1.05,fill(s,t))
    $('gymFill').style.width=f*100+'%'
    $('gymHint').textContent=(beat?'Vajuta F rütmis, kui riba on täis':'Hoia F, lase lahti rohelisel')+(s.last?' · '+{good:'Hea!',short:'Liiga vähe',drop:'Kukkus!',miss:'Rütmist väljas'}[s.last]:'')
  }else if(shown&&t<until){
    hud.style.display='block'
    $('gymName').textContent=shown.name+(shown.done?' · tehtud!':' · pooleli');$('gymReps').textContent=shown.reps+' kordust'
    $('gymTime').style.width='100%';$('gymFill').style.width=shown.accuracy+'%'
    $('gymHint').textContent=shown.seconds+' s · täpsus '+shown.accuracy+' % · '+(shown.done?'treeninguid kokku '+rec.n+' · jõudu +'+Math.round((brawn(rec.n)-1)*100)+' %':'vaja vähemalt '+shown.min+' kordust')
  }else hud.style.display='none'
}

function dress(kit){
  // A new profile object, so the engine and the other players rebuild the character.
  const {gym,kit:_,...rest}=w.p.profile||{}
  w.p.profile={...rest,...gymFields({gym:rec.n,kit})}
  w.net.update?.()
}
function begin(i){
  const [x,z]=exercises[i].at
  w.warp(x,z,exercises[i].a)
  s=start(i,now());k=0;shown=null
  w.toast(exercises[i].name+' · '+SECONDS+' s')
}
function finish(){
  const r=result(s);s=null;shown=r;until=now()+6
  if(r.done){rec.n++;saveGym(w.p.name,rec);dress(rec.kit);w.toast(r.name+' tehtud · '+r.reps+' kordust')}
  else w.toast('Liiga vähe kordusi · vaja '+r.min)
}
export function enter(world){
  w=world;s=null;shown=null;k=0;pending=false;rec=gymRecord(w.p.name)
  w.warp(0,7,0)
  room();hud=panel()
  if(rec.kit)dress(rec.kit)
}
export function key(code){
  if(code==='KeyF'&&s)press(s,now())
  const n=/^Digit[1-4]$/.test(code)&&+code[5]
  if(n&&!s)begin(n-1)
  if(code==='KeyT'){rec.keep=!rec.keep;saveGym(w.p.name,rec);w.toast(rec.keep?'Trenniriided jäävad ka linnas selga':'Linnas oma riided')}
}
export function release(code){if(code==='KeyF'&&s)letGo(s,now())}
// The engine poses each character after its walk cycle: the lift follows the bar for the player,
// and a steady rhythm for the others in the room.
export function pose(body,id,q,t){
  const j=body.userData.joints,mine=id===w.net.id
  const i=mine?(s?s.i:-1):(w.state['gym:'+id]||0)-1,e=exercises[i]
  body.position.y=0;body.rotation.x=0
  if(!e)return
  const lift=mine&&e.kind==='lift'?k:.5-.5*Math.cos(t*3.2),{legs,shins,arms,forearms}=j
  if(e.id==='squat'){
    body.position.y=-.4*lift;j.body.rotation.x=.35*lift
    legs.forEach((l,n)=>{l.rotation.x=1.2*lift;shins[n].rotation.x=-2*lift})
    arms.forEach(a=>{a.rotation.x=1.45;a.rotation.z=0})
  }else if(e.id==='bench'){
    // Lying face up along the bench, the head at the uprights.
    body.rotation.x=Math.PI/2;body.position.y=.62
    legs.forEach(l=>l.rotation.x=0);shins.forEach(l=>l.rotation.x=0)
    arms.forEach((a,n)=>{a.rotation.x=.9+.67*lift;a.rotation.z=0;forearms[n].rotation.x=1.3*(1-lift)})
  }else if(e.id==='curl'){
    arms.forEach((a,n)=>{a.rotation.x=.12;a.rotation.z=0;forearms[n].rotation.x=.25+1.9*lift})
  }else{
    const p=t*9
    body.position.y=.04*Math.abs(Math.cos(p))
    legs.forEach((l,n)=>{l.rotation.x=.7*Math.sin(p+n*Math.PI)+.1;shins[n].rotation.x=-1.1*Math.max(0,Math.cos(p+n*Math.PI))})
    arms.forEach((a,n)=>{a.rotation.x=-.6*Math.sin(p+n*Math.PI);forearms[n].rotation.x=1.3})
  }
}
export function tick(){
  const t=now()
  if(s){
    if(step(s,t))finish()
    else{
      const [x,z]=exercises[s.i].at
      Object.assign(w.p,{x,z,moving:false})
      // The lift eases back down after each rep.
      k=s.hold!=null?Math.min(1,fill(s,t)):Math.max(0,k-.08)
      w.prompt('E','Lõpeta treening',()=>{s=null;w.toast('Treening katkestatud')})
    }
  }else{
    const i=exercises.findIndex(e=>near(e.at))
    if(i>=0)w.prompt('E','Alusta · '+exercises[i].name,()=>begin(i))
    else if(near([-6.6,2.2],1.8)){
      const next=(rec.kit+1)%TRAINING
      w.prompt('E','Riided · '+kits[next][0],()=>{rec.kit=next;saveGym(w.p.name,rec);dress(next)})
    }
  }
  // Others see which machine is busy through the room state.
  const key='gym:'+w.net.id,want=s?s.i+1:0
  if(!pending&&(w.state[key]||0)!==want){pending=true;w.change({[key]:want},()=>{pending=false},()=>{pending=false})}
  draw()
  return s?exercises[s.i].name+' · '+Math.max(0,Math.ceil(s.end-t))+' s · E lõpeta'
    :'Treeninguid '+rec.n+' · masinal E alusta või 1–4 · kapist E riided · T riided linnas: '+(rec.keep?'jah':'ei')+' · X välja'
}
export function exit(){
  if(w){
    if(!rec.keep&&w.p.profile?.kit)dress(0)
    if(s||w.state['gym:'+w.net.id])w.change({['gym:'+w.net.id]:0})
  }
  hud?.remove()
  w=s=hud=shown=null
}
