// B1979: the broken parts of the tiles (tile-guard.js) for the checks, window.test.faults, and a red line on the screen under
// ?test and on a DEBUG server. A player sees nothing of it: the city has one thing less.
import {faults,onFault} from './tile-guard.js'
import {testApi,net} from './game.js'
import {over} from './screen.js'
testApi({faults})
let el=null
function show(){
  if(!(new URLSearchParams(location.search).has('test')||net?.debug))return
  if(!el){
    el=document.createElement('div');el.id='tileFaults';el.lang='et'
    el.style.cssText='position:fixed;z-index:9;left:50%;bottom:4px;transform:translateX(-50%);max-width:92vw;padding:3px 9px;border-radius:7px;background:#b3121d;color:#fff;font:800 11px/1.35 DM,Arial;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'
    over(el)
  }
  const f=faults.at(-1);el.textContent='Katki '+faults.length+': '+f.part+' · '+f.x+','+f.z+' · '+f.message
}
onFault(show)
