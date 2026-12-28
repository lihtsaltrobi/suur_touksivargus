// B2140: the small key caps of the page (<kbd>U</kbd> before a word) show the controller's own button while one is in use.
import {pad,glyph} from './rumble.js'
import {layerNow} from './pad-extras.js'
import {layerMark} from './pad-rules.js'
import {mark} from './pad-buttons.js'
const key=/^(?:[A-Z]|Tab|Esc|Enter|Del)$/
let all=null,lines=null,on=false
const inner={Tab:'Tab',Esc:'Esc'}
// Twice a second (gamepad.js): the list is live, and only a cap that must change is written.
export function caps(){
  if(!pad.on&&!on)return
  on=pad.on;all??=document.getElementsByTagName('kbd')
  // A line of the page itself that has other words for the controller: data-pad, {1} is the mark of button 1.
  lines??=[...document.querySelectorAll('[data-pad]')].map(e=>({e,keys:e.textContent,pad:e.dataset.pad}))
  for(let i=0;i<lines.length;i++){const l=lines[i],to=pad.on?l.pad.replace(/\{(\d+)\}/g,(s,n)=>mark(+n,pad.xbox)):l.keys;if(l.e.textContent!==to)l.e.textContent=to}
  const l=layerNow()
  for(let i=0;i<all.length;i++){
    const e=all[i];let k=e.dataset.keycap
    if(e.dataset.shown!==undefined&&e.textContent!==e.dataset.shown)k=undefined // written anew by its owner
    if(k===undefined){k=e.textContent;if(!key.test(k)||e.closest('#prompt,#askMenu,.padkeys,.ctlList')){if(e.dataset.keycap!==undefined)delete e.dataset.keycap;continue}e.dataset.keycap=k}
    let to=pad.on?l&&layerMark(l.name,k,pad.xbox)||glyph(inner[k]||k):k
    if(pad.on&&to===k&&k.length===1)to='' // no button of its own here: the focus gets to it, and the cap goes (style.css kbd:empty)
    if(e.textContent!==to)e.textContent=to
    e.dataset.shown=to
  }
}
