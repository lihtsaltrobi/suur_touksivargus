// B864: the community garden "Aed" in Toompark below Toompea, about 210 m from the office on
// flat open grass. Six beds and a seedling stand: plant, water, fertilise and pick; the crops
// go to the B862 pantry. Kept per player name in localStorage, so plants grow on offline.
import {T,box,cyl,orb,spire,group,sign,dispose,bake,batch} from './art.js'
import {minute,plants,stages,feedPrice,beds,fresh,revive,stepAll,stageOf,ripe,dry,share,buy,plant,water,feed,harvest,clear,bedAt,bedNear,stand,garden,near} from './garden-rules.js'
import {stock} from './pantry.js'
import {ingredients} from './bake-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {freeze,lift} from './freeze.js'
import {onPrompt,onUi,onFrame,testApi,ask,p,w,stats,ui,outside,distance,floor,afar} from './game.js'
import * as named from './name-store.js'
import {offer} from './laid-out.js'
import {spread} from './laid-out-rules.js'

const store='aed'
let state=fresh(),owner,skew=0,root=null,drawn=[]
// The test hook moves the garden's clock forward instead of waiting.
const now=()=>Date.now()+skew
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return // B1622: or the server's copy changed under it
  owner=name;drawn=[]
  state=named.load(store,name,revive,fresh)
}
function save(){named.save(store,owner,state)}
const local=()=>({x:p.x-garden.x,z:p.z-garden.z})
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry

// Low-poly plants, one look per stage: seedling, growing, flowering, ripe.
const leaf=0x4f9a3a,dark=0x2f6e2a,bark=0x7a5230,bloom=0xfff1f5,pink=0xf4b3c6
const scatter=(n,f)=>{for(let i=0;i<n;i++){const a=i*2.4,r=.35+(i*.37%1)*.55;f(Math.sin(a)*r,Math.cos(a)*r,i)}}
function model(k,s){
  const g=new T.Group()
  if(s===0){
    cyl(g,0x6aa84f,0,.15,0,.04,.3,.04);orb(g,leaf,-.08,.3,0,.16,.06,.1);orb(g,leaf,.08,.32,0,.16,.06,.1)
    if(k==='õunapuu'||k==='viinamari')cyl(g,0xb08a5a,.15,.35,0,.04,.7,.04)
    return g
  }
  if(k==='õunapuu'){
    const h=s===1?1.1:1.5,c=s===1?1.1:1.6
    cyl(g,bark,0,h/2,0,.16,h,.16);orb(g,leaf,0,h+c*.35,0,c,c*.85,c)
    if(s===2)scatter(9,(x,z,i)=>orb(g,i%2?bloom:pink,x*c*.8,h+c*.3+(i%3)*.2,z*c*.8,.14,.14,.14))
    if(s===3)scatter(8,(x,z,i)=>orb(g,i%3?0xd8342b:0xe9b23a,x*c*.85,h+c*.15+(i%3)*.25,z*c*.85,.2,.2,.2))
  }else if(k==='sõstrapõõsas'){
    const c=s===1?.7:1
    orb(g,dark,0,c*.4,0,c*1.2,c*.8,c*1.2);orb(g,leaf,.2,c*.6,.1,c*.8,c*.6,c*.8)
    if(s===2)scatter(8,(x,z)=>orb(g,0xd9e27a,x*c,c*.5,z*c,.08,.08,.08))
    if(s===3)scatter(9,(x,z,i)=>{for(let j=0;j<3;j++)orb(g,0xc8102e,x*c+j*.05,c*.55-j*.07,z*c,.08,.08,.08)})
  }else if(k==='viinamari'){
    for(const x of [-.9,.9])cyl(g,0x8b6a43,x,.7,0,.07,1.4,.07)
    box(g,0x555555,0,1.3,0,1.8,.02,.02)
    const n=s===1?3:6
    for(let i=0;i<n;i++)orb(g,i%2?leaf:dark,-.75+i*1.5/(n-1),1.2-(i%2)*.12,0,.42,.32,.22)
    cyl(g,bark,0,.55,0,.06,1.1,.06)
    if(s===2)for(let i=0;i<5;i++)orb(g,0xcfe08a,-.6+i*.3,1.05,.12,.07,.07,.07)
    if(s===3)for(let i=0;i<4;i++){const x=-.6+i*.4;for(let j=0;j<3;j++)orb(g,0x5b2a6e,x+(j%2)*.06,1-j*.08,.14,.1+(2-j)*.02,.1,.1)}
  }else if(k==='rabarber'){
    const n=s===1?4:6,l=s===3?.75:.55
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2,x=Math.sin(a)*l*.55,z=Math.cos(a)*l*.55
      cyl(g,s===3?0xc0283a:0x9c5a4a,x*.6,.22,z*.6,.05,.44,.05).rotation.set(z*.6,0,-x*.6)
      orb(g,i%2?leaf:dark,x,.45,z,l,.07,l)
    }
    if(s===2)spire(g,0xf1ead0,0,.9,0,.18,.7,.18)
  }else{ // maasikas: four low rosettes
    for(const [x,z] of [[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]]){
      orb(g,leaf,x,.12,z,.5,.18,.5)
      if(s===2)for(let j=0;j<3;j++)orb(g,0xffffff,x+(j-1)*.12,.24,z+.1,.08,.04,.08)
      if(s===3)for(let j=0;j<3;j++)spire(g,0xe0222a,x+(j-1)*.14,.18,z+.2,.1,.13,.1).rotation.x=Math.PI
    }
  }
  return g
}
// The beds, the stand and the sign are built once; a plant is rebuilt when its stage changes.
function build(){
  const g=group(outside,garden.x,floor(garden.x,garden.z),garden.z,garden.a)
  g.name='Aed'
  for(let i=0;i<beds;i++){
    const {x,z}=bedAt(i),b=group(g,x,0,z);b.name='Peenar'+i
    for(const [u,v,a,c] of [[0,-1.15,2.5,.1],[0,1.15,2.5,.1],[-1.2,0,.1,2.2],[1.2,0,.1,2.2]])box(b,0x8b6a43,u,.12,v,a,.24,c)
    sign(b,String(i+1),0,.2,1.22,.3,.2,'#5d4630','#f4ead4')
  }
  const s=group(g,stand.x,0,stand.z,Math.PI/2)
  box(s,0x9b7447,0,.5,0,2.2,1,.8);box(s,0x6b4c2e,-1,1.3,-.35,.08,2.6,.08);box(s,0x6b4c2e,1,1.3,-.35,.08,2.6,.08)
  box(s,0x2f7d4a,0,2.6,-.1,2.5,.1,1.2)
  // B1967: a pot of each plant and a bag of fertiliser, chosen by looking at it (laid-out.js).
  goods.forEach((k,i)=>{
    const o=group(s,spots[i],1,.15);o.name='Istik '+k
    if(k==='väetis'){box(o,0x6a4a86,0,.14,0,.2,.28,.12);box(o,0xf4ead4,0,.15,.062,.14,.1,.004);bake(o,'istik '+k);return}
    cyl(o,0x9a5a3a,0,.08,0,.2,.16,.2);const m=model(k,k==='maasikas'?2:1);m.scale.setScalar(k==='maasikas'?.2:.24);m.position.y=.15;o.add(m);bake(o,'istik '+k)
  })
  sign(s,'Aiataimed',0,2.25,.32,1.8,.36,'#2f7d4a','#f4ffe8')
  for(const x of [-.9,.9])box(g,0x6b4c2e,x,1,-4.6,.1,2,.1)
  sign(g,'Aed · Toompark',0,1.7,-4.6,2.2,.5,'#2f5d33','#f4ffe8')
  sign(g,'Aed',0,4.2,0,1.2,.5,'#2f7d4a','#f4ffe8',true)
  batch(g) // B1982: the rest of it; a pot is one draw (it rises when looked at, laid-out.js)
  return g
}
// Wet soil is dark, dry soil pale; the plant model follows the stage.
function show(){
  const t=now()
  for(let i=0;i<beds;i++){
    const q=state.plots[i],key=q?q.k+stageOf(q)+(dry(q,t)?'d':'w'):'-'
    if(drawn[i]===key)continue
    drawn[i]=key
    const b=root.getObjectByName('Peenar'+i)
    for(const name of ['Muld','Taim'])b.getObjectByName(name)&&dispose(b.getObjectByName(name))
    box(b,q&&!dry(q,t)?0x3d2a1e:0x8a6c4c,0,.1,0,2.3,.2,2.2).name='Muld'
    if(q){const m=model(q.k,stageOf(q));batch(m);m.position.y=.2;m.name='Taim';b.add(m)}
  }
}
const pct=q=>Math.round(share(q)*100)+' %'
function status(q){
  if(!q)return 'tühi peenar'
  const t=now()
  return plants[q.k].name+' · '+stages[stageOf(q)]+(ripe(q)?'':' · '+pct(q)+(dry(q,t)?' · kuiv, kasta':''))
}
const goods=[...Object.keys(plants),'väetis'],spots=spread(goods.length,-.85,.85)
function shop(){
  const owned=k=>k==='väetis'?state.feed:state.seeds[k]||0
  const item=(k,name,price)=>({id:k,name:name+' · €'+price,line:stats.money<price?'raha ei jätku':'sul '+owned(k),off:stats.money<price,costs:true,at:root.getObjectByName('Istik '+k),high:.5,run(){
    if(buy(state,stats,k)){save();sound.blip()}else toast(stats.money<price?'Raha ei jätku':'Rohkem ei mahu')
  }})
  return offer('aed',ask,()=>[...Object.entries(plants).map(([k,v])=>item(k,v.name+' (istik)',v.price)),item('väetis','Väetis',feedPrice)],
    {title:'Aiataimed · Toompark',text:'Istik kasvab peenras, kui seda kasta. Väetis kiirendab ühte kasvuetappi.'})
}
function bed(i){
  const t=now();stepAll(state,t)
  const q=state.plots[i],again=f=>()=>{f();bed(i)},n=i+1
  if(!q){
    const own=Object.entries(state.seeds)
    return ui.choose('Peenar '+n,own.length?'Mida istutada?':'Sul pole istikuid. Need on müügil Aiataimede letis.',[
      ...own.map(([k,c])=>['Istuta '+plants[k].name.toLowerCase()+' ('+c+')',again(()=>{if(plant(state,i,k,now())){save();sound.blip();toast(plants[k].name+' istutatud ja kastetud')}})]),
      ['Sulge',()=>{}],
    ],{here:true})
  }
  const s=stageOf(q)
  ui.choose('Peenar '+n+' · '+plants[q.k].name,status(q),[
    ...ripe(q)?[['Korja '+ingredients[plants[q.k].crop].name,()=>pick(i)]]:[
      ['Kasta',again(()=>{if(water(state,i,now())){save();sound.blip();toast(plants[q.k].name+' kastetud')}})],
      ['Väeta · sul '+state.feed,again(()=>{if(feed(state,i,now())){save();sound.blip();toast('Väetatud · see etapp kasvab kaks korda kiiremini')}}),!state.feed||q.fed===s],
    ],
    ['Kaeva välja',()=>{clear(state,i);save();toast('Peenar on jälle tühi')}],
    ['Sulge',()=>{}],
  ],{here:true})
}
function pick(i){
  const got=harvest(state,i,now())
  if(!got)return
  stock(got.crop,got.n);save();sound.ping()
  toast('+'+got.n+' '+ingredients[got.crop].name+' sahvrisse · küpseta korteri köögis')
}
const ripeNow=new Set()
onUi(457,()=>{
  load()
  const t=now()
  stepAll(state,t)
  // Tell once when a plant ripens or dries out while the player is around.
  state.plots.forEach((q,i)=>{
    const was=ripeNow.has(i)
    if(ripe(q)&&!was){ripeNow.add(i);if(drawn.length&&p.room==='city')toast('Aias valmis: '+plants[q.k].name.toLowerCase()+' (peenar '+(i+1)+')')}
    if(!ripe(q))ripeNow.delete(i)
  })
  if(root?.visible)show()
})
let saved=0
onFrame(487,()=>{
  if(p.room!=='city'){if(root)root.visible=false;return}
  root??=freeze(build()) // B1703: the beds and the stand stay put; a plant is a new object
  root.visible=distance(garden)<300
  lift(root,floor(garden.x,garden.z))
  // Growth is saved now and then; actions save at once.
  if(performance.now()-saved>5000){saved=performance.now();if(owner!==undefined){load();save()}} // B1622: load first, the server's copy may be newer
  return afar(distance(garden),300)
},{turn:true})
onPrompt(259,()=>{
  if(!free()||distance(garden)>14)return false
  const q=local()
  if(near(q,stand,1.8))return shop()
  const i=bedNear(q)
  return i>=0&&ask('E','Peenar '+(i+1)+' · '+status(state.plots[i]),()=>bed(i))
})
testApi({garden:{load,get state(){return state},garden,bedAt,stand,save,now,
  skip(min){skew+=min*minute},
  world:o=>({x:garden.x+o.x,z:garden.z+o.z}),
  get drawn(){return drawn.slice()}}})
