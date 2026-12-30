// B1051: the chat box. Enter opens a line above the minimap, Enter sends, Esc closes; ☰ → Vestlus opens it too.
// B2272: a line that comes is a message like any other (hud.js line); the box is there only while one writes. Typed keys stay in the box: keys.js already ignores keys
// from inputs, and the form stops them before the hud's and talk's own listeners see them.
// The server signs and scopes each line (server/chat.mjs); every line is drawn with
// textContent or on a canvas, never as HTML.
import {sign,dispose} from './art.js'
import {preview} from './phone.js'
import {say} from './face-art.js'
import {writing} from './pad-write.js'
import {B,mark} from './pad-buttons.js'
import {pad} from './rumble.js'
import {line} from './hud.js'
import {show} from './screen.js'
import {G,onKey,onFrame,onSetup,testApi,net,w,seldom} from './game.js'

const usual='Kirjuta · Enter saadab · Esc sulgeb'
const shown=8,said=6000
let box,log,form,input,lines=[],drawn=''
const bubbles=new Map() // player id → {text,until,mesh}

const opened=()=>!form.hidden
function open(){input.placeholder=pad.on?'Kirjuta · '+mark(B.options,pad.xbox)+' saadab · '+mark(B.circle,pad.xbox)+' sulgeb':usual;
  if(opened())return
  G.keys.clear() // a key held while opening would keep walking
  form.hidden=false;box.hidden=false;box.classList.add('open');input.focus();draw()
}
function close(){
  if(!opened())return
  form.hidden=true;box.classList.remove('open');input.blur();draw()
}
function draw(){
  const open=opened(),list=open?lines.slice(-shown):[],key=open+'|'+list.map(l=>l.n).join()
  if(key===drawn)return
  drawn=key
  log.replaceChildren(...list.map(l=>{
    const li=document.createElement('li'),b=document.createElement('b'),span=document.createElement('span')
    b.textContent=l.name+':';span.textContent=' '+l.text
    if(l.by===net.id)li.className='me'
    if(l.colour)b.style.color=l.colour
    li.append(b,span);return li
  }))
  log.hidden=!list.length;box.hidden=!open
}
// Somebody else's line; one's own is over one's head.
const told=l=>{if(l.by!==net.id&&!opened())line('chat',l.name+': '+l.text)}
let n=0
// B1740: a line of the player's own gang (crew.js), marked and in its colour; no bubble, others must not see it.
export function crewLines(l,colour){
  if(!log)return
  lines.push({n:++n,by:l.by,name:'Jõuk · '+l.name,text:l.text,seen:Date.now(),colour});lines=lines.slice(-shown);told(lines.at(-1));draw()
}
function hear(c){
  if(c.error)return w.toast(c.error)
  if(typeof c.text!=='string'||typeof c.name!=='string')return
  lines.push({n:++n,by:c.by,name:c.name,text:c.text,seen:Date.now()});lines=lines.slice(-shown);told(lines.at(-1))
  say(G.actors.get(c.by===net.id?'me':c.by),c.text) // B1293: the mouth goes with it
  if(c.by!==net.id)bubbles.set(c.by,{text:preview(c.text,30),until:Date.now()+said,mesh:null})
  draw()
}

onSetup(()=>{
  box=document.createElement('div');box.id='chat';box.lang='et'
  log=document.createElement('ol');log.hidden=true;log.setAttribute('aria-live','polite')
  form=document.createElement('form');form.hidden=true
  input=document.createElement('input')
  Object.assign(input,{maxLength:200,autocomplete:'off',enterKeyHint:'send',placeholder:usual})
  input.setAttribute('aria-label','Vestlus')
  form.append(input);box.append(log,form)
  box.hidden=true;show(box,'window')
  const button=document.getElementById('chatOpen');if(button)button.onclick=()=>open()
  form.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}}
  form.onkeyup=e=>e.stopPropagation()
  form.onsubmit=e=>{
    e.preventDefault()
    const text=input.value.trim()
    if(text){if(net.online)net.send(/^\/j(\s|$)/i.test(text)?{crew:{say:text.slice(2).trim()}}:{chat:text});else w.toast('Ühendus puudub')}
    input.value='';close()
  }
  input.onblur=()=>{if(!writing())close()} // a click back into the game ends typing; B2140: not the controller's letters
  net.onChat=hear
})
// After the phone (10) and open menus (20), so Enter there stays theirs.
onKey(25.5,e=>{
  if(e.code!=='Enter'&&e.code!=='NumpadEnter'||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return
  e.preventDefault();open();return true
})
// A short bubble over the sender's head; a rebuilt actor (new ride, new clothes) gets it again.
onFrame(480,()=>{
  if(!bubbles.size)return seldom
  const now=Date.now()
  for(const [id,b] of bubbles){
    const o=G.actors.get(id)
    if(now>b.until||!o){if(b.mesh)dispose(b.mesh);bubbles.delete(id);continue}
    if(b.mesh?.parent!==o){
      if(b.mesh)dispose(b.mesh)
      b.mesh=sign(o,b.text,0,0,0,Math.min(4.4,Math.max(.9,.3+[...b.text].length*.14)),.46,'#fdfcf3','#122c43',true)
    }
    b.mesh.position.y=(o.tag?.position.y??2.52)+.55
  }
},{turn:true})

testApi({chat:{open,close,opened:()=>opened(),lines:()=>lines,bubbles}})
