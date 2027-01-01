// B1585: the story „Kuldne Tõuks“ in the browser (story-rules.js; the state per identity on the server,
// server/story.mjs). It asks for this identity's story, plays the scene that is due when the player is free to watch
// (the intro at the first join, a chapter's start near its contact, its end right after the job) and tells the
// server each scene played or skipped, so none plays twice. Kapajev's work is in this browser only, so its chapter is
// claimed from here (kapajev.js fires a 'story' event on w.events). The phone's 📖 Lugu shows the chapters.
import {follow} from './mission-starts.js'
import {el,icon,mount,card,figure,bar,note,heading,row,list as rows,empty} from './phone-ui.js'
import {cutscenes,characters,chapters,anchors,title,tidy,see,due,current,finished,started,summary,anchorOf,chapter} from './story-rules.js'
import {play,active,situation} from './cutscene.js'
import {canPlay} from './cutscene-rules.js'
import {toast} from './hud.js'
import {track} from './job-registry.js'
import * as sound from './sound.js'
import * as book from './story-book.js' // B2013
import {told} from './mission.js'
import {mine as perks} from './perks.js'
import {party} from './party.js'
import {onSetup,onUi,testApi,p,w,net,phoneApp,distance,floor} from './game.js'

let mine=tidy(null),got=false,asked=0,box=null,readyAt=-1,next=0,last=''
// Under ?test the scenes start by themselves only for a page that opts in (sessionStorage 'story-test'), so the other
// browser checks are not held by an intro; test.story.play() works on any.
const auto=()=>{try{return location.search!=='?test'||sessionStorage.getItem('story-test')==='1'}catch{return false}}

function ask_(){if(!net.online||!net.uid||net.now()<asked)return;asked=net.now()+8000;net.send({story:{view:true}})}
function receive(m){
  mine=tidy(m);got=true
  const c=m.done&&chapter(m.done)
  if(c){sound.ping();toast('📖 '+title+' · „'+c.title+'“ tehtud')}
  phoneDraw()
}
// Close enough to a chapter's scene: its anchor, or anywhere for a scene that stands where the player is.
function near(c,kind){
  const s=cutscenes[c[kind]]
  if(s.anchor==='player')return true
  return p.room==='city'&&distance(anchors[s.anchor])<(kind==='end'?60:c.near)
}
// What to do next, as a toast after the intro and each chapter's end.
function hint(){
  const c=current(mine)
  if(c)toast('📖 '+c.title+' · '+c.goal)
  else if(finished(mine))toast('📖 '+title+' · lugu on läbi. Aitäh, legend!')
}
// Plays a scene now if the player is free; false otherwise.
function start(id){
  const s=cutscenes[id]
  if(!s||active())return false
  const a=anchorOf(id,{x:p.x,y:p.y,z:p.z,a:p.a},(x,z)=>floor(x,z))
  return play(s,a,characters,reason=>{
    last=id+':'+reason
    if(reason==='cut')return // knocked down or put in a car: it plays again later
    mine=see(mine,id);if(net.online)net.send({story:{seen:id}})
    if(id==='intro'||id.endsWith('-end'))hint()
    phoneDraw()
  })
}
onUi(395,()=>{
  // Wall-clock seconds: G.elapsed counts at most 75 ms a frame, so on a slow machine its 3 s took far longer.
  const t=performance.now()/1000
  if(t<next)return
  next=t+.5
  if(!got)return ask_()
  if(active()||!auto()||book.inside())return // B2013: not in the middle of a mission
  // The intro waits a moment after the city is in, so the join is not straight into a scene.
  const s=situation()
  if(s.loading){readyAt=-1;return}
  if(readyAt<0)readyAt=t+2.5
  if(t<readyAt)return
  const id=due(mine,near)
  if(id&&canPlay(s))start(id)
})

// B1881: the chapters are the steps of the main mission in the phone's Tööotsad.
track('story',{
  note:()=>finished(mine)?'läbi':started(mine)?'':'algab varsti',
  step(){const c=current(mine);return c&&{i:mine.step,of:chapters.length,text:c.goal.replace(/\.$/,''),at:{x:anchors[c.start.split('-')[0]].x,z:anchors[c.start.split('-')[0]].z,label:c.title}}}
})
// B2024: the start on the map: the contact of the chapter one is at.
follow('story',{
  at(){const c=current(mine)||chapters.at(-1),a=anchors[c.start.split('-')[0]];return {x:a.x,z:a.z,label:c.title}},
  line(){const c=current(mine);return c?'Peatükk „'+c.title+'“ · '+c.goal:'Kuldne Tõuks on leitud (umbes).'},
  open:()=>got&&started(mine),done:()=>finished(mine)
})
// ---- The phone.
const open=()=>phoneApp?.open&&phoneApp.app==='story'
function phoneDraw(){
  if(!box||!open())return
  const y=box.scrollTop
  if(book.pageOf()){box.replaceChildren(...book.sections());drawn=book.pulse();return} // B2394: a region's story
  box.replaceChildren(...golden());if(book.any()){box.prepend(...book.sections(),heading(title));drawn=book.pulse();box.scrollTop=y}
}
let drawn='',look=0
const fresh=()=>{if(open()&&book.any()&&book.pulse()!==drawn)phoneDraw()}
onUi(620.7,()=>{const t=performance.now();if(t<look)return;look=t+1000;fresh()})
function golden(){
  if(!got||!started(mine))return [empty('story',title,got?'Lugu algab varsti. Keegi tahab sinuga rääkida.':'Laen lugu…')]
  const steps=summary(mine),done=steps.filter(c=>c.state==='done').length
  return [card(figure(title,done+'/'+steps.length,'peatükki läbi'),bar(done/steps.length),note('Rämpsu-Raivo otsib Kuldset Tõuksi, mille ta kunagi kaardimängus ära kaotas. Ajalugu viib neljani, kellel see on käinud.')),
    heading('Peatükid'),rows(...steps.map((c,i)=>row({lead:el('span','ph-step '+c.state,c.state==='done'?icon('check'):i+1),title:c.title,sub:c.state==='now'&&c.goal,cls:c.state==='now'?'on':'off'}))),
    finished(mine)&&note('Lugu on läbi. Kuldne Tõuks leitud (umbes).')||'']
}
onSetup(()=>{
  net.onStory=receive
  if(net.story)receive({...net.story,done:undefined})
  w.events.addEventListener('story',e=>{const id=e.detail?.did;if(id&&net.online)net.send({story:{did:id}})})
  if(!phoneApp)return
  ;({box}=mount('story','Lugu','storyApp',title))
  book.onRedraw(()=>{box.scrollTop=0;phoneDraw();phoneApp.refresh?.()})
  phoneApp.addApp('story',{title:'Lugu',el:box,page:book.pageOf,back:book.back,show:on=>{if(on){phoneApp.mark('story',0);asked=0;ask_();phoneDraw()}}})
  told.push(fresh);for(const l of [perks.changed,party.changed])l.push(phoneDraw)
})
testApi({story:{
  get mine(){return {...mine}},get got(){return got},get last(){return last},get auto(){return auto()},get waits(){return readyAt<0?-1:Math.max(0,readyAt-performance.now()/1000)},chapters,
  due:()=>due(mine,near),view(){asked=0;ask_()},
  // Plays a scene now (the check script), if the player is free: true when it started.
  play:id=>start(id)}})
