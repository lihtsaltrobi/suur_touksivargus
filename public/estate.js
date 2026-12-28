// B912: Maakler Mõnus. The listings panel (filter by city and price class, grouped by town and class, show on
// the map, buy after a confirmation, "Minu kodud"), a door at each listed home's real building and the way in.
// Rules and listings are in plugins/maakler/rules.js, the agency room and the homes in its index.js.
// B1559: the deeds and each home's furniture live on the server per player identity (server/estate.mjs,
// {estate:…} messages); this tab keeps the last answer. Deeds this browser kept before move over once.
import {group,box,orb,sign,batch,dispose,ink} from './art.js'
import {local,inside} from './city.js'
import {frontageFor} from './places.js'
import {listings,byId,classes,cities,filter,grouped,buy,reviveOwned,ownedKey,layoutKey,starterHome,agency,starter,planText,validHomeLayout} from './plugins/maakler/rules.js'
import {enter} from './rooms.js'
import {toast,mapMarks} from './hud.js'
import {ping} from './sound.js'
import {onSetup,onUi,onPrompt,ask,testApi,p,w,net,stats,town,outside,plugins,ui,distance} from './game.js'
import {releaseMouse} from './input.js'
import {funds} from './pay-rules.js'
import {locked,hostsOf,visit} from './homelock.js'

let owned=[],layouts={},got=false,gotOn=null,asked=0,legacySent=null,view={city:'',cls:''},confirm=null,panelEl=null,buying=null
const doors=new Map() // listing id → {g,x,z,a,y,stamp}
const marks=[]
// B926: other homes (a self-built house) list themselves under Minu kodud: functions returning homes or [].
export const moreHomes=[]
// B871: the listings this identity owns, for the Lahku dialog's lock check (leave.js).
export const ownedHomes=()=>owned.map(id=>({id,title:byId[id].title}))
const eur=n=>'€'+n.toLocaleString('et-EE')
const store={
  get(k){try{return localStorage.getItem(k)}catch{return null}},
  drop(k){try{localStorage.removeItem(k)}catch{}}
}
// What this browser kept before B1559 under the player's name: the deeds and their furniture.
function legacy(){
  const name=p.name||'',ids=reviveOwned(store.get(ownedKey(name)))
  if(!ids.length)return null
  const saved={}
  for(const id of ids){try{const v=validHomeLayout(JSON.parse(store.get(layoutKey(name,id))),id);if(v)saved[id]=v}catch{}}
  return {name,ids,saved}
}
// Asks the server for this identity's homes: once a connection (again after a reconnect), and again if unanswered.
function load(){
  if(!net?.online||got&&gotOn===net.id||Date.now()<asked)return
  asked=Date.now()+5000
  const old=legacy()
  legacySent=old
  net.send({estate:{view:true,...old?{legacy:old.ids,layouts:old.saved}:{}}})
}
function receive(m){
  if(m.op==='save'){if(m.error)toast('Mööbel jäi salvestamata · '+m.error);return}
  if(Array.isArray(m.owned)){
    owned=m.owned.filter(id=>Object.hasOwn(byId,id))
    layouts=m.layouts&&typeof m.layouts==='object'?m.layouts:{}
    got=true;gotOn=net.id
    // The old browser copy has moved (or was refused once and for all): it is not sent again.
    if(legacySent){store.drop(ownedKey(legacySent.name));for(const id of legacySent.ids)store.drop(layoutKey(legacySent.name,id));legacySent=null}
    if(m.adopted?.length)toast('Sinu kodud on nüüd kindlalt alles: '+m.adopted.map(id=>byId[id]?.title).join(', '))
    mark()
  }
  if(m.bought&&byId[m.bought]){
    const l=byId[m.bought]
    if(buying===m.bought){ping();toast('Ostetud: '+l.title+' · uks on aadressil '+l.street+', '+l.city)}
  }
  if(m.error&&buying&&m.id===buying)toast(m.error)
  if(m.bought===buying||m.id===buying)buying=null
  draw()
}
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
// The panel checks what it can (name, money, not yet owned); the server decides and takes the money.
function purchase(id){
  // B2039: by card from the account when that is the way and it covers the price, else from the pocket.
  const left=stats.card?.left()||0,card=left>=(byId[id]?.price??Infinity)
  const r=buy(owned,id,card?left:stats.money,p.name)
  if(r.error){toast(r.error);return false}
  if(!net?.online){toast('Ostuks on vaja ühendust');return false}
  buying=id
  net.send({estate:{buy:id,card:card||undefined}})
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
// B2039: the pocket, and the account when the player pays by card.
const wallet=()=>'Sul on '+eur(stats.money)+(stats.card?.left()?' · kontol '+eur(stats.card.left())+' (💳)':'')
function card(l){
  const own=owned.includes(l.id),box=el('div',null,'border:1px solid #2f9e6e55;border-radius:8px;padding:6px 8px;margin:6px 0')
  box.dataset.home=l.id;box.dataset.cls=l.cls;box.dataset.city=l.city
  box.append(el('b',l.title),el('small',' · '+l.area+' · '+l.street,'display:inline'),
    el('div',l.m2+' m² · '+l.floor+'. korrus ('+l.floors+'-korruseline maja) · '+l.rooms+' tuba · '+eur(l.price)),
    el('small',planText(l),'display:block;opacity:.8'),
    el('small',l.note,'display:block;opacity:.8'))
  const row=el('div')
  row.append(button('Näita kaardil',()=>show(l)))
  if(confirm===l.id){
    row.append(el('span',' Kinnita ost '+eur(l.price)+'? '+wallet()+'. '),
      button('Kinnita ost',()=>{confirm=null;purchase(l.id);draw()},funds(stats)<l.price||!!buying),button('Loobu',()=>{confirm=null;draw()}))
  }else row.append(own?el('span',' ✓ Sinu kodu','color:#2f9e6e;font-weight:700'):buying===l.id?el('span',' Ostan…'):button('Osta · '+eur(l.price),()=>{confirm=l.id;draw()}))
  box.append(row)
  return box
}
const range=([a,b])=>a===b?eur(a):eur(a)+'–'+eur(b)
function draw(){
  if(!panelEl?.isConnected)return
  const list=filter(listings,view)
  const filters=el('div',null,'display:flex;gap:8px;flex-wrap:wrap;align-items:center')
  filters.append(el('span','Linn'),select('city','Linn',[['','Kõik linnad'],...cities.map(c=>[c,c])],view.city,v=>{view.city=v}),
    el('span','Hinnaklass'),select('cls','Hinnaklass',[['','Kõik'],...classes.map(c=>[c.id,c.name+(c.max<Infinity?' ≤ '+eur(c.max):'')])],view.cls,v=>{view.cls=v}))
  const mine=el('div');mine.id='estateMine'
  mine.append(el('h3','Minu kodud','margin:10px 0 4px'))
  const homes=[...(flatDeed()?[starterHome]:[]),...owned.map(id=>byId[id]),...moreHomes.flatMap(f=>f())]
  if(!homes.length)mine.append(el('p','Sul pole veel kodu. Korter 62 on Toompuiestee 35 fuajees.'))
  for(const h of homes){
    const row=el('div',null,'margin:3px 0');row.dataset.mine=h.id
    row.append(el('span',h.title+' · '+h.street+', '+h.city+' · '+h.m2+' m² '),
      button('Näita kaardil',()=>h.id==='korter62'?show({...h,...local(-5.3,7)}):show(h)))
    mine.append(row)
  }
  const results=el('div');results.id='estateList'
  results.append(el('p',wallet()+' · '+list.length+' kuulutust'+(got?'':' · laen sinu kodusid…'),'margin:6px 0'))
  // Town by town, in each the classes from luxury to peldik with their price range.
  for(const t of grouped(list)){
    const town=el('section');town.dataset.town=t.city
    town.append(el('h3',t.city+' · '+t.count+' kodu','margin:10px 0 2px'))
    for(const g of t.groups){
      const cls=el('div');cls.dataset.group=g.cls
      cls.append(el('h4',g.name+' · '+range(g.range),'margin:6px 0 0;color:#1d5f44'),...g.homes.map(card))
      town.append(cls)
    }
    results.append(town)
  }
  if(!list.length)results.append(el('p','Selle valikuga kuulutusi pole.'))
  panelEl.replaceChildren(el('p','Vali kodu linna ja hinnaklassi järgi: luksus, keskmine või peldik. Ostu järel avab uks kodu aadressil; kodu ja mööbel jäävad serverisse sinu nimele.'),filters,results,mine)
}
const flatDeed=()=>store.get('apartment:'+(p.name||'').trim().toLowerCase())==='1'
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
  if(!game?.pick||!owned.includes(id))return false
  game.pick(id);enter(game);return true
}
// The home's furniture for the room (plugins/maakler/index.js): the server's copy, kept here after each save.
const home={
  load:id=>validHomeLayout(layouts[id],id)||starter(byId[id]),
  save(id,layout){layouts[id]=layout;if(net?.online)net.send({estate:{save:{id,layout}}});else toast('Mööbel jääb alles selle mängukorra lõpuni')}
}
onSetup(()=>{w.estate=open;w.estateHome=home;net.onEstate=receive})
onUi(60,()=>{load();doorsNear()})
// After the stairwell (145), before the plugin markers (160).
onPrompt(151,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||p.seat)return false
  for(const [id,d] of doors){
    if(distance(d)>1.8||Math.abs(d.y-p.y)>2)continue
    const l=byId[id]
    if(owned.includes(id))return ask('E','Kodu · '+l.title+(locked(id)?' · 🔒 lukus':' · 🔓 lahti'),()=>goHome(id))
    // B871: someone at home behind an open door of this home lets a visitor in (homelock.js).
    const host=hostsOf(id)[0]
    if(host)return ask('E','Koputa · '+(host.name||'keegi')+' on kodus · uks on lahti',()=>visit(host))
    return ask('E',l.street+' · müügil '+eur(l.price)+' · '+agency.name,()=>toast(l.title+' · osta Maakler Mõnusest, '+agency.street))
  }
})
testApi({estate:{open,draw,purchase,goHome,owned:()=>[...owned],layouts:()=>JSON.parse(JSON.stringify(layouts)),get got(){return got},
  door:id=>{const d=doors.get(id);return d&&{x:d.x,z:d.z,a:d.a}},listings,set money(v){stats.money=v}}})
