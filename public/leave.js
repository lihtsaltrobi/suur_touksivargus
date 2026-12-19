// B871: before leaving the game the player sees whether what they own is safe (homelock-rules.js protection): the
// doors of their homes, the money and gear on the server, a vehicle left in the street, the wanted stars. The ☰ menu
// keeps a one-line summary (a tab closed without the menu gets no page of its own, so the line is always there to
// see) and its "Lahku mängust" opens the full list with Lahku, "Lukusta kõik ja lahku" and "Jää". Leaving closes the
// connection for good: the server drops the character from the world at once and keeps its spot, money, gear and
// progress for the next visit (B1620, B1622, B1623), as it does when a tab is closed.
import {protection,korter} from './homelock-rules.js'
import {locksNow,setLock,ownsKorter} from './homelock.js'
import {ownedHomes} from './estate.js'
import {purse} from './purse.js'
import {gear} from './gear.js'
import {starsOf} from './wanted-rules.js'
import {onSetup,onUi,testApi,p,w,net,ui} from './game.js'
import {closeMenu} from './menu.js'
import {releaseMouse} from './input.js'

let line=null,shown=''
export function state(){
  const homes=[...ownsKorter()?[{id:korter,title:'Korter 62'}]:[],...ownedHomes()]
  return protection({homes,locks:locksNow(),online:!!net?.online,purse:{ready:purse.ready,pending:purse.pending,cash:purse.cash},
    gear:{on:gear.on,pending:gear.pending},ride:p.ride||'',stars:starsOf(w.wanted||0),room:p.room})
}
function list(s){
  const ul=document.createElement('ul');ul.id='leaveList'
  for(const l of s.lines){
    const li=document.createElement('li');li.className=l.ok?'ok':'warn'
    li.append(Object.assign(document.createElement('span'),{textContent:l.icon}),Object.assign(document.createElement('span'),{textContent:l.text}))
    ul.append(li)
  }
  return ul
}
function goodbye(){
  net.leave?.()
  ui.choose('Lahkusid mängust','Tegelane kadus maailmast. Raha, varustus ja koht on alles · järgmine kord jätkad samast kohast.',[['Mängi edasi',()=>location.reload()]])
}
export function ask(){
  closeMenu();releaseMouse()
  const s=state(),box=document.createElement('div')
  box.append(Object.assign(document.createElement('p'),{textContent:s.safe?'Kõik on kaitstud. Kas lahkud?':'Enne lahkumist vaata üle:'}),list(s))
  const open=[...ownsKorter()?[korter]:[],...ownedHomes().map(h=>h.id)].filter(id=>locksNow()[id]===false)
  ui.choose('Lahku mängust',box,[
    ...open.length?[['🔒 Lukusta kõik ja lahku',()=>{for(const id of open)setLock(id,true);setTimeout(goodbye,400)}]]:[],
    ['🚪 Lahku',goodbye],['Jää mängu',()=>{}]])
}
onSetup(()=>{
  line=document.getElementById('safetyLine')
  const b=document.getElementById('leaveGame')
  if(b)b.onclick=ask
})
// The menu's line, kept current while the menu is open.
onUi(461,()=>{
  if(!line||!document.getElementById('menu')?.open)return
  const t=state().short
  if(t!==shown){shown=t;line.textContent=t}
})
testApi({leave:{state,ask,goodbye}})
