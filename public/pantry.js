// B862: the player's pantry and the baking panel. Ingredients are bought at the
// baking stand in Toidupood 62; the flat's kitchen counter or stove opens the same
// panel with recipes (plugins/home). Kept per player name in localStorage.
import {ingredients,recipes,most,revive,fresh,rows,canBake,buy,bake,collect,progress,eat,standSpot} from './bake-rules.js'
import {shop} from './errand-rules.js'
import {frame} from './venues.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onSetup,onPrompt,onUi,testApi,ask,p,w,stats,distance} from './game.js'
import {releaseMouse} from './input.js'

const store='sahver'
let pantry=fresh(),owner,mode
function load(){
  const name=p.name||''
  if(owner===name)return
  owner=name
  try{pantry=revive(JSON.parse(localStorage.getItem(store)||'{}')[name])}catch{pantry=fresh()}
}
function save(){try{const all=JSON.parse(localStorage.getItem(store)||'{}');all[owner]=pantry;localStorage.setItem(store,JSON.stringify(all))}catch{}}
const dialog=()=>document.getElementById('panel')
const shown=()=>dialog()?.open&&dialog().querySelector('#sahver')
const CSS=`#sahver{display:grid;gap:10px}#sahver .r{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;padding:8px 10px;border-radius:12px;background:#ffffff10}
#sahver small{opacity:.75}#sahver button{margin:0;min-width:110px}#sahver button:disabled{opacity:.4;cursor:default}#sahver ul{list-style:none;margin:0;padding:0;font-size:13px;grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px 12px}
#sahver .ok{color:#7df0b4}#sahver .no{color:#ff9d94}#sahver h3{margin:4px 0 0;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#9fb3c8}
#sahver progress{grid-column:1/-1;width:100%;accent-color:#ffca28}#panel:has(#sahver){width:min(520px,96vw)}`
// B874: other modules add their stores (cotton, fabric) below the bakes; each returns HTML.
export const shelves=[]
const have=()=>Object.entries(pantry.have).map(([k,n])=>n+' × '+ingredients[k].name).join(', ')||'tühi'
function draw(){
  const now=Date.now(),busy=pantry.oven
  let html='<h2>'+(mode==='shop'?'Toidupood · küpsetamine':'Köök · küpseta')+'</h2><style>'+CSS+'</style><div id=sahver lang=et>'
  if(mode==='shop'){
    html+='<small>Sahvris: '+have()+'</small>'+Object.entries(ingredients).filter(([,i])=>i.price).map(([k,i])=>'<div class=r><b>'+i.name+' <small>· '+(pantry.have[k]||0)+' '+i.unit+'i kodus</small></b>'+
      '<button data-buy='+k+(stats.money<i.price?' disabled':'')+'>Osta 1 '+i.unit+' · €'+i.price+'</button></div>').join('')
  }else{
    if(busy)html+='<div class=r><b>Ahjus: '+recipes[busy.k].name+'</b><span>'+Math.ceil(Math.max(0,busy.done-now)/1000)+' s</span><progress max=1 value='+progress(pantry,now).toFixed(2)+'></progress></div>'
    html+=Object.entries(recipes).map(([k,r])=>'<div class=r data-r='+k+'><b>'+r.name+' <small>· +'+r.heal+' elu</small></b>'+
      '<button data-bake='+k+(canBake(pantry,k)?'':' disabled')+'>Küpseta</button><ul>'+
      rows(pantry,k).map(x=>'<li class='+(x.ok?'ok':'no')+'>'+(x.ok?'✓':'✗')+' '+x.name+' '+x.have+'/'+x.need+'</li>').join('')+'</ul></div>').join('')
    const ready=Object.entries(pantry.bakes)
    html+='<h3>Valmis küpsetised</h3>'+(ready.length?ready.map(([k,n])=>'<div class=r><b>'+recipes[k].name+' × '+n+'</b><button data-eat='+k+'>Söö · +'+recipes[k].heal+' elu</button></div>').join(''):'<small>Veel pole midagi. Koostisained saad Toidupoe küpsetusletist Kupee tänaval.</small>')
    html+=shelves.map(f=>f()).join('')
  }
  dialog().querySelector('section').innerHTML=html+'</div>'
}
// The shop's buttons only work by the stand, the kitchen's only in the flat.
const there=()=>mode==='shop'?distance(spot)<2.5&&p.room==='city':p.room==='home'
function click(e){
  const b=e.target.closest('#sahver button')
  if(!b||!there())return
  const {buy:k,bake:r,eat:f}=b.dataset
  if(k){if(buy(pantry,stats,k)){sound.blip();save()}else toast(stats.money<ingredients[k].price?'Raha ei jätku':'Sahver on täis')}
  if(r&&bake(pantry,r,Date.now())){save();sound.blip();toast(recipes[r].name+' läks ahju')}
  if(f){const heal=eat(pantry,f,stats);if(heal){save();sound.ping();toast('Mmm, '+recipes[f].name.toLowerCase()+' · +'+heal+' elu')}}
  draw()
}
export function open(as){
  load();mode=as
  const d=dialog()
  document.getElementById('atlas')?.close()
  if(d.open)d.close()
  draw();d.showModal();releaseMouse()
  d.querySelector('section').onclick=click
}
// B864: the garden's harvest goes straight into the pantry.
export function stock(k,n){
  load()
  if(!ingredients[k]||!(n>0))return false
  pantry.have[k]=Math.min(most,(pantry.have[k]||0)+n);save();if(shown())draw();return true
}
// B865: the cider mission reads and takes apples, and redraws its shelf.
export const amount=k=>{load();return pantry.have[k]||0}
export function take(k,n){
  load()
  if(!(n>0)||(pantry.have[k]||0)<n)return false
  pantry.have[k]-=n;if(!pantry.have[k])delete pantry.have[k];save();return true
}
export const refresh=()=>{if(shown())draw()}
let spot
onSetup(()=>{w.bake=open})
onUi(455,()=>{
  load()
  // The oven keeps baking with the panel closed, in the city and across a reload.
  const done=collect(pantry,Date.now())
  if(done){save();sound.ping();toast(recipes[done].name+' on valmis · vaata sahvrit')}
  if(shown()&&(done||pantry.oven))draw()
})
// After the errand (217): its shelves and till are elsewhere in the shop.
onPrompt(218,()=>{
  spot||=frame(shop.x,shop.z,shop.a).world(standSpot.x,standSpot.z)
  if(p.room!=='city'||w.game||p.ride||p.carry||distance(spot)>1.2)return false
  return ask('E','Küpsetusained · jahu, munad, või…',()=>open('shop'))
})
testApi({pantry:{get state(){return pantry},open,get spot(){return spot||=frame(shop.x,shop.z,shop.a).world(standSpot.x,standSpot.z)},save}})
