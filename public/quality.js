// B1385, B1357: keeps the game smooth by drawing fewer pixels on a slow graphics card. The buttons and texts stay
// sharp, only the 3D picture gets softer. The sharpness found is remembered, so the next visit starts smoothly.
// B1582: and never more pixels than the budget, which drops each time the browser takes the graphics away.
// Rules: quality-rules.js. main.js asks pixels() whenever it sizes the picture.
import {fit,fresh,judge,interrupt,telling,capped,shrink,remember,recall,ratio,presets,presetNames,readPreset,tierOf,pixelTier,leastFor,strong} from './quality-rules.js'
import {G,w,onFrame,onSetup,testApi} from './game.js'
import {patience} from './patient-rules.js'

const key='sharpness',drawn='sharpnessDrawn',gpu='gpuBudget',test=location.search==='?test'
const read=k=>{try{return test?null:localStorage.getItem(k)}catch{return null}}
// B1837: the pixels' own step; a visit from before has none and starts at the tier's.
const state=fresh(+read(key)||0,+(read(drawn)??read(key))||0)
// Read in a test too: a test that takes the graphics away checks that the next load starts lower.
let area=(()=>{try{return recall(localStorage.getItem(gpu),Date.now())}catch{return recall(null,0)}})()
const device=()=>capped(devicePixelRatio,innerWidth,innerHeight,area),floor=()=>leastFor(innerWidth,innerHeight)
// B1669: the player's graphics setting (quality-rules.js presets), kept; 'auto' finds the tier as before.
let choice=(()=>{try{return readPreset(localStorage.getItem('graphics'))}catch{return 'auto'}})()
export const level=()=>tierOf(choice,state.level)
const sharp=strong(location.search,globalThis.navigator?.userAgent)
export const pixels=()=>sharp&&presets[choice]==null?ratio(0,device(),floor()):presets[choice]==null?fit(state,device(),floor()):ratio(pixelTier(choice,state.level,device(),floor()),device(),floor())
export function choose(c){
  choice=readPreset(c)
  try{localStorage.setItem('graphics',choice)}catch{}
  interrupt(state);G.quality=level();window.onresize?.();mark()
}
// The browser took the graphics away while drawn pixels were in the buffer: fewer from now on, and on the next visit.
export function lost(drawn){
  area=shrink(area,drawn)
  try{localStorage.setItem(gpu,remember(area,Date.now()))}catch{}
  return area
}
let before=0,begun=0
document.addEventListener('visibilitychange',()=>{
  interrupt(state)
  before=performance.now()
})
// The very first hook, so it sees the whole time from frame to frame.
onFrame(1,()=>{
  if(G.passed)return // B1982: the last frame drew nothing (card-lag.js): from picture to picture
  const now=performance.now(),ms=now-before;before=now
  if(!G.begun||!patience.on)begun=0 // B1674: the loading screen's pace says nothing either: it lowered the tier as play began
  begun||=now
  G.quality=level() // B1475: the street crowd's cap follows the tier (throng.js); B1669: or the player's setting
  // While the city is still being built around a newcomer the pace says nothing about the graphics card, nor in a
  // separate room (B1687): the tier stays the city's, and the time in there does not count as calm.
  const room=!!w?.game
  if(room)interrupt(state)
  if(!telling({fixed:presets[choice]!=null,since:now-begun,hidden:document.hidden,room})||!judge(state,ms,now,device(),floor(),G.spent??Infinity))return
  window.onresize?.()
  try{if(!test){localStorage.setItem(key,state.level);localStorage.setItem(drawn,state.soft)}}catch{}
})
// B1669: its row in the Controls panel (H), beside Silumine (taa.js).
const row=()=>'<p class=gfx>Graafika: '+Object.keys(presetNames).map(k=>'<button data-gfx='+k+'>'+presetNames[k]+'</button>').join(' ')+'</p>'
function mark(){for(const b of document.querySelectorAll('[data-gfx]'))b.setAttribute('aria-pressed',String(b.dataset.gfx===choice))}
onSetup(()=>{
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-gfx]')
    if(b){choose(b.dataset.gfx);w?.toast?.('Graafika: '+presetNames[choice])}
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&!box.querySelector('.gfx'))box.insertAdjacentHTML('afterbegin',row())
    mark()
  }))
})
testApi({quality:{state,pixels,lost,choose,get choice(){return choice},get level(){return level()},get area(){return area},get ratio(){return G.renderer?.getPixelRatio()}}})
