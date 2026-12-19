// B911: the phone's "Tööd" app. Lists the repeatable jobs (courier, taxi, care and two new ones:
// shop windows at Balti Jaama Turg and leaflets in Kalamaja) with place, pay, cooldown and an
// upgrade to buy. The upgrade shows on the HUD line and in the pay of the next run. Tiers and
// cooldowns are kept per player name in localStorage; money stays the client's stats.money.
// Appearance and the home are bought elsewhere (hair.js, the home plugin).
import {mailbox} from './task-art.js'
import {group,box,cyl,sign,bake,dispose} from './art.js'
import {jobs,byId,posts,tiers,fresh,revive,buy,next,wait,rested,done,waitText,payText,perkText,perkLine,effect,begin,step,status,target,ring,count,eur} from './work-rules.js'
import {inside,distance as lineDistance} from './city.js'
import {hall,shopWindows} from './market-front.js'
import {terrain} from './streets.js'
import {toast,mapMarks} from './hud.js'
import {ping,blip} from './sound.js'
import {G,onSetup,onFrame,onUi,onKey,onPrompt,ask,testApi,p,w,stats,town,outside,phoneApp,distance,floor} from './game.js'
import * as named from './name-store.js'
import {earn} from './earn.js'

const store='tood',office={x:6/Math.SQRT2,z:14/Math.SQRT2}
let state=fresh(),owner,run=null,props=[],el=null,sig=''
const marks=Object.entries(posts).map(([id,q])=>({id,x:q.x,z:q.z,color:0x59f7ac,icon:'€',label:byId[id].title}))
const signs=new Map()
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return // B1622: or the server's copy changed under it
  owner=name
  state=named.load(store,name,revive,fresh)
  for(const k in tiers)delete tiers[k]
  Object.assign(tiers,state.tiers)
}
function save(){named.save(store,owner,state)}
const ok=(x,z)=>!town.water?.(x,z)&&![...town.tiles.values()].some(t=>t.solids?.some(b=>inside(b,x,z,.8)))

function purchase(id){
  load()
  const r=buy(state,id,stats.money)
  if(r.error)return toast(r.error),false
  stats.money-=r.cost;state=r.state;save();Object.assign(tiers,state.tiers);ping()
  toast('Ostetud: '+r.name+' · '+perkText(id,state.tiers[id])+' · kehtib järgmisel tööl')
  draw(true);return true
}
function guide(id){
  const q=posts[id]||(id==='courier'?office:null)
  if(!q)return toast(byId[id].how)
  w.destination={x:q.x,z:q.z,label:byId[id].where};toast('Kaardil: '+byId[id].where+' · '+byId[id].how)
}

// The phone screen: one card per job.
const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function draw(force){
  if(!el)return
  load()
  const now=Date.now(),s=jobs.map(j=>(state.tiers[j.id]|0)+':'+wait(state,j.id,now)).join()+'|'+stats.money+'|'+(run?.id||'')
  if(!force&&s===sig)return
  sig=s
  el.replaceChildren(...jobs.map(j=>{
    const li=tag('li','job'),t=state.tiers[j.id]|0,u=next(state,j.id),left=wait(state,j.id,now)
    li.dataset.job=j.id
    li.append(tag('b','',j.title+(t?' ★'.repeat(t):'')),tag('small','where','📍 '+j.where+' · '+j.how))
    const row=tag('div','row')
    row.append(tag('span','pay','Tasu '+payText(j.id)),tag('span','cool',j.cool?(left?'⏳ '+waitText(left):'Ootus '+waitText(j.cool)):'Kohe uuesti'))
    li.append(row)
    if(t)li.append(tag('small','have','Uuendus: '+effect(j.id,t).name+' ('+perkText(j.id,t)+')'))
    const act=tag('div','row'),go=tag('button','go','Juhata')
    go.type='button';go.onclick=()=>guide(j.id);act.append(go)
    if(u){
      const b=tag('button','buy','Osta '+u.name+' · '+eur(u.cost))
      b.type='button';b.title=perkText(j.id,t+1);b.disabled=stats.money<u.cost
      b.onclick=()=>purchase(j.id);act.append(b,tag('small','perk',perkText(j.id,t+1)))
    }else act.append(tag('small','perk','Kõik uuendused olemas'))
    li.append(act)
    return li
  }))
}

// The posts of the two new jobs, and the windows or mailboxes of a running round.
function post(id){
  const q=posts[id],g=group(outside,q.x,floor(q.x,q.z),q.z)
  cyl(g,0x3a3f4b,0,1,0,.08,2,.08)
  sign(g,'€',0,2.5,0,.55,.55,'#59f7ac','#152033',true)
  sign(g,'TÖÖ · '+byId[id].title,0,1.9,0,2.6,.36,'#152033','#ffffff',true)
  return g
}
function clearApproach(q){
  const {x,z}=q,t=town.current(x,z)
  return t?.built&&ok(x,z)&&!t.rails.some(line=>lineDistance(line,x,z)<2)&&
    !t.ways.some(way=>lineDistance(way.line,x,z)<way.width/2+.5)
}
function washSpot(q){
  const g=group(outside,q.pane.x,0,q.pane.z,hall.a)
  // Only the streaks and sign disappear. The actual glass belongs to the hall.
  for(let i=0;i<5;i++){
    const stain=box(g,0xb7cdd0,(i-2)*.61,1.8+(i%2)*.38,0,.24,.68+(i%3)*.17,.025)
    stain.rotation.z=-.42
  }
  // The blade travels down the pane with the actual wash progress.
  const blade=g.userData.blade=group(g,0,2.69,.097)
  box(blade,0x263344,0,0,0,.725,.051,.056)
  box(blade,0xffc539,0,.041,0,.697,.065,.045)
  cyl(blade,0x536779,0,-.309,.047,.046,.592,.046).rotation.x=-.14
  cyl(blade,0xffc539,0,-.595,.088,.069,.214,.069).rotation.x=-.14
  bake(blade,'window-blade')
  sign(g,'Vitriin',0,3.28,.04,1.3,.3,'#152033','#ffffff',true)
  return g
}
function build(){
  clear()
  props=run.points.map(q=>{
    if(q.pane)return washSpot(q)
    const g=group(outside,q.x,floor(q.x,q.z),q.z)
    mailbox(g)
    sign(g,'Postkast',0,2.3,0,1.3,.3,'#152033','#ffffff',true)
    return g
  })
}
function clear(){for(const o of props)dispose(o);props=[]}
function start(id){
  load()
  if(run||!posts[id])return false
  if(!rested(state,id,Date.now()))return toast(byId[id].title+' · järgmine ring '+waitText(wait(state,id,Date.now()))+' pärast'),false
  const j=byId[id],q=posts[id]
  const points=id==='windows'?shopWindows().filter(clearApproach):ring(q,j.n,18,60,ok)
  if(points.length<j.n)return toast('Siin pole praegu tööd'),false
  run=begin(id,points);build();blip()
  const e=effect(id)
  toast(j.title+' · '+j.n+(id==='windows'?' vitriini · '+e.wipe+' s/aken':' postkasti · '+e.secs+' s')+' · '+eur(run.pay)+perkLine(id))
  return true
}
function stop(msg){
  if(w.destination===run?.goal)w.destination=null
  clear();run=null;if(msg)toast(msg)
}
function finish(){
  const id=run.id,sum=run.pay
  earn(stats,sum,'work');state=done(state,id,Date.now());save();ping()
  stop(byId[id].title+' · tehtud! +'+eur(sum)+perkLine(id))
}

onSetup(()=>{
  load()
  const nav=document.getElementById('phoneApps'),b=tag('button','','💼 Tööd')
  b.dataset.app='work';b.setAttribute('aria-pressed','false');b.title='Tööd';nav.append(b)
  const box=tag('div','app');box.id='workApp';box.lang='et';box.hidden=true
  el=tag('ol');el.id='workList';box.append(tag('small','note','Korduvad tööd · uuendus kehtib järgmisel tööl · välimus ja kodu ostetakse mujal'),el)
  document.getElementById('contacts').before(box)
  phoneApp.addApp('work',{title:'Tööd',el:box,show:on=>{if(on)draw(true)}})
})
onUi(310,()=>{if(phoneApp.open&&phoneApp.app==='work')draw()})
onKey(51.5,e=>{if(e.code==='KeyX'&&run&&!w.game){stop('Töö jäi pooleli');return true}})
// After chores (78).
onPrompt(79,()=>{
  if(run||w.game||p.ride||p.room!=='city')return false
  const id=Object.keys(posts).find(k=>distance(posts[k])<3)
  if(!id)return false
  load()
  const left=wait(state,id,Date.now())
  return ask('E',byId[id].title+' · '+(left?'järgmine ring '+waitText(left)+' pärast':payText(id)+perkLine(id)),()=>start(id))
})
// After chores (247), which clears the map pins.
onFrame(248,dt=>{
  for(const m of marks)if(!mapMarks.includes(m))mapMarks.push(m)
  for(const id in posts){
    const near=p.room==='city'&&distance(posts[id])<250
    if(near&&!signs.has(id))signs.set(id,post(id))
    if(near)signs.get(id).position.y=floor(posts[id].x,posts[id].z)
    if(!near&&signs.has(id)){dispose(signs.get(id));signs.delete(id)}
  }
  if(!run)return
  if(w.game||p.room!=='city')return stop()
  if(run.id==='windows'){
    const tile=town.current(hall.x,hall.z)
    if(!tile?.built)return stop('Lahkusid turult')
    const y=terrain(tile,hall.x,hall.z)
    run.points.forEach((q,i)=>{q.y=floor(q.x,q.z);props[i].position.y=y})
  }
  const had=count(run)
  run=step(run,p,dt)
  run.got.forEach((g,n)=>{
    const o=props[n]
    if(!o)return
    if(g>=1)o.visible=false
    else if(o.userData.blade)o.userData.blade.position.y=2.69-g*1.35
  })
  if(count(run)>had)blip()
  if(run.phase==='done')return finish()
  if(run.phase==='late')return stop('Aeg läbi · '+count(run)+'/'+run.points.length+' postkasti')
  const to=target(run,p)
  if(to&&(w.destination===run.goal||!w.destination||w.destination.label===byId[run.id].where)){run.goal={x:to.x,z:to.z,label:byId[run.id].title};w.destination=run.goal}
})
onFrame(304,()=>{if(run&&!w.game&&!G.objective)G.objective=status(run,p)})
testApi({tood:{load,save,
  get state(){load();return state},get run(){return run},tiers,posts,start,buy:purchase,guide,
  open:()=>{if(!phoneApp.open)phoneApp.toggle();phoneApp.use('work')},
  // Completes the running round as if every point was reached (same payout path).
  finish:()=>{if(!run)return false;run={...run,got:run.got.map(()=>1)};finish();return true},
  rest:()=>{state={...state,until:{}};save()},
  status:()=>run&&status(run,p),get elapsed(){return G.elapsed},
}})
