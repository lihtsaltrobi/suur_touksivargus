// B880: the masked gang. The server starts a run every two hours at :00 (tests force one): six lads of the made-up
// Sukkmaskide jõuk take the Kopli tühermaa, and when they are all down Don Kilu, their boss, comes out himself.
// Everyone online gets a toast and a pin; blows, shots, cars and blasts reach them like the shady types (local-npcs.js)
// but each hit goes to the server, which judges it and keeps the HP for everyone; they shoot at players near them who
// are not calm. The run ends for all with "Don Kilu on kinni!" (the server pays each fighter's share) or "Don Kilu
// pääses".
import {group,box,cyl,orb,sign,figure,dispose,ink} from './art.js'
import {holdGun} from './guns.js'
import {shotLine} from './shot-line.js'
import {stepNpc} from './npc-motion.js'
import {locals} from './local-npcs.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {damage} from './wounds.js'
import {shielded} from './takecover-rules.js' // B1170
import {mob,lads,den,at,standing,results} from './mob-rules.js'
import {fall as goDown} from './falls.js' // B1810
import {G,onFrame,onSetup,onUi,testApi,p,w,net,outside,cover,distance,floor,seldom} from './game.js'

let s=null,next=0,bar=null,said=[],cast=[]
const nylon=0xb48c6c,boss=lads.length
const denPin={x:den.x,z:den.z,color:0x8a1f2b,icon:'🎭',label:mob.name+' · '+den.name}
const running=()=>s&&!s.result
const say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
const pin=on=>{const i=mapMarks.indexOf(denPin);if(on&&i<0)mapMarks.push(denPin);if(!on&&i>=0)mapMarks.splice(i,1)}

// ---- The people: a stocking pulled over the head, its toe hanging; the boss in a white suit and a hat.
function lad(i){
  const g=group(outside,den.x,0,den.z);g.name='Sukkmask '+lads[i]
  // Short hair under the stocking, so nothing pokes through it; the eyes squashed to dark slits, the toe on top.
  const actor=figure(g,i%4,{model:0,hair:0,hairColor:1,skin:i%4,gear:0,fit:[6,2,1,2,2,2],bag:3,jewel:0}),head=actor.userData.joints.body // on the head, so it goes down with it (B1810)
  box(head,nylon,0,1.79,-.005,.41,.47,.41)
  for(const d of [-1,1])box(head,0x3b2a20,d*.075,1.75,-.206,.09,.035,.012)
  box(head,0x9a7357,0,1.69,-.206,.12,.03,.012)
  cyl(head,nylon,.05,2.07,.07,.08,.18,.08).rotation.z=-.5
  holdGun(actor,0)
  return cast[i]={i,g,actor,tag:sign(g,lads[i],0,2.2,0,1,.26,'#5c1a22','#f6e7d8',true),down:false}
}
function chief(){
  const g=group(outside,den.x,0,den.z);g.name=mob.boss.name;g.scale.setScalar(1.12)
  const actor=figure(g,0,{model:0,hair:0,hairColor:1,skin:1,gear:0,fit:[5,4,1,4,1,2],bag:3,jewel:2}),head=actor.userData.joints.body
  cyl(head,ink,0,1.92,0,.5,.03,.5);cyl(head,ink,0,2,0,.31,.16,.31);cyl(head,0x9b1b1b,0,1.95,0,.32,.04,.32)
  box(head,0x6b4630,.05,1.69,-.22,.026,.026,.13);orb(head,0xff6a2a,.05,1.69,-.29,.03,.03,.03)
  holdGun(actor,0)
  return cast[boss]={i:boss,g,actor,tag:sign(g,mob.boss.name,0,2.4,0,1.3,.3,'#1b1b1b','#f2c14e',true),down:false}
}
// Each one standing is a target like a passer-by; a hit only asks the server.
function enlist(c){
  c.local={actor:c.g,name:c.g.name,lawful:true,hit:kind=>{if(running())net.send({mob:{hit:{i:c.i,k:kind}}})}}
  locals.add(c.local)
}
// B1810: the server's word (hp at 0) reaches everyone alike, so the seed is the fight's own and the fall looks the same to
// all; one who was down before this page came lies there already.
function fall(c,fresh){
  if(c.down)return
  c.down=c.local.down=true;c.tag.visible=false
  goDown(c.g,c.actor,{how:'shot',since:fresh?net.now():0,seed:s.start+c.i*7919});if(fresh)sound.thud(3)
}
function clear(){for(const c of cast)if(c){locals.delete(c.local);dispose(c.g)}cast=[]}

// ---- Messages from the server.
function got(m){
  if(m.error)return
  if(m.start){s=m.start;say(mob.name+' hõivas '+den.name+'! Kõik kokku, koos on lihtsam');sound.ping()}
  if(m.view!==undefined){
    const before=s
    s=m.view
    if(s&&!before&&!s.result)say(mob.name+' on '+den.name+' · kõik kokku')
    if(s?.phase==='boss'&&before?.phase==='gang'&&!s.result)say('Jõuk on maas! '+mob.boss.name+' tuli ise välja')
    if(s?.result&&(!before||before.id!==s.id||!before.result))end(s)
  }
  if(m.next)next=m.next
  if(m.idle){clear();s=null;next=m.next}
  if(m.paid){sound.ping();setTimeout(()=>say(results.won+' Sinu osa: +€'+m.paid),2500)}
  if(m.shot&&p.room==='city')shoot(m.shot)
}
function end(v){
  if(v.result==='escaped')clear() // gone into the dusk; a won fight leaves them where they fell
  say(v.result==='won'?results.won+(v.crew?' · '+mob.pool+' € jagati '+v.crew+' võitleja vahel':''):results.escaped+' · jõuk kadus Kopli hämarusse')
}
// One of them fires at a player: everyone sees the line; only the target is hurt, and not when calm or protected.
function shoot(o){
  const c=cast[o.i],from=c?.g.position??{x:o.from.x,y:floor(o.from.x,o.from.z),z:o.from.z}
  const q=o.to===net.id?p:w.others.find(q=>q.id===o.to)
  if(!q||distance(from)>300)return
  shotLine(outside,{x:from.x,y:from.y+1.4,z:from.z},{x:q.x,y:(q.y||0)+1.1,z:q.z},90);sound.shot(distance(from))
  if(q===p&&!p.chill&&!cover.on&&!w.game&&!shielded(p.hide,p,from))damage(o.dmg,null,o.i===boss?mob.boss.name:'Sukkmask')
}

// ---- Drawing: the lads while the gang stands, then the boss; down ones stay where they fell.
function draw(){
  const on=s&&!s.result&&p.room==='city'&&!w.game
  if(!on){if(cast.length&&(!s||p.room!=='city'||w.game))clear();return cast.length?undefined:seldom}
  const now=net.now(),time=performance.now()/1000,show=distance(den)<600
  const want=s.phase==='boss'?[boss]:lads.map((_,i)=>i)
  for(const i of want)if(!cast[i]){i===boss?chief():lad(i);enlist(cast[i])}
  for(const c of cast){
    if(!c)continue
    c.g.visible=show
    const hp=c.i===boss?s.boss?.hp:s.lads[c.i]
    if(!(hp>0)){if(!c.seen){const o=at(s.start,c.i,now);c.g.position.set(o.x,floor(o.x,o.z),o.z);c.g.rotation.y=o.a}fall(c,c.seen);continue}
    c.seen=true
    const o=at(s.start,c.i,now)
    c.g.position.set(o.x,floor(o.x,o.z),o.z);c.g.rotation.y=o.a
    if(show)stepNpc({position:c.g.position,userData:c.actor.userData},time,c.i)
  }
}
function hud(){
  if(!bar)return
  const show=s&&(!s.result||net.now()-s.over<mob.show)
  bar.hidden=!show
  pin(running())
  if(!show)return
  // B1749: far from the fight only a small line over the small map; the wide bar is for those who are there.
  bar.classList.toggle('far',!s.result&&(p.room!=='city'||distance(den)>mob.near))
  const left=Math.max(0,Math.ceil((s.end-net.now())/1000)),top=s.phase==='boss'
  const hp=top?s.boss.hp:s.lads.reduce((a,h)=>a+Math.max(0,h),0),max=top?s.boss.max:mob.hp*lads.length
  denPin.label=top?mob.boss.name+' · '+s.boss.hp+'/'+s.boss.max:mob.name+' · püsti '+standing(s)+'/'+lads.length
  bar.querySelector('i').style.width=(100*hp/max)+'%'
  bar.querySelector('b').textContent=top?'☠ '+mob.boss.name:'🎭 '+mob.name+' · püsti '+standing(s)+'/'+lads.length
  bar.querySelector('small').textContent=s.result?results[s.result]:(bar.classList.contains('far')?'🎭 '+(top?mob.boss.name:mob.name)+' · ':'Lahkub veel ')+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+(bar.classList.contains('far')?' · '+den.name:' · kõik kokku: '+den.name)
}
onSetup(()=>{
  bar=document.createElement('div');bar.id='mobBar';bar.hidden=true;bar.lang='et'
  bar.style.cssText='position:fixed;top:52px;left:50%;transform:translateX(-50%);width:min(420px,80vw);z-index:5;pointer-events:none;'+
    'background:#1c1416cc;color:#fff;border-radius:8px;padding:6px 10px;font:600 13px DM,Arial;text-align:center'
  bar.innerHTML='<b></b><div style="height:9px;background:#444;border-radius:4px;margin:4px 0;overflow:hidden"><i style="display:block;height:100%;background:linear-gradient(#f2c14e,#b8862b)"></i></div><small></small>'
  document.getElementById('tasks').append(bar)
  net.onMob=got
  for(const m of net.mobEarly||[])got(m)
  net.mobEarly=null
})
onFrame(485,()=>draw())
onUi(461,()=>hud())
testApi({mob:{
  get state(){return s},next:()=>next,said:()=>[...said],
  bar:()=>bar.hidden?'':bar.textContent,pins:()=>mapMarks.filter(m=>m===denPin).map(m=>m.label),
  cast:()=>cast.filter(Boolean).map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z,down:c.down,visible:c.g.visible})),
  force:test=>net.send({mob:{test}}),hit:(i,k)=>net.send({mob:{hit:{i,k}}}),
  local:i=>cast[i]?.local
}})
