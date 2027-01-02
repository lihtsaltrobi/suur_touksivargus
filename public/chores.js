// B932: local tasks in the smaller settlements. Every tile outside Tallinn derives its
// tasks from the bundled tile layer (chores-rules.js), so both players find the same
// task at the same spot. B2433: whoever needs help stands in a scene that shows it (plea.js, chores-folk.js, chores-art.js;
// docs/chores.md): E starts, X gives up. Progress, pay and the cooldown are this player's own.
import {about} from './goal-rules.js'
import {quits} from './pad-extras.js'
import {group,dispose} from './art.js'
import {pickup} from './task-art.js'
import {generating,begin,step,target,reward,status,kinds,reach,cooldown} from './chores-rules.js'
import {folk} from './chores-folk.js'
import * as A from './chores-art.js'
import {raising,baked,settle,solidsAt,glints,shimmer,inHands} from './plea.js'
import {far,gone,build as near,inView} from './plea-rules.js'
import {setExtras} from './props-rules.js'
import {sharer,work} from './picture-share.js'
import {finish as atOnce} from './build-steps.js'
import {stops} from './rail.js'
import {ping,blip,windBell} from './sound.js'
import {toast,mapMarks} from './hud.js'
import {G,w,p,stats,town,outside,camera,onFrame,onKey,onPrompt,ask,testApi,distance,seldom,inTime} from './game.js'
import {earn} from './earn.js'
import {track} from './job-registry.js'

let run=null,ui=0,hands=null,shine=null,shineKey='',finding=null,making=null
const done=new Map(),stands=new Map() // stands: by the task's id, what stands there now
const open=t=>!(done.get(t.id)>G.elapsed)&&run?.task.id!==t.id&&!stands.get(t.id)?.spent
// Tasks of the loaded tiles, generated once per tile from its own layer and what stands on it, one tile at a time in steps.
const seeking=sharer(1),raise=sharer(1)
const layer=t=>({...t,ways:t.sources.ways,blocks:t.sources.tile,reach:t.sources.reach,over:t.sources.over,ponds:t.sources.ponds,props:t.props})
function all(now=false){
  const out=[]
  for(const [key,t] of town.tiles){
    if(!t.chores&&t.built&&t.sources.ways&&t.sources.tile&&(now||!finding)){
      const [i,j]=key.split(',').map(Number),steps=generating(layer(t),i,j,stops)
      if(now)t.chores=atOnce(steps);else finding={t,steps}
    }
    if(t.chores)out.push(...t.chores)
  }
  return out
}
// Whether nobody sees q go or come.
const hidden=q=>{const d=distance(q);if(d>gone)return true;const e=camera.matrixWorld.elements;return d>25&&!inView(camera.position,Math.atan2(e[8],e[10]),q.x,q.z)}

// ---- What stands there: whoever asks, their scene, the things that lie about and what stands at the points of a round.
const put=(o,q,span=.3)=>{settle(o,q,span);return o}
function* stand(t){
  const k=kinds[t.kind],f=folk[t.kind],solids=A.solids[t.kind]
  const c=yield* raising({...f,key:'chore:'+t.id,x:t.x,z:t.z,a:t.a,who:k.who,seed:t.id.length+Math.abs(Math.round(t.x)),set:['chore:'+t.kind,A.sets[t.kind]],solids})
  const st={t,c,items:[],spots:[],end:null,spent:false,rung:0}
  t.points.forEach((q,n)=>{
    const at={a:n*2.1,...q},o=group(outside);o.name=k.item||k.title
    if(k.mode==='collect'){pickup(o,t.kind);put(o,at);st.items.push({o,at})}
    else if(A.spots[t.kind]){
      baked(o,'chore-spot:'+t.kind,A.spots[t.kind]);put(o,at,.8);st.spots.push({o,at,done:false})
      setExtras('chore:'+t.id+':'+n,solidsAt(at,A.spotSolids[t.kind]))
    }else dispose(o)
  })
  if(t.ball){const o=group(outside);o.name='Pall';baked(o,'chore-ball',A.ballOf);st.ball=o}
  if(t.kind==='bell'){st.bell=group(c.g,...A.bellAt);baked(st.bell,'chore-bell',A.bellOf)}
  return st
}
function* otherEnd(st){
  const {t}=st,k=t.kind,f=folk[k].end
  st.end=yield* raising({...f,key:'chore-end:'+t.id,...t.points[0],who:'Saaja',set:['chore-end:'+k,A.ends[k]],solids:A.endSolids[k]})
}
const noEnd=st=>{st.end?.clear();st.end=null}
function away(st){
  noEnd(st);st.c.clear();for(const q of [...st.items,...st.spots])dispose(q.o);if(st.ball)dispose(st.ball)
  st.spots.forEach((_,n)=>setExtras('chore:'+st.t.id+':'+n,[]));stands.delete(st.t.id)
}
const fill=(st,n)=>{const k=st.t.kind;if(A.stocks[k])st.c.fill(n?'chore:'+k+':'+n:'',g=>A.stocks[k](g,n))}
// One step of whoever is being made, a little in each picture.
function make(){
  if(!making)return
  const q=work(raise,making.steps,1.5)
  if(!q)return
  if(q.value)stands.set(making.id,q.value)
  making=null
}
// A few times a second: who is near enough to stand there, what of it shows, and what goes once nobody looks.
function tend(list){
  for(const st of [...stands.values()]){
    const {t}=st,mine=run?.task.id===t.id
    if(!mine&&(distance(t)>near+30||st.spent&&!(done.get(t.id)>G.elapsed)&&hidden(t))){away(st);continue}
    if(!mine&&st.end&&hidden(t.points[0]))noEnd(st)
    if(!mine&&!st.spent&&hidden(t))fill(st,0)
    if(distance(t)>near)continue
    const got=mine?run.got:null
    st.items.forEach((q,n)=>{
      const on=!st.spent&&!got?.[n]
      if(on&&!q.o.visible&&!hidden(q.at))return
      q.o.visible=on;if(on)put(q.o,q.at)
    })
    st.spots.forEach((q,n)=>{
      put(q.o,q.at,.8)
      if(!mine&&!st.spent&&q.done&&hidden(q.at)){dispose(q.pic);q.done=false}
    })
    if(st.ball&&!mine){const b=t.ball;st.ball.position.set(b.x,town.height(b.x,b.z)+.3,b.z);st.ball.visible=true}
  }
  if(making)return
  if(run&&kinds[run.task.kind].mode==='carry'){const st=stands.get(run.task.id);if(st&&!st.end&&!st.spent&&distance(run.task.points[0])<near){making={id:run.task.id,steps:otherEnd(st)};return}}
  let best=null,d=near
  for(const t of list){
    if(stands.has(t.id)||town.water(t.x,t.z))continue
    const mine=run?.task.id===t.id,e=distance(t)
    // Somebody helped already comes back only where nobody looks.
    if(e<d&&(mine||open(t)&&(!done.has(t.id)||hidden(t)))){d=e;best=t}
  }
  if(best)making={id:best.id,steps:stand(best)}
}
// What the player has in the hands: the thing to be delivered, or the last one picked up and not brought yet.
function hold(key,draw){
  if(hands?.key===key)return
  if(hands)dispose(hands.o);hands=null
  if(key){const o=group(outside);o.name='käes';draw(o);o.visible=false;hands={key,o}}
}
function holds(){
  if(!run)return hold('')
  const {k,task:{kind}}=run
  if(k.mode==='carry')return hold('carry:'+kind,g=>baked(g,'chore-carry:'+kind,A.carried[kind]))
  const n=k.mode==='collect'?run.got.filter(Boolean).length-run.home:0
  hold(n>0?'pick:'+kind:'',g=>pickup(g,kind))
}
// The shine round what is still to be fetched or reached.
function shines(){
  const list=!run||run.k.mode==='goals'?[]:run.phase==='back'?[]:run.task.points.filter((_,n)=>!run.got[n]),key=list.length?run.task.id+run.got.map(Number).join(''):''
  if(key===shineKey)return
  shineKey=key;if(shine)dispose(shine);shine=key?glints(list,run.k.mode==='collect'?.62:1.1):null
}
function start(t){
  if(run)return false
  run=begin(t);run.at=G.elapsed;blip()
  const st=stands.get(t.id),{go}=folk[t.kind],k=run.k
  if(st){for(const q of st.items)q.o.visible=true;fill(st,0)}
  if(!st?.c.say(go))toast(k.who+': „'+go+'“')
  if(k.mode==='carry'&&t.street)toast('Aadress: '+t.street)
  holds();shines();return true
}
function stop(msg){
  if(w.destination===run?.goal)w.destination=null
  if(msg)toast(msg);run=null;holds();shines()
}
function finish(){
  const sum=reward(run),{task,k}=run,st=stands.get(task.id),f=folk[task.kind],last=st?.end||st?.c
  earn(stats,sum,'chores');ping()
  done.set(task.id,G.elapsed+cooldown)
  if(st){
    st.spent=true;st.c.thank(st.end?'':f.thanks)
    if(st.end){st.end.fill('chore-given:'+task.kind,A.given[task.kind]);st.end.thank(f.end.thanks)}
  }
  stop(last?'Aitäh! · +€'+sum:k.who+': „'+(f.thanks||f.end.thanks)+'“ · +€'+sum)
}
quits(()=>run&&!w.game?'Ülesanne: '+run.k.title:'')
onKey(50.5,e=>{if(e.code==='KeyX'&&run&&!w.game){stop('Ülesanne jäi pooleli');return true}})
// After care (77), before rides and the office.
onPrompt(78,()=>{
  if(run||w.game||p.ride||p.room!=='city')return false
  for(const st of stands.values())if(open(st.t)&&!st.c.down()&&(distance(st.c.spot)<reach||distance(st.t)<reach)){
    const k=kinds[st.t.kind];return ask('E',k.who+' · '+k.title,()=>start(st.t))
  }
  return false
})
onFrame(247,dt=>{
  if(w.game||p.room!=='city'){if(run)stop();return}
  if(finding){const q=work(seeking,finding.steps,1.5);if(q){finding.t.chores=q.value;finding=null}}
  make()
  if(run){
    const was=run.got.filter(Boolean).length,score=run.score,home=run.home,st=stands.get(run.task.id)
    run={...step(run,p,dt),at:run.at}
    if(run.ball&&st?.ball){const b=st.ball;b.position.set(run.ball.x,town.height(run.ball.x,run.ball.z)+.3,run.ball.z);b.rotation.x+=Math.hypot(run.ball.vx,run.ball.vz)*dt/.3}
    if(run.score>score){toast('Värav! '+run.score+'/'+run.k.n);if(st)fill(st,run.score)}
    else if(run.got.filter(Boolean).length>was){
      blip();run.got.forEach((g,n)=>{
        if(!g||!st)return
        if(st.items[n])st.items[n].o.visible=false
        const q=st.spots[n];if(q&&!q.done&&A.done[run.task.kind]){q.done=true;q.pic=baked(q.o,'chore-done:'+run.task.kind,A.done[run.task.kind])}
      })
      if(run.task.kind==='timetable')toast('Tahvlil on kirjas 14.20. Mine ja ütle talle.')
    }
    if(run.home>home&&st){fill(st,run.home);blip()}
    holds();shines();shimmer(G.elapsed)
    if(run.phase==='done')return finish()
    const to=target(run,p)
    if(w.destination===run.goal||!w.destination){run.goal={x:to.x,z:to.z};w.destination=run.goal}
  }
  let any=!!run||!!making||!!finding
  for(const st of stands.values()){
    const {t}=st,mine=run?.task.id===t.id
    if(distance(t)<far+5){
      any=true
      st.c.live(dt,{asks:!run&&open(t),aim:mine?target(run,p):t.points[0],shows:mine&&G.elapsed-run.at<4?'point':''})
      if(st.bell)ring(st)
    }
    if(st.end&&distance(t.points[0])<far+5){any=true;st.end.live(dt,{asks:mine,free:false})}
  }
  // Who stands there and the map pins for the open tasks nearby, a few times a second.
  if((ui+=dt)<.3)return any?undefined:inTime(.3-ui)
  ui=0
  const list=all()
  // Only its own pins: other modules keep theirs in the same list.
  for(let i=mapMarks.length;i--;)if(mapMarks[i].chore)mapMarks.splice(i,1)
  for(const t of list)if(open(t))mapMarks.push({x:t.x,z:t.z,color:parseInt(kinds[t.kind].color.slice(1),16),icon:'!',label:kinds[t.kind].title,chore:true})
  tend(list)
})
// The bell, once it has its rope again: it swings for some seconds and strikes each time it turns.
function ring({c,bell,t}){
  const s=c.pleased?G.elapsed-c.pleased:99
  bell.rotation.x=s<11?.55*Math.sin(s*2.6)*Math.min(1,(11-s)/5):0
  const n=s<9?Math.floor(s*2.6/Math.PI):-1,st=stands.get(t.id)
  if(n>=0&&n!==st.rung-1){st.rung=n+1;windBell(distance(t),{x:t.x,y:town.height(t.x,t.z)+3,z:t.z},2)}
}
const handle={suitcase:.66,canister:.56,backpack:.62} // these have one to carry them by, metres over the foot
onFrame(476.5,()=>{if(hands)inHands(hands.o,handle[run?.task.kind])}) // once every figure has its pose (sync.js)
// B1881: the steps for the phone's Tööotsad. The one picked stays the goal while its task is open.
let picked=null
const nearestTask=q=>{let best=null,d=Infinity;for(const t of all(true))if(open(t)){const e=Math.hypot(t.x-q.x,t.z-q.z);if(e<d){d=e;best=t}}return best}
const spotOf=t=>t&&{x:t.x,z:t.z,label:kinds[t.kind].title}
track('chores',{
  at:q=>spotOf(nearestTask(q)),
  start(){picked=run?.task||nearestTask(p);return !!picked},
  step(){
    if(run)return {i:run.phase==='back'?3:2,at:null,text:run.phase==='back'?'Mine tagasi: '+run.k.who:run.k.title}
    if(!picked||!open(picked))picked=nearestTask(p)
    return picked&&{i:distance(picked)<8?1:0,at:spotOf(picked),text:distance(picked)<8?'Räägi: '+kinds[picked.kind].who:''}
  }
})
onFrame(304,()=>{if(!run)return seldom;if(!w.game&&!G.objective)G.goal('chores',status(run,p))})
about('chores',{gets:()=>run&&'€'+reward(run),to:()=>run?.goal,quit:()=>stop('Ülesanne jäi pooleli')})
testApi({chores:{
  all:()=>all(true),kinds,stands,get run(){return run},start,stop,
  near:()=>all(true).filter(t=>open(t)&&distance(t)<near).map(t=>({id:t.id,kind:t.kind,x:t.x,z:t.z,points:t.points})),
  target:()=>run&&target(run,p),prompt:()=>G.action?.label,
}})
