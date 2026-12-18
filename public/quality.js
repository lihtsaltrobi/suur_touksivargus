// B1385, B1357: keeps the game smooth by drawing fewer pixels on a slow graphics card. The buttons and texts stay
// sharp, only the 3D picture gets softer. The sharpness found is remembered, so the next visit starts smoothly.
// B1582: and never more pixels than the budget, which drops each time the browser takes the graphics away.
// Rules: quality-rules.js. main.js asks pixels() whenever it sizes the picture.
import {fit,fresh,judge,interrupt,capped,shrink,remember,recall} from './quality-rules.js'
import {G,onFrame,testApi} from './game.js'

const key='sharpness',gpu='gpuBudget',test=location.search==='?test'
const read=()=>{try{return test?0:+localStorage.getItem(key)||0}catch{return 0}}
const state=fresh(read())
// Read in a test too: a test that takes the graphics away checks that the next load starts lower.
let area=(()=>{try{return recall(localStorage.getItem(gpu),Date.now())}catch{return recall(null,0)}})()
const device=()=>capped(devicePixelRatio,innerWidth,innerHeight,area)
export const level=()=>state.level
export const pixels=()=>fit(state,device())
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
  const now=performance.now(),ms=now-before;before=now
  begun||=now
  G.quality=state.level // B1475: the street crowd's cap follows the tier (throng.js)
  // While the city is still being built around a newcomer the pace says nothing about the graphics card.
  if(now-begun<5000||document.hidden||!judge(state,ms,now,device()))return
  window.onresize?.()
  try{if(!test)localStorage.setItem(key,state.level)}catch{}
})
testApi({quality:{state,pixels,lost,get area(){return area},get ratio(){return G.renderer?.getPixelRatio()}}})
