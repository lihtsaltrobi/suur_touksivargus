// B1174 (M106): the control scheme of the keyboard (key-scheme-rules.js). It is applied before every other key
// listener: a real key press that the scheme moves is stopped and sent on again with the code the game knows. The
// gamepad and the touch buttons send made-up key events with the usual codes, so they never pass through it.
// B2040: in the settings (H) the layout, WASD or arrows, is on the tab Juhtimine; Klahvid (controls.js) swaps two keys.
import {scheme,presets,labels,swap,clean,keyOf,named,movable} from './key-scheme-rules.js'
import {keyName} from './controls-data.js'
import {keysPart,isTouch} from './controls.js'
import {entry,note} from './window-ui.js'
import {setting} from './settings-list.js' // B2040
import {G,testApi} from './game.js'

try{scheme.map=clean(JSON.parse(localStorage.getItem('keyScheme')||'{}'))}catch{}
let pick=null // while swapping keys: 'first', then the first key pressed
export function set(map){
  scheme.map=clean(map)
  try{localStorage.setItem('keyScheme',JSON.stringify(scheme.map))}catch{}
  G.keys?.clear() // a key held through the change would never be let go under its new code
}
// Added as the module loads, so before the listeners that onSetup adds (cutscene.js stops every key while a scene plays).
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(!e.isTrusted||e.target?.matches?.('input,textarea,select'))return
  // B2040: in the settings the arrows are the arrows, whatever they do in the game.
  if(!pick&&document.querySelector('.win[open]'))return
  if(pick){e.stopImmediatePropagation();e.preventDefault();if(type==='keydown'&&!e.repeat)choose(e.code);return}
  const to=scheme.map[e.code]
  if(!to)return
  e.stopImmediatePropagation();e.preventDefault()
  e.target.dispatchEvent(new KeyboardEvent(type,{code:to,key:keyOf(to),repeat:e.repeat,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey,bubbles:true,cancelable:true}))
},true)
let tell=null
const say=t=>tell?.(t)
function choose(code){
  if(code==='Escape'){pick=null;return say('Klahvid jäid samaks')}
  if(!movable.test(code))return say(keyName(code)+' jääb paigale, vali täht, number või nool')
  if(pick==='first'){pick=code;return say('Nüüd vajuta klahvi, millega '+keyName(code)+' vahetada')}
  const a=pick;pick=null
  if(a===code)return say('Sama klahv, midagi ei muutunud')
  set(swap(scheme.map,a,code));say(keyName(a)+' ja '+keyName(code)+' vahetasid tegevused')
}
// Keys the player has swapped themself, to go back to after a look at another layout.
let mine=null
const layout=()=>{const n=named(scheme.map);if(!n)mine={...scheme.map};return n||'own'}
setting({id:'keyScheme',tab:'juhtimine',order:30,name:'Klahvipaigutus',help:'Kumma käega kõnnid ja sõidad. Üksikuid klahve saab vahetada sakil Klahvid.',
  items:()=>{layout();return [...Object.keys(presets).map(k=>[k,labels[k]]),...mine?[['own','Oma']]:[]]},now:layout,pick:k=>set(k==='own'?mine:presets[k]),reset:()=>set({})})
// The keyboard, and the trade of two keys, said step by step under its line. leave(): the tab or the window went.
setting({id:'keys',tab:'klahvid',order:10,reset:()=>set({}),leave(){pick=tell=null},lines(){
  const heard=note('');heard.setAttribute('aria-live','polite')
  let part=keysPart()
  return [entry('Vaheta kaks klahvi','Alusta',()=>{
    tell=text=>{heard.textContent=text;if(!pick){const n=keysPart();part.replaceWith(n);part=n}}
    pick='first';say('Vajuta klahvi, mille tegevust tahad vahetada. Esc loobub.')
  },{help:'Kaks klahvi vahetavad tegevused, ükski ei lähe kaduma.',off:isTouch()?'Selleks on vaja klaviatuuri.':''}),heard,part]
}})
testApi({scheme:{get map(){return scheme.map},set,get picking(){return pick}}})
