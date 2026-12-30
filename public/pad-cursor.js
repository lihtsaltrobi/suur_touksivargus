// B2140: a pointer for the pad, where something is pointed at with the mouse (the flat's drawing board, what a bug report is
// about): the left stick moves it, ✕ (A) is the button, held down it drags. gamepad.js shows it while such a layer is up.
import {over as overGame} from './screen.js'
const speed=900,edge=8
let dot=null,x=0,y=0,over=null,pressed=false
const fire=(type,to)=>to?.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:y,pointerId:1,pointerType:'mouse',isPrimary:true,button:type==='pointermove'?-1:0,buttons:pressed?1:0,bubbles:true,cancelable:true}))
const under=()=>document.elementFromPoint(x,y)
export const cursor={get on(){return !!dot&&!dot.hidden},get at(){return [x,y]}}
export function show(){
  if(cursor.on)return
  if(!dot){dot=document.createElement('div');dot.id='padcursor';dot.hidden=true;overGame(dot);x=innerWidth/2;y=innerHeight/2}
  dot.hidden=false;put()
}
const put=()=>{dot.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'}
export function hide(){if(!cursor.on)return;if(pressed)release();dot.hidden=true;over=null}
export function move(dx,dy,dt){
  if(!dx&&!dy)return
  x=Math.max(edge,Math.min(innerWidth-edge,x+dx*speed*dt));y=Math.max(edge,Math.min(innerHeight-edge,y+dy*speed*dt));put()
  fire('pointermove',pressed?over:under())
}
// What lies under it is pressed: a button of the page is clicked, anything else hears the pointer.
export function press(adjust){
  const e=under(),b=e?.closest('button,input,select')
  if(b){if(!adjust(b,1))b.click();return}
  pressed=true;over=e;fire('pointerdown',over)
}
export function release(){if(!pressed)return;pressed=false;fire('pointerup',over);over=null}
