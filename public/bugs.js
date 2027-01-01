// B1455: report a bug about something in the game. F2 or the ☰ menu's Viga (B1574)
// starts it: a click or a tap then picks the thing or the spot, and a form shows exactly what will be sent,
// the description, what was picked and where, the view and the version, before anything is sent.
// No name and no picture go with it. The rules are in bugs-rules.js, the server keeps them at /bugs.
import {T} from './art.js'
import {clean,describe,preview,bearing,shortest,longest} from './bugs-rules.js'
import {inside} from './shapes.js'
import {releaseMouse} from './pointer.js'
import {toast} from './hud.js'
import {layer} from './pad-extras.js'
import {pad} from './rumble.js'
import {mark,B} from './pad-buttons.js'
import {G,p,net,town,scene,camera,canvas,onSetup,onKey,testApi} from './game.js'
import {over} from './screen.js'
import {doing} from './settings-list.js'
import {windowFrame,writing,heading,note,fact,actions,action} from './window-ui.js'

let veil=null,form=null,words=null,seen=null,sender=null,draft=null,waiting=false
const ray=new T.Raycaster(),ndc=new T.Vector2(),look=new T.Vector3()
const build=()=>(document.body.dataset.build||'local').slice(0,7)

// What lies under a point of the screen (client x, y): the report's draft without its text.
export function pick(cx,cy){
  const box=canvas.getBoundingClientRect()
  ndc.set((cx-box.left)/box.width*2-1,-(cy-box.top)/box.height*2+1)
  ray.setFromCamera(ndc,camera);ray.far=600
  const shown=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true}
  const hit=ray.intersectObjects(scene.children,true).find(h=>!h.object.isSprite&&!h.object.isPoints&&!h.object.isLine&&shown(h.object))
  const at=hit?hit.point:ray.ray.at(30,new T.Vector3())
  const me=G.actors?.get('me'),others=new Set([...(G.actors?.values()||[])].filter(o=>o!==me))
  const chain=[]
  for(let o=hit?.object;o&&o!==scene;o=o.parent)chain.push({name:o.name,walker:!!o.userData.walker,shell:o.userData.shell,me:o===me,player:others.has(o)})
  const tile=town.current?.(at.x,at.z),ground=p.room==='city'&&Math.abs(at.y-town.height(at.x,at.z))<.35
  const house=!!tile?.solids?.some(b=>inside(b,at.x,at.z,.3))
  camera.getWorldDirection(look)
  return {what:describe(chain,{ground,road:!!town.onRoad?.(at.x,at.z),house}),room:p.room,street:p.room==='city'?town.street(at.x,at.z):'',
    x:at.x,y:at.y,z:at.z,view:[camera.position.x,camera.position.y,camera.position.z,bearing(look.x,look.z)],build:build()}
}

function choose(){
  if(veil.hidden===false||form.open)return
  releaseMouse()
  veil.firstChild.firstChild.textContent=pad.on?'Vali, millest teatad: vii vasaku pulgaga osuti asjale ja vajuta '+mark(B.cross,pad.xbox)+' · '+mark(B.circle,pad.xbox)+' katkestab ':'Vali, millest teatad: klõpsa või puuduta asja või kohta. '
  veil.hidden=false
}
layer('veil',{cursor:true,on:()=>!!veil&&!veil.hidden})
function close(){veil.hidden=true;form.win.shut();draft=null}
function show(d){
  draft=d;veil.hidden=true
  words.value='';form.win.open();fill();words.focus()
}
// The preview, from the report as the server would keep it.
function fill(){
  const text=words.value,r=clean({...draft,text:text.length>=shortest?text:'.....'})||draft
  seen.replaceChildren(...preview({...r,text:text.trim()?r.text:''}).map(([k,v])=>fact(k,v)))
  sender.disabled=waiting||text.trim().length<shortest
}
function send(){
  const report=clean({...draft,text:words.value})
  if(!report||waiting)return
  if(!net.online)return toast('Ühendus puudub, proovi hiljem uuesti')
  waiting=true;fill()
  net.send({bug:report})
}
onSetup(()=>{
  veil=document.createElement('div');veil.id='bugVeil';veil.hidden=true;veil.lang='et'
  veil.innerHTML='<p>Vali, millest teatad: klõpsa või puuduta asja või kohta. <button type=button>Katkesta</button></p>'
  veil.querySelector('button').onclick=e=>{e.stopPropagation();close()}
  veil.addEventListener('pointerdown',e=>{
    if(e.target.closest('button'))return
    e.preventDefault();e.stopPropagation()
    show(pick(e.clientX,e.clientY))
  })
  words=writing('Mida tegid, mis juhtus ja mida ootasid?',fill,{long:longest});words.setAttribute('aria-label','Mis on valesti?')
  seen=document.createElement('div');sender=action('Saada',send,'go')
  form=windowFrame({id:'bugForm',title:'Teata veast',draw:()=>[heading('Mis on valesti?'),words,
    actions(sender,action('Vali uuesti',()=>{form.win.shut();draft=null;veil.hidden=false}),action('Tühista',close)),
    heading('Saadetakse'),note('Ainult see, mis on siin näha. Nime ega pilti ei saadeta. Teateid näevad kõik aadressil /bugs.'),seen]})
  form.addEventListener('close',()=>{if(veil.hidden)draft=null})
  over(veil)
  net.onBugged=a=>{
    waiting=false
    if(a.ok){close();toast('Aitäh! Veateade nr '+a.n+' on saadetud.')}
    else{toast(a.wait?'Järgmise teate saad saata '+a.wait+' s pärast':'Teadet ei saanud saata, kirjelda pikemalt');if(form.open)fill()}
  }
})
// While picking or writing, the game's keys rest; Esc stops picking.
onKey(5,e=>{
  if(veil&&!veil.hidden){if(e.code==='Escape')close();return true}
  if(form?.open)return true
  if(e.code==='F2'){e.preventDefault?.();choose();return true}
})
doing({name:'Midagi on valesti?',word:'Teata veast',help:'Näitad mängus kohale ja kirjutad, mis viga on. Sama teeb F2.',go:choose})
testApi({bugs:{pick,choose,show,send,get draft(){return draft},get picking(){return !!veil&&!veil.hidden},get open(){return !!form?.open},
  write:text=>{words.value=text;fill()},get preview(){return [...seen.children].map(e=>[...e.children].map(q=>q.textContent))}}})
