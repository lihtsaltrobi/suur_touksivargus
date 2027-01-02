// B855: your own cat or dog. Adopt one at the Varjupaik on Paljassaare tee (E), pick
// kind, breed, name and birth date; the pet is kept per identity on the server (B1622).
// "Jaluta" or 7 starts a walk: the pet heels behind you, sits when you stop and
// reappears beside you after a ride, a room or a long run. Others see it through the
// `pet` field of your snapshot (pet-rules.js, checked in server/state.mjs).
// B856: a personality picked in the same form (kartlik, seltsiv, mänguline, rahulik, kuri)
// sets the face, ears, tail and idle pace, and how it meets other people, walkers and pets.
import {group,sign,dispose} from './art.js'
import {animal,kinds} from './animals.js'
import {shelter,shelters} from './service-places.js'
import {inside} from './city.js'
import {breeds,breedOf,petKinds,petName,validPet,birthday,ageText,follow,heel,nameLength,moods,encounter,facing,moved} from './pet-rules.js'
import {toast} from './hud.js'
import {ping,bark} from './sound.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'
import {G,p,w,ui,scene,outside,town,copter,onSetup,onFrame,onUi,onKey,onPrompt,ask,testApi,distance,floor,roof,seldom} from './game.js'
import {toward,rateOf} from './frame-rules.js'
import {track,alongside} from './interp.js'
import {tracks} from './sync.js'
import {task} from './screen.js'
import {el} from './phone-ui.js'
import {windowFrame,choice,heading,note,action,actions} from './window-ui.js'
import {sayOver} from './chats-bubble.js'

const store='pets'
let owner=null,pet=null,mine=null,line=null,away=true,stuck=0,cheered='',today=()=>new Date()
// B1064: the height the pet walks at and the owner's height last frame.
let level=0,ownerY=0
// The last look around (5 a second), when it last barked, the act shown and barks seen.
let look={goal:null,act:'',face:null},lookAt=0,barked=-1e9,act='',heard=0,forged=null
const others=new Map()

function load(){
  owner=p.name
  pet=named.load(store,owner,v=>validPet(v),()=>null) // B1622: the server's copy per identity (progress.js)
}
function save(){
  named.save(store,owner,pet)
}
// A pet model with its name tag; the inner body tilts back to sit.
function build(parent,k,b,n,m){
  const o=group(parent),body=group(o),breed=breedOf(k,b)
  o.mood=moods[m]||moods.seltsiv
  o.body=animal(body,k,0,breed,o.mood);o.lean=body;o.kind=k;o.size=breed.size
  o.tag=sign(o,n,0,k==='dog'?1.05*breed.size+.2:.8*breed.size+.2,0,Math.max(.6,.2+[...n].length*.13),.26,'#fff3b0','#3a2a08',true)
  o.style=[k,b,n,m].join()
  return o
}
// Walking legs, or sitting with the nose up; lying flat, cowering, wagging or a hop on each bark.
function pose(o,moving,sit,phase,act=''){
  const b=o.body,m=o.mood,t=G.elapsed
  b.userData.ground=0
  b.userData.animate(moving?phase:0)
  const lie=act==='lie'&&!moving,low=act==='hide'
  // B1770: a dog or cat from Blender sits and lies in a shape of its own; one made of balls is tilted or sinks as a whole.
  const own=b.userData,sits=sit&&!lie&&own.sit
  if(sits)own.sit();else if(lie)own.lie?.()
  o.lean.rotation.x=lie||sits?0:sit?.45:low?-.12:act==='bark'?.18:act==='growl'?-.06:0
  o.lean.position.y=lie?-(own.belly??kinds[o.kind].legs*o.size*.8):sits?0:sit?-.06:low?-.07:0
  if(!moving)b.position.y+=Math.sin(t*m.idle)*m.bob
  for(const ear of b.userData.ears){const d=Math.sign(ear.position.x);const f=low?1.3:m.flat;ear.rotation.z=-d*f*.5;ear.rotation.x=m.back+Math.max(0,f)*.6}
  const wag=act==='wag'||act==='play'?Math.max(.6,m.wag*1.5):m.wag
  b.userData.tail.rotation.x=low?1.2:sits||lie?.1:m.tail
  b.userData.tail.rotation.y=Math.sin(t*(act?16:9))*wag
}
// "Auh!" (or a cat's hiss) over a pet, with the sound when it is near enough to hear.
function woof(o){
  const d=distance({x:o.position.x,z:o.position.z})
  if(d<40){bark(o.kind==='cat',d,o.position);heard++}
  const h=sayOver(o,o.kind==='cat'?'Šššš!':'Auh!',0,(o.kind==='dog'?1.05:.8)*o.size+.6,0)
  setTimeout(()=>{h.removeFromParent();dispose(h)},1200)
}
// Other people on foot, city walkers and other pets near the owner, for encounter().
function strangers(){
  const out=[]
  for(const q of w.others)if(q.room==='city'&&!q.ride&&Math.hypot(q.x-p.x,q.z-p.z)<10)out.push({x:q.x,z:q.z})
  for(const o of others.values())out.push({x:o.position.x,z:o.position.z})
  for(const t of town.tiles.values())for(const v of t.walkers){const a=v.actor;if(a.visible&&Math.abs(a.position.x-p.x)<10&&Math.abs(a.position.z-p.z)<10)out.push({x:a.position.x,z:a.position.z})}
  return out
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
// The shelter's window: kind, breed, name and birth date; with a pet also its walk.
let shelf=null,draft=null
const field=(name,key,more)=>{
  const i=Object.assign(el('input','win-search'),{value:draft[key],autocomplete:'off',...more});i.setAttribute('aria-label',name)
  i.oninput=()=>{draft[key]=i.value};return [heading(name),i]
}
function shelfLines(){
  const redraw=()=>queueMicrotask(()=>shelf.win.draw())
  return [
    note(pet?pet.n+' · '+breedOf(pet.k,pet.b).name+' · '+ageText(birthday(pet.d,today()).age):'Siin ootavad kassid ja koerad uut kodu. Vali loom ja anna talle nimi.'),
    choice('Loom',Object.entries(petKinds),draft.k,v=>{draft.k=v;draft.b=0;redraw()}),
    choice('Tõug',breeds[draft.k].map((r,i)=>[i,r.name]),draft.b,v=>{draft.b=v}),
    choice('Iseloom',Object.entries(moods).map(([k,v])=>[k,v.label]),draft.m,v=>{draft.m=v}),
    ...field('Nimi','n',{type:'text',maxLength:nameLength}),
    ...field('Sünnipäev','d',{type:'date',max:today().toISOString().slice(0,10)}),
    actions(action(pet?'Salvesta':'Võta koju',()=>keep()&&shelf.win.shut(),'go'),
      pet?.walk?action('Lõpeta jalutuskäik',()=>{stop();shelf.win.shut()}):action('Jaluta',()=>{if(keep()){shelf.win.shut();start()}}))
  ]
}
function keep(){
  const next=validPet({...draft,walk:pet?.walk},today())
  if(!next){toast(!petName(draft.n)?'Pane lemmikule nimi':'Vali sünnipäev');return false}
  const changed=!pet||next.k!==pet.k||next.b!==pet.b||next.n!==pet.n||next.m!==pet.m
  if(!pet)toast(next.n+' on nüüd sinu '+petKinds[next.k].toLowerCase()+'! 7 või Jaluta viib jalutama')
  pet=next;save();if(changed&&mine)hide()
  return true
}
function panel(){
  releaseMouse()
  draft={k:pet?.k||'dog',b:pet?.b??0,n:pet?.n||'',d:pet?.d||'',m:pet?.m||'seltsiv'}
  shelf??=windowFrame({title:'Varjupaik',id:'shelter',draw:shelfLines});shelf.win.open()
}
onSetup(()=>{
  w.petAction=()=>pet&&(pet.walk?'Lõpeta jalutuskäik':'Jaluta · '+pet.n)
  line=document.createElement('div');line.id='pet';line.hidden=true
  line.innerHTML='<span></span><button type="button"><kbd>7</kbd>Lõpeta jalutuskäik</button>'
  line.querySelector('button').onclick=e=>{e.currentTarget.blur();stop()}
  task(line,'pet')
})
onKey(56,e=>{
  if(e.code!=='Digit7'||w.game||ui.modal)return
  if(!stop())start()
  return true
})
// The shelter takes precedence over graffiti on the kennel wall.
onPrompt(149,()=>!w.game&&!p.ride&&shelters.some(s=>distance(s)<2.4&&Math.abs(p.y-floor(s.x,s.z))<2)&&ask('E',pet?'Varjupaik · '+pet.n:'Varjupaik · võta lemmikloom',panel))
onFrame(244,dt=>{
  if(owner!==p.name||named.stale(store))load()
  // Off the street (rides, rooms, games, the helicopter) the pet waits and reappears beside you.
  const off=!pet?.walk||w.game||p.room!=='city'||p.ride||p.seat||G.passenger||copter?.flying
  if(off){if(mine||p.pet)hide();return pet?.walk&&!p.ride?undefined:seldom}
  if(!mine){mine=build(outside,pet.k,pet.b,pet.n,pet.m);away=true;cheer()}
  // B1064: a stairwell door or a warp lifts the owner to another floor; the pet comes along.
  if(moved(ownerY,p.y))away=true
  ownerY=p.y
  let at={x:mine.position.x,z:mine.position.z,a:mine.rotation.y}
  // B856: its personality picks where it goes near others and what it does.
  if(G.elapsed-lookAt>.2||G.elapsed<lookAt){
    lookAt=G.elapsed;look=encounter(pet.m,at,p,strangers(),G.elapsed,barked)
    if(look.bark){barked=G.elapsed;woof(mine)}
  }
  act=look.act==='growl'&&G.elapsed-barked<.6?'bark':look.act
  const blocked=(x,z)=>G.walls.some(b=>b.h>level+.32&&roof(b,x,z)>level+.32&&!(b.base>level+1)&&inside(b,x,z,.18)&&!inside(b,p.x,p.z,0))
  let s=away?{...jump(),moving:false,sit:false}:follow(at,p,dt,blocked,look.goal||undefined)
  // Stuck behind a wall for two seconds: it finds its own way round, out of sight.
  stuck=s.stuck&&distance(at)>4?stuck+dt:0
  if(s.jump||stuck>2){s={...jump(),moving:false,sit:false};stuck=0}
  away=false
  if(!s.moving&&look.face)s.a=facing(s,look.face)
  level=stand(s.x,s.z,s.y??level)
  mine.position.set(s.x,level+.02,s.z);mine.rotation.y=s.a
  pose(mine,s.moving,s.sit&&act!=='lie',G.elapsed*14,act)
  p.pet={k:pet.k,b:pet.b,n:pet.n,m:forged??pet.m,e:act,x:+s.x.toFixed(2),y:+level.toFixed(2),z:+s.z.toFixed(2),a:+s.a.toFixed(2),s:s.sit?1:0}
})
// Beside the owner at the heel spot, or at their feet if that is inside a wall; on the owner's floor.
function jump(){
  const h=heel(p),ok=!G.walls.some(b=>b.h>p.y+.32&&roof(b,h.x,h.z)>p.y+.32&&!(b.base>p.y+1)&&inside(b,h.x,h.z,.18))
  return ok?{...h,y:p.y,a:p.a}:{x:p.x,y:p.y,z:p.z,a:p.a}
}
// B1064: the floor under a spot as the player's feet find it (movement.js): the ground, or the
// highest slab or roof no more than a step above height y, so the 3rd floor holds the pet up.
function stand(x,z,y){
  let top=floor(x,z)
  for(const b of G.walls)if((b.roofAt||b.h<=y+.32)&&!(b.base>y+1)&&inside(b,x,z,0)){const r=roof(b,x,z);if(r<=y+.32)top=Math.max(top,r)}
  return top
}
// Other players' pets. B1636: each in its own snapshot track drawn at its owner's track time (interp.js alongside),
// so it walks beside the owner as drawn and not the buffer's 100-300 ms ahead with the newest packet.
// B1052: without a drawn owner (remote.on off) it closes a quarter of the gap per 60 Hz frame, alike at any frame rate.
const petRate=rateOf(.25),paths=new Map()
const seen=new Set()
onFrame(475,dt=>{
  seen.clear();const f=toward(petRate,dt)
  for(const q of w.game?[]:w.others){
    const v=q.pet
    if(!v||!breedOf(v.k,v.b))continue
    seen.add(q.id)
    let o=others.get(q.id)
    const style=[v.k,v.b,v.n,v.m].join()
    // B1064: the floor it walks on comes with the snapshot (the office upstairs), else the ground.
    const y=v.y??floor(v.x,v.z)
    if(o?.style!==style){if(o)dispose(o);o=build(scene,v.k,v.b,v.n,v.m);o.position.set(v.x,y+.02,v.z);others.set(q.id,o)}
    let k=paths.get(q.id)
    if(!k)paths.set(q.id,k=track({behind:0}))
    const at=alongside(tracks.get(q.id),k,Number.isFinite(q.t)?{t:q.t,x:v.x,y,z:v.z,a:v.a}:null,dt)
    let moving
    if(at){
      // Moving faster than .6 m/s, where the old quarter-a-frame easing at 60 Hz trailed more than 3 cm.
      moving=Math.hypot(at.x-o.position.x,at.z-o.position.z)>.6*dt
      o.position.set(at.x,at.y+.02,at.z);o.rotation.y=at.a
    }else{
      const dx=v.x-o.position.x,dz=v.z-o.position.z,far=Math.hypot(dx,dz)
      if(far>8||Math.abs(y+.02-o.position.y)>2)o.position.set(v.x,y+.02,v.z)
      else{o.position.x+=dx*f;o.position.z+=dz*f;o.position.y+=(y+.02-o.position.y)*f}
      o.rotation.y=v.a;moving=far>.03
    }
    // Each new bark from its owner's game shows and sounds here too.
    if(v.e==='bark'&&o.act!=='bark')woof(o)
    o.act=v.e
    pose(o,moving&&!v.s,!!v.s&&v.e!=='lie',G.elapsed*14,v.e)
  }
  for(const [id,o] of others)if(!seen.has(id)){dispose(o);others.delete(id)}
  for(const id of paths.keys())if(!seen.has(id))paths.delete(id)
})
onUi(312,()=>{
  if(!line)return
  const text=pet?.walk&&mine?'Jaluta lemmikuga: '+pet.n:''
  line.hidden=!text
  if(line.firstChild.textContent!==text)line.firstChild.textContent=text
})
testApi({pet:{
  get data(){return pet},get shown(){return !!mine},get at(){return mine&&{x:mine.position.x,y:mine.position.y,z:mine.position.z}},shelter,
  // Adopt without the form: {k,b,n,d}.
  adopt:o=>{const v=validPet(o,today());if(v){pet=v;save();if(mine)hide()}return v},
  start,stop,panel,
  others:()=>[...others.entries()].map(([id,o])=>({id,style:o.style,x:o.position.x,y:o.position.y,z:o.position.z,act:o.act})),
  mood:m=>{if(!pet||!Object.hasOwn(moods,m))return null;pet={...pet,m};save();if(mine)hide();return pet},
  get act(){return act},
  // A standing model with one personality, for a side-by-side picture.
  preview:(k,m,x,z,a=0,e='')=>{const o=build(outside,k,0,moods[m].label,m);o.position.set(x,floor(x,z)+.02,z);o.rotation.y=a;pose(o,false,false,0,e);return o},
  // Sends a personality the form cannot pick, to see the server drop it.
  forge:m=>{forged=m},get heard(){return heard},
  day:d=>{today=()=>new Date(d)},
}})
