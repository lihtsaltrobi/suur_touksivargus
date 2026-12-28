// B1982: no more than two pictures wait at a graphics card that falls behind, under WebGPU in Chrome and its kin; the game goes on in a
// frame whose picture is left out, as it does in a hit-stop. Why and how: card-lag-rules.js. main.js asks cardFree() before it draws and
// tells handed() after. G.passed: the last frame was such a one: quality.js and pace.js count the time from picture to picture.
// Not in Firefox: it tells that the work is done only with the next picture or at a look it takes every 100 ms, so to hold a picture
// back would make the very wait it is to avoid. Not in the Xbox app: it has a queue of its own. Not under WebGL: no such bursts were seen there.
import {isWebGPU} from './renderer-rules.js'
import {inChromium} from './readback.js'
import {card,may,given,done} from './card-lag-rules.js'
import {G,renderer,onSetup,testApi} from './game.js'

const state=card(),stats={on:true}
let queue=null
onSetup(()=>{if(isWebGPU(renderer)&&inChromium())queue=renderer.backend?.device?.queue??null})
export function cardFree(now){
  if(!queue||!stats.on||!G.begun){G.passed=false;return true}
  return !(G.passed=!may(state,now))
}
const none=()=>{}
let number=0
// After webgpu-queue.js has sent the frame's work (a microtask of the same frame, asked for earlier): asking sooner would cut it in two.
const ask=()=>{const n=number;queue.onSubmittedWorkDone().then(()=>done(state,n,performance.now()),none)}
export function handed(){
  if(!queue||!stats.on||!G.begun)return
  number=given(state,performance.now());queueMicrotask(ask)
}
// How many pictures were left out since the last question (pace.js).
let told=0
export const passed=()=>{const n=state.held-told;told=state.held;return n}
testApi({cardLag:{state,stats}})
