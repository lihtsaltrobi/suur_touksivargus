// B1985: a fault in a player's browser is told to the server's log, so that nobody has to stumble on it: what the browser
// said, the file and line, the version, how far the game was, how often. police-play.js threw at every quiet theft for a
// day and the server heard nothing. No name, no text anybody wrote, no place in the city.
//
// Loaded by index.html before main.js and importing nothing of the game, so it also hears a game that does not start. It
// hears what nobody caught, scripts that do not load, and every Error given to console.error or console.warn: that is how
// the hooks (game.js) and the parts of a tile (tile-guard.js) tell of what they caught. Rules: fault-report-rules.js.
import {book,minds,ours,partOf,place,wait} from './fault-report-rules.js'

const all=book(),here=location.origin
let timer=0
function stage(){
  const load=document.getElementById('loading'),door=document.getElementById('join')
  return load&&!load.hidden?'loading':!door?'play':door.hidden?'start':'door'
}
export function report(e,{file='',line=0,col=0,part}={}){
  const message=String(e?.message??e??'').trim().replace(/^Uncaught (\(in promise\) )?(\w*Error: )?/,''),at=place(e?.stack,here)||{file:ours(file,here),line,col}
  if(!at.file||!minds(e?.name,message))return
  if(all.add({message,...at,stage:stage(),...part&&{part}}))timer||=setTimeout(send,wait)
}
function send(){
  clearTimeout(timer);timer=0
  const faults=all.take();if(!faults.length)return
  fetch('/fault',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({build:document.body.dataset.build||'local',faults})}).catch(()=>{})
}
// The graphics card's own words, which come without a place in the code (renderer-guard.js, renderer.js).
export const card=(text,file='renderer.js')=>report('graphics: '+text,{file:here+'/'+file})
addEventListener('error',e=>{
  const s=e.target
  if(s instanceof HTMLScriptElement)return report('script did not load',{file:s.src})
  if(e.message)report(e.error||e.message,{file:e.filename,line:e.lineno,col:e.colno})
},true)
addEventListener('unhandledrejection',e=>report(e.reason))
for(const how of ['error','warn']){
  const say=console[how]
  console[how]=(...a)=>{
    say.apply(console,a)
    try{const e=a.find(q=>q instanceof Error);if(e)report(e,{part:partOf(a[0])})}catch{}
  }
}
// The counts since the last time, as the page goes.
addEventListener('pagehide',send)
