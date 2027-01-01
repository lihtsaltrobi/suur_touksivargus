// B1574: the ☰ menu (Tab on a keyboard) in place of the bottom bar and the phone's button column,
// and a short hint line for a new player's first minutes. The entries are the old buttons with
// their old ids, so the map, phone, stats, sound, music, bug report and controls wire up as before.
import {entries,entryFor,tutorialLine,TUTORIAL} from './menu-rules.js'
import {G,onSetup,onKey,onUi,testApi,ui,w} from './game.js'
import {releaseMouse} from './pointer.js'
import {showActions} from './actions.js'
import {pad,glyph} from './rumble.js'
import {weapons} from './weapons.js'
import {line as say,plain} from './hud.js'
import {tell as tellGoal,ask} from './goal-lines.js'
import {shown} from './screen.js'
import {running} from './mission.js'

let menu,button,moved=false,played=0,saved=0,told=null
const others=()=>[...document.querySelectorAll('dialog[open]')].some(d=>d!==menu)
export function openMenu(){
  if(!menu||menu.open)return
  releaseMouse()
  // The phone's dot shows on the ☰ and on its entry.
  menu.querySelector('#phoneButton .dot').hidden=document.getElementById('unread').hidden
  tell();menu.showModal()
  menu.querySelector('.entries button').focus();moved=false
}
// B2272: what the game screen does not say all the time: the time, the place, the money, how one is, the city, and every task
// that waits behind the one in the corner, with its buttons.
function tell(){
  const $=id=>document.getElementById(id),has=[]
  $('nowMoney').textContent='€ '+w.stats.money+($('bankline')?.textContent?' · '+$('bankline').textContent:'')
  has.push('Tervis '+Math.floor(w.stats.health));if(w.stats.armour>0)has.push('vest '+Math.ceil(w.stats.armour))
  if(!w.game)for(const i of w.stats.owned)has.push(weapons[i].name.toLowerCase())
  if(w.stats.grenades)has.push('granaate '+w.stats.grenades);if(w.stats.drone)has.push('droon')
  $('nowBody').textContent=has.join(' · ')
  const rows=[...document.getElementById('tasks').children].filter(el=>el.id==='goal'?G.objective:!el.hidden&&el.textContent.trim()) // the goal also while it is said in the middle
  $('nowTasks').replaceChildren(...rows.map(el=>{
    const row=document.createElement('div'),text=document.createElement('span'),own=el.id==='goal'
    text.textContent=own?$('objective').textContent:[...el.childNodes].filter(n=>n.nodeName!=='BUTTON'&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' · ');row.append(text)
    const what=document.createElement('button');what.type='button';what.textContent='Mis see on?';what.onclick=()=>{menu.close();tellGoal(el)};row.append(what)
    if(!own)for(const b of el.querySelectorAll('button:not([hidden])')){
      const go=document.createElement('button');go.type='button';go.textContent=b.textContent.replace(b.querySelector('kbd')?.textContent||'\0','').trim();go.onclick=()=>{menu.close();b.click()};row.append(go)
    }
    return row
  }))
  // What a nearer line stands before (goal() in game.js) goes on behind it.
  if(G.under&&G.under!==G.objective){
    const row=document.createElement('div'),text=document.createElement('span'),what=document.createElement('button'),id=G.underId
    text.textContent=plain(G.under);what.type='button';what.textContent='Mis see on?';what.onclick=()=>{menu.close();ask(id,text.textContent)}
    row.append(text,what);$('nowTasks').append(row)
  }
  $('nowTasks').hidden=!$('nowTasks').childElementCount
}
export const closeMenu=()=>menu?.open&&menu.close()
export function toggleMenu(){menu?.open?closeMenu():openMenu()}
function grid(e){
  const all=[...menu.querySelectorAll('.entries button')],i=all.indexOf(document.activeElement)
  const columns=Math.max(1,Math.round(menu.querySelector('.entries').clientWidth/(all[0].clientWidth||1)))
  const step={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns}[e.code]
  if(!step)return false
  // B2290: the tasks above are one column of their own: up from the first row, down out of the last.
  const tasks=[...menu.querySelectorAll('#nowTasks button')],j=tasks.indexOf(document.activeElement)
  if(j>=0||tasks.length&&step<0&&i>=0&&i+step<0){
    const to=j<0?tasks.length-1:j+Math.sign(step)
    ;(to<0?all.at(-1):to<tasks.length?tasks[to]:all[0]).focus()
    return true
  }
  all[(Math.max(0,i)+step+all.length)%all.length].focus()
  return true
}
onSetup(()=>{
  menu=document.getElementById('menu');button=document.getElementById('menuButton')
  if(!menu)return
  button.onclick=e=>{e.currentTarget.blur();toggleMenu()}
  document.getElementById('actionsButton').onclick=()=>showActions()
  // An entry that opens something closes the menu first, so its own window comes up alone.
  menu.addEventListener('click',e=>{
    const b=e.target.closest('.entries button')
    if(b&&!entries.find(x=>x.id===b.id)?.stay)menu.close()
  },true)
  // A tap beside the sheet closes it.
  menu.addEventListener('pointerdown',e=>{if(e.target===menu){const r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()}})
  menu.addEventListener('keydown',e=>{
    if(e.code==='Tab'){e.preventDefault();e.stopPropagation();menu.close();return}
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
    // B2290: Enter is the chat until the arrows have chosen something: then it is that.
    const entry=e.code==='Enter'&&moved?null:entryFor(e.code)
    if(entry){e.preventDefault();e.stopPropagation();document.getElementById(entry.id).click();return}
    if(grid(e)){moved=true;e.preventDefault();e.stopPropagation()}
  })
  try{played=+localStorage.getItem('tutorial')||0}catch{played=TUTORIAL.seconds}
  saved=played
})
// Tab opens the menu when no other window is open; in one it keeps moving the focus.
onKey(19,e=>{
  if(e.code!=='Tab'||e.ctrlKey||e.metaKey||e.altKey||others())return
  e.preventDefault?.()
  toggleMenu()
  return true
})
// The hint line counts the time it was shown, so a reload goes on where it was.
let last=0
onUi(460,()=>{
  if(!button)return
  const key=button.querySelector('kbd'),mark=glyph('Tab');if(key&&key.textContent!==mark)key.textContent=mark // B1982
  const now=G.elapsed,dt=Math.min(1,Math.max(0,now-last));last=now
  const touch=document.body.classList.contains('touch')
  const busy=w.game||ui.modal||w.wanted>0||G.aimHeld||shown('speech')||running() // B2394: in a mission only what the mission says; the hints wait and go on after it
  const line=busy?null:tutorialLine(touch,played,pad.on?pad.xbox?'xbox':'ps':null)
  if(played<TUTORIAL.seconds&&!document.hidden&&!(w.wanted>0||G.aimHeld||shown('speech')||running()))played+=dt
  if(played-saved>=5||played>=TUTORIAL.seconds&&saved<TUTORIAL.seconds){saved=played;try{localStorage.setItem('tutorial',String(Math.round(played)))}catch{}}
  // B2272: said once, among the other messages (hud.js).
  if(line!==told){told=line;if(line)say('tip',line,TUTORIAL.shown)}
})
testApi({menu:{open:openMenu,close:closeMenu,get shown(){return !!menu?.open},get tip(){return told}}})
