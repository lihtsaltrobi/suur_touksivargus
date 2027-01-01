// B2115: the garages of the players' haulage firms: the free side of the haul yards at Muuga, Tartu and Pärnu (haul-yard.js). A board with
// the firm's sign, its lorries that are at home, the drivers who wait for a load and whoever has come to say something. Built while one is
// near, by the common street side of a firm (firm-street.js); where a lorry is follows from the clock, so nothing is sent for its driving.
import * as R from './haul-firm-rules.js'
import {firm,live,send} from './haul-firm.js'
import {firmStreet} from './firm-street.js'
import {said,surprises,chanceLooks} from './haul-firm-lines.js'
import {said as lines} from './business-lines.js'
import {who as staffOf} from './business-staff.js'
import {waiting} from './business-parts.js'
import {say as euro,dayOf} from './business-rules.js'
import {staffMenu,vest} from './business-people.js'
import {colourOf} from './crew-art.js'
import {T,box,group,bake,vehicle,pedestrian,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {headingTo} from './facing.js'
import {swing} from './venue-people.js'
import {setExtras,slab} from './props-rules.js'
import {toWorld,headIn} from './haul-rules.js'
import {releaseMouse} from './input.js'
import {alsoNear} from './near-cars.js' // B2362
import {standId} from './car-wear-rules.js'
import {toast} from './hud.js'
import {G,w,p,ui,net,town,scene,outside,down,onFrame,onPrompt,ask,testApi,distance,floor,seldom} from './game.js'

const U=16.2,spots=[8.5,18.5,28.5],BOARD={u:13.6,v:1.6} // the lane between the last dock and the fence
const fascia={y:3.3,z:0,w:5.6,h:.6,both:true},stood=new Map(),sets=[]
alsoNear((list,near)=>{for(const o of stood.values()){const {x,z}=o.position;if(near(x,z))list.push({o,type:'Rig',id:standId(x,z),long:5})}}) // their number plates
const paint=c=>new T.Color(colourOf(c)).getHex()
const plan=(g,b)=>!b||b.rest||!b.garages.includes(g)?[]:b.lorries.filter(l=>l.home===g).map((l,i)=>({...l,i,out:l.out??!!R.tripOf(b,l.i)})).filter(l=>!l.out)
for(const g of R.garageKeys){
  const q=R.townOf[g],a=headIn(q),at={...toWorld(q,BOARD.u,BOARD.v),a:a+Math.PI}
  const S=firmStreet({at,F:firm,fascia,back:'#22313c',trim:'#c08a2e',ink:'#f4f6f8',blank:'VABA GARAAŽ',order:304.71+R.garageKeys.indexOf(g)*.01,look(S,b){
    const l=plan(g,b),key=l.map(q=>q.i+q.type).join()+(b?.colour??'')+S.y;if(S.posts&&key===S.was)return;S.was=key
    if(!S.posts){S.posts=group(S.g);for(const x of [-2.5,2.5])box(S.posts,0x59616a,x,1.5,0,.12,3.1,.12);box(S.posts,0x22313c,0,3.3,0,5.8,.78,.08);bake(S.posts,'haul-firm-board')}
    for(const [k,m] of stood)if(k.startsWith(g)){dispose(m);stood.delete(k)}
    const solids=[slab(at.x,at.z,5.4,.3,floor(at.x,at.z)+1.6,at.a)]
    for(const o of l){const w=toWorld(q,U,spots[o.i]),y=floor(w.x,w.z),m=group(outside,w.x,y,w.z,a+Math.PI);vehicle(m,'Rig',b?paint(b.colour):undefined);m.name='Veofirma rekka';stood.set(g+o.i,m);solids.push(slab(w.x,w.z,2.5,6.4,y+3.6,a))}
    setExtras('haul-firm-'+g,solids)
  },tick(){},drop(){for(const [k,m] of stood)if(k.startsWith(g)){dispose(m);stood.delete(k)}setExtras('haul-firm-'+g,[])}})
  sets.push({g,q,a,S})
}

// ---- The people of one's own firm: beside the lorries.
const cast=new Map();let next=0
function wanted(){
  const b=firm.view&&!firm.view.rest?live():null,l=[];if(!b||p.room!=='city'||w.game)return l
  const s=sets.find(s=>s.S.set&&s.S.metres()<80&&b.garages.includes(s.g));if(!s)return l
  const c=waiting(b,net.now()),spot=(u,v)=>toWorld(s.q,u,v)
  if(c&&s.g===b.garages[0]){const q=b.people.find(o=>o.n===c.n),known=chanceLooks[c.id];l.push({k:'v'+c.id+(c.n||''),...spot(12.6,4.6),name:firm.chanceName(b),profile:known||q&&staffOf(b,q).profile,colour:!known&&q?b.colour:null,how:'guest'})}
  let i=0;for(const q of b.people)if(R.whereIs(b,q,net.now())?.free&&c?.n!==q.n&&s.g===b.garages[0]){const f=staffOf(b,q);l.push({k:'s'+q.n,...spot(13.4,8+i++*2.2),name:f.name,profile:f.profile,colour:b.colour,how:'idle',n:q.n})}
  return l.filter(q=>q.profile)
}
function people(){
  const l=wanted(),keys=new Set(l.map(q=>q.k));for(const [k,o] of cast)if(!keys.has(k)){dispose(o.o);cast.delete(k)}
  for(const q of l){
    const o=cast.get(q.k);if(o){if(!isDown(o.o))o.o.position.y=floor(q.x,q.z);continue}
    const f=pedestrian(scene,cast.size%4,q.profile,true);f.position.set(q.x,floor(q.x,q.z),q.z);f.rotation.y=headingTo(q,p);folk(f,{name:q.name,model:f,talk:false,role:true});if(q.colour!=null)vest(f,q.colour)
    cast.set(q.k,{...q,o:f});break // one a time
  }
}
const quote=t=>'„'+t+'“',goOn=[['Selge',()=>{}]]
function talk(c){
  releaseMouse();const how={who:c.o},b=live();if(!b)return
  if(c.how==='idle'){const s=b.people.find(o=>o.n===c.n),g=c.profile.model?'w':'m';if(!s)return;return ui.choose(c.name,quote((s.off===dayOf(net.now())?said.off:said.idle)[g]),staffMenu(s,send,k=>()=>ui.choose(c.name,lines[k][g],goOn,how)),how)}
  const k=waiting(b,net.now()),s=k&&surprises[k.id];if(!k)return toast('Juba läks');if(!s)return firm.show('people')
  ui.choose(c.name,quote(s.line),s.near.map(([label,does,answer],i)=>[label+(does.kind==='coffee'?' · '+euro(R.R.coffee):''),()=>send('meet',{id:k.id,way:i},()=>{if(c.o.parent)ui.choose(c.name,quote(answer),[['Nägemist!',()=>{}]],how)})]),how)
}
const onFoot=()=>p.room==='city'&&!w.game&&!down()&&!p.ride&&!p.seat&&!p.carry&&!G.boat&&!G.heli
onPrompt(78.37,()=>{
  if(G.pushing||!onFoot())return false
  const s=sets.find(s=>s.S.set&&s.S.metres()<30);if(!s)return false
  for(const c of cast.values())if(!isDown(c.o)&&distance(c.o.position)<2.4)return ask('E','Räägi · '+c.name,()=>talk(c))
  if(s.S.metres()<3.2)return ask('E',firm.view?'Firma paberid':'Asuta veofirma',()=>firm.show())
  return false
})
onFrame(304.75,()=>{
  if(performance.now()>next){next=performance.now()+600;if(cast.size||firm.view&&!firm.view.rest)people()}
  if(!cast.size)return seldom
  for(const c of cast.values()){
    const {o}=c,d=distance(o.position);if(d>60||isDown(o)||!stepNpc(o,G.elapsed))continue
    o.userData.eyes?.blink(G.elapsed);swing(o,d<9?headingTo(o.position,p):c.home??=o.rotation.y,.1)
  }
})
testApi({haulGarage:{sets,stood,cast,talk:k=>talk(cast.get(k)),town}})
