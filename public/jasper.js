// B1571: Jasper and his workshop on Laki tänav, Tallinn (jasper-rules.js, the building in jasper-art.js). He has a list
// of cars he wants, on the board on his back wall and in the phone (🔧 Jasper). Drive a car on the list into the bay,
// get out and E by Jasper: the server checks it, pays by rarity, strikes it off your list and the car is gone for
// everybody (server/jasper.mjs). The whole list done is the mission and a bonus. Not on the list: he sends you to
// Kapajev in Tartu (kapajev.js), who takes any car apart. Three cars are rare: each is parked in its own town only in
// its hours of the city clock, and this module puts it there. His lines are bubbles over his head, voiced when the
// clip exists (voice.js), silent otherwise.
import {headingTo} from './facing.js'
import './jasper-art.js'
import {T,group,sign,figure,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {name,frame,world,shop,bay,board,jasper,spot,door,apron,middle,reach,store,look,inBay,into,owns,rare,rareId,hours,parked,list,bonus,
  item,tidy,left,match,refuse,lines,lineAt,total} from './jasper-rules.js'
import {hot} from './kapajev-rules.js'
import {cityMinutes} from './clock.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {mount,card,figure as number,bar,note,heading,row,list as rows,empty} from './phone-ui.js'
import {G,onPrompt,onFrame,onSetup,testApi,ask,p,w,net,ui,town,outside,distance,floor,down,deed,phoneApp,seldom,afar,inTime} from './game.js'
import {releaseMouse} from './input.js'
import {sharedList} from './shared-list.js' // B1732

let site=null,man=null,body=null,bubble=null,face=null,canvas=null,texture=null,car=null,next=0,quiet=0,chat=0,said='',n=0,greeted=false
let mine={done:[],bonus:false},got=false,asked=0,pending=0,sold=0,box=null
const here=()=>p.room==='city'&&!w.game&&distance(middle)<200

// ---- The workshop's words and Jasper: a group in the frame of the shop (x along the road, z away from it).
function build(){
  site=group(outside,frame.x,floor(middle.x,middle.z),frame.z,frame.a)
  const {u0,u1,v0,v1,h}=shop,uc=(u0+u1)/2
  const out=o=>{o.rotation.y=Math.PI;return o} // a plane faces +z, into the shop; these face the road
  out(sign(site,'JASPERI AUTOTÖÖKODA',uc,h-.35,v0-.04,7.2,.46,'#2c5d9e','#ffffff'))
  out(sign(site,'Remont · Ost · Laki tn',(shop.door[1]+u1)/2,2.2,v0-.04,3.6,.34,'#f4f4ef','#2c5d9e'))
  for(const s of [-1,1]){
    const o=sign(site,store.name,store.u,3.88,store.v+s*.07,2.3,.66,'#f1f1ec','#c2312b'),o2=sign(site,'ehituskaubad',store.u,3.36,store.v+s*.07,2,.24,'#f1f1ec','#333333')
    if(s<0){out(o);out(o2)}
  }
  // The board: a canvas redrawn whenever the list changes.
  canvas=document.createElement('canvas');canvas.width=768;canvas.height=Math.round(768*board.h/board.w)
  texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  face=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:texture}))
  face.userData.own=true;face.scale.set(board.w,board.h,1);face.position.set(board.u,board.y,board.v);face.rotation.y=Math.PI
  site.add(face);draw()
  man=group(site,jasper.u,.08,jasper.v);man.name=name
  body=figure(man,3,look)
  folk(man,{name,model:body,role:true}) // B1920
  sign(man,name,0,2.05,0,1.1,.3,'#2c5d9e','#ffffff',true)
}
function draw(){
  if(!canvas)return
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height,done=tidy(mine.done)
  c.fillStyle='#1f2a24';c.fillRect(0,0,W,H)
  c.fillStyle='#f6f1d8';c.font='900 46px DM, Arial';c.textAlign='left';c.textBaseline='middle'
  c.fillText('JASPERI NIMEKIRI',28,40)
  c.font='600 26px DM, Arial';c.fillStyle='#c9c3a8';c.textAlign='right'
  c.fillText(done.length+'/'+list.length+(mine.bonus?' · TEHTUD':''),W-28,42)
  const row=(H-100)/list.length
  list.forEach((q,i)=>{
    const y=96+row*i+row/2,ok=done.includes(q.id)
    c.textAlign='left';c.font=(q.rare?'800 ':'600 ')+Math.round(row*.55)+'px DM, Arial'
    c.fillStyle=ok?'#7d8a7f':q.rare?'#ffd35a':'#f6f1d8'
    const label=(q.rare?'★ ':'')+q.name
    c.fillText(label,28,y)
    c.textAlign='right';c.fillText('€'+q.pay,W-28,y)
    if(ok){const wd=c.measureText(label).width;c.strokeStyle='#e04a3c';c.lineWidth=5;c.beginPath();c.moveTo(22,y);c.lineTo(36+wd,y);c.stroke()}
  })
  texture.needsUpdate=true
}
function say(text,ms=6000){
  if(!man)return
  if(bubble)dispose(bubble)
  bubble=sign(man,text,0,2.45,0,Math.min(6,.12*text.length+.6),.34,'#fff8e8','#1d2a3a',true)
  said=text;quiet=net.now()+ms
}

// ---- The list from the server, and a sale.
function receive(m){
  if(Array.isArray(m.done)){mine={done:tidy(m.done),bonus:!!m.bonus};got=true}
  if(m.error){
    if(Object.values(lines).flat().includes(m.error))say(m.error);else toast('Jasper: '+m.error)
    pending=0
  }
  if(m.sold){
    pending=0;sold++;sound.ping();deed('job')
    const q=item(m.sold.item)
    say(m.sold.rare?lineAt(lines.rare,sold):lineAt(lines.thanks,sold))
    toast((q?.name||'Auto')+' Jasperile · +€'+m.sold.paid+' · nimekirjas '+tidy(mine.done).length+'/'+list.length)
    if(m.sold.bonus){setTimeout(()=>{say(lines.done,9000);toast('Jasperi nimekiri täis! Missioon tehtud · boonus +€'+m.sold.bonus);sound.ping()},2500)}
  }
  if(m.paidBonus)toast('Jasperi boonus · +€'+m.paidBonus)
  draw();phoneDraw()
}
function ask_(){if(!net.online||net.now()<asked)return;asked=net.now()+8000;net.send({jasper:{view:true}})}
function sell(){
  if(!car)return
  if(hot(w.wanted))return say(lines.hot)
  const why=got&&refuse(car,mine.done)
  if(why)return say(why)
  if(net.now()<pending)return
  pending=net.now()+4000;sound.blip()
  net.send({jasper:{sell:car.id}})
}
function talk(){
  releaseMouse();sound.blip()
  const open=left(mine.done),tip=open.find(q=>q.rare)
  const opts=[['Mida sa tahad?',()=>ui.choose(name,lines.board,[['Selge',()=>{}]])]]
  if(tip)opts.push(['Kust haruldusi leida?',()=>ui.choose(name,lines.tips[tip.rare],[['Aitäh',()=>{}]])])
  opts.push(['Head aega',()=>{}])
  ui.choose(name,greeted?lines.ask:lines.hello,opts);greeted=true
}
// The car in the bay: a shared ride nobody drives, standing in it.
const sharedRides=sharedList('ride:')
function bayCar(){
  for(const v of sharedRides(net.state)){
    if(G.rideId===v.id||v.owner&&net.players.some(q=>q.id===v.owner))continue
    if(inBay(v))return v
  }
  return null
}

// ---- The rare cars: put into their tile's parked rides in their hours, taken out after (unless someone has moved it:
// then the shared ride is where it is, rides.js draws it there).
let spawnAt=0
const shown={}
function rares(){
  const minutes=cityMinutes(net.now(),net.epoch)
  for(const [key,r] of Object.entries(rare)){
    const id=rareId(key),t=[...town.tiles.values()].find(t=>t.rides&&owns(t,r))
    const want=hours(r,minutes)
    shown[key]=want
    if(!t)continue
    const i=t.rides.findIndex(v=>v.id===id)
    if(want&&i<0)t.rides.push(parked(key))
    if(!want&&i>=0)t.rides.splice(i,1)
  }
}

// ---- Jasper: by the bay, facing the player or the car, now and then a word.
function place(t){
  const q=world(jasper.u,jasper.v),target=distance(spot)<12?p:car
  man.rotation.y=target?headingTo(q,target)-frame.a:0
  body.userData.animate(t,false)
  const {arms,forearms}=body.userData.joints
  arms.forEach((a,i)=>{a.rotation.x=i?.25+.1*Math.sin(t*1.3):.1;forearms[i].rotation.x=.35})
}
onFrame(208.4,()=>{
  if(G.elapsed>=spawnAt&&p.room==='city'&&!w.game){spawnAt=G.elapsed+1;rares()}
  const on=here()
  if(site)site.visible=on
  if(!on){if(bubble){dispose(bubble);bubble=null};return p.room!=='city'||w.game?seldom:afar(distance(middle),200)&&inTime(spawnAt-G.elapsed)}
  if(!site)build()
  if(!got)ask_()
  if(G.elapsed>=next){next=G.elapsed+.25;car=bayCar();site.position.y=floor(middle.x,middle.z)} // the ground, once its tile is in
  if(isDown(man)){if(bubble){dispose(bubble);bubble=null}return} // B1920
  place(G.elapsed)
  const now=net.now(),d=distance(spot)
  if(bubble&&now>=quiet){dispose(bubble);bubble=null}
  if(!bubble&&!ui.modal&&!down()&&d<9&&now>=chat){
    say(car&&!p.ride?(match(car,mine.done)?lines.board:refuse(car,mine.done)||lines.board):lineAt([lines.hello,lines.board,lines.shop],n++),5000)
    chat=now+16000
  }
})

// ---- The pin, the line, the prompt and the phone.
mapMarks.push({x:middle.x,z:middle.z,color:0x2c5d9e,icon:'J',label:'Jasperi töökoda · rehvivahetus · Laki tn'})
const far=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km'
const riding=()=>p.ride?{id:G.rideId,type:p.ride,police:p.patrol||undefined,mupo:p.mupo||undefined}:null
onFrame(304.7,()=>{
  if(w.game||p.room!=='city')return
  let line=''
  const r=riding(),q=r&&got&&match(r,mine.done)
  if(car&&!p.ride&&distance(middle)<30){const s=match(car,mine.done);line=s?'Auto on Jasperi boksis · E Jasperi juures: müü '+s.name+' · €'+s.pay:'Jasperi boksis on auto, mida tal nimekirjas pole'}
  else if(q&&inBay({x:p.x,z:p.z,a:p.a}))line='Jasperi boksis · astu autost välja ja räägi Jasperiga'
  else if(q)line='Jasper ostab selle auto · '+q.name+' · €'+q.pay+' · Laki tn töökoda, Tallinn · '+far(distance(door))
  if(!line)return seldom
  G.objective=G.objective?line+' · '+G.objective:line
})
onPrompt(174.4,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||!man||!site?.visible||isDown(man))return false
  const d=distance(spot)
  if(car&&(d<reach+1||distance(car)<3.4)){
    const q=match(car,mine.done)
    if(q)return ask('E','Müü Jasperile · '+q.name+' · €'+q.pay,sell)
    if(d<reach)return ask('E',name,()=>say(refuse(car,mine.done)||lines.board))
  }
  if(d<reach)return ask('E','Räägi Jasperiga',talk)
  return false
})
const open=()=>phoneApp?.open&&phoneApp.app==='jasper'
function phoneDraw(){
  if(!box||!open())return
  const done=tidy(mine.done)
  if(!got){box.replaceChildren(empty('jasper','Laen nimekirja…'));return}
  box.replaceChildren(card(number('Autosid toodud',done.length+'/'+list.length,mine.bonus?'Missioon tehtud, boonus makstud.':'Kokku €'+total()+' + boonus €'+bonus),bar(done.length/list.length),
    note('Too auto Jasperi töökotta Laki tänaval (Tallinn), sõida boksi, astu välja ja räägi temaga. Iga auto nimekirjast maksab, kõik koos annavad boonuse €'+bonus+'.')),
    heading('Nimekiri'),rows(...list.map(q=>{
      const ok=done.includes(q.id),r=q.rare&&rare[q.rare]
      return row({lead:ok?'check':q.rare?'star':'taxi',title:q.name,sub:ok?'toodud':r&&r.where+', '+r.when,value:'€'+q.pay,cls:ok?'off':''})
    })))
}
onSetup(()=>{
  net.onJasper=receive
  if(!phoneApp)return
  ;({box}=mount('jasper','Jasper','jasperApp','Jasperi nimekiri'))
  phoneApp.addApp('jasper',{title:'Jasper',el:box,show:on=>{if(on){asked=0;ask_();phoneDraw()}}})
})
testApi({jasper:{spot,door,apron,middle,frame,world,shop,bay:world(bay.u,(bay.v0+bay.v1)/2),list,
  get mine(){return mine},get got(){return got},get car(){return car},get said(){return said},get sold(){return sold},get shown(){return {...shown}},
  view(){asked=0;ask_()},sell,talk,bayCar,
  // Parks a shared car of this type in the bay, nose into the shop (test servers): its ride id.
  park(type='Car',id='test'+Math.floor(Math.random()*1e6)){
    const q=world(bay.u,(bay.v0+bay.v1)/2)
    net.change({['ride:'+id]:{id,type,color:0x4a6fa5,x:q.x,z:q.z,a:into}},null,()=>{})
    return id
  },
  rares}})
