// B932: local tasks in the smaller settlements. Every tile outside Tallinn derives its
// tasks from the bundled tile layer (chores-rules.js), so both players find the same
// task at the same spot. A post with a "!" marks the giver, E starts, X gives up.
// Progress, pay and the cooldown are this player's own.
import {about} from './goal-rules.js'
import {quits} from './pad-extras.js'
import {group,box,orb,cyl,sign,dispose} from './art.js'
import {pickup} from './task-art.js'
import {generate,begin,step,target,reward,status,kinds,reach,cooldown} from './chores-rules.js'
import {stops} from './rail.js'
import {ping,blip} from './sound.js'
import {toast,mapMarks} from './hud.js'
import {G,w,p,stats,town,outside,onFrame,onKey,onPrompt,ask,testApi,distance,seldom} from './game.js'
import {earn} from './earn.js'
import {track} from './job-registry.js'

const near=220
let run=null,props=[],ui=0
const done=new Map(),posts=new Map()
const open=t=>!(done.get(t.id)>G.elapsed)&&run?.task.id!==t.id
// Tasks of the loaded tiles, generated once per tile from its own layer.
function all(){
  const out=[]
  for(const [key,t] of town.tiles){
    if(!t.chores&&t.sources.ways&&t.sources.tile){const [i,j]=key.split(',').map(Number);t.chores=generate({...t,ways:t.sources.ways,blocks:t.sources.tile},i,j,stops)}
    if(t.chores)out.push(...t.chores)
  }
  return out
}
// The giver's post: a pole, a "!" and the task's name.
function post(t){
  const k=kinds[t.kind],g=group(outside,t.x,town.height(t.x,t.z),t.z)
  cyl(g,0x3a3f4b,0,1,0,.08,2,.08)
  sign(g,'!',0,2.5,0,.55,.55,k.color,'#152033',true)
  sign(g,k.title,0,1.9,0,2.6,.36,'#152033','#ffffff',true)
  return g
}
function clearProps(){for(const o of props)dispose(o);props=[]}
// What the running task shows: items to pick, posts to visit, a house door, or a ball and goal.
function build(){
  clearProps()
  const {k,task}=run,y=(x,z)=>town.height(x,z)
  if(k.mode==='goals'){
    const goal=task.points[0],a=Math.atan2(goal.x-task.x,goal.z-task.z),g=group(outside,goal.x,y(goal.x,goal.z),goal.z,a)
    for(const s of [-1.6,1.6])cyl(g,0xffffff,s,.8,0,.07,1.6,.07)
    box(g,0xffffff,0,1.6,0,3.3,.08,.08)
    const ball=group(outside,task.x,y(task.x,task.z),task.z);orb(ball,0xffffff,0,.3,0,.6,.6,.6);orb(ball,0x152033,0,.3,.22,.2,.2,.2)
    props=[g,ball];return
  }
  props=task.points.map((q,n)=>{
    const g=group(outside,q.x,y(q.x,q.z),q.z)
    if(k.mode==='collect'){
      pickup(g,task.kind)
      sign(g,k.item,0,1.2,0,1.4,.3,'#152033','#ffffff',true)
    }else{
      cyl(g,0x3a3f4b,0,.8,0,.06,1.6,.06)
      sign(g,k.mode==='carry'?'Siia':run.task.kind==='timetable'?'Sõiduplaan':run.task.kind==='bell'?'Kell':'Plakat '+(n+1),0,1.8,0,1.6,.4,k.color,'#152033',true)
    }
    return g
  })
}
function start(t){
  if(run)return false
  run=begin(t);build();blip()
  const k=run.k
  toast(k.who+': '+(k.mode==='collect'?'Palun korja '+k.n+' × '+k.item+' ja too mulle.':k.mode==='carry'?'Palun vii see '+(t.street||'majja')+'.':k.mode==='goals'?'Löö '+k.n+' väravat!':k.title+', palun.'))
  return true
}
function stop(msg){
  if(w.destination===run?.goal)w.destination=null
  clearProps();if(msg)toast(msg);run=null
}
function finish(){
  const sum=reward(run)
  earn(stats,sum,'chores');ping()
  done.set(run.task.id,G.elapsed+cooldown)
  stop(run.k.who+': Aitäh! · +€'+sum)
}
quits(()=>run&&!w.game?'Ülesanne: '+run.k.title:'')
onKey(50.5,e=>{if(e.code==='KeyX'&&run&&!w.game){stop('Ülesanne jäi pooleli');return true}})
// After care (77), before rides and the office.
onPrompt(78,()=>{
  if(run||w.game||p.ride||p.room!=='city')return false
  const t=all().find(t=>open(t)&&distance(t)<reach)
  return !!t&&ask('E',kinds[t.kind].who+' · '+kinds[t.kind].title,()=>start(t))
})
onFrame(247,dt=>{
  if(w.game||p.room!=='city'){if(run)stop();return}
  if(run){
    const was=run.got.filter(Boolean).length,score=run.score
    run=step(run,p,dt)
    if(run.ball){const b=props[1];b.position.set(run.ball.x,town.height(run.ball.x,run.ball.z),run.ball.z);b.rotation.x+=Math.hypot(run.ball.vx,run.ball.vz)*dt/.3}
    else run.got.forEach((g,n)=>{if(g&&props[n])props[n].visible=false})
    if(run.score>score)toast('Värav! '+run.score+'/'+run.k.n)
    else if(run.got.filter(Boolean).length>was){blip();if(run.task.kind==='bell')toast('Bimm-bamm!')}
    if(run.phase==='done')return finish()
    const to=target(run,p)
    if(w.destination===run.goal||!w.destination){run.goal={x:to.x,z:to.z};w.destination=run.goal}
  }
  // Posts and map pins for the open tasks nearby, rebuilt a few times a second.
  if((ui+=dt)<.3)return
  ui=0
  const list=all(),seen=new Set()
  // Only its own pins: other modules keep theirs in the same list.
  for(let i=mapMarks.length;i--;)if(mapMarks[i].chore)mapMarks.splice(i,1)
  for(const t of list){
    if(!open(t))continue
    mapMarks.push({x:t.x,z:t.z,color:parseInt(kinds[t.kind].color.slice(1),16),icon:'!',label:kinds[t.kind].title,chore:true})
    if(distance(t)>near)continue
    seen.add(t.id)
    if(!posts.has(t.id))posts.set(t.id,post(t))
  }
  for(const [id,g] of posts)if(!seen.has(id)){dispose(g);posts.delete(id)}
})
// B1881: the steps for the phone's Tööotsad. The post picked stays the goal while its task is open.
let picked=null
const nearestTask=q=>{let best=null,d=Infinity;for(const t of all())if(open(t)){const e=Math.hypot(t.x-q.x,t.z-q.z);if(e<d){d=e;best=t}}return best}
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
  all,kinds,get run(){return run},start,
  near:()=>all().filter(t=>open(t)&&distance(t)<near).map(t=>({id:t.id,kind:t.kind,x:t.x,z:t.z,points:t.points})),
  target:()=>run&&target(run,p),prompt:()=>G.action?.label,
}})
