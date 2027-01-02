// B902: bank branches and the account. The account outlives knockouts
// (wounds.js only takes cash). B1496: it and the cash are held by the server per player identity
// (purse.js, server/money.mjs); every deposit, withdrawal and move is a server operation, so two
// tabs can never spend one balance twice.
import {board} from './boards.js'
import {banks,accrue,euro} from './bank-rules.js'
import {purse} from './purse.js'
import {group} from './art.js'
import {cashMachine} from './atm-art.js'
import {machine} from './atm.js'
import {openRich} from './rich-list.js' // B2227
import {toast} from './hud.js'
import {freeze,lift} from './freeze.js'
import {onSetup,onFrame,onPrompt,onUi,ask,testApi,p,w,camera,net,stats,outside,distance,floor,town} from './game.js'
import {releaseMouse} from './input.js'
import {damage} from './wounds.js'

let here=null,atm=null,machines=null
// The account as the server last sent it, with the interest since then shown (the server adds it on its next look).
function read(){const a=structuredClone(purse.account());accrue(a,Date.now());return a}
const cheated=()=>read().cheat
async function act(op,quiet=false){
  const r=await purse.bank(op)
  if(!quiet)toast(r.text)
  return r
}
const put=n=>act({deposit:n})
const take=n=>act({withdraw:n})
const pick=id=>act({choose:id})

const panel=()=>document.getElementById('panel')
// B1753: the machine's face and steps are in atm.js and atm-rules.js; the money moves here as before.
const view=()=>({here,a:read(),cash:stats.money,name:p.name||'?'})
function show(at){
  here=at||null
  const d=panel()
  d.win.title('')
  document.getElementById('atlas')?.close()
  if(d.open)d.close()
  // B1909: whose machine it is goes along; the server looks whether one of that bank stands here.
  atm=machine(d,{view,act:op=>act(here?{...op,via:here.id}:op,true),missed:toast,rich:openRich})
  d.showModal();releaseMouse();atm.start()
}
// The branch: a cash machine (atm-art.js) with a gold € above it, which is all that is drawn from afar.
function build(){
  machines=banks.map(b=>{
    const g=group(outside,b.x,0,b.z,0),near=cashMachine(g,b)
    board(g,'€',0,2.9,0,.8,.8,'#f2c94c','#202838',{post:'one',wood:0x2f3a46})
    g.visible=false;freeze(g) // B1703: a machine stays put
    return {g,near}
  })
}
onSetup(()=>{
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
})
testApi({bank:{get atm(){return atm},account:read,show,put,take,pick,cheated,purse,hurt:n=>damage(n,null,'Test')}})
