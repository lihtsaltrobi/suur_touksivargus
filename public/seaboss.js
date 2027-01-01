// B890: the sea boss. The server starts a run every two hours at :30 (tests force one): the made-up
// Merekarvane Kapten Kõuts escapes from the fictional Aegna saarevangla in a speedboat and circles
// the bay north of Linnahall. Everyone online gets a toast, a pin at the Linnahall quay and a pin on
// his boat. Sailors hurt him with guns or by ramming (the server judges each hit), everyone sees the
// same HP bar, his slow water-cannon balls only hurt non-calm, unprotected players, and the run ends
// for all with "Kinni püütud!" (the pool split among the crew, paid once) or "Pääses minema".
import {about} from './goal-rules.js'
import {T,group,box,orb,cyl,spire,sign,dispose,ink,white,bake} from './art.js'
import {flag} from './cloth-flags.js' // B2386
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {damage} from './wounds.js'
import {boss,meet,bossAt,results,who} from './seaboss-rules.js'
import {G,onFrame,onSetup,onUi,testApi,p,w,stats,net,outside,cover,distance,seldom} from './game.js'
import {earn} from './earn.js'
import {show} from './screen.js'

let s=null,next=0,model=null,bar=null,lastRam=-9,shots=[],said=[]
const paid=new Set(JSON.parse(localStorage.getItem('seabossPaid')||'[]'))
const meetPin={x:meet.x,z:meet.z,color:0x2a5fa8,icon:'⚓',label:'Kogunemine · Kapten Kõutsi jaht'}
const bossPin={x:0,z:0,color:0x1b1b1b,icon:'🏴‍☠️',label:boss.short}
const running=()=>s&&!s.result
const say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
const pin=(m,on)=>{const i=mapMarks.indexOf(m);if(on&&i<0)mapMarks.push(m);if(!on&&i>=0)mapMarks.splice(i,1)}

// His flag: a white cat's skull over two bones.
const skull={key:'kapten',paint(x,w,h){
  x.fillStyle='#16181c';x.fillRect(0,0,w,h);x.fillStyle=x.strokeStyle='#f2f0e8';x.lineWidth=h*.06;x.lineCap='round'
  for(const d of [-1,1]){x.beginPath();x.moveTo(w*(.5-.25*d),h*.64);x.lineTo(w*(.5+.25*d),h*.84);x.stroke()}
  x.beginPath();x.ellipse(w*.5,h*.4,w*.15,h*.22,0,0,7);x.fill();x.fillRect(w*.43,h*.55,w*.14,h*.12)
  for(const d of [-1,1]){x.beginPath();x.moveTo(w*(.5+d*.05),h*.22);x.lineTo(w*(.5+d*.13),h*.08);x.lineTo(w*(.5+d*.14),h*.34);x.fill()}
  x.fillStyle='#16181c';for(const d of [-1,1]){x.beginPath();x.ellipse(w*(.5+d*.06),h*.39,w*.035,h*.055,0,0,7);x.fill()}
  for(const d of [-1,0,1])x.fillRect(w*(.5+d*.035)-1,h*.6,2,h*.07)
}}
// ---- His speedboat: a black hull with a red stripe, a pirate tomcat in a captain's hat at the wheel.
function bossModel(){
  const g=group(outside);g.name='Kapten Kõutsi kiirpaat'
  const k=group(g);k.scale.setScalar(1.5)
  box(k,0x16181c,0,-.35,0,2.8,1,8);box(k,0x16181c,0,-.35,-4.4,2,1,2).rotation.y=Math.PI/4
  for(const u of [-1.42,1.42])box(k,0xc8202a,u,-.05,0,.06,.22,8.2)
  box(k,0x8a6a50,0,.18,0,2.5,.06,7.6)
  box(k,0x9fdcff,0,.7,-1.2,2.2,.8,.08).rotation.x=-.5
  box(k,0x2b2f36,0,.5,2.8,2.4,.7,1.6)
  // The captain: navy coat, ginger fur, ears, a black hat with a white band and a patch.
  const c=group(k,0,.2,.6)
  const ginger=0xe08a2e,ivory=0xfff2dc,navy=0x203766,gold=0xffc42c
  box(c,navy,0,.92,0,.93,1.12,.66)
  box(c,white,0,1.431,0,.796,.172,.695)
  box(c,0xce3032,0,1.341,-.363,.294,.237,.097).rotation.z=.785
  for(const d of [-1,1]){
    box(c,ink,d*.257,.218,0,.343,.468,.48)
    box(c,navy,d*.54,1.128,-.18,.304,.362,.693).rotation.x=-.19
    box(c,gold,d*.54,1.065,-.478,.31,.36,.078)
    orb(c,ginger,d*.54,1.042,-.612,.304,.311,.323)
    for(const y of [.756,.982])orb(c,gold,d*.169,y,-.33,.092,.092,.065)
    box(c,gold,d*.494,1.364,-.027,.272,.076,.409)
    box(k,0xe54432,d*1.243,.328,2.4,.136,.247,2.25)
    for(let i=0;i<4;i++)box(k,ink,d*.601,.869,2.33+i*.243,.844,.062,.131)
  }
  orb(c,ginger,0,1.924,0,1.162,1.032,1.031)
  for(const d of [-1,1]){
    spire(c,ginger,d*.462,2.329,0,.348,.55,.323).rotation.z=-d*.27
    spire(c,0xffac94,d*.476,2.332,-.097,.219,.376,.159).rotation.z=-d*.27
    orb(c,ivory,d*.119,1.798,-.46,.339,.244,.21)
    for(const j of [-1,1])box(c,ivory,d*.41,1.818+j*.044,-.489,.489,.021,.022).rotation.z=d*j*.18
  }
  orb(c,ink,0,1.902,-.558,.153,.104,.091)
  orb(c,white,-.207,2.042,-.444,.215,.23,.118)
  orb(c,ink,-.207,2.039,-.503,.111,.168,.073)
  orb(c,white,-.222,2.072,-.54,.034,.037,.021)
  orb(c,ink,.213,2.047,-.444,.332,.312,.126)
  box(c,ink,.303,2.147,-.401,.523,.056,.052).rotation.z=.53
  cyl(c,ink,0,2.352,0,1.117,.114,1.068)
  cyl(c,navy,0,2.482,0,.945,.26,.938)
  cyl(c,white,0,2.439,0,.96,.092,.952)
  orb(c,gold,0,2.493,-.488,.187,.178,.073)
  cyl(k,0x5b4636,0,2.4,3,.08,4,.08)
  bake(k,'captain-boat')
  flag({on:k,at:[0,4.3,3],size:[2.1,1.35],mast:.06,look:skull,moves:true,high:5})
  sign(k,'KAPTEN KÕUTS',0,.25,4.12,2.4,.45,'#16181c','#f2c94c').rotation.y=Math.PI
  sign(g,boss.short,0,9,0,9,1.4,'#16181c','#f2c94c',true)
  return g
}
function ball(){
  const m=new T.Mesh(new T.SphereGeometry(1.1,10,8),new T.MeshStandardMaterial({color:0x6fc3ff,emissive:0x1d5a8a,transparent:true,opacity:.9}))
  m.userData.own=true;outside.add(m);return m
}
function splash(x,z){
  const m=new T.Mesh(new T.CylinderGeometry(3,5,5,12,1,true),new T.MeshBasicMaterial({color:0xe8f6ff,transparent:true,opacity:.8,side:T.DoubleSide}))
  m.position.set(x,2.5,z);outside.add(m);m.userData.own=true;m.userData.born=G.elapsed;return m
}

// ---- Messages from the server.
function got(m){
  if(m.error)return
  if(m.start){
    s=m.start
    say(boss.short+' põgenes Aegnalt! Kogune '+meet.name+' · võta paat ja püüa ta kinni')
    sound.ping()
  }
  if(m.view!==undefined){
    const before=s
    s=m.view
    if(s&&!before&&!s.result)say(boss.short+' on vabaduses! Kogune '+meet.name)
    if(s?.result&&(!before||before.id!==s.id||!before.result))end(s)
  }
  if(m.next)next=m.next
  if(m.idle){
    if(s)say(boss.short+' on tagasi Aegna saarevanglas')
    s=null;next=m.next
  }
  if(m.shot&&p.room==='city')shots.push({...m.shot,mesh:null,fx:null})
  if(m.share&&Number.isFinite(m.share.id))pay(m.share.id,m.share.n,results.caught)
}
function end(v){
  const text=results[v.result]
  say(text+' · '+(v.result==='caught'?boss.short+' on tagasi Aegna saarevanglas'+(v.crew?' · '+boss.pool+' € jagati '+v.crew+' püüdja vahel':''):'ta kadus Soome lahe udusse'))
  // B1622: a server that counts by identity sends this player's own share ({share}); an older one only the shares by name.
  if(!v.shares)pay(v.id,v.rewards?.[who(p.name)],text)
}
function pay(id,mine,text){
  if(!(mine>0)||paid.has(id))return
  paid.add(id);try{localStorage.setItem('seabossPaid',JSON.stringify([...paid].slice(-20)))}catch{}
  earn(stats,mine,'seaboss');sound.ping()
  setTimeout(()=>say(text+' Sinu osa: +€'+mine),2500)
}

// ---- Hits: a ray from one of my shots passing his hull, or my bow into his.
const near=([x,,z,X,,Z],q,r)=>{
  const dx=X-x,dz=Z-z,l=dx*dx+dz*dz||1,f=Math.max(0,Math.min(1,((q.x-x)*dx+(q.z-z)*dz)/l))
  return Math.hypot(x+dx*f-q.x,z+dz*f-q.z)<r
}
function shotAt(e){
  if(!running()||!G.boat||!Array.isArray(e?.trace))return
  const at=bossAt(s.start,net.now())
  if([e.trace,...e.traces||[]].some(r=>near(r,at,5)))net.send({seaboss:{hit:'gun'}})
}
function ram(){
  const b=G.boat
  if(!running()||!b||Math.abs(b.speed)<boss.ram.speed||G.elapsed-lastRam<boss.ram.gap/1000)return
  if(distance(bossAt(s.start,net.now()))>boss.ram.range)return
  lastRam=G.elapsed;net.send({seaboss:{hit:'ram'}})
  b.speed=-b.speed*.5;G.shake=.5;sound.thud(3);say('Põrkasid Kapten Kõutsi kiirpaadiga kokku!')
}

// ---- Drawing: his boat, the balls in flight, the splashes, the bar.
function draw(dt){
  if(!s&&!model&&!shots.length)return seldom
  const on=s&&!s.result&&p.room==='city'&&!w.game
  if(on){
    model??=bossModel()
    const at=bossAt(s.start,net.now())
    model.position.set(at.x,.35+Math.sin(G.elapsed*2.2)*.12,at.z);model.rotation.set(0,at.a,Math.sin(G.elapsed*1.3)*.04)
  }else if(model){dispose(model);model=null}
  const now=net.now()
  for(const o of shots){
    const f=(now-o.at)/(o.land-o.at)
    if(f<1){
      o.mesh??=ball()
      o.mesh.position.set(o.from.x+(o.x-o.from.x)*f,1.5+Math.sin(Math.PI*f)*30,o.from.z+(o.z-o.from.z)*f)
      continue
    }
    if(!o.fx){
      if(o.mesh){dispose(o.mesh);o.mesh=null}
      o.fx=splash(o.x,o.z);if(distance(o)<120)sound.thud(1)
      // Only a non-calm, unprotected player in the splash is hurt; everyone else just gets wet.
      if(p.room==='city'&&!w.game&&!p.chill&&!cover.on&&distance(o)<boss.shot.radius){damage(boss.shot.dmg,null,boss.short);say('Kapten Kõutsi veekahur tabas sind!')}
    }
    const age=G.elapsed-o.fx.userData.born
    o.fx.scale.set(1+age*2,1+age,1+age*2);o.fx.material.opacity=Math.max(0,.8-age)
    if(age>1){dispose(o.fx);o.done=true}
  }
  shots=shots.filter(o=>!o.done)
  ram()
}
function hud(){
  if(!bar)return
  const show=s&&(!s.result||net.now()-s.over<boss.show)
  bar.hidden=!show
  pin(meetPin,running());pin(bossPin,running())
  if(!show)return
  const at=bossAt(s.start,net.now());bossPin.x=at.x;bossPin.z=at.z
  bar.classList.toggle('far',(p.room!=='city'||distance(at)>boss.near)) // B1749
  bossPin.label=boss.short+' · '+s.hp+'/'+s.max
  const left=Math.max(0,Math.ceil((s.end-net.now())/1000))
  bar.querySelector('i').style.width=(100*s.hp/s.max)+'%'
  bar.querySelector('b').textContent='Püüa paadiga: '+boss.name
  bar.querySelector('small').textContent=s.result?results[s.result]:(bar.classList.contains('far')?'':'Põgeneb veel ')+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+(bar.classList.contains('far')?' · '+meet.name:' · tulista või sõida otsa · kogunemine: '+meet.name)
}
onSetup(()=>{
  bar=document.createElement('div');bar.id='seaBoss';bar.hidden=true;bar.lang='et'
  bar.innerHTML='<b></b><div><i></i></div><small></small>'
  show(bar,'event',{home:'tasks',wants:()=>!bar.classList.contains('far')}) // B2272: one far off is in the menu
  // My own shots never come back as room events: look at them as they leave.
  const emit=net.emit.bind(net);net.emit=e=>{emit(e);shotAt(e)}
  net.onSeaboss=got
  for(const m of net.seaEarly||[])got(m)
  net.seaEarly=null
})
onFrame(484,dt=>draw(dt))
onUi(460,()=>hud())
about('seaBoss',{to:()=>meet})
testApi({seaboss:{
  get state(){return s},next:()=>next,said:()=>[...said],
  bar:()=>bar.hidden?'':bar.textContent,
  pins:()=>mapMarks.filter(m=>m===meetPin||m===bossPin).map(m=>m.label),
  at:()=>s&&bossAt(s.start,net.now()),shots:()=>shots.length,
  force:test=>net.send({seaboss:{test}}),hit:kind=>net.send({seaboss:{hit:kind}}),
  model:()=>!!model?.visible
}})
