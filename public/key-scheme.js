// B1174 (M106): the control scheme of the keyboard (key-scheme-rules.js). It is applied before every other key
// listener: a real key press that the scheme moves is stopped and sent on again with the code the game knows. The
// gamepad and the touch buttons send made-up key events with the usual codes, so they never pass through it.
// The row is in the Controls panel (H): WASD, Arrows, Swap keys (press one key, then the other) and Reset.
import {scheme,presets,labels,swap,clean,keyOf,named,movable} from './key-scheme-rules.js'
import {keyName} from './controls-data.js'
import {redraw} from './controls.js'
import {toast} from './hud.js'
import {G,onSetup,testApi} from './game.js'

try{scheme.map=clean(JSON.parse(localStorage.getItem('keyScheme')||'{}'))}catch{}
let pick=null // while swapping keys: 'first', then the first key pressed
export function set(map){
  scheme.map=clean(map)
  try{localStorage.setItem('keyScheme',JSON.stringify(scheme.map))}catch{}
  G.keys?.clear() // a key held through the change would never be let go under its new code
  mark();redraw()
}
// Added as the module loads, so before the listeners that onSetup adds (cutscene.js stops every key while a scene plays).
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(!e.isTrusted||e.target?.matches?.('input,textarea,select'))return
  if(pick){e.stopImmediatePropagation();e.preventDefault();if(type==='keydown'&&!e.repeat)choose(e.code);return}
  const to=scheme.map[e.code]
  if(!to)return
  e.stopImmediatePropagation();e.preventDefault()
  e.target.dispatchEvent(new KeyboardEvent(type,{code:to,key:keyOf(to),repeat:e.repeat,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey,bubbles:true,cancelable:true}))
},true)
function say(t){const s=document.querySelector('#controlsSettings .scheme output');if(s)s.textContent=t;toast(t)}
function choose(code){
  if(code==='Escape'){pick=null;return say('Klahvid jäid samaks')}
  if(!movable.test(code))return say(keyName(code)+' jääb paigale, vali täht, number või nool')
  if(pick==='first'){pick=code;return say('Nüüd vajuta klahvi, millega '+keyName(code)+' vahetada')}
  const a=pick;pick=null
  if(a===code)return say('Sama klahv, midagi ei muutunud')
  set(swap(scheme.map,a,code));say(keyName(a)+' ja '+keyName(code)+' vahetasid tegevused')
}
const row=()=>'<p class=scheme>Klahvid: '+Object.keys(presets).map(k=>'<button data-scheme='+k+'>'+labels[k]+'</button>').join(' ')
  +' <button data-scheme=swap>Vaheta klahvid</button> <button data-scheme=reset>Taasta</button> <output aria-live=polite></output></p>'
function mark(){const n=named(scheme.map);for(const b of document.querySelectorAll('[data-scheme]'))b.setAttribute('aria-pressed',String(b.dataset.scheme===n))}
onSetup(()=>{
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-scheme]')
    if(!b)return
    const k=b.dataset.scheme
    if(k==='swap'){pick='first';say('Vajuta klahvi, mille tegevust tahad vahetada (Esc loobub)')}
    else if(k==='reset'){set({});say('Klahvid on vaikimisi')}
    else{set(presets[k]);say('Klahvid: '+labels[k])}
    b.blur() // so Space and Enter go to the game, not to the button
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&!box.querySelector('.scheme'))box.insertAdjacentHTML('beforeend',row())
    mark()
  }))
})
testApi({scheme:{get map(){return scheme.map},set,get picking(){return pick}}})
