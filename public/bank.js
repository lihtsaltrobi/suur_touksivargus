// B902: bank branches, the account and the wealth leaderboard. The account outlives knockouts
// (wounds.js only takes cash). B1496: it and the cash are held by the server per player identity
// (purse.js, server/money.mjs); every deposit, withdrawal and move is a server operation, so two
// tabs can never spend one balance twice. The board ranks the wealth the server holds.
import {banks,accrue,wealthOf,euro} from './bank-rules.js'
import {purse} from './purse.js'
import {group,sign} from './art.js'
import {cashMachine} from './atm-art.js'
import {machine} from './atm.js'
import {toast} from './hud.js'
import {freeze,lift} from './freeze.js'
import {onSetup,onFrame,onPrompt,onUi,ask,testApi,p,w,camera,net,stats,outside,distance,floor,town} from './game.js'
import {releaseMouse} from './input.js'
import {damage} from './wounds.js'

let board=[],here=null,atm=null,reported=0,machines=null
// The account as the server last sent it, with the interest since then shown (the server adds it on its next look).
function read(){const a=structuredClone(purse.account());accrue(a,Date.now());return a}
const cheated=()=>read().cheat
async function act(op,quiet=false){
  const r=await purse.bank(op)
  if(r.ok)report(true)
  if(!quiet)toast(r.text)
  return r
}
const put=n=>act({deposit:n})
const take=n=>act({withdraw:n})
const pick=id=>act({choose:id})
export function report(now){
  if(!net.online||!p.name||(!now&&performance.now()-reported<3000))return
  reported=performance.now()
  net.send({wealth:wealthOf(read(),stats,false)}) // the server ranks its own figures for a synced purse
}

const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const panel=()=>document.getElementById('panel')
function leaders(){
  const rows=board.map((r,i)=>'<li'+((r.me??r.name===p.name)?' class=me':'') /* B1622: the server marks this player's own row */+'><span>'+(i+1)+'. '+esc(r.name)+(r.cheat?' <i class=kood title="Kasutas rahakoodi (HESOYAM/MOTHERLODE)">kood</i>':'')+
    (r.online?'':' <small>võrgust väljas</small>')+'</span><b>'+euro(r.cash+r.bank)+'</b></li>').join('')
  return rows||'<li>Edetabel laeb…</li>'
}
// B1753: the machine's face and steps are in atm.js and atm-rules.js; the money moves here as before.
const view=()=>({here,a:read(),cash:stats.money,name:p.name||'?',board:leaders})
function show(at){
  here=at||null
  const d=panel()
  d.win.title('')
  document.getElementById('atlas')?.close()
  if(d.open)d.close()
  // B1909: whose machine it is goes along; the server looks whether one of that bank stands here.
  atm=machine(d,{view,act:op=>act(here?{...op,via:here.id}:op,true),missed:toast})
  d.showModal();releaseMouse();report(true);atm.start()
}
// The branch: a cash machine (atm-art.js) with a gold € above it, which is all that is drawn from afar.
function build(){
  machines=banks.map(b=>{
    const g=group(outside,b.x,0,b.z,0),near=cashMachine(g,b)
    sign(g,'€',0,3.1,0,.8,.8,'#f2c94c','#202838',true)
    g.visible=false;freeze(g) // B1703: a machine stays put
    return {g,near}
  })
}
onSetup(()=>{
  net.onBoard=rows=>{board=Array.isArray(rows)?rows:[];atm?.refresh('board')}
  const line=document.createElement('div');line.id='bankline';document.getElementById('purse')?.append(line)
})
onFrame(483,()=>{
  if(!machines)build()
  for(let i=0;i<banks.length;i++){
    const b=banks[i],{g,near}=machines[i],d=distance(b)
    g.visible=!w.game&&d<400;near.visible=d<150
    if(g.visible)lift(g,floor(b.x,b.z))
  }
  // B1909: the street machines of each tile: the full shape close to the camera, the plain one further off. One look a tile.
  for(const t of town.tiles.values()){
    const c=t.cash
    if(!c)continue
    const close=Math.hypot(camera.position.x-c.x,camera.position.z-c.z)<c.r+60
    if(c.near.visible!==close){c.near.visible=close;c.far.visible=!close}
  }
},{turn:true})
const reach=3.2
const near=()=>banks.find(b=>distance(b)<reach)||streetNear()
// B1909: the nearest street machine in reach, in the tile one stands in or just over its seam.
function streetNear(){
  let best=null,d0=reach
  for(let i=Math.round((p.x-reach)/300);i<=Math.round((p.x+reach)/300);i++)for(let j=Math.round((p.z-reach)/300);j<=Math.round((p.z+reach)/300);j++){
    const list=town.current(i*300,j*300)?.cash?.list
    if(list)for(const q of list){const d=distance(q);if(d<d0){d0=d;best=q}}
  }
  return best&&(best.here??={...best.b,street:true,x:best.x,z:best.z})
}
onPrompt(152,()=>{
  if(w.game||p.ride||p.seat||p.carry)return
  const b=near()
  return b&&ask('E',b.name+' · sularahaautomaat',()=>show(b))
})
onUi(455,()=>{
  const a=read(),el=document.getElementById('bankline'),text=a.bank?'Kontol '+euro(a.balance):''
  if(el&&el.textContent!==text)el.textContent=text
  report(false)
})
testApi({bank:{get atm(){return atm},account:read,show,put,take,pick,get board(){return board},cheated,purse,hurt:n=>damage(n,null,'Test')}})
