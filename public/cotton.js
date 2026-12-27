// B874: a small cotton field on the open grass south of the Toompark garden (B864) and the
// "Ketrus · Kangasteljed" shed beside it. Pick ripe bolls with E, weave 5 cotton into 1 Kangas.
// The stores ('varud') are kept per player name in localStorage like the pantry, and shown in it.
import {box,cyl,orb,group,sign,batch} from './art.js'
import {goods,weaves,plants,regrow,field,plantAt,loom,fresh,revive,ripe,pick,canMake,make,label,near,plantNear} from './cotton-rules.js'
import {shelves} from './pantry.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {freeze,lift} from './freeze.js'
import {onPrompt,onUi,onFrame,testApi,ask,p,w,ui,outside,distance,floor,afar} from './game.js'
import * as named from './name-store.js'

const store='varud'
let state=fresh(),owner,root=null,shown=[]
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return // B1622: or the server's copy changed under it
  owner=name;shown=[]
  state=named.load(store,name,revive,fresh)
}
// B926: the logs from Metsatukk share these stores, so other modules read and save through here.
export function varud(){load();return state}
export function save(){named.save(store,owner,state)}
const local=()=>({x:p.x-field.x,z:p.z-field.z})
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry
const n=k=>state.have[k]||0

// A knee-high bush; the white bolls are a child that hides while the plant regrows.
const leaf=0x3f7f35,dark=0x2c5e2a
function bush(g,i){
  const {x,z}=plantAt(i),b=group(g,x,0,z,i*1.7)
  cyl(b,0x6b5a3a,0,.45,0,.05,.9,.05)
  for(let j=0;j<5;j++){const a=j*1.26;orb(b,j%2?leaf:dark,Math.sin(a)*.3,.5+j*.08,Math.cos(a)*.3,.36,.2,.36)}
  const bolls=group(b);bolls.name='Kuparid'
  for(let j=0;j<7;j++){const a=j*.9+.4,r=.2+(j%2)*.15;orb(bolls,0xfbfaf4,Math.sin(a)*r,.75+(j%3)*.16,Math.cos(a)*r,.22,.2,.22)}
  const buds=group(b);buds.name='Pungad'
  for(let j=0;j<4;j++){const a=j*1.6;orb(buds,0x7fae4a,Math.sin(a)*.22,.8+(j%2)*.12,Math.cos(a)*.22,.09,.1,.09)}
  batch(bolls);batch(buds) // B1982: one draw a bush each, of which one is seen
  b.name='Puuvill'+i
}
function build(){
  const g=group(outside,field.x,floor(field.x,field.z),field.z,field.a)
  g.name='Puuvillapõld'
  for(let r=0;r<3;r++)box(g,0x7a5a3c,0,.06,(r-1)*2.6,10.4,.12,1.1)
  for(let i=0;i<plants;i++)bush(g,i)
  for(const x of [-.9,.9])box(g,0x6b4c2e,x-6.4,.9,4.4,.1,1.8,.1)
  sign(g,'Puuvillapõld',-6.4,1.6,4.4,2,.45,'#6d5a2f','#fffbe8')
  // The shed: four posts, a roof, a spinning wheel and a small loom.
  const s=group(g,loom.x,0,loom.z)
  for(const [x,z] of [[-1.8,-1.2],[1.8,-1.2],[-1.8,1.2],[1.8,1.2]])box(s,0x6b4c2e,x,1.2,z,.14,2.4,.14)
  box(s,0x8a3b2a,0,2.5,0,4.2,.14,3)
  box(s,0xa47b4f,0,.05,0,3.8,.1,2.6)
  const wheel=cyl(s,0x9b6a3c,-1,.85,-.3,.55,.06,.55);wheel.rotation.z=Math.PI/2
  box(s,0x6b4c2e,-1,.45,-.3,.5,.08,.3);cyl(s,0xfbfaf4,-.6,.85,-.3,.1,.2,.1)
  for(const x of [.4,1.5])box(s,0x6b4c2e,x,.7,-.3,.08,1.4,.6)
  box(s,0x6b4c2e,.95,1.35,-.3,1.2,.08,.08);box(s,0xe9dfc6,.95,.95,-.3,1,.6,.03)
  sign(s,'Ketrus · Kangasteljed',0,2.15,1.25,2.6,.36,'#6d5a2f','#fffbe8')
  batch(g) // B1982: the field stood in the picture as 180 draws
  return g
}
function show(){
  const t=Date.now()
  for(let i=0;i<plants;i++){
    const r=ripe(state,i,t)
    if(shown[i]===r)continue
    shown[i]=r
    const b=root.getObjectByName('Puuvill'+i)
    b.getObjectByName('Kuparid').visible=r;b.getObjectByName('Pungad').visible=!r
  }
}
const stores=()=>Object.keys(goods).map(k=>n(k)+' × '+goods[k].name.toLowerCase()).join(', ')
function harvest(i){
  if(!pick(state,i,Date.now()))return toast(ripe(state,i,Date.now())?'Rohkem ei mahu':'Kupar pole veel valmis')
  save();sound.blip();if(root)show()
  toast('+1 puuvill · sul '+n('puuvill')+' · Ketrus teeb 5 puuvillast kanga')
}
// The weaving panel: what it needs and what you have; Valmista only when there is enough.
function workshop(){
  ui.choose('Ketrus · Kangasteljed',label(state,'kangas')+'. Varudes: '+stores()+'.',[
    ['Valmista '+weaves.kangas.name,()=>{
      if(make(state,'kangas')){save();sound.ping();toast('+1 kangas varudesse · sul '+n('kangas'))}
      workshop()
    },!canMake(state,'kangas')],
    ['Sulge',()=>{}],
  ],{here:true})
}
// The pantry (B862) lists the stores under its bakes.
shelves.push(()=>{load();return '<h3>Varud</h3><div class=r id=varud><b>'+Object.keys(goods).map(k=>goods[k].name+' × '+n(k)).join(' · ')+'</b></div>'})
onUi(458,()=>{load();if(root?.visible)show()})
onFrame(488,()=>{
  if(p.room!=='city'){if(root)root.visible=false;return}
  root??=freeze(build()) // B1703: the field and the shed stay put
  root.visible=distance(field)<300
  lift(root,floor(field.x,field.z))
  return afar(distance(field),300)
},{turn:true})
onPrompt(258.5,()=>{
  if(!free()||distance(field)>16)return false
  load()
  const q=local()
  if(near(q,loom,2.4))return ask('E','Ketrus · '+label(state,'kangas'),workshop)
  const i=plantNear(q)
  if(i<0)return false
  return ask('E',ripe(state,i,Date.now())?'Korja puuvilla · sul '+n('puuvill'):'Puuvill kasvab · '+Math.ceil((state.ready[i]-Date.now())/1000)+' s',()=>harvest(i))
})
testApi({cotton:{load,get state(){return state},field,plantAt,loom,save,regrow,
  world:o=>({x:field.x+o.x,z:field.z+o.z})}})
