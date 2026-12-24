// B1574: the ☰ menu (Tab on a keyboard) in place of the bottom bar and the phone's button column,
// and a short hint line for a new player's first minutes. The entries are the old buttons with
// their old ids, so the map, phone, stats, sound, music, bug report and controls wire up as before.
import {entries,entryFor,tutorialLine,TUTORIAL} from './menu-rules.js'
import {G,onSetup,onKey,onUi,testApi,ui,w} from './game.js'
import {releaseMouse} from './pointer.js'
import {showActions} from './actions.js'
import {pad,glyph} from './rumble.js'

let menu,button,tip,played=0,saved=0
const others=()=>[...document.querySelectorAll('dialog[open]')].some(d=>d!==menu)
export function openMenu(){
  if(!menu||menu.open)return
  releaseMouse()
  // The phone's dot shows on the ☰ and on its entry.
  menu.querySelector('#phoneButton .dot').hidden=document.getElementById('unread').hidden
  menu.showModal()
  menu.querySelector('button').focus()
}
export const closeMenu=()=>menu?.open&&menu.close()
export function toggleMenu(){menu?.open?closeMenu():openMenu()}
function grid(e){
  const all=[...menu.querySelectorAll('.entries button')],i=all.indexOf(document.activeElement)
  const columns=Math.max(1,Math.round(menu.querySelector('.entries').clientWidth/(all[0].clientWidth||1)))
  const step={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns}[e.code]
  if(!step)return false
  all[(Math.max(0,i)+step+all.length)%all.length].focus()
  return true
}
onSetup(()=>{
  menu=document.getElementById('menu');button=document.getElementById('menuButton');tip=document.getElementById('tip')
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
    const entry=entryFor(e.code)
    if(entry){e.preventDefault();e.stopPropagation();document.getElementById(entry.id).click();return}
    if(grid(e)){e.preventDefault();e.stopPropagation()}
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
  const key=button?.querySelector('kbd'),mark=glyph('Tab');if(key&&key.textContent!==mark)key.textContent=mark // B1982
  if(!tip)return
  const now=G.elapsed,dt=Math.min(1,Math.max(0,now-last));last=now
  const touch=document.body.classList.contains('touch')
  const line=w.game||ui.modal?null:tutorialLine(touch,played,pad.on?pad.xbox?'xbox':'ps':null)
  if(played<TUTORIAL.seconds&&!document.hidden)played+=dt
  if(played-saved>=5||played>=TUTORIAL.seconds&&saved<TUTORIAL.seconds){saved=played;try{localStorage.setItem('tutorial',String(Math.round(played)))}catch{}}
  if(tip.textContent!==(line||''))tip.textContent=line||''
  tip.hidden=!line
})
testApi({menu:{open:openMenu,close:closeMenu,get shown(){return !!menu?.open},get tip(){return tip?.hidden?null:tip?.textContent}}})
