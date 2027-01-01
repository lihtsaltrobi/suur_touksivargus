// B2031: the islands alive (island-place.js: where, island-art.js: what stands there, island-work-rules.js: the works and their
// rules): who asks for help stands by the road, the mills turn, the torches and the beacon burn. Only while one is near.
import {quits} from './pad-extras.js'
import {group,box,orb,cyl,spire,sign,lit,dispose} from './art.js'
import {LAMP} from './lit-rules.js'
import {floors} from './clearings.js'
import {puff} from './puffs.js'
import {ping,blip,tick} from './sound.js'
import {toast,mapMarks} from './hud.js'
import {releaseMouse} from './input.js'
import {earn} from './earn.js'
import * as tale from './tales.js'
import {taleOf} from './tale-rules.js'
import {track} from './job-registry.js'
import {isDown} from './folk.js'
import {G,w,p,stats,outside,floor,down,net,onFrame,onKey,onPrompt,ask,testApi,distance,seldom,ui} from './game.js'
import {looks,person,drop,live,dressedOn} from './vargamae-people.js'
import './vabaohu-people.js' // its country clothes
import {sails} from './island-art.js'
import * as P from './island-place.js'
import {standing as sidecars,paints} from './sidecar-rules.js' // B2276
import {special} from './hitch.js'
import {MANNI,freeSeat} from './hitch-rules.js'
import {capacity} from './seats.js'
import * as R from './island-work-rules.js'

const clothes={linnus:'endel',angla:'toomas',koguva:'miina',kopu:'arvo',kihnu:'leena',vormsi:'vaike'}
for(const q of R.works)looks['saar'+q.id]={...looks[clothes[q.id]],name:q.who}
special[MANNI]=o=>dressedOn(o,'saarkihnu')
// What a work needs stands ready beside who asks: a bicycle on Vormsi, and B2276 the sidecar motorcycles of Kihnu for anybody.
const ready=[...sidecars.map(([id,x,z,a,k])=>({type:'Sidecar',color:paints[k],x,z,a,id})),{type:'Bike',color:0x2f6f9a,x:-85015,z:50303.5,a:.4,id:'saar:vormsi'}]
floors.push(t=>{for(const q of ready)if(P.owns(t,q.x,q.z)){t.rides.push({x:q.x,z:q.z,a:q.a,type:q.type,color:q.color,id:q.id});t.keep.push([q.x,q.z,q.type==='Sidecar'?2.2:1.4])}
  for(const q of R.works)if(P.owns(t,q.at.x,q.at.z))t.keep.push(...R.wayIn(q.at,t.ways||[]))
  for(const q of R.works){for(const o of [q.at,q.from,q.to,...(q.mode==='visit'?q.points:[])])if(o&&P.owns(t,o.x,o.z))t.keep.push([o.x,o.z,2])}})
const near=160,far=210
let run=null,props=[],check=0,goal=null,beacon=0
const here=new Map(),again=new Map(),tended=new Set()
const free=()=>p.room==='city'&&!w.game&&!down()&&!p.seat&&!p.carry
const open=q=>!(again.get(q.id)>G.elapsed)&&run?.w!==q
for(const q of R.works)mapMarks.push({x:q.at.x,z:q.at.z,color:0x3f8f7a,icon:q.icon,label:q.island+': '+q.title})
// ---- What the running work shows.
function torch(o){const y=floor(o.x,o.z),g=group(outside,o.x,y,o.z);cyl(g,0x4a3b2c,0,.75,0,.09,1.5,.09);cyl(g,0x2f3134,0,1.5,0,.26,.2,.26);const f=group(g,0,1.6,0);lit(f,0xffa53a,LAMP,0,.22,0,.2,.42,.2);spire(f,0xffd98a,0,.5,0,.16,.34,.16);f.visible=false;g.userData.flame=f;return g}
function build(){
  clear();const q=run.w
  if(q.id==='linnus')props=q.points.map(torch)
  if(q.id==='koguva'){const g=group(outside,q.from.x,floor(q.from.x,q.from.z),q.from.z);for(let i=0;i<9;i++)orb(g,i%3?0x8d8a84:0x6f7480,Math.cos(i*2.4)*(.3+i*.08),.18+(i%2)*.14,Math.sin(i*2.4)*(.3+i*.08),.5,.4,.46);const h=group(outside,q.to.x,floor(q.to.x,q.to.z),q.to.z);sign(h,'AUK AIAS',0,1.5,0,1.3,.34,'#3f8f7a','#ffffff',true);props=[g,h]}
  if(q.id==='kopu'){const g=group(outside,q.from.x,floor(q.from.x,q.from.z),q.from.z);for(let i=0;i<18;i++)cyl(g,i%2?0xa5835a:0x8a6b47,-.75+(i%6)*.3,.16+Math.floor(i/6)*.27,0,.26,1.5,.26).rotation.x=Math.PI/2;const h=group(outside,q.to.x,floor(q.to.x,q.to.z),q.to.z);box(h,0x8a6440,0,.35,0,1,.6,.8);cyl(h,0x9b8f7b,0,4,0,.05,7,.05);props=[g,h]}
}
function clear(){for(const o of props)dispose(o);props=[]}
// What one carries, in the arms.
let load=null
function carry(on){if(load){dispose(load);load=null}if(!on)return;load=group(outside);if(run.w.id==='kopu')for(let i=0;i<4;i++)cyl(load,0xa5835a,(i%2)*.18-.09,Math.floor(i/2)*.16,0,.15,.8,.15).rotation.z=Math.PI/2;else orb(load,0x8d8a84,0,.05,0,.46,.36,.4)}
// ---- Begin, give up, finish.
function start(q){if(run)return;run=R.begin(q);if(taleOf(q.id))tale.begin(q.id);if(q.id==='angla')tended.clear();build();blip();toast(q.title+' · '+(q.mode==='cycle'?'istu rattale':q.mode==='drive'?'istu külgkorviga rattale, Manni tuleb korvi':'E teeb töö ära'))}
function stop(text){const q=run?.w;if(run?.aboard){delete p.hitch;net.update()}if(q&&taleOf(q.id)&&run.phase!=='done')tale.quit(q.id);carry(false);clear();run=null;if(goal&&w.destination===goal)w.destination=null;goal=null;if(text)toast(text);return q}
function talk(q){
  releaseMouse()
  ui.choose(q.who+' · '+q.island,q.ask,[['Aitan · '+(taleOf(q.id)?tale.offered(q.id):'€'+q.pay),()=>start(q),!!run],['Teine kord',()=>{}]],{who:here.get(q.id)?.g})
}
function finish(){
  const q=run.w;again.set(q.id,G.elapsed+R.rest);if(taleOf(q.id))tale.end(q.id,q.pay,'island');else{earn(stats,q.pay,'island');ping()}
  if(q.id==='kopu')beacon=G.elapsed+240
  const kept=q.id==='linnus'?props.splice(0):[];if(kept.length)burning.push({props:kept,until:G.elapsed+240})
  stop(q.who+': '+q.done+(taleOf(q.id)?'':' · +€'+q.pay))
}
const burning=[]
quits(()=>run&&!w.game?'Töö: '+run.w.title:'')
onKey(50.51,e=>{if(e.code==='KeyX'&&run&&!w.game&&!p.ride){stop('Töö jäi pooleli');return true}})
onPrompt(78.1,()=>{
  if(!free()||p.ride)return false
  if(run){
    const o=R.offer(run,p)
    if(o)return ask('E',o.label,()=>{
      const i=o.i,did=R.act(run,p);if(!did)return;tick()
      if(did==='take')carry(true)
      if(did==='put'){carry(false);blip()}
      if(did==='do'){if(run.w.id==='linnus')props[i].userData.flame.visible=true;if(run.w.id==='angla')tended.add(P.angla[i].id);blip()}
      if(run.phase==='done')finish()
    })
  }
  for(const q of R.works){const o=here.get(q.id);if(o&&open(q)&&!isDown(o.g)&&distance(o.g.position)<3)return ask('E','Räägi · '+q.who,()=>talk(q))}
  return false
})
const plan={see:null,pose:'hips',talk:false}
onFrame(493.7,dt=>{
  // Who asks is there while one is near; the mills turn in the wind, those of Angla once they are turned into it.
  if((check+=dt)>.5){
    check=0
    for(const q of R.works){const my=run?.w===q&&run.at?run:null,at=my?my.at:q.at,d=my?.aboard?Infinity:distance(at);let o=here.get(q.id);if(o&&my&&!my.aboard&&Math.hypot(o.g.position.x-at.x,o.g.position.z-at.z)>3){drop(o);here.delete(q.id);o=null}if(!o&&d<near&&p.room==='city')here.set(q.id,person('saar'+q.id,{...at,a:0},{role:true,talk:false}));else if(o&&(d>far||p.room!=='city')){drop(o);here.delete(q.id)}}
    for(let i=burning.length;i--;)if(burning[i].until<G.elapsed||distance(burning[i].props[0].position)>600){for(const o of burning[i].props)dispose(o);burning.splice(i,1)}
  }
  for(const [id,o] of here){if(isDown(o.g))continue;plan.see=distance(o.g.position)<14?p:null;plan.talk=distance(o.g.position)<4;live(o,dt,plan)}
  const t=G.elapsed;for(const [id,o] of sails)if(distance(o)<420){if(!o.mesh.parent?.parent){sails.delete(id);continue}if(id.startsWith('angla')&&!tended.has(id))continue;o.mesh.rotation.z=(Math.abs(o.x)%7)+t*(id==='angla1'?.45:.66);o.mesh.updateMatrix()}
  if(beacon>t){const l=P.lights[0];if(distance(l)<900&&Math.random()<dt*7)puff('smoke',l.x+Math.random()-.5,floor(l.x+13,l.z)+l.h+4,l.z+Math.random()-.5,0,1.2,0)}
  if(!run)return
  if(w.game||p.room!=='city'){stop('Töö jäi pooleli');return}
  if(load){load.position.set(p.x-Math.sin(p.a||0)*.42,p.y+1.02,p.z-Math.cos(p.a||0)*.42);load.rotation.y=p.a||0}
  // Who rides along sits in a seat for everybody (p.hitch, hitch.js); a hitchhiker already there keeps it.
  const seat=run.w.mode==='drive'&&!run.aboard?p.ride&&capacity(p.ride)&&!p.hitch?freeSeat(w.others,net.id,p.ride,!!p.nav):0:1
  const did=R.step(run,dt,p,p.ride||'',p.speed||0,seat)
  if(did==='aboard'){p.hitch={at:seat,look:MANNI};net.update();blip();const o=here.get(run.w.id);if(o){drop(o);here.delete(run.w.id)}toast(run.w.who+(p.ride==='Sidecar'&&seat===1?' istub korvis':' istub peal')+' · '+run.w.points[run.n].name)}
  if(did==='off'){delete p.hitch;net.update();toast(run.w.who+' ootab sõiduki juures')}
  if(did==='late'){stop(run.w.who+': „Aeg sai läbi. Kirjad jõuavad homme, nagu tavaliselt."');return}
  if(did==='point'){blip();if(run.phase==='done'){finish();return}toast(run.w.points[run.n-1].name+' · '+run.n+'/'+R.total(run.w))}
  const to=R.target(run,p);if(!w.destination||w.destination===goal){if(!goal||goal.x!==to.x||goal.z!==to.z)goal={x:to.x,z:to.z};w.destination=goal}
})
onFrame(304.1,()=>{if(!run)return seldom;if(!w.game&&!G.objective)G.goal('saared',R.status(run))})
const nearest=()=>R.works.filter(open).sort((a,b)=>distance(a.at)-distance(b.at))[0]
track('saared',{
  at:()=>{const q=nearest();return q?{...q.at,label:q.island+': '+q.title}:null},
  step(){if(run)return {i:1,at:null,text:R.status(run)};const q=nearest();return q?{i:0,at:{...q.at,label:q.title},text:''}:null},
  stop(){if(run)stop('Töö jäi pooleli')}
})
testApi({islands:{works:R.works,here,sails,start,stop,get run(){return run},offer:()=>run&&R.offer(run,p),target:()=>run&&R.target(run,p),prompt:()=>G.action?.label,get props(){return props}}})
