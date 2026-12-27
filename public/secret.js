// B899: Vana Villem at a Balti Jaama Turg stall. The first two talks are small talk; from the third
// he asks three questions whose answers point to a hidden cellar in Kalamaja. Solvers see a marker
// and get the E prompt from a few steps; anyone standing right at the door can still find it alone.
// Talks and finds are kept per player name in localStorage, like the pantry.
import {box,orb,group,sign,figure,ink} from './art.js'
import {villem,cellar,questions,hint,wrong,dealers,item,teaser,route,price,fresh,revive,talk,line,check,solve,known,canKnock,open,buy,tape} from './secret-rules.js'
import {toast} from './hud.js'
import {folk,isDown} from './folk.js'
import * as sound from './sound.js'
import {freeze,lift,moving} from './freeze.js'
import {onPrompt,onUi,onFrame,testApi,ask,p,w,stats,ui,outside,distance,floor,afar} from './game.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'

const store='saladus'
let state=fresh(),owner,man=null,stall=null,hatch=null,marker=null,last=''
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return // B1622: or the server's copy changed under it
  owner=name
  state=named.load(store,name,revive,fresh)
}
function save(){named.save(store,owner,state)}
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry
const say=(text,answers=[['Head aega',()=>{}]])=>{releaseMouse();last=text;return ui.choose(villem.name,text,answers)}

// Villem himself, behind the stall counter, in a hat so he reads apart from the walkers.
function buildStall(){
  const g=group(outside,villem.x,floor(villem.x,villem.z),villem.z,villem.a)
  g.name='Vana Villem'
  man=folk(figure(g,2,{hair:1,hairColor:3,skin:0,gear:3}),{name:villem.name,role:true}) // B1920
  man.rotation.y=Math.PI // B1830: his customers and the sign are on the stall's +z side
  sign(g,'VANA VILLEM · ÕUNAD',0,3.2,1.2,2.6,.4,'#3d2a17','#ffe9b0')
  return g
}
// A stone cellar mouth with a green door; the marker above it only shows for those who know.
function buildCellar(){
  const g=group(outside,cellar.x,floor(cellar.x,cellar.z),cellar.z,cellar.a)
  g.name='Keldrisuu'
  const stone=0x8d8a82
  box(g,stone,0,.55,0,2.4,1.1,2)
  box(g,0x6f6c66,0,1.18,-.15,2.6,.16,2.4).rotation.x=-.25
  box(g,0x2f7a3a,0,.55,1.01,1.1,.95,.06)
  box(g,ink,.35,.55,1.06,.08,.08,.06)
  for(const x of [-.65,.65])box(g,0x6b6860,x,.55,1.02,.12,1.05,.1)
  marker=moving(group(g,0,2.4,1)) // B1703: it turns, the cellar mouth round it is frozen
  orb(marker,0x4cff7a,0,0,0,.28,.4,.28)
  marker.visible=false
  return g
}
function chat(){
  load()
  const kind=talk(state);save();sound.blip()
  if(kind==='small')return say(line(state))
  if(kind==='hint')return say(line(state)+' '+hint)
  ask3([])
}
// The three questions in turn; one wrong answer ends this talk.
function ask3(answers){
  const r=check(answers)
  if(r===false){sound.blip();return say(wrong)}
  if(r===true){
    solve(state,answers);save();sound.ping()
    toast('Vihje: Vana-Kalamaja, roheline keldriuks')
    return say('Õige, õige ja õige! '+hint,[['Aitäh, Villem',()=>{}]])
  }
  const q=questions[answers.length]
  say((answers.length?'':'Kolmas kord juba? Hästi, sa oled usaldusväärne. Vasta mulle kolmele küsimusele. ')+q.q,
    q.a.map((a,i)=>[a,()=>ask3([...answers,i])]))
}
// The cellar: Keldri-Kaarel's tiny shop, his tape about dealers in other towns and the route teaser.
function hideout(){
  load()
  if(open(state))toast('Leidsid salakeldri omal käel!')
  save();sound.ping();releaseMouse()
  const box=document.createElement('div')
  box.id='hideout'
  const para=(t,cls)=>{const e=document.createElement('p');e.textContent=t;if(cls)e.className=cls;return e}
  box.append(
    para('Madal võlvlagi, petrooleumilamp ja riiulitäis kummikanu. Keldri-Kaarel kergitab kulmu: "Villem saatis? Või leidsid ise? Mõlemad on head."'),
    para(item.name+' · €'+price+' · '+item.note+(state.have?' Sul on '+state.have+'.':'')),
    para('"'+teaser+'"','teaser'))
  last=box.textContent
  ui.choose('Keldri-Kaarli salakelder',box,[
    ['Osta '+item.name+' · €'+price,()=>{
      const cost=buy(state,stats.money)
      if(!cost){toast('Vaja €'+price);return hideout()}
      stats.money-=cost;save();sound.ping();toast('+1 '+item.name.toLowerCase()+' · '+item.note)
      hideout()
    },stats.money<price],
    ['Kuula lindistust',()=>{releaseMouse();last=tape();ui.choose('Lindistus · linnade kaupmehed',last,[['Tagasi',hideout]])}],
    [route.start?'Salavedu linnade vahel':'Salavedu linnade vahel · varsti',()=>route.start?.(state),!route.start],
    ['Lahku',()=>{}],
  ])
}
onUi(459,()=>{load();if(marker)marker.visible=known(state)})
onFrame(489,dt=>{
  if(p.room!=='city'){if(stall)stall.visible=false;if(hatch)hatch.visible=false;return}
  stall??=buildStall();hatch??=freeze(buildCellar())
  stall.visible=distance(villem)<250;hatch.visible=distance(cellar)<250
  stall.position.y=floor(villem.x,villem.z);lift(hatch,floor(cellar.x,cellar.z))
  if(marker?.visible)marker.rotation.y+=dt*2
  else return afar(Math.min(distance(villem),distance(cellar)),250)
})
onPrompt(226,()=>{
  if(!free())return false
  if(distance(villem.front)<2.4&&!isDown(man))return ask('E','Räägi · '+villem.name,chat)
  if(distance(cellar)>8)return false
  load()
  if(canKnock(state,distance(cellar.door)))return ask('E',known(state)?'Koputa rohelisele uksele':'Siin on keldriuks · koputa',hideout)
})
testApi({secret:{get state(){return state},villem,cellar,dealers,route,save,load,
  line:()=>last,reset(){state=fresh();save()}}})
