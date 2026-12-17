// B912: Maakler Mõnus. The listings panel (filter by city and price class, show on the map, buy
// after a confirmation, "Minu kodud"), a door at each listed home's real building and the way in.
// Rules and listings are in plugins/maakler/rules.js, the agency room and the homes in its index.js.
import {group,box,orb,sign,batch,dispose,ink} from './art.js'
import {local,inside} from './city.js'
import {frontageFor} from './places.js'
import {listings,byId,classes,cities,filter,buy,reviveOwned,ownedKey,starterHome,agency} from './plugins/maakler/rules.js'
import {pick} from './plugins/maakler/index.js'
import {enter} from './rooms.js'
import {toast,mapMarks} from './hud.js'
import {ping} from './sound.js'
import {onSetup,onUi,onPrompt,ask,testApi,p,w,stats,town,outside,plugins,ui,distance} from './game.js'
import {releaseMouse} from './input.js'

let owner,owned=[],view={city:'',cls:''},confirm=null,panelEl=null
const doors=new Map() // listing id → {g,x,z,a,y,stamp}
const marks=[]
// B926: other homes (a self-built house) list themselves under Minu kodud: functions returning homes or [].
export const moreHomes=[]
const eur=n=>'€'+n.toLocaleString('et-EE')
function load(){
  const name=p.name||''
  if(owner===name)return
  owner=name
  try{owned=reviveOwned(localStorage.getItem(ownedKey(name)))}catch{owned=[]}
  mark()
}
function save(){try{localStorage.setItem(ownedKey(owner),JSON.stringify(owned))}catch{toast('Kodu jääb sinu omaks selle mängukorra lõpuni')}}
const flatDeed=()=>{try{return localStorage.getItem('apartment:'+(p.name||'').trim().toLowerCase())==='1'}catch{return false}}
// Owned homes get a pin on both maps.
function mark(){
  marks.length=0
  for(const id of owned){const l=byId[id];marks.push({id,x:l.x,z:l.z,color:0x2f9e6e,icon:'⌂',label:l.title})}
  for(let i=mapMarks.length-1;i>=0;i--)if(mapMarks[i].estate)mapMarks.splice(i,1)
  for(const m of marks)mapMarks.push({...m,estate:true})
}
function show(l){
  w.destination={x:l.x,z:l.z,label:l.title};toast('Kaardil: '+l.title+' · '+l.street+', '+l.city)
}
function purchase(id){
  load()
  const r=buy(owned,id,stats.money,p.name)
  if(r.error){toast(r.error);return false}
  stats.money-=r.cost;owned=r.owned;save();mark();ping()
  toast('Ostetud: '+r.listing.title+' · uks on aadressil '+r.listing.street+', '+r.listing.city)
  return true
}

const el=(tag,text,style)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(style)e.style.cssText=style;return e}
function button(text,fn,off){const b=el('button',text);b.disabled=!!off;b.onclick=e=>{e.preventDefault();fn()};return b}
function select(name,label,options,value,set){
  const s=el('select');s.name=name;s.setAttribute('aria-label',label)
  for(const [v,t] of options){const o=el('option',t);o.value=v;o.selected=v===value;s.append(o)}
  s.onchange=()=>{set(s.value);draw()}
  return s
}
function card(l){
  const own=owned.includes(l.id),box=el('div',null,'border:1px solid #2f9e6e55;border-radius:8px;padding:6px 8px;margin:6px 0')
  box.dataset.home=l.id
  box.append(el('b',l.title),el('small',' · '+l.city+', '+l.area+' · '+l.street,'display:inline'),
    el('div',l.m2+' m² · '+l.floor+'. korrus ('+l.floors+'-korruseline maja) · '+l.rooms+' tuba'+(l.furnished?' · möbleeritud':'')+' · '+eur(l.price)+' · '+classes.find(c=>c.id===l.cls).name),
    el('small',l.note,'display:block;opacity:.8'))
  const row=el('div')
  row.append(button('Näita kaardil',()=>show(l)))
  if(confirm===l.id){
    row.append(el('span',' Kinnita ost '+eur(l.price)+'? Sul on '+eur(stats.money)+'. '),
      button('Kinnita ost',()=>{confirm=null;purchase(l.id);draw()},stats.money<l.price),button('Loobu',()=>{confirm=null;draw()}))
  }else row.append(own?el('span',' ✓ Sinu kodu','color:#2f9e6e;font-weight:700'):button('Osta · '+eur(l.price),()=>{confirm=l.id;draw()}))
  box.append(row)
  return box
}
function draw(){
  if(!panelEl?.isConnected)return
  load()
  const list=filter(listings,view)
  const filters=el('div',null,'display:flex;gap:8px;flex-wrap:wrap;align-items:center')
  filters.append(el('span','Linn'),select('city','Linn',[['','Kõik linnad'],...cities.map(c=>[c,c])],view.city,v=>{view.city=v}),
    el('span','Hinnaklass'),select('cls','Hinnaklass',[['','Kõik'],...classes.map(c=>[c.id,c.name+(c.max<Infinity?' ≤ '+eur(c.max):'')])],view.cls,v=>{view.cls=v}))
  const mine=el('div');mine.id='estateMine'
  mine.append(el('h3','Minu kodud','margin:10px 0 4px'))
  const homes=[...(flatDeed()?[starterHome]:[]),...owned.map(id=>byId[id]),...moreHomes.flatMap(f=>f())]
  if(!homes.length)mine.append(el('p','Sul pole veel kodu. Korter 62 on Toompuiestee 35 trepikojas.'))
  for(const h of homes){
    const row=el('div',null,'margin:3px 0');row.dataset.mine=h.id
    row.append(el('span',h.title+' · '+h.street+', '+h.city+' · '+h.m2+' m² '),
      button('Näita kaardil',()=>h.id==='korter62'?show({...h,...local(-5.3,7)}):show(h)))
    mine.append(row)
  }
  const results=el('div');results.id='estateList'
  results.append(el('p','Raha: '+eur(stats.money)+' · '+list.length+' kuulutust','margin:6px 0'),...list.map(card))
  if(!list.length)results.append(el('p','Selle valikuga kuulutusi pole.'))
  panelEl.replaceChildren(el('p','Vali kodu linna ja hinnaklassi järgi. Ostu järel avab uks kodu aadressil, mööbel jääb iga kodu enda omaks.'),filters,results,mine)
}
function open(){
  releaseMouse();load();confirm=null
  panelEl=el('div',null,'max-height:62vh;overflow:auto;text-align:left');panelEl.id='estate'
  ui.choose(agency.name+' · kuulutused',panelEl,[['Sulge',()=>{}]])
  draw()
}

// A door on the wall of the home's own building (the map's footprints), drawn once the tiles are in.
function doorsNear(){
  const tiles=[...town.tiles.values()].filter(t=>t.built&&Math.abs(t.x-p.x)<400&&Math.abs(t.z-p.z)<400)
  for(const l of listings){
    const near=Math.abs(l.x-p.x)<240&&Math.abs(l.z-p.z)<240,d=doors.get(l.id)
    if(!near||p.room!=='city'){if(d&&!near){dispose(d.g);doors.delete(l.id)}continue}
    const own=tiles.filter(t=>Math.abs(t.x-l.x)<200&&Math.abs(t.z-l.z)<200)
    if(!own.some(t=>Math.round(l.x/300)*300===t.x&&Math.round(l.z/300)*300===t.z))continue
    const stamp=own.map(t=>t.built).join()+owned.includes(l.id)
    if(d?.stamp===stamp)continue
    if(d)dispose(d.g)
    const at=frontageFor({x:l.x,z:l.z},own.flatMap(t=>t.solids),inside)||{x:l.x,z:l.z,a:0},y=town.height(at.x,at.z)
    const g=group(outside,at.x,y,at.z,at.a),mine=owned.includes(l.id)
    box(g,ink,0,1.22,-.97,1.6,2.48,.19)
    box(g,mine?0x2f9e6e:0x7a6a58,0,1.2,-.86,1.26,2.23,.064)
    orb(g,0xffd57a,.41,.95,-.8,.16,.16,.16)
    batch(g)
    sign(g,l.street.toUpperCase(),0,2.75,-.82,2.6,.48,'#1d5f44','#ffffff')
    sign(g,mine?'KODU':'MÜÜGIL · '+eur(l.price),0,1.8,-.8,1.1,.3,mine?'#2f9e6e':'#ffffff',mine?'#ffffff':'#1d5f44')
    doors.set(l.id,{g,x:at.x,z:at.z,a:at.a,y,stamp})
  }
}
export function goHome(id){
  const game=plugins.find(g=>g.id==='maakler')
  if(!game||!owned.includes(id))return false
  pick(id);enter(game);return true
}
onSetup(()=>{w.estate=open})
onUi(60,()=>{load();doorsNear()})
// After the stairwell (145), before the plugin markers (160).
onPrompt(150,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||p.seat)return false
  for(const [id,d] of doors){
    if(distance(d)>1.8||Math.abs(d.y-p.y)>2)continue
    const l=byId[id]
    return owned.includes(id)?ask('E','Kodu · '+l.title,()=>goHome(id)):ask('E',l.street+' · müügil '+eur(l.price)+' · '+agency.name,()=>toast(l.title+' · osta Maakler Mõnusest, '+agency.street))
  }
})
testApi({estate:{open,draw,purchase,goHome,owned:()=>[...owned],door:id=>{const d=doors.get(id);return d&&{x:d.x,z:d.z,a:d.a}},listings,set money(v){stats.money=v}}})
