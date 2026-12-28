// B966: the minigames' shared leaderboards (scores-rules.js, server/scores.mjs). A game sends its result with one line,
// score(game,value), or w.score(game,value) in a plugin (plugins import no browser modules); the server keeps every
// identity's best. A plugin's door shows the game's leader (doorLabel, in
// prompts.js) and the phone's Edetabelid shows the top ten of a game and your own best.
import {games,shown,ofPlugin} from './scores-rules.js'
import {toast} from './hud.js'
import {el,mount,select,card,row,list,empty,heading,note} from './phone-ui.js'
import {onSetup,testApi,w,net,phoneApp} from './game.js'

let box=null,pick=null,firsts=null,asked=0
const boards=new Map(),said=[]
const open=()=>phoneApp.open&&phoneApp.app==='scores'
const say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}

// One line in a game: its result goes to the shared board.
export function score(game,value){
  if(!games[game]||!Number.isFinite(value))return
  net.send({scores:{put:{game,value,...games[game].season&&{season:games[game].season}}}})
}
// What a plugin's door adds to its name: the leader of its game (for several games, the first that has one).
export function doorLabel(id){
  const list=ofPlugin(id)
  if(!list.length)return ''
  if(!firsts){const now=performance.now();if(now-asked>5000){asked=now;net.send({scores:{firsts:true}})}return ''}
  const g=list.find(k=>firsts[k])
  return g?' · 🏆 '+firsts[g].name+' '+shown(g,firsts[g].value):''
}

function got(m){
  if(m.firsts)firsts=m.firsts
  if(m.error)say(m.error)
  if(m.game){
    boards.set(m.game,m)
    if(m.first)say('🏆 Oled tabeli tipus: '+games[m.game].name+' · '+shown(m.game,m.mine.value))
    else if(m.record&&m.mine)say('🏆 Uus isiklik rekord: '+games[m.game].name+' · '+shown(m.game,m.mine.value)+' · '+m.mine.rank+'. koht')
  }
  if(open())draw()
}
function draw(){
  if(!box)return
  const choose=select(Object.entries(games).map(([k,g])=>[k,g.name]),'Mäng')
  choose.value=pick;choose.onchange=()=>{pick=choose.value;draw();net.send({scores:{get:pick}})}
  const b=boards.get(pick)
  if(!b){box.replaceChildren(choose,empty('scores','Laen…'));return}
  const table=top=>list(...top.map((r,i)=>row({lead:el('span','ph-rank',i+1),title:r.name,sub:r.you&&'sina',value:shown(pick,r.value),cls:r.you?'on':''})))
  const own=(mine,title)=>card(row({lead:'star',title,value:mine?shown(pick,mine.value):null,under:mine&&mine.rank+'. koht'}))
  const past=b.past?.top.length?b.past:null // B2000: the season before stays to be seen
  box.replaceChildren(choose,...past?[heading('See hooaeg')]:[],b.top.length?table(b.top):
    empty('scores','Siin pole veel ühtegi tulemust','Ole esimene!'),
    own(b.mine,b.mine?'Sinu parim':past?'Sul pole sel hooajal veel tulemust':'Sul pole selles mängus veel tulemust'),
    ...past?[heading('Eelmine hooaeg'),note('Siis püsisid autod kurvis paremini teel. Need ajad jäävad alles.'),table(past.top),...past.mine?[own(past.mine,'Sinu parim eelmisel hooajal')]:[]]:[])
}
onSetup(()=>{
  w.score=score
  pick=Object.keys(games)[0]
  ;({box}=mount('scores','Edetabelid'))
  phoneApp.addApp('scores',{title:'Edetabelid',el:box,show:on=>{if(on){draw();net.send({scores:{get:pick}})}}})
  net.onScores=got
})
testApi({scores:{score,doorLabel,said:()=>[...said],board:g=>boards.get(g)||null,get firsts(){return firsts},
  app:()=>box?.textContent||'',pick:g=>{pick=g;draw();net.send({scores:{get:g}})},get:g=>net.send({scores:{get:g}})}})
