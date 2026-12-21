// A 2D canvas for tests that build the game's things without a browser: every call does nothing, but what the code
// reads back is there (B1706: sign-atlas.js reads a sign's pixels and its colours off the canvas). onText is told each
// text drawn. sign-atlas.js keeps the first canvas it gets, so all the canvases share one context and the last
// fakeCanvas() call's onText. Put it in place with globalThis.document = fakeCanvas(...).
let told=()=>{}
const canvas={width:0,height:0},kept={fillStyle:'#000000',strokeStyle:'#000000',canvas}
const made={
  fillText:text=>told(text),
  getImageData:(x,y,w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
  measureText:text=>({width:String(text).length*10}),
  createLinearGradient:()=>({addColorStop(){}}),
  createRadialGradient:()=>({addColorStop(){}})
}
const ctx=new Proxy(kept,{get:(o,k)=>o[k]??made[k]??(()=>{}),set:(o,k,v)=>{if(k!=='canvas')o[k]=v;return true}})
export function fakeCanvas(onText=()=>{}){
  told=onText
  return {createElement:()=>({width:0,height:0,getContext:()=>ctx})}
}
