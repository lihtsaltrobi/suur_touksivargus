// B2429: a place chosen on the map is no task: no sentence, only its sign from the map, an arrow to it and how far it is. Where a task stands in the
// corner this is not there: the map shows both. A press opens the map, where the place can be changed or taken off.
import {G,w,camera,onSetup,onFrame,seldom,testApi} from './game.js'
import {task} from './screen.js'
import {badge} from './trip.js'
import {kinds} from './spots.js'
import {bearing,notch} from './way-chip-rules.js'

const SIZE=26
let el=null,sign=null,arrow=null,far=null,drawn=null,turned=NaN,said='',shown=null
function pin(c,r){ // a place without a kind: the pin of the map
  c.fillStyle='#ffca28';c.strokeStyle='#152033';c.lineWidth=3;c.beginPath();c.arc(0,-r*.25,r*.8,Math.PI*.85,Math.PI*.15);c.lineTo(0,r*1.15);c.closePath();c.stroke();c.fill()
  c.fillStyle='#152033';c.beginPath();c.arc(0,-r*.25,r*.3,0,Math.PI*2);c.fill()
}
function draw(goal){
  const k=Math.min(3,Math.max(1,globalThis.devicePixelRatio||1)),n=Math.round(SIZE*k);sign.width=sign.height=n
  const c=sign.getContext('2d');c.setTransform(k,0,0,k,SIZE*k/2,SIZE*k/2)
  if(kinds[goal.kind])badge(c,0,0,goal.kind,8.5,goal);else pin(c,10)
}
onSetup(()=>{
  el=document.createElement('button');el.id='wayTo';el.hidden=true
  sign=document.createElement('canvas');arrow=document.createElement('i');far=document.createElement('b')
  el.append(sign,arrow,far);task(el,'way')
  el.addEventListener('click',()=>document.getElementById('openMap').click())
})
onFrame(308,()=>{
  const goal=w.game||G.objective?null:w.trip?.goal||null
  if(goal!==shown){shown=goal;el.hidden=!goal}
  if(!goal)return seldom
  if(drawn!==goal){drawn=goal;draw(goal)}
  const e=camera.matrixWorld.elements,at=w.trip.from(),a=notch(bearing(-e[8],-e[10],goal.x-at.x,goal.z-at.z))
  if(a!==turned){turned=a;arrow.style.transform='rotate('+a+'deg)'}
  const text=w.trip.far()
  if(text!==said){said=text;far.textContent=text;el.setAttribute('aria-label','Sihtkoht '+goal.name+' · '+text+' · ava kaart')}
})
testApi({wayChip:{get on(){return !!el&&!el.hidden},get text(){return said},get turn(){return turned}}})
