// B2114: a steering wheel on the table drives whatever one drives (wheel-device-rules.js); it is set up once in the settings (tab Pult), and
// its paddles change the gears of a lorry with a gearbox by hand (cab.js). A plain controller goes its own way (gamepad.js).
import {isWheel,steps,optional,watch,found,driving,read,good} from './wheel-device-rules.js'
import {act,byHand} from './cab.js'
import {pad as connected} from './rumble.js'
import {setting} from './settings-list.js'
import {fact,note,action,actions} from './window-ui.js'
import {toast} from './hud.js'
import {p,w,ui,pad,onFrame,seldom,testApi} from './game.js'

const kept='wheelDevice';let map=(()=>{try{return read(localStorage.getItem(kept))}catch{return null}})(),told='',using=false,lookAt=0
const plugged=()=>{for(const g of navigator.getGamepads?.()||[])if(isWheel(g))return g;return null}
let asked=null // {at: which step, s: watch(), map, win}
const was=new Set(),mine=g=>map&&(!map.id||map.id===g.id)
const keep=m=>{map=m;try{m?localStorage.setItem(kept,JSON.stringify(m)):localStorage.removeItem(kept)}catch{}}
// The window drawn again leaves the tab for a moment (window-ui.js): the questions go on.
let drawing=false
const draw=win=>{drawing=true;try{win.draw()}finally{drawing=false}}
function next(){
  const a=asked;a.at++;a.s=watch()
  if(a.at>=steps.length){asked=null;if(good(a.map)){keep(a.map);toast('Rool on valmis')}}
  draw(a.win)
}
const still=()=>{if(using){using=false;pad.on=false;pad.forward=pad.side=pad.amount=0;was.clear()}}
let idle=0
onFrame(165.2,dt=>{
  const g=plugged()
  if(!g){still();return seldom}
  if(g.id!==told){told=g.id;toast(mine(g)?'Rool ühendatud':'Rool ühendatud · seadista: ☰ → Seaded → Pult')}
  const axes=g.axes,pressed=g.buttons.map(b=>b.pressed||b.value>.5)
  if(asked){const id=steps[asked.at][0],r=found(asked.s,id,[...axes],pressed,dt);if(r){asked.map[id]=r;next()}still();return}
  if(!mine(g)||!p.ride||w.game||ui.modal||connected.on){still();return}
  const d=driving(map,axes);using=true;pad.on=true;pad.forward=d.gas-d.brake;pad.side=d.side;pad.amount=Math.abs(d.side);pad.sprint=false
  for(const [id,by] of [['up',1],['down',-1]]){const b=map[id]?.button;if(b===undefined)continue;if(pressed[b]){if(!was.has(id)){was.add(id);if(byHand())act.up(by)}}else was.delete(id)}
})
setting({id:'wheelDevice',tab:'pult',order:40,title:'Rool ja pedaalid',leave(){if(!drawing)asked=null},reset(){keep(null)},lines(win){
  const g=plugged()
  if(asked){
    asked.win=win;const [id,text]=steps[asked.at]
    return [fact('Samm',(asked.at+1)+' / '+steps.length),note(text),actions(optional(id)&&action('Jäta vahele',next),action('Katkesta',()=>{asked=null;win.draw()}))]
  }
  const ready=g?mine(g):!!map
  return [fact('Laua-rool',g?ready?'Valmis':'Seadistamata':'Pole ühendatud'),
    note(g?'Näita korra, mis on rool, gaas ja pidur. Valik jääb sinu brauserisse.':'Ühenda rool ja liiguta seda, siis näeb brauser seda.'),
    actions(g&&action(ready?'Seadista uuesti':'Seadista',()=>{asked={at:0,s:watch(),map:{id:g.id},win};draw(win)}),map&&action('Unusta',()=>{keep(null);win.draw()}))]
}})
testApi({wheelDevice:{get map(){return map},get asked(){return asked&&steps[asked.at][0]},get using(){return using},plugged}})
