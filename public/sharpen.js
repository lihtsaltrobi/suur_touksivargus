// B1317: the view is sharpened (sharpen-rules.js) with a 3 × 3 convolution, the SVG filter #sharpen in index.html, the
// first of the game canvas's CSS filters (grading.js puts them together), so the HUD is untouched.
import {amount,kernel,supported} from './sharpen-rules.js'
import {onFrame,testApi,renderer} from './game.js'

const matrix=typeof document!=='undefined'?document.querySelector('#sharpen feConvolveMatrix'):null
export const sharpening={amount:0,filter:'',on:typeof navigator!=='undefined'&&supported(navigator.userAgentData)}
onFrame(522,()=>{
  if(!sharpening.on||!matrix||!renderer)return
  const a=amount(devicePixelRatio,renderer.getPixelRatio())
  if(a===sharpening.amount)return
  sharpening.amount=a;matrix.setAttribute('kernelMatrix',kernel(a));sharpening.filter=a>0?'url(#sharpen)':''
},{turn:true})
testApi({sharpening})
