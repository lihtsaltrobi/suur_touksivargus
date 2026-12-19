// B926: Ehitusplats at the edge of Rapla. Claim one of three plots at its sign (€50), chop logs with
// the axe in the Metsatukk behind them (E at a tree, the logs go to 'varud', the tree regrows per
// player), and pay logs and a little money for each stage: vundament → seinad → katus → aknad/uks.
// The deed is kept per player name in localStorage like the estate (B912); the server keeps who
// owns which plot at which stage (graffiti DB, server/build.mjs), so everyone sees the house grow.
// A finished house's door opens a home room of the house's size (B912's room) and is under Minu kodud.
import {group,box,cyl,orb,sign,tree,batch,dispose} from './art.js'
import {clearings} from './city.js'
import {site,plots,plotOf,trees,house,claim,stages,done,stageName,key,freshGrove,reviveGrove,standing,treeNear,fell,next,afford,pay,reviveDeed} from './build-rules.js'
import {varud,save as saveVarud} from './cotton.js'
import {moreHomes} from './estate.js'
import {enter} from './rooms.js'
import {toast,mapMarks} from './hud.js'
import {price} from './policy.js'
import * as sound from './sound.js'
import {onSetup,onUi,onFrame,onPrompt,ask,testApi,p,w,net,stats,outside,plugins,distance,floor} from './game.js'

clearings.push([site.x,site.z,site.r]) // no street trees or props on the plots and the grove
const errors={'Pick a name first':'Vali enne mängijanimi','Not signed in':'Ühendus alles loob · proovi uuesti','Unknown plot':'Sellist krunti pole','Too far':'Mine krundi juurde',
  'One plot each':'Sul on juba krunt','Plot taken':'Krunt on juba võetud','Not your plot':'See pole sinu krunt',
  'One stage at a time':'Ehita järjest, üks etapp korraga','Bad request':'Vigane päring'}
let owner,deed=null,grove=freshGrove(),pending=null,root=null,lastError='',lost=''
const drawn=new Map() // plot id → {g,stamp}
const falling=new Map() // tree index → ms the swing started
const list=()=>net.builds?.list||[]
const of=id=>list().find(b=>b.plot===id)
// B1368: a plot is its builder's identity's (by); one from before goes by name.
const own=b=>!!b&&(b.by?b.by===net.uid:key(b.owner)===key(p.name))
const mine=()=>list().find(own)
const logs=()=>varud().have.palk||0
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry
// Plots face the road (world −z): local +z is the front, so a local point (u,v) is (x−u, z−v).
const at=(q,u,v)=>({x:q.x-u,z:q.z-v})
const doorOf=q=>at(q,0,3.1)

function load(){
  const name=p.name||''
  if(owner===name)return
  owner=name;pending=null;lost=''
  try{deed=reviveDeed(JSON.parse(localStorage.getItem('ehitus:'+key(name))))}catch{deed=null}
  try{grove=reviveGrove(JSON.parse(localStorage.getItem('metsatukk:'+key(name))))}catch{grove=freshGrove()}
  mark()
}
function save(){
  try{localStorage.setItem('ehitus:'+key(owner),JSON.stringify(deed));localStorage.setItem('metsatukk:'+key(owner),JSON.stringify(grove))}
  catch{toast('Ehitus jääb alles selle mängukorra lõpuni')}
}
function mark(){
  for(let i=mapMarks.length-1;i>=0;i--)if(mapMarks[i].build)mapMarks.splice(i,1)
  const q=deed&&plotOf(deed.plot)
  if(q)mapMarks.push({id:'build',x:q.x,z:q.z,color:0x9b6a3c,icon:'⌂',label:'Oma maja · '+stageName(deed.stage),build:true})
}

// The server's answer: first settle my own request, then line the deed up with the board.
function settle(v){
  load()
  if(v.error){lastError=v.error;if(pending&&!pending.restore)toast(errors[v.error]||v.error);pending=null;return}
  const b=mine()
  if(pending&&b&&b.plot===pending.plot&&b.stage===pending.stage){
    if(!pending.restore){
      // B1624: a synced purse was charged by the server (v.paid); offline the price is taken here.
      if(pending.stage===0){if(!v.paid)stats.money-=plotPrice();toast('Krunt '+plotOf(b.plot).n+' on sinu · raiu Metsatukas palke ja ehita')}
      else{
        pay(pending.stage-1,varud().have);saveVarud();if(!v.paid)stats.money-=stages[pending.stage-1].money
        toast(pending.stage>=done?'Maja on valmis! Uks avab kodu, see on ka Minu kodude all':stageName(pending.stage)+' valmis · järgmine: '+stageName(pending.stage+1))
      }
      sound.ping()
    }
    deed={plot:b.plot,stage:Math.max(b.stage,pending.restore&&deed?.plot===b.plot?deed.stage:0)}
    pending=null;save();mark()
  }
  if(pending)return
  if(b){
    if(!deed||deed.plot!==b.plot||deed.stage<b.stage){deed={plot:b.plot,stage:b.stage};save();mark()}
  }else if(deed&&of(deed.plot)){
    if(lost!==deed.plot)toast('Krundi '+plotOf(deed.plot).n+' võttis '+of(deed.plot).owner);lost=deed.plot
    deed=null;save();mark()
  }
}
// After a server reset the deed is replayed one step at a time, free of charge, once the owner is at the site.
function restore(){
  if(pending||!deed||!net.online||!p.name||distance(site)>site.r-2)return
  const b=mine()
  if(!b&&!of(deed.plot))send({claim:deed.plot},{plot:deed.plot,stage:0,restore:true})
  else if(b?.plot===deed.plot&&b.stage<deed.stage)send({step:{plot:b.plot,stage:b.stage+1}},{plot:b.plot,stage:b.stage+1,restore:true})
}
// B918: the plot price follows the city policy.
const plotPrice=()=>price('plot',claim.price)
function send(o,want){pending={...want,t:Date.now()};net.send({build:o})}

function take(q){
  if(!p.name)return toast(errors['Pick a name first'])
  if(deed||mine())return toast(errors['One plot each'])
  if(stats.money<plotPrice())return toast('Krundi jaoks on vaja €'+plotPrice())
  if(!net.online)return toast('Levi pole')
  send({claim:q.id},{plot:q.id,stage:0})
}
function build(){
  const b=mine()
  if(!b||!deed)return
  const r=afford(b.stage,varud().have,stats.money)
  if(r.error)return toast(r.error)
  if(!net.online)return toast('Levi pole')
  send({step:{plot:b.plot,stage:b.stage+1}},{plot:b.plot,stage:b.stage+1})
}
function swing(i){
  const n=fell(grove,varud().have,i,Date.now())
  if(!n)return toast(standing(grove,i,Date.now())?'Varud on täis':'Puu kasvab tagasi')
  saveVarud();save();falling.set(i,performance.now());sound.blip()
  const s=next(mine()?.stage??-1)
  toast('Kirves: +'+n+' palki · sul '+logs()+(s?' · '+s.name+' vajab '+s.logs:''))
}
function goHome(){
  const game=plugins.find(g=>g.id==='maakler'),q=deed&&plotOf(deed.plot)
  if(!game?.pickHome||!q||deed.stage<done)return false
  game.pickHome({id:'oma',title:'Oma maja',street:'Ehitusplats, krunt '+q.n+', Rapla',w:house.w,d:house.d,floor:1,sky:0xa8d8a0})
  enter(game);return true
}
const homeEntry=()=>{const q=plotOf(deed.plot);return {id:'oma',title:'Oma maja',city:'Rapla',street:'Ehitusplats, krunt '+q.n,m2:house.w*house.d,floor:1,x:q.x,z:q.z}}
moreHomes.push(()=>{load();return deed?.stage>=done?[homeEntry()]:[]})

// --- The look: a log house that grows stage by stage, with scaffolding until the windows are in.
const logA=0x9b6a3c,logB=0x86562f,wood=0x6b4c2e
// One log wall from a to b along x (or z) at c, minus [from,to,y0,y1] openings, 8 courses of 0.3 m on the slab.
function wall(g,alongX,c,a,b,gaps){
  for(let k=0;k<8;k++){
    const y0=k*.3,y1=y0+.3,cuts=gaps.filter(o=>o[2]<y1-.01&&o[3]>y0+.01).sort((m,n)=>m[0]-n[0])
    let s=a
    for(const o of [...cuts,[b,b]]){
      if(o[0]-s>.05){const m=(s+o[0])/2,len=o[0]-s,y=.4+y0+.15
        if(alongX)box(g,k%2?logA:logB,m,y,c,len,.29,.3);else box(g,k%2?logA:logB,c,y,m,.3,.29,len)}
      s=Math.max(s,o[1])
    }
  }
}
const front=[[-.5,.5,0,2.1],[-3,-1.6,.9,1.8],[1.6,3,.9,1.8]],back=[[-2.5,-1,.9,1.8],[1,2.5,.9,1.8]],side=[[-1.7,-.3,.9,1.8]]
function model(g,b,q,shown){
  const s=b?.stage??-1
  // The plot: corner stakes, and a low fence with a gate once it has an owner.
  for(const [u,v] of [[-6,-6],[6,-6],[-6,6],[6,6]])box(g,wood,u,.5,v,.12,1,.12)
  if(b){
    for(let u=-6;u<=6;u+=2)for(const v of [-6,6])if(Math.abs(u)>1||v<0)box(g,wood,u,.45,v,.1,.9,.1)
    for(let v=-6;v<=6;v+=2)for(const u of [-6,6])box(g,wood,u,.45,v,.1,.9,.1)
    for(const y of [.35,.75]){box(g,0xc9a77a,-3.5,y,6,5,.07,.05);box(g,0xc9a77a,3.5,y,6,5,.07,.05);box(g,0xc9a77a,0,y,-6,12,.07,.05)
      for(const u of [-6,6])box(g,0xc9a77a,u,y,0,.05,.07,12)}
  }else for(const [u,v,l,alongX] of [[0,-6,12,1],[0,6,12,1],[-6,0,12,0],[6,0,12,0]])box(g,0xf0f0f0,u,.25,v,alongX?l:.02,.02,alongX?.02:l)
  if(s>=1){box(g,0x9a9a94,0,.2,-1,8.4,.4,7.4)}
  if(s===1)for(let k=0;k<6;k++){const l=cyl(g,k%2?logA:logB,-1+(k%3)*.36,.18+Math.floor(k/3)*.3,4.3,.3,3,.3);l.rotation.z=Math.PI/2}
  if(s>=2){
    wall(g,true,2.35,-4,4,front);wall(g,true,-4.35,-4,4,back)
    wall(g,false,-3.85,-4.2,2.2,side.map(o=>[o[0]-1,o[1]-1,o[2],o[3]]));wall(g,false,3.85,-4.2,2.2,side.map(o=>[o[0]-1,o[1]-1,o[2],o[3]]))
  }
  if(s>=3){
    const pitch=Math.atan2(1.8,3.9),len=Math.hypot(1.8,3.9)+.4
    for(const d of [-1,1]){const r=box(g,0x7a2f24,0,2.8+.9,-1+d*1.95,9.2,.16,len);r.rotation.x=d*pitch}
    for(const u of [-4,4])for(let k=0;k<6;k++)box(g,k%2?logA:logB,u,2.95+k*.3,-1,.3,.29,7-k*1.2)
  }
  if(s===2||s===3){
    // Scaffolding: poles, two decks of planks and a ladder at the front.
    for(const [u,v] of [[-4.9,3.2],[0,3.2],[4.9,3.2],[-4.9,-5.2],[0,-5.2],[4.9,-5.2],[-4.9,-1],[4.9,-1]])box(g,0xb0b4b8,u,2.2,v,.08,4.4,.08)
    for(const y of [1.3,2.7]){box(g,0xc9a77a,0,y,3.2,10,.06,.6);box(g,0xc9a77a,0,y,-5.2,10,.06,.6)
      box(g,0xb0b4b8,0,y+.9,3.45,10,.05,.05);box(g,0xb0b4b8,0,y+.9,-5.45,10,.05,.05)}
    for(const u of [-4.9,4.9]){box(g,0xc9a77a,u,2.7,-1,.6,.06,8.4)}
    box(g,0xb0b4b8,-2.2,1.4,3.6,.05,2.8,.05);box(g,0xb0b4b8,-1.8,1.4,3.6,.05,2.8,.05)
    for(let k=1;k<9;k++)box(g,0xb0b4b8,-2,k*.3,3.6,.4,.04,.04)
  }
  if(s>=done){
    for(const [u,v] of [[-2.3,2.35],[2.3,2.35],[-1.75,-4.35],[1.75,-4.35]]){box(g,0xffffff,u,1.75,v,1.5,1,.2);box(g,0x9fd3ef,u,1.75,v,1.3,.8,.24)}
    for(const u of [-3.85,3.85]){box(g,0xffffff,u,1.75,-2,.2,1,1.5);box(g,0x9fd3ef,u,1.75,-2,.24,.8,1.3)}
    box(g,0x5b3a28,0,1.45,2.36,1,2.1,.12);orb(g,0xffd57a,.32,1.4,2.45,.09,.09,.09)
    box(g,0x9a9a94,0,.45,2.9,1.6,.1,.8);box(g,0x8b8b85,2,4.1,-2,.5,1.4,.5)
    cyl(g,0xcd6a46,-1.4,.2,3.1,.4,.4,.4);orb(g,0x339758,-1.4,.6,3.1,.6,.7,.6)
  }
  batch(g)
  const head=b?'KRUNT '+q.n+' · '+b.owner.toUpperCase():'EHITUSPLATS · KRUNT '+q.n
  const text=!b?'Vaba · E võtab €'+plotPrice():s>=done?'Valmis maja':stageName(s)+(next(s)?' · järgmine '+next(s).name:'')
  sign(g,head,3.6,1.55,6.2,3.4,.42,'#5a3d22','#fffbe8')
  sign(g,text,3.6,1.1,6.2,3.4,.34,'#fffbe8','#5a3d22')
  shown.stamp=(b?.owner||'')+':'+s
}
function grow(){
  const g=group(outside,site.x,0,site.z)
  g.name='Ehitusplats'
  trees.forEach((t,i)=>{
    const o=group(g,t.x-site.x,0,t.z-site.z);o.name='Mets'+i
    cyl(o,0x69423a,0,.2,0,.5,.4,.5);cyl(o,0xd9b98a,0,.41,0,.42,.02,.42)
    const crown=group(o);crown.name='Puu';tree(crown,0,0,0,.72);batch(crown)
  })
  const s=group(g,0,0,-19,Math.PI)
  for(const u of [-1.4,1.4])box(s,wood,u,1,0,.14,2,.14)
  sign(s,'EHITUSPLATS · METSATUKK',0,2.2,.1,4.4,.55,'#5a3d22','#fffbe8')
  sign(s,'Krunt · kirvega palgid · 4 etappi',0,1.65,.1,4.4,.4,'#fffbe8','#5a3d22')
  return g
}
function show(now){
  for(const q of plots){
    const b=of(q.id),stamp=(b?.owner||'')+':'+(b?.stage??-1),d=drawn.get(q.id)
    if(d?.stamp===stamp)continue
    if(d)dispose(d.g)
    const g=group(outside,q.x,floor(q.x,q.z),q.z,Math.PI),shown={g}
    g.name='Krunt'+q.n;model(g,b,q,shown);drawn.set(q.id,shown)
  }
  trees.forEach((t,i)=>{
    const o=root.getObjectByName('Mets'+i),crown=o.getObjectByName('Puu'),f=falling.get(i)
    o.position.y=floor(t.x,t.z)
    if(f!=null){const k=Math.min(1,(now-f)/900);crown.rotation.z=k*Math.PI/2;crown.visible=k<1;if(k>=1){falling.delete(i);crown.rotation.z=0}}
    else crown.visible=standing(grove,i,Date.now())
  })
}
onSetup(()=>{net.onBuilds=settle})
onUi(459,()=>{
  load()
  if(pending&&Date.now()-pending.t>5000)pending=null
  if(p.room==='city')restore()
})
onFrame(489,()=>{
  const near=p.room==='city'&&distance(site)<400
  if(!near){if(root){dispose(root);root=null;for(const d of drawn.values())dispose(d.g);drawn.clear()}return}
  root??=grow()
  load()
  root.position.y=0
  show(performance.now())
  for(const [id,d] of drawn){const q=plotOf(id);d.g.position.y=floor(q.x,q.z)}
})
// After the cotton field (258).
onPrompt(259.5,()=>{
  if(!free()||distance(site)>site.r+6)return false
  load()
  const i=treeNear(p)
  if(i>=0)return ask('E',standing(grove,i,Date.now())?'Raiu puu kirvega · sul '+logs()+' palki':'Puu kasvab tagasi · '+Math.ceil((grove[i]-Date.now())/1000)+' s',()=>swing(i))
  for(const q of plots){
    const d=doorOf(q),b=of(q.id)
    if(b?.stage>=done&&distance(d)<1.6)return own(b)?ask('E','Oma maja · sisene',goHome):ask('E',b.owner+' maja · uks on lukus',()=>toast(b.owner+' ehitas selle maja ise'))
    if(Math.abs(p.x-q.x)>6.5||Math.abs(p.z-q.z)>6.5)continue
    if(!b)return ask('E','Ehitusplats · võta krunt '+q.n+' · €'+plotPrice(),()=>take(q))
    if(!own(b))return ask('E','Krunt '+q.n+' · '+b.owner+' · '+stageName(b.stage),()=>toast(b.owner+' ehitab: '+stageName(b.stage)))
    const n=next(b.stage)
    if(!n)return false
    return ask('E','Ehita '+n.name.toLowerCase()+' · '+n.logs+' palki (sul '+logs()+') + €'+n.money,build)
  }
  return false
})
testApi({build:{site,plots,trees,
  deed:()=>deed&&{...deed},logs,list:()=>list(),error:()=>lastError,pending:()=>pending,
  regrow(){grove.fill(0);save()},chop:swing,take:id=>take(plotOf(id)),build,goHome,
  send:o=>net.send({build:o}),drawn:id=>drawn.get(id)?.stamp,door:id=>doorOf(plotOf(id))}})
