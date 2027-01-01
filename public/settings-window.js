// B2040: the window "Seaded" (docs/ui.md): every setting of settings-list.js on its tab, in the game (H, the menu) and on the
// welcome screen (join.js). It knows no setting by name; the modules bring them.
import {tabs,doings,settingsOf,itemsOf,resetTab,tabKey,knownTab} from './settings-list.js'
import {windowFrame,entry,choice,toggle,slider,heading,actions,action} from './window-ui.js'
import './settings-renderer.js'
import {testApi} from './game.js'

let d=null,shown=[] // the lines on the screen now: [[element, setting]…]
const read=()=>{try{return localStorage.getItem(tabKey)}catch{return null}}
function line(s){
  const o={help:s.help,off:s.off?.()||''},pick=v=>{s.pick(v);d.win.fresh()}
  const e=s.items?choice(s.name,itemsOf(s),s.now(),pick,o):s.range?slider(s.name,s.now(),pick,{min:s.range[0],max:s.range[1],step:s.range[2],...o}):toggle(s.name,s.now(),pick,o)
  e.dataset.setting=s.id;shown.push([e,s]);return e
}
function draw(tab){
  const list=settingsOf(tab);leave();shown=[]
  const deeds=()=>doings.map(o=>entry(o.name,o.word,()=>{d.win.shut();o.go()},{help:o.help}))
  return [...list.flatMap(s=>[s.title&&heading(s.title),...s.lines?s.lines(d.win):[line(s)]]),
    ...tab==='mang'?deeds():[],
    list.some(s=>s.reset)&&actions(action('Taasta vaikimisi',()=>{const said=resetTab(tab);d.win.draw();d.win.help(said)}))]
}
const leave=()=>{for(const [t] of tabs)for(const s of settingsOf(t))s.leave?.()}
function make(){
  d=windowFrame({id:'settings',title:'Seaded',tabs,tab:knownTab(read()),draw,onTab(t){try{localStorage.setItem(tabKey,t)}catch{}},onShut:leave})
  // One setting may move another (the picture's quality those on automatic), and V and N work here too.
  d.win.fresh=()=>{for(const [e,s] of shown){const v=s.now();if(e.value!==v)e.set(v)}}
  d.addEventListener('keyup',()=>d.win.fresh())
}
export function openSettings(tab){
  if(!d)make()
  if(tab)d.win.go(tab)
  d.win.open()
}
export function toggleSettings(){d?.open?d.win.shut():openSettings()}
testApi({settings:{open:openSettings,get window(){return d}}})
