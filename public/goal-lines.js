// B2290: a press on the line of the task tells what it is: one sentence, what one has of it, the way there and the way out
// of it. By finger and mouse on the line itself, by keyboard and controller from ☰, by controller from the wheel too.
// The words and the rules are in goal-rules.js; what giving up does is the module's own doing (about()).
import {lines,doing,about} from './goal-rules.js'
import {windowFrame,note,fact,actions,action} from './window-ui.js'
import {job,payOf,tracker} from './job-registry.js'
import {offer} from './pad-extras.js'
import {releaseMouse} from './pointer.js'
import {exit} from './rooms.js'
import {toast,plain} from './hud.js'
import {G,p,w,cab,onSetup,testApi} from './game.js'

const $=id=>document.getElementById(id)
let win=null,open=null,sure=false
// The id of a line: the task's own, or of the element that stands in the same place.
const idOf=el=>el.id==='goal'?G.goalId:el.id==='jobStep'?'jobStep':el.id
// What is known of a line now: {id, title, what, gets, lose, to, quit, text}.
export function told(id,text='',el=null){
  const s=lines[id]||{},now=doing(id),key=id==='jobStep'?now.job?.():s.job&&id,def=key&&job(key)||(id==='room'?job(p.room):null),track=key?tracker(key):{}
  const to=now.to?now.to():track.step?.()?.at||null,quit=now.quit||s.lose&&track.stop
  const of=v=>typeof v==='function'?v():v
  return {id,text,title:of(now.title)||def?.title||s.title||'Ülesanne',what:of(now.what)||def?.line||s.what||'',gets:of(now.gets)||(def?payOf(def):'')||s.gets||'',
    lose:of(now.lose)||s.lose||'',to:to&&Number.isFinite(to.x)?to:null,quit:quit&&(now.can?now.can():true)?quit:null,el}
}
const shut=()=>win?.win.shut()
function lead(q){
  shut()
  if(w.taxi?.riding)return toast('Oled taksos · vali sihtkoht kaardilt')
  w.destination=q;toast('Tee on kaardil')
}
function leave(q){shut();q.quit()}
function draw(){
  const q=open;if(!q)return []
  if(sure)return [note('Kas loobud päriselt? '+q.lose),actions(action('Jätkan',()=>{sure=false;win.win.draw();win.win.first()},'go'),action('Loobun',()=>leave(q),'bad'))]
  const others=q.el&&q.el.id!=='goal'?[...q.el.querySelectorAll('button:not([hidden])')]:[]
  const does=[q.to&&action('Juhata kohale',()=>lead(q.to),'go'),
    ...others.map(b=>action(b.textContent.replace(b.querySelector('kbd')?.textContent||'\0','').replace('×','Loobu').trim(),()=>{shut();b.click()},'')),
    q.quit&&q.lose&&action('Loobu',()=>{sure=true;win.win.draw();win.win.first()},'bad')].filter(Boolean)
  // The line itself was just read; it is said again only where nothing more is known. A phone on its side has no room for both.
  return [note(q.what||q.text),q.gets&&fact('Mida saad',q.gets),does.length&&actions(...does)]
}
export function tell(el){
  const text=el.id==='goal'?$('objective').textContent:[...el.childNodes].filter(n=>n.nodeName!=='BUTTON'&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' · ')
  return ask(idOf(el),text,el)
}
export function ask(id,text,el=null){
  open=told(id,text,el);sure=false
  releaseMouse()
  win??=windowFrame({id:'goalWindow',title:'',small:true,draw})
  win.win.title(open.title);if(win.open)win.win.draw();else win.win.open()
  return true
}
// The line on the screen now, whichever it is; under the pad's wheel the one that stood there before it.
let seen=null
export function current(){
  for(const el of $('tasks').children)if(el.dataset.in!==undefined&&!el.hidden)return seen=el
  return seen&&!seen.hidden?seen:G.objective?$('goal'):null // said in the middle just now, it has no line for a moment
}
onSetup(()=>{
  $('tasks').addEventListener('click',e=>{
    if(e.target.closest('button:not(#goal)'))return
    const el=e.target.closest('#tasks>*');if(el){e.currentTarget.contains(document.activeElement)&&document.activeElement.blur();tell(el)}
  })
})
// Said in the middle when it is new (hud.js): the same press.
onSetup(()=>$('objective').addEventListener('click',()=>tell($('goal'))))
offer('',()=>current()?'Mis ülesanne see on?':'',()=>{const el=current();if(el)tell(el)},true)
about('room',{title:()=>w.game?.manifest?.name,quit:()=>exit(),can:()=>!!w.game&&!cab.riding})
about('trip',{quit:()=>w.trip?.clear('Koht on kaardilt maas'),to:()=>null})
testApi({goals:{told,tell,ask,current,get open(){return open},get id(){return G.goalId},get text(){return G.objective},get under(){return G.under},plain}})
