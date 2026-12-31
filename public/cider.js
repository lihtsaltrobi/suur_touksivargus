// B865: "Omatehtud siider". Kolleeg Kadri by the office fridge asks for homemade cider:
// apples from the Toompark garden (B864) go into a jug in the flat's kitchen (B862 pantry
// panel), it ferments in game time, gets bottled and handed over at the office. The step
// shows on the HUD objective line, the kitchen shelf and as a map pin. Kept per player name.
import {about} from './goal-rules.js'
import {follow} from './mission-starts.js'
import {headingTo} from './facing.js'
import {group,cyl,orb,sign,figure,T} from './art.js'
import {seated,typing} from './desk-pose.js'
import * as tale from './tales.js'
import {taleOf} from './tale-rules.js'
import {apples,colleague,fresh,revive,stepOf,text,where,left,progress,begin,ferment,bottle,handOver,quit} from './cider-rules.js'
import {minute,garden} from './garden-rules.js'
import {amount,take,refresh,shelves,stock} from './pantry.js'
import {local} from './city.js'
import {level,upstairs} from './office-rules.js'
import {toast,mapMarks} from './hud.js'
import {folk,isDown} from './folk.js'
import * as sound from './sound.js'
import {G,onPrompt,onFrame,onUi,onSetup,testApi,ask,p,w,ui,outside,distance,deed,afar,seldom} from './game.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'

const store='siider',who=colleague.name.split(' ')[1]
let state=fresh(),owner,skew=0,npc=null,jug=null
const now=()=>Date.now()+skew // the test hook moves this clock forward instead of waiting
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return // B1622: or the server's copy changed under it
  owner=name
  state=named.load(store,name,v=>revive(v,now()),fresh)
}
function save(){named.save(store,owner,state)}
const have=()=>amount('õunad')
const step=()=>{load();return stepOf(state,have(),now())}
const desk=local(colleague.u,colleague.v),flat=local(-5.3,7) // the KORTER door (plugins/home manifest)
const spots={garden,flat,office:desk}

// Kadri sits at her desk by the fridge and works at the computer (B1056): the chair, keyboard and mug are in office-art.js.
const screen=local(colleague.u,colleague.v+1),ahead=headingTo(desk,screen)
function build(){
  const g=group(outside,desk.x,level,desk.z,ahead)
  g.name='Kadri'
  g.userData.worker=figure(g,2,{model:1,hair:1,skin:2});seated(g.userData.worker)
  folk(g,{name:colleague.name,model:g.userData.worker,role:true,off:[1,.1]}) // B1920: off the chair, to the side
  sign(g,colleague.name,0,1.95,0,1.5,.3,'#152033','#ffffff',true)
  return g
}
// The fermenting jug sits on the flat's first counter or stove (plugins/home tags them).
function jugModel(){
  const g=new T.Group();g.name='Siidrikann'
  cyl(g,0xd9f0e4,0,.2,0,.3,.4,.3)
  cyl(g,0xe0a33a,0,.15,0,.26,.28,.26)
  cyl(g,0xd9f0e4,0,.45,0,.1,.12,.1);cyl(g,0x8b6a43,0,.53,0,.11,.05,.11)
  cyl(g,0xf4f4f4,0,.62,0,.03,.14,.03);orb(g,0xf4f4f4,0,.7,0,.07,.06,.07)
  return g
}
function showJug(){
  const want=p.room==='home'&&!!state.jug
  let host=null
  if(want)w.root.traverse(o=>{if(!host&&(o.userData.t==='counter'||o.userData.t==='stove'))host=o})
  if(jug&&(!want||jug.parent!==host)){jug.parent?.remove(jug);jug=null}
  if(want&&host&&!jug){jug=jugModel();jug.position.set(.2,.92,0);host.add(jug)}
  if(jug)jug.children[1].scale.y=.4+.6*progress(state,now())
}

function talk(){
  load();releaseMouse()
  const s=step(),t=now()
  if(s==='deliver')return ui.choose(colleague.name,'Oo, see on see siider? Lõhnab nagu Toompargi sügis!',[['Anna siider üle',give],['Hiljem',()=>{}]])
  if(s==='wait')return ui.choose(colleague.name,'Aitäh veel kord! Su siider on juba pooleldi joodud. Küsin hiljem uuesti.',[['Sulge',()=>{}]])
  if(s==='idle')return ui.choose(colleague.name,'Kuule, teeksid mulle pudeli omatehtud õunasiidrit? Vaja on '+apples+' kotti õunu Toompargi aiast, käärimine käib korteri köögis. Tasu: '+tale.all('cider')+'.',[
    ['Võtan ette · '+tale.offered('cider'),()=>{if(begin(state,now())){save();tale.begin('cider');sound.blip();toast(text(state,have(),t))}}],['Mitte praegu',()=>{}]])
  ui.choose(colleague.name,'Kuidas siidriga läheb?\n'+text(state,have(),t),[['Loobu siidrist',()=>{quit(state);save();tale.quit('cider');toast('Siidri ülesanne jäi pooleli')}],['Sulge',()=>{}]])
}
function give(){
  if(!handOver(state,now()))return
  tale.end('cider',taleOf('cider').least[1],'cider')
  save();sound.ping();deed('cider')
  toast('Terviseks! '+who+' kilgutab klaasi')
}
// The kitchen shelf in the pantry panel (kitchen mode only).
const btn=(k,label,off)=>'<button data-cider='+k+(off?' disabled':'')+'>'+label+'</button>'
shelves.push(()=>{
  const s=step(),t=now()
  let row
  if(s==='idle'||s==='wait')row='<small>'+colleague.name+' kontoris küsib vahel omatehtud siidrit.</small>'
  else if(s==='apples'||s==='kitchen')row='<div class=r><b>Siidri kääritamine <small>· '+Math.min(have(),apples)+'/'+apples+' õunu</small></b>'+btn('start','Alusta',s!=='kitchen')+'</div>'
  else if(s==='brewing')row='<div class=r><b>Kann käärib</b><span>'+left(state,t)+' min</span><progress max=1 value='+progress(state,t).toFixed(2)+'></progress></div>'
  else if(s==='bottle')row='<div class=r><b>Siider on valmis</b>'+btn('bottle','Villi pudelisse')+'</div>'
  else row='<div class=r><b>Siider (pudel) × 1</b><small>vii kontorisse</small></div>'
  return '<h3>Omatehtud siider</h3>'+row
})
addEventListener('click',e=>{
  const k=e.target.closest?.('[data-cider]')?.dataset.cider
  if(!k||p.room!=='home')return
  load()
  if(k==='start'){
    const n=ferment(state,have(),now())
    if(n&&take('õunad',n)){save();sound.blip();toast('Õunad on kannus · siider käärib')}else if(n)state.jug=null
  }
  if(k==='bottle'&&bottle(state,now())){save();sound.ping();toast('Siider (pudel) · vii see kontorisse '+who+'le')}
  refresh()
})

// The pin for the next place: on the map, and as the route when none is picked.
const mark={x:0,z:0,color:0xe0a33a,icon:'S',label:'Siider'},pin={x:0,z:0}
let was=''
onUi(458,()=>{
  load()
  const s=step()
  if(s!==was){if(was==='brewing'&&s==='bottle')toast('Siider on valmis · villi see korteri köögis');was=s}
  if(s==='brewing')refresh()
  const to=state.on&&spots[where[s]]
  if(to){Object.assign(mark,{x:to.x,z:to.z});Object.assign(pin,{x:to.x,z:to.z})}
  if(!w.game&&p.room==='city'){
    if(to&&!w.destination)w.destination=pin
    if(!to&&w.destination===pin)w.destination=null
  }
  showJug()
})
onFrame(248,()=>{
  const i=mapMarks.indexOf(mark)
  if(state.on&&i<0)mapMarks.push(mark)
  if(!state.on&&i>=0)mapMarks.splice(i,1)
  return seldom
},{turn:true})
onFrame(304,()=>{if(!state.on)return seldom;if(!w.game&&!G.objective)G.goal('cider',text(state,have(),now()))})
onFrame(488,()=>{
  if(p.room!=='city'){if(npc)npc.visible=false;return seldom}
  npc??=build()
  npc.visible=distance(desk)<120
  if(!npc.visible)return afar(distance(desk),120)
  // She types, pauses to read the screen, and looks round at whoever comes to talk.
  if(npc.visible&&!isDown(npc))typing(npc.userData.worker,G.elapsed,upstairs(p.y)&&distance(desk)<1.7?headingTo(desk,p)-ahead:null)
})
// Before the shopping errand (217) by the same fridge.
onPrompt(214,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||!upstairs(p.y)||distance(desk)>1.6||isDown(npc))return false
  const s=step()
  return ask('E',colleague.name+(s==='deliver'?' · anna siider üle':s==='idle'?' · omatehtud siider':''),talk)
})
onSetup(()=>load())
follow('cider',{done(){load();return state.done>0}}) // B2024: the start on the map
about('cider',{quit(){quit(state);save();tale.quit('cider');toast('Siidri ülesanne jäi pooleli')}})
testApi({cider:{load,get state(){load();return state},step,text:()=>text(state,have(),now()),desk,mark,
  skip(min){skew+=min*minute},save,apples:n=>stock('õunad',n),get jug(){return !!jug?.parent}}})
