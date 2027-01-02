// B923: the phone's Kaamera and Pildisein apps. A photo is a small JPEG of the game's own rendered
// canvas, never the device camera or a screen recording. Selfie puts the camera in front of the
// player, who strikes a pose. Shared photos get likes; the most liked of the day stands on a
// billboard by the Vabaduse väljak plate, and a photo can be a fictional party's election advert.
import {T,group,box,sign,dispose} from './art.js'
import {inside} from './city.js'
import {statue} from './dish.js'
import {photo,parties,partyOf,caption} from './photo-rules.js'
import {toast} from './hud.js'
import {draw} from './bloom.js'
import {able,choose} from './focus.js' // B1312
import {el,button,row,empty} from './phone-ui.js'
import {G,onSetup,onFrame,onUi,testApi,p,w,net,scene,camera,renderer,outside,phoneApp,town,distance,floor,seldom} from './game.js'

const $=id=>document.getElementById(id)
// B2223: called with each picture taken. B2411: what one of them answers is said under the shutter.
export const onSnap=new Set()
let selfie=false,shot=null,view={list:[],day:null,mine:[]},drawn='',board=null,boardDay=undefined
const filming=()=>phoneApp.open&&phoneApp.app==='camera'

// Draw the rendered frame into a 480 px canvas and shrink the JPEG until it fits the limit.
export function shoot(){
  draw() // B1309: with the bloom when it is on; the drawing buffer is fresh in this task, no preserveDrawingBuffer needed
  renderer.oneSubmit?.send() // B2002: WebGPU: drawn now, not at the end of the frame
  const src=renderer.domElement,c=document.createElement('canvas')
  c.width=photo.width;c.height=Math.round(photo.width*src.height/src.width)
  c.getContext('2d').drawImage(src,0,0,c.width,c.height)
  for(const q of [photo.quality,.55,.4,.25]){const url=c.toDataURL('image/jpeg',q);if(url.length<=photo.chars)return url}
  return null
}
async function upload(body){
  try{
    const r=await fetch('/snaps',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:net.snapKey,...body})})
    return await r.json()
  }catch{return {error:'No signal'}}
}
async function share(){
  if(!shot)return {error:'Take a photo first'}
  const button=$('snapShare');button.disabled=true
  const r=await upload({image:shot,caption:caption($('snapCaption').value),party:$('snapParty').value})
  $('snapNote').textContent=r.error||'Seinal! Vaata Pildiseina.'
  if(r.error)button.disabled=false
  else{shot=null;$('snapCaption').value='';$('shot').hidden=true}
  return r
}
function take(){
  let word='';shot=shoot();for(const fn of onSnap){const q=fn(shot);if(typeof q==='string')word=q}
  const img=$('shot');img.src=shot||'';img.hidden=!shot
  $('snapShare').disabled=!shot
  $('snapNote').textContent=shot?word||'Klõps! Lisa pealkiri ja jaga.':'Foto jäi liiga suureks'
  return shot
}
function mode(on){
  selfie=on;posing()
  for(const b of document.querySelectorAll('#cameraApp .modes button'))b.setAttribute('aria-pressed',(b.dataset.mode==='selfie')===on)
}
// B1312: the background blurred, and a tap on the view picks what is sharp (focus.js).
function blur(on){
  const was=$('snapBlur').getAttribute('aria-pressed')==='true';on=choose(on)
  $('snapBlur').setAttribute('aria-pressed',String(on))
  if(on||was)$('snapNote').textContent=on?'Vajuta pildil sinna, mis peab terav olema':'Pildistab ainult mängu vaadet'
}
function drawWall(force){
  const key=JSON.stringify(view)
  if(!force&&key===drawn)return
  drawn=key
  const list=[...view.list].sort((a,b)=>(b.id===view.day)-(a.id===view.day)||b.id-a.id)
  $('photoWall').replaceChildren(...list.map(q=>{
    const li=el('li','ph-card'),party=partyOf(q.party),img=el('img')
    img.src='/snaps/'+q.id+'.jpg';img.alt=q.caption||'Foto';img.loading='lazy'
    if(q.id===view.day){li.classList.add('day');li.append(el('span','tag','Päeva foto'))}
    if(party){li.classList.add('campaign');li.style.setProperty('--party',party.color);li.append(el('span','tag','Valimisreklaam · '+party.name))}
    const mine=view.mine.includes(q.id),like=button(q.likes,()=>{like.disabled=true;net.send({like:q.id})},'sm like','heart')
    like.setAttribute('aria-pressed',mine);like.dataset.id=q.id;like.setAttribute('aria-label','Meeldib · '+q.likes)
    like.disabled=mine||q.author===p.name;like.title=mine?'Meeldib':'Meeldib?'
    li.append(img,row({title:q.author,sub:q.caption,value:like}));return li
  }))
  if(!list.length)$('photoWall').append(el('li','',empty('wall','Sein on tühi','Siia tulevad kõigi mängijate fotod. Tee esimene!',button('Ava kaamera',()=>phoneApp.use('camera'),'go','camera'))))
}
onSetup(()=>{
  $('snapParty').append(el('option','','Tavaline foto'),...parties.map(q=>Object.assign(el('option','','Valimisreklaam · '+q.name),{value:q.id})))
  $('snapParty').firstChild.value=''
  phoneApp.addApp('camera',{title:'Kaamera',el:$('cameraApp'),show:on=>{if(!on){mode(false);blur(false)}else{$('snapBlur').hidden=!able();$('shutter').focus({preventScroll:true})}}}) // B2411: Enter, the space bar and the pad's A take the picture at once
  phoneApp.addApp('wall',{title:'Pildisein',el:$('wallApp'),show:on=>on&&drawWall(true)})
  $('cameraApp').querySelector('.modes').onclick=e=>{const b=e.target.closest('button');if(b)mode(b.dataset.mode==='selfie')}
  $('snapBlur').onclick=()=>blur($('snapBlur').getAttribute('aria-pressed')!=='true')
  $('shutter').onclick=take
  $('snapShare').onclick=share
  const got=v=>{
    if(v.error)toast('📷 '+({'Already liked':'Juba meeldib','Your own photo':'Oma fotot ei saa meeldida','Photo gone':'Foto on seinalt kadunud','Not signed in':'Ühendus alles loob · proovi uuesti'}[v.error]||v.error))
    view={list:v.list||[],day:v.day??null,mine:v.mine||[]}
    if(phoneApp.open&&phoneApp.app==='wall')drawWall()
  }
  net.onPhotos=got
  if(net.photos)got({...net.photos,error:undefined})
})
// Selfie: after the normal camera (500), stand the lens in front of the face and pose.
const posing=onFrame(506,()=>{
  if(!selfie)return seldom
  if(!filming()||w.game?.manifest.firstPerson)return
  const sin=Math.sin(p.a),cos=Math.cos(p.a),head=p.y+1.5
  camera.position.set(p.x-sin*2.1-cos*.35,head+.35,p.z-cos*2.1+sin*.35)
  camera.lookAt(p.x,head-.05,p.z)
  const me=G.actors.get('me');if(!me)return
  me.visible=true
  const j=me.body?.userData.joints;if(!j||p.ride)return
  // Right arm out toward the lens holding the phone, left hand up in a wave.
  j.arms[1].rotation.set(1.35,0,.15);j.forearms[1].rotation.set(.2,0,0)
  j.arms[0].rotation.set(.2,0,-2.6);j.forearms[0].rotation.set(0,0,-.5)
})
// The photo of the day on a billboard beside the Vabaduse väljak plate.
function spot(){
  for(let r=9;r<=30;r+=3)for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2,x=statue.x+Math.sin(a)*r,z=statue.z+Math.cos(a)*r
    if(!town.onRoad(x,z)&&!G.walls.some(b=>inside(b,x,z,2.6)))return {x,z}
  }
  return null
}
function paintBoard(){
  if(board.photo){dispose(board.photo);board.photo=null}
  const q=view.list.find(q=>q.id===view.day),g=board.g
  boardDay=view.day
  if(!q){board.photo=sign(g,'Päeva foto · telefonis O → Kaamera',0,3.1,.13,4.6,.7,'#172537','#ffd88a');return}
  const party=partyOf(q.party),frame=group(g,0,0,0);board.photo=frame
  const map=new T.TextureLoader().load('/snaps/'+q.id+'.jpg');map.colorSpace=T.SRGBColorSpace
  const pic=new T.Mesh(new T.PlaneGeometry(4.6,2.6),new T.MeshBasicMaterial({map}));pic.userData.own=true
  pic.position.set(0,3.2,.13);frame.add(pic)
  sign(frame,(party?'🗳 '+party.name+' · ':'★ Päeva foto · ')+q.author+' · ❤ '+q.likes,0,1.6,.13,4.6,.5,party?.color||'#ffd88a','#172537')
}
onUi(450,()=>{
  const near=!w.game&&p.room==='city'&&distance(statue)<260
  if(!near){if(board){dispose(board.g);board=null}return}
  if(!board){
    const at=spot();if(!at)return
    const g=group(outside,at.x,floor(at.x,at.z),at.z,Math.atan2(statue.x-at.x,statue.z-at.z))
    g.name='Päeva foto';box(g,0x2b3442,-2.2,1.2,0,.18,2.4,.18);box(g,0x2b3442,2.2,1.2,0,.18,2.4,.18);box(g,0x1a212c,0,3,0,5,3.2,.2)
    board={g,photo:null};boardDay=undefined
  }
  board.g.position.y=floor(board.g.position.x,board.g.position.z) // B1914: the ground may come in after the board
  const key=view.day+':'+(view.list.find(q=>q.id===view.day)?.likes??'')
  if(board.key!==key){board.key=key;paintBoard()}
})
testApi({snaps:{
  open:app=>{if(!phoneApp.open)phoneApp.toggle();phoneApp.use(app)},
  selfie:on=>mode(on),
  take,share,upload,
  setCaption:(text,party='')=>{$('snapCaption').value=text;$('snapParty').value=party},
  like:id=>net.send({like:id}),
  view:()=>view,
  get board(){return board&&{x:board.g.position.x,z:board.g.position.z,day:boardDay}}
}})
