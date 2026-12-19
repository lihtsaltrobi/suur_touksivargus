// B966: the minigames' shared leaderboards (scores-rules.js, server/scores.mjs). A game sends its result with one line,
// score(game,value), or w.score(game,value) in a plugin (plugins import no browser modules); the server keeps every
// identity's best. A plugin's door shows the game's leader (doorLabel, in
// prompts.js) and the phone's Edetabelid shows the top ten of a game and your own best.
import {games,shown,ofPlugin} from './scores-rules.js'
import {toast} from './hud.js'
import {onSetup,testApi,w,net,phoneApp} from './game.js'

const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
let box=null,pick=null,firsts=null,asked=0
const boards=new Map(),said=[]
const open=()=>phoneApp.open&&phoneApp.app==='scores'
const say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}

// One line in a game: its result goes to the shared board.
export function score(game,value){
  if(!games[game]||!Number.isFinite(value))return
  net.send({scores:{put:{game,value}}})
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
  box.textContent=''
  const choose=tag('select')
  for(const [k,g] of Object.entries(games)){const o=tag('option','',g.name);o.value=k;choose.append(o)}
  choose.value=pick;choose.onchange=()=>{pick=choose.value;draw();net.send({scores:{get:pick}})}
  box.append(choose)
  const b=boards.get(pick)
  if(!b){box.append(tag('p','','Laen…'));return}
  if(!b.top.length)box.append(tag('p','','Siin pole veel ühtegi tulemust. Ole esimene!'))
  const list=tag('ol')
  for(const r of b.top){const li=tag('li',r.you?'you':'',r.name+' · '+shown(pick,r.value)+(r.you?' (sina)':''));if(r.you)li.style.fontWeight='800';list.append(li)}
  box.append(list)
  box.append(tag('small','',b.mine?'Sinu parim: '+shown(pick,b.mine.value)+' · '+b.mine.rank+'. koht':'Sul pole selles mängus veel tulemust.'))
}
onSetup(()=>{
  w.score=score
  pick=Object.keys(games)[0]
  const b=tag('button','','🏆 Edetabelid');b.dataset.app='scores';b.setAttribute('aria-pressed','false');b.title='Edetabelid'
  document.getElementById('phoneApps').append(b)
  box=tag('div','app');box.id='scoresApp';box.lang='et';box.hidden=true
  document.getElementById('contacts').before(box)
  phoneApp.addApp('scores',{title:'Edetabelid',el:box,show:on=>{if(on){draw();net.send({scores:{get:pick}})}}})
  net.onScores=got
})
testApi({scores:{score,doorLabel,said:()=>[...said],board:g=>boards.get(g)||null,get firsts(){return firsts},
  app:()=>box?.textContent||'',pick:g=>{pick=g;draw();net.send({scores:{get:g}})},get:g=>net.send({scores:{get:g}})}})
