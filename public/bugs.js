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

let veil=null,form=null,draft=null,waiting=false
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
function close(){veil.hidden=true;if(form.open)form.close();draft=null}
function show(d){
  draft=d;veil.hidden=true
  form.querySelector('textarea').value='';fill()
  if(!form.open)form.showModal()
  form.querySelector('textarea').focus()
}
// The preview, from the report as the server would keep it.
function fill(){
  const text=form.querySelector('textarea').value,r=clean({...draft,text:text.length>=shortest?text:'.....'})||draft
  const rows=preview({...r,text:text.trim()?r.text:''})
  const list=form.querySelector('dl');list.replaceChildren()
  for(const [k,v] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;list.append(dt,dd)}
  form.querySelector('.send').disabled=waiting||text.trim().length<shortest
}
function send(){
  const report=clean({...draft,text:form.querySelector('textarea').value})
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
  form=document.createElement('dialog');form.id='bugForm';form.lang='et'
  form.innerHTML=`<h2>Teata veast</h2><label>Mis on valesti? <textarea maxlength=${longest} rows=4 placeholder="Mida tegid, mis juhtus ja mida ootasid?"></textarea></label>
    <p class=note>Saadetakse ainult see, mis on all näha. Nime ega pilti ei saadeta. Teateid näevad kõik aadressil /bugs.</p><dl></dl>
    <p class=actions><button type=button class=send>Saada</button> <button type=button class=again>Vali uuesti</button> <button type=button class=cancel>Tühista</button></p>`
  form.querySelector('textarea').oninput=fill
  form.querySelector('.send').onclick=send
  form.querySelector('.again').onclick=()=>{form.close();draft=null;veil.hidden=false}
  form.querySelector('.cancel').onclick=close
  form.addEventListener('close',()=>{if(veil.hidden)draft=null})
  over(veil);document.body.append(form)
  document.getElementById('bugButton')?.addEventListener('click',choose)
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
testApi({bugs:{pick,choose,show,send,get draft(){return draft},get picking(){return !!veil&&!veil.hidden},get open(){return !!form?.open},
  write:text=>{form.querySelector('textarea').value=text;fill()},get preview(){return [...form.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent])}}})
