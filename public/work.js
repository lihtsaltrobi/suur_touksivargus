// B911: the phone's "Tööd" app. Lists the repeatable jobs (courier, taxi, care and two new ones:
// shop windows at Balti Jaama Turg and leaflets in Kalamaja) with place, pay, cooldown and an
// upgrade to buy. The upgrade shows on the HUD line and in the pay of the next run. Tiers and
// cooldowns are kept per player name in localStorage; money stays the client's stats.money.
// Appearance and the home are bought elsewhere (hair.js, the home plugin).
import {about} from './goal-rules.js'
import {quits} from './pad-extras.js'
import {mailbox} from './task-art.js'
import {group,box,cyl,sign,bake,dispose} from './art.js'
import {jobs,byId,posts,tiers,fresh,revive,buy,next,wait,rested,done,waitText,payText,perkText,perkLine,effect,begin,step,status,target,ring,count,eur} from './work-rules.js'
import {inside,distance as lineDistance} from './city.js'
import {onTrack} from './track-way.js' // B2139
import {hall,shopWindows} from './market-front.js'
import {terrain} from './streets.js'
import {toast,mapMarks} from './hud.js'
import {ping,blip} from './sound.js'
import {el as make,mount,button,actions,card,facts,note,chip,row} from './phone-ui.js'
import {G,onSetup,onFrame,onUi,onKey,onPrompt,ask,testApi,p,w,stats,town,outside,phoneApp,distance,floor,seldom,afar} from './game.js'
import * as named from './name-store.js'
import {earn} from './earn.js'
import {track} from './job-registry.js'

export const opened=[] // B1698: who wants to know that the app was opened (tookassa.js, whose panel is above the jobs)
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

// B1881: the steps of the two posts' work for the phone's Tööotsad. A running round shows its own way.
for(const id in posts)track(id,{
  note:()=>{load();const s=run?.id===id?0:wait(state,id,Date.now());return s?'järgmine ring '+waitText(s)+' pärast':''},
  step:()=>run?.id===id?{i:2,at:null}:distance(posts[id])<3?{i:1,at:null}:{i:0,at:{x:posts[id].x,z:posts[id].z,label:byId[id].where}}
})

// The phone screen: one card per job.
function draw(force){
  if(!el)return
  load()
  const now=Date.now(),s=jobs.map(j=>(state.tiers[j.id]|0)+':'+wait(state,j.id,now)).join()+'|'+stats.money+'|'+(run?.id||'')
  if(!force&&s===sig)return
  sig=s
  el.replaceChildren(...jobs.map(j=>{
    const t=state.tiers[j.id]|0,u=next(state,j.id),left=wait(state,j.id,now),go=button('Juhata',()=>guide(j.id),'','route'),acts=[go]
    if(u){
      const b=button('Osta · '+eur(u.cost),()=>purchase(j.id),'go');b.title=perkText(j.id,t+1);b.disabled=stats.money<u.cost
      b.setAttribute('aria-label','Osta '+u.name+' · '+eur(u.cost));acts.push(b)
    }
    const c=card(row({title:j.title,sub:j.where+' · '+j.how,value:j.cool&&left?chip(waitText(left),'warn'):null}),
      facts(['Tasu',payText(j.id)],['Järgmine kord',j.cool?waitText(j.cool)+' pärast':'kohe uuesti'],t&&['Uuendus '+t,effect(j.id,t).name+' ('+perkText(j.id,t)+')'],
        u?['Saab osta',u.name+' ('+perkText(j.id,t+1)+')']:['Uuendused','kõik olemas']),actions(...acts))
    c.dataset.job=j.id;return c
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
  return t?.built&&ok(x,z)&&!onTrack(t,x,z,.3)&&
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
  const {box}=mount('work','Tööd')
  el=make('div','app-part');el.id='workList';box.append(el,note('Korduvad tööd · uuendus kehtib järgmisel tööl · välimus ja kodu ostetakse mujal'))
  phoneApp.addApp('work',{title:'Tööd',el:box,show:on=>{if(on){for(const f of opened)f();draw(true)}}})
})
onUi(310,()=>{if(phoneApp.open&&phoneApp.app==='work')draw()})
quits(()=>run&&!w.game?'Töö: '+byId[run.id].title:'')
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
onFrame(248,dt=>{
  for(const m of marks)if(!mapMarks.includes(m))mapMarks.push(m)
  let least=Infinity
  for(const id in posts){
    const d=p.room==='city'?distance(posts[id]):Infinity,near=d<250;least=Math.min(least,d)
    if(near&&!signs.has(id))signs.set(id,post(id))
    if(near)signs.get(id).position.y=floor(posts[id].x,posts[id].z)
    if(!near&&signs.has(id)){dispose(signs.get(id));signs.delete(id)}
  }
  if(!run)return afar(least,250)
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
onFrame(304,()=>{if(!run)return seldom;if(!w.game&&!G.objective)G.goal('work',status(run,p))})
// B2290: what a press on the line tells (goal-lines.js).
about('work',{title:()=>run&&byId[run.id].title,what:()=>run&&byId[run.id].how+'.',gets:()=>run&&eur(run.pay)+perkLine(run.id),to:()=>run?.goal,quit:()=>stop('Töö jäi pooleli')})
testApi({tood:{load,save,
  get state(){load();return state},get run(){return run},tiers,posts,start,buy:purchase,guide,
  open:()=>{if(!phoneApp.open)phoneApp.toggle();phoneApp.use('work')},
  // Completes the running round as if every point was reached (same payout path).
  finish:()=>{if(!run)return false;run={...run,got:run.got.map(()=>1)};finish();return true},
  rest:()=>{state={...state,until:{}};save()},
  status:()=>run&&status(run,p),get elapsed(){return G.elapsed},
}})
