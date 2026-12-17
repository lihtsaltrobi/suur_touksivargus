// B1385, B1357: keeps the game smooth by drawing fewer pixels on a slow graphics card. The buttons and texts stay
// sharp, only the 3D picture gets softer. The sharpness found is remembered, so the next visit starts smoothly.
// Rules: quality-rules.js. main.js asks pixels() whenever it sizes the picture.
import {fit,fresh,judge,interrupt} from './quality-rules.js'
import {G,onFrame,testApi} from './game.js'

const key='sharpness',test=location.search==='?test'
const read=()=>{try{return test?0:+localStorage.getItem(key)||0}catch{return 0}}
const state=fresh(read())
export const level=()=>state.level
export const pixels=()=>fit(state,devicePixelRatio)
let before=0,begun=0
document.addEventListener('visibilitychange',()=>{
  interrupt(state)
  before=performance.now()
})
// The very first hook, so it sees the whole time from frame to frame.
onFrame(1,()=>{
  const now=performance.now(),ms=now-before;before=now
  begun||=now
  // While the city is still being built around a newcomer the pace says nothing about the graphics card.
  if(now-begun<5000||document.hidden||!judge(state,ms,now,devicePixelRatio))return
  window.onresize?.()
  try{if(!test)localStorage.setItem(key,state.level)}catch{}
})
testApi({quality:{state,pixels,get ratio(){return G.renderer?.getPixelRatio()}}})
