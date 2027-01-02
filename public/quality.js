// B1385, B1357: keeps the game smooth by drawing fewer pixels on a slow graphics card. The buttons and texts stay
// sharp, only the 3D picture gets softer. The sharpness found is remembered, so the next visit starts smoothly.
// B1582: and never more pixels than the budget, which drops each time the browser takes the graphics away.
// Rules: quality-rules.js. main.js asks pixels() whenever it sizes the picture.
import {fit,fresh,judge,interrupt,telling,capped,shrink,remember,recall,ratio,presets,presetNames,readPreset,tierOf,pixelTier,leastFor,strong,fullest} from './quality-rules.js'
import {setting} from './settings-list.js' // B2040
import {G,w,renderer,onFrame,testApi} from './game.js'
import {patience} from './patient-rules.js'
import {isWebGPU} from './renderer-rules.js'

const key='sharpness',drawn='sharpnessDrawn',gpu='gpuBudget',test=location.search==='?test'
const read=k=>{try{return test?null:localStorage.getItem(k)}catch{return null}}
// B1837: the pixels' own step; a visit from before has none and starts at the tier's.
const state=fresh(+read(key)||0,+(read(drawn)??read(key))||0)
// Read in a test too: a test that takes the graphics away checks that the next load starts lower.
let area=(()=>{try{return recall(localStorage.getItem(gpu),Date.now())}catch{return recall(null,0)}})()
const device=()=>capped(devicePixelRatio,innerWidth,innerHeight,area),floor=()=>leastFor(innerWidth,innerHeight)
// B1669: the player's graphics setting (quality-rules.js presets), kept; 'auto' finds the tier as before.
let choice=(()=>{try{return readPreset(localStorage.getItem('graphics'))}catch{return 'auto'}})()
// B2447: how many times finer than what is drawn the picture on the canvas is, each way (taa.js shown). drawnRows: the rows drawn: what counts in
// the pixels of things (the models' distances, the rain) counts in those. screenful: the screen's own pixels for each of the page's, in budget.
export const zoom={by:1}
export const drawnRows=()=>renderer.domElement.height/zoom.by
export const screenful=()=>sharp?0:device()
export const level=()=>tierOf(choice,state.level)
const sharp=strong(location.search,globalThis.navigator?.userAgent)
// B2350: a strong card under WebGPU, which idles for the most part (quality-rules.js fullest).
// B2420: never more than the screen's own: the app lays the picture on the screen pixel by pixel, so a larger one was cut to its left upper part.
export const roomy=()=>sharp&&isWebGPU(renderer)
export const pixels=()=>roomy()&&!presets[choice]?Math.max(ratio(0,device(),floor()),fullest(innerWidth,innerHeight,area,device())):sharp&&presets[choice]==null?ratio(0,device(),floor()):presets[choice]==null?fit(state,device(),floor()):ratio(pixelTier(choice,state.level,device(),floor()),device(),floor())
export function choose(c){
  choice=readPreset(c)
  try{localStorage.setItem('graphics',choice)}catch{}
  interrupt(state);G.quality=level();window.onresize?.()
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
// B1669: its row in the settings (H), beside Silumine (taa.js).
setting({id:'graphics',tab:'graafika',order:10,name:'Pildi kvaliteet',help:'Automaatne leiab ise, millega sinu seade hakkama saab.',
  items:Object.entries(presetNames),now:()=>choice,pick:choose,reset:()=>choose('auto')})
testApi({quality:{state,pixels,lost,choose,get choice(){return choice},get level(){return level()},get area(){return area},get ratio(){return renderer?.getPixelRatio()}}})
