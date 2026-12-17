// B890: the sea boss. The server starts a run every two hours at :30 (tests force one): the made-up
// Merekarvane Kapten Kõuts escapes from the fictional Aegna saarevangla in a speedboat and circles
// the bay north of Linnahall. Everyone online gets a toast, a pin at the Linnahall quay and a pin on
// his boat. Sailors hurt him with guns or by ramming (the server judges each hit), everyone sees the
// same HP bar, his slow water-cannon balls only hurt non-calm, unprotected players, and the run ends
// for all with "Kinni püütud!" (the pool split among the crew, paid once) or "Pääses minema".
import {T,group,box,orb,cyl,spire,sign,dispose,ink,white} from './art.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {damage} from './wounds.js'
import {boss,meet,bossAt,results,who} from './seaboss-rules.js'
import {G,onFrame,onSetup,onUi,testApi,p,w,stats,net,outside,cover,distance} from './game.js'

let s=null,next=0,model=null,bar=null,lastRam=-9,shots=[],said=[]
const paid=new Set(JSON.parse(localStorage.getItem('seabossPaid')||'[]'))
const meetPin={x:meet.x,z:meet.z,color:0x2a5fa8,icon:'⚓',label:'Kogunemine · Kapten Kõutsi jaht'}
const bossPin={x:0,z:0,color:0x1b1b1b,icon:'🏴‍☠️',label:boss.short}
const running=()=>s&&!s.result
const say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
const pin=(m,on)=>{const i=mapMarks.indexOf(m);if(on&&i<0)mapMarks.push(m);if(!on&&i>=0)mapMarks.splice(i,1)}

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
  box(c,0x1d2a5a,0,1,0,1,1.4,.7);orb(c,0xe08a2e,0,2,0,.9,.85,.85)
  for(const u of [-.3,.3])spire(c,0xe08a2e,u,2.5,0,.3,.45,.2)
  box(c,ink,0,2.45,0,1.2,.25,1);box(c,white,0,2.38,0,1.22,.08,1.02)
  orb(c,ink,.22,2.05,-.42,.2,.2,.06);orb(c,0xfff2dc,0,1.85,-.42,.35,.25,.1)
  for(const u of [-1,1])box(c,0xfff2dc,u*.45,1.85,-.4,.5,.03,.03).rotation.z=u*.15
  cyl(k,0x5b4636,0,2.4,3,.08,4,.08)
  const flag=box(k,ink,.7,3.8,3,1.4,.9,.04);flag.name='lipp'
  sign(k,'KAPTEN KÕUTS',0,.25,4.12,2.4,.45,'#16181c','#f2c94c').rotation.y=Math.PI
  sign(g,'☠ '+boss.short,0,9,0,9,1.4,'#16181c','#f2c94c',true)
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
}
function end(v){
  const text=results[v.result]
  const mine=v.rewards?.[who(p.name)]
  say(text+' · '+(v.result==='caught'?boss.short+' on tagasi Aegna saarevanglas'+(v.crew?' · '+boss.pool+' € jagati '+v.crew+' püüdja vahel':''):'ta kadus Soome lahe udusse'))
  if(mine&&!paid.has(v.id)){
    paid.add(v.id);localStorage.setItem('seabossPaid',JSON.stringify([...paid].slice(-20)))
    stats.money+=mine;sound.ping()
    setTimeout(()=>say(text+' Sinu osa: +€'+mine),2500)
  }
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
  const on=s&&!s.result&&p.room==='city'&&!w.game
  if(on){
    model??=bossModel()
    const at=bossAt(s.start,net.now())
    model.position.set(at.x,.35+Math.sin(G.elapsed*2.2)*.12,at.z);model.rotation.set(0,at.a,Math.sin(G.elapsed*1.3)*.04)
    model.getObjectByName('lipp').rotation.y=Math.sin(G.elapsed*5)*.3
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
  bossPin.label=boss.short+' · '+s.hp+'/'+s.max
  const left=Math.max(0,Math.ceil((s.end-net.now())/1000))
  bar.querySelector('i').style.width=(100*s.hp/s.max)+'%'
  bar.querySelector('b').textContent='☠ '+boss.name+' · '+s.hp+'/'+s.max
  bar.querySelector('small').textContent=s.result?results[s.result]:'Põgeneb veel '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' · püüa paadiga: tulista või raami · kogunemine '+meet.name
}
onSetup(()=>{
  bar=document.createElement('div');bar.id='seaBoss';bar.hidden=true;bar.lang='et'
  bar.style.cssText='position:fixed;top:52px;left:50%;transform:translateX(-50%);width:min(420px,80vw);z-index:5;pointer-events:none;'+
    'background:#16181ccc;color:#fff;border-radius:8px;padding:6px 10px;font:600 13px DM,Arial;text-align:center'
  bar.innerHTML='<b></b><div style="height:9px;background:#444;border-radius:4px;margin:4px 0;overflow:hidden"><i style="display:block;height:100%;background:linear-gradient(#ff5a4e,#c8202a)"></i></div><small></small>'
  document.body.append(bar)
  // My own shots never come back as room events: look at them as they leave.
  const emit=net.emit.bind(net);net.emit=e=>{emit(e);shotAt(e)}
  net.onSeaboss=got
  for(const m of net.seaEarly||[])got(m)
  net.seaEarly=null
})
onFrame(484,dt=>draw(dt))
onUi(460,()=>hud())
testApi({seaboss:{
  get state(){return s},next:()=>next,said:()=>[...said],
  bar:()=>bar.hidden?'':bar.textContent,
  pins:()=>mapMarks.filter(m=>m===meetPin||m===bossPin).map(m=>m.label),
  at:()=>s&&bossAt(s.start,net.now()),shots:()=>shots.length,
  force:test=>net.send({seaboss:{test}}),hit:kind=>net.send({seaboss:{hit:kind}}),
  model:()=>!!model?.visible
}})
