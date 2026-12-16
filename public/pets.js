// B855: your own cat or dog. Adopt one at the Varjupaik kennel by the office (E), pick
// kind, breed, name and birth date; the pet is kept per player name in localStorage.
// "Jaluta" or 7 starts a walk: the pet heels behind you, sits when you stop and
// reappears beside you after a ride, a room or a long run. Others see it through the
// `pet` field of your snapshot (pet-rules.js, checked in server/state.mjs).
import {group,box,sign,dispose} from './art.js'
import {animal} from './animals.js'
import {local,inside} from './city.js'
import {breeds,breedOf,petKinds,petName,validBirth,validPet,birthday,ageText,follow,heel,nameLength} from './pet-rules.js'
import {toast} from './hud.js'
import {ping} from './sound.js'
import {releaseMouse} from './input.js'
import {G,p,w,net,ui,scene,outside,town,copter,onSetup,onFrame,onUi,onKey,onPrompt,ask,testApi,distance,floor} from './game.js'

const store='pets',shelter=local(14,5)
let owner=null,pet=null,mine=null,line=null,away=true,stuck=0,cheered='',today=()=>new Date()
const others=new Map()

function load(){
  owner=p.name
  try{pet=validPet(JSON.parse(localStorage.getItem(store)||'{}')[owner])}catch{pet=null}
}
function save(){
  try{const all=JSON.parse(localStorage.getItem(store)||'{}');all[owner]=pet;localStorage.setItem(store,JSON.stringify(all))}catch{}
}
// A pet model with its name tag; the inner body tilts back to sit.
function build(parent,k,b,n){
  const o=group(parent),body=group(o),breed=breedOf(k,b)
  o.body=animal(body,k,0,breed);o.lean=body
  o.tag=sign(o,n,0,k==='dog'?1.05*breed.size+.2:.8*breed.size+.2,0,Math.max(.6,.2+[...n].length*.13),.26,'#fff3b0','#3a2a08',true)
  o.style=[k,b,n].join()
  return o
}
// Walking legs, or sitting with the nose up.
function pose(o,moving,sit,phase){
  o.body.userData.ground=0
  if(moving)o.body.userData.animate(phase)
  else o.body.userData.animate(0)
  o.lean.rotation.x=sit?.45:0;o.lean.position.y=sit?-.06:0
}
function cheer(){
  const b=birthday(pet.d,today()),key=owner+pet.d+today().toDateString()
  if(!b.today||cheered===key)return
  cheered=key;ping()
  toast('🎂 Palju õnne, '+pet.n+'! Täna '+ageText(b.age)+' ♥')
  if(mine){const h=sign(mine,'♥ 🎂 ♥',0,1.6,0,1,.36,'#ff5469','#ffffff',true);setTimeout(()=>{h.removeFromParent();dispose(h)},6000)}
}
function start(){
  if(!pet)return toast('Lemmiklooma saad varjupaigast kontori juures')
  if(w.game||p.room!=='city')return toast('Jalutada saab linnas')
  pet.walk=true;save();away=true
  toast(pet.n+' tuleb jalutama · 7 lõpetab')
}
function stop(){
  if(!pet?.walk)return false
  pet.walk=false;save();hide()
  toast('Jalutuskäik '+pet.n+'ga läbi');return true
}
function hide(){if(mine){dispose(mine);mine=null}p.pet=undefined;away=true}
// The shelter form: kind, breed, name and birth date; with a pet also its walk.
function panel(){
  releaseMouse()
  const f=document.createElement('form');f.id='petForm';f.lang='et'
  const day=today().toISOString().slice(0,10)
  f.innerHTML='<p></p><label>Loom <select name=k>'+Object.entries(petKinds).map(([k,v])=>'<option value='+k+'>'+v+'</option>').join('')+'</select></label>'+
    '<label>Tõug <select name=b></select></label><label>Nimi <input name=n maxlength='+nameLength+' autocomplete=off></label>'+
    '<label>Sünnipäev <input name=d type=date max='+day+'></label>'
  const el=f.elements
  const fill=()=>{el.b.innerHTML=breeds[el.k.value].map((r,i)=>'<option value='+i+'>'+r.name+'</option>').join('')}
  el.k.value=pet?.k||'dog';fill();el.k.onchange=fill
  el.b.value=pet?.b??0;el.n.value=pet?.n||'';el.d.value=pet?.d||''
  f.firstChild.textContent=pet?pet.n+' · '+breedOf(pet.k,pet.b).name+' · '+ageText(birthday(pet.d,today()).age):'Siin ootavad kassid ja koerad uut kodu. Vali loom, tõug, nimi ja sünnipäev.'
  f.onsubmit=e=>e.preventDefault()
  const keep=()=>{
    const next=validPet({k:el.k.value,b:+el.b.value,n:el.n.value,d:el.d.value,walk:pet?.walk},today())
    if(!next){toast(!petName(el.n.value)?'Pane lemmikule nimi':'Vali sünnipäev');return false}
    const changed=!pet||next.k!==pet.k||next.b!==pet.b||next.n!==pet.n
    if(!pet)toast(next.n+' on nüüd sinu '+petKinds[next.k].toLowerCase()+'! 7 või Jaluta viib jalutama')
    pet=next;save();if(changed&&mine)hide()
    return true
  }
  ui.choose('Varjupaik',f,[
    [pet?'Salvesta':'Võta koju',keep],
    pet?.walk?['Lõpeta jalutuskäik',stop]:['Jaluta',()=>keep()&&start()],
    ['Sulge',()=>{}],
  ])
}
onSetup(()=>{
  // The kennel: a small doghouse and a sign by the pavement.
  const g=group(outside,shelter.x,town.height(shelter.x,shelter.z),shelter.z,0)
  box(g,0xb5642f,0,.35,0,1,.7,.9);box(g,0x7a3a1c,0,.78,0,1.15,.16,1.05);box(g,0x2a1a10,0,.28,-.46,.38,.46,.02)
  sign(g,'🐾 Varjupaik',0,1.6,0,1.5,.42,'#2e6b3f','#ffffff',true)
  line=document.createElement('div');line.id='pet';line.hidden=true
  line.innerHTML='<span></span><button type="button"><kbd>7</kbd>Lõpeta jalutuskäik</button>'
  line.querySelector('button').onclick=e=>{e.currentTarget.blur();stop()}
  document.body.append(line)
})
onKey(56,e=>{
  if(e.code!=='Digit7'||w.game||ui.modal)return
  if(!stop())start()
  return true
})
onPrompt(256,()=>!w.game&&!p.ride&&distance(shelter)<2.4&&ask('E',pet?'Varjupaik · '+pet.n:'Varjupaik · võta lemmikloom',panel))
onFrame(244,dt=>{
  if(owner!==p.name)load()
  // Off the street (rides, rooms, games, the helicopter) the pet waits and reappears beside you.
  const off=!pet?.walk||w.game||p.room!=='city'||p.ride||p.seat||G.passenger||copter?.flying
  if(off){if(mine||p.pet)hide();return}
  if(!mine){mine=build(outside,pet.k,pet.b,pet.n);away=true;cheer()}
  let at={x:mine.position.x,z:mine.position.z,a:mine.rotation.y}
  const blocked=(x,z)=>G.walls.some(b=>b.h>p.y+.32&&inside(b,x,z,.18)&&!inside(b,p.x,p.z,0))
  let s=away?{...jump(),moving:false,sit:false}:follow(at,p,dt,blocked)
  // Stuck behind a wall for two seconds: it finds its own way round, out of sight.
  stuck=s.stuck&&distance(at)>4?stuck+dt:0
  if(s.jump||stuck>2){s={...jump(),moving:false,sit:false};stuck=0}
  away=false
  mine.position.set(s.x,floor(s.x,s.z)+.02,s.z);mine.rotation.y=s.a
  pose(mine,s.moving,s.sit,G.elapsed*14)
  p.pet={k:pet.k,b:pet.b,n:pet.n,x:+s.x.toFixed(2),z:+s.z.toFixed(2),a:+s.a.toFixed(2),s:s.sit?1:0}
})
// Beside the owner at the heel spot, or at their feet if that is inside a wall.
function jump(){
  const h=heel(p),ok=!G.walls.some(b=>b.h>p.y+.32&&inside(b,h.x,h.z,.18))
  return ok?{...h,a:p.a}:{x:p.x,z:p.z,a:p.a}
}
// Other players' pets, eased towards each snapshot.
onFrame(475,()=>{
  const seen=new Set()
  for(const q of w.game?[]:w.others){
    const v=q.pet
    if(!v||!breedOf(v.k,v.b))continue
    seen.add(q.id)
    let o=others.get(q.id)
    const style=[v.k,v.b,v.n].join()
    if(o?.style!==style){if(o)dispose(o);o=build(scene,v.k,v.b,v.n);o.position.set(v.x,floor(v.x,v.z)+.02,v.z);others.set(q.id,o)}
    const dx=v.x-o.position.x,dz=v.z-o.position.z,far=Math.hypot(dx,dz)
    if(far>8)o.position.set(v.x,0,v.z)
    else{o.position.x+=dx*.25;o.position.z+=dz*.25}
    o.position.y=floor(o.position.x,o.position.z)+.02;o.rotation.y=v.a
    pose(o,far>.03&&!v.s,!!v.s,G.elapsed*14)
  }
  for(const [id,o] of others)if(!seen.has(id)){dispose(o);others.delete(id)}
})
onUi(312,()=>{
  if(!line)return
  const text=pet?.walk&&mine?'🐾 '+pet.n+' jalutab sinuga':''
  line.hidden=!text
  if(line.firstChild.textContent!==text)line.firstChild.textContent=text
})
testApi({pet:{
  get data(){return pet},get shown(){return !!mine},get at(){return mine&&{x:mine.position.x,z:mine.position.z}},shelter,
  // Adopt without the form: {k,b,n,d}.
  adopt:o=>{const v=validPet(o,today());if(v){pet=v;save();if(mine)hide()}return v},
  start,stop,panel,
  others:()=>[...others.entries()].map(([id,o])=>({id,style:o.style,x:o.position.x,z:o.position.z})),
  day:d=>{today=()=>new Date(d)},
}})
