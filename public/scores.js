// B966: the minigames' shared leaderboards (scores-rules.js, server/scores.mjs). A game sends its result with one line,
// score(game,value), or w.score(game,value) in a plugin (plugins import no browser modules); the server keeps every
// identity's best. A plugin's door shows the game's leader (doorLabel, in
// prompts.js) and the phone's Edetabelid shows the top ten of a game and your own best.
import {games,others,titleOf,shown,ofPlugin,signOf,ranked} from './scores-rules.js'
import {toast} from './hud.js'
import {el,mount,press,icon,card,row,list,button,empty,heading,note,redraw,keyed,segmented} from './phone-ui.js'
import {local} from './city.js'
import {openRich} from './rich-list.js' // B2439
import {onSetup,testApi,w,net,plugins,phoneApp} from './game.js'

// pick: the game whose board is open, or null on the first page with all of them (B2437).
let box=null,pick=null,among=false,firsts=null,asked=0,all=null,again=0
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
  if(m.all)all=m.all
  if(m.error)say(m.error)
  if(m.game){
    boards.set(m.game,m)
    if(m.first)say('Oled tabeli tipus: '+games[m.game].name+' · '+shown(m.game,m.mine.value))
    else if(m.record&&m.mine)say('Uus isiklik rekord: '+games[m.game].name+' · '+shown(m.game,m.mine.value)+' · '+m.mine.rank+'. koht')
  }
  if(open())draw()
}
// Asks for what the page shows, and again as long as no answer has come: a question may be lost with the connection.
function ask(){
  clearTimeout(again);if(!open())return
  net.send({scores:pick?{get:pick}:{all:true}})
  again=setTimeout(()=>{if(pick?!boards.has(pick):!all)ask()},2500)
}
function go(game){pick=game;draw();phoneApp.refresh();ask()}

// ---- The first page: every game a picture with who leads and where one is oneself.
const place=r=>el('span','sc-place'+(r<=3?' p'+r:''),r+'.')
function tile(k){
  const a=all[k],[sign,name]=signOf(k)
  return keyed(press('sc-tile'+(a.mine?' mine':''),()=>go(k),icon(sign),el('b','',name),a.mine&&place(a.mine.rank),
    el('span','sc-lead',a.first.you?'Sina juhid':a.first.name),el('strong','',shown(k,a.first.value))),k)
}
const grid=ks=>el('div','sc-grid',...ks.map(tile))
function first(){
  if(!all)return [empty('scores','Laen…')]
  const {life,played,others,idle}=ranked(all)
  return [life.length&&heading('Terve mäng'),life.length&&grid(life),played.length&&heading('Sinu mängud'),played.length&&grid(played),others.length&&heading(played.length?'Proovi ka':'Kes juhib'),others.length&&grid(others),
    !played.length&&!others.length&&empty('scores','Keegi pole veel mänginud','Ole esimene!'),
    idle.length&&heading('Juht puudub'),idle.length&&el('div','sc-idle',...idle.map(k=>keyed(press('sc-free',()=>go(k),icon(signOf(k)[0]),el('span','',signOf(k)[1])),k)))]
}
// ---- One game: the three best on their steps, the rest in rows, oneself always in sight.
function steps(top){
  const one=i=>{const r=top[i];return el('div','sc-step s'+(i+1)+(r?.you?' you':''),el('b','',r?r.you?'Sina':r.name:'–'),el('span','',r?shown(pick,r.value):''),el('i','',i+1))}
  return el('div','sc-steps',one(1),one(0),one(2))
}
const line=(r,n)=>row({lead:el('span','ph-rank',n),title:r.you?'Sina':r.name,value:shown(pick,r.value),cls:r.you?'on':''})
function table(top,near){return [steps(top),(top.length>3||near)&&list(...top.slice(3).map((r,i)=>line(r,i+4)),...(near||[]).map((r,i)=>{const e=line(r,r.rank);if(!i)e.classList.add('sc-gap');return e}))]}
function spot(){const m=plugins.find(g=>g.id===games[pick]?.plugin)?.manifest;return m?.at?{kind:'game',name:m.name,...local(...m.at)}:null}
function one(){
  const b=boards.get(pick),at=spot(),way=at&&button('Näita teed',()=>{w.trip?.choose(at);phoneApp.close()},'go','route')
  if(!b)return [empty(signOf(pick)[0],'Laen…')]
  // B2439: among everybody, or those one knows: the crew, the party, whoever is in the game now.
  const turn=b.mates&&keyed(segmented([{id:false,text:'Kõik'},{id:true,text:'Tuttavad'}],among,v=>{among=v;draw()},{label:'Kelle seas'}),'among')
  if(turn&&among)return [turn,...b.mates.length?table(b.mates):[empty(signOf(pick)[0],'Tuttavatest pole keegi mänginud')],note('Sinu jõuk, rühm ja kõik, kes praegu mängus on.'),way]
  const q=others[pick],go=q&&button('Ava '+(q.app?'äpp':'Kuldkajakas'),()=>{if(q.app)phoneApp.use(q.app);else{phoneApp.close();openRich('all')}},'go',signOf(pick)[0])
  const past=b.past?.top.length?b.past:null // B2000: the season before stays to be seen
  return [turn,...b.top.length?table(b.top,b.near||(q&&b.mine&&b.mine.rank>b.top.length?[{rank:b.mine.rank,name:'Sina',value:b.mine.value,you:true}]:null)):[empty(signOf(pick)[0],'Siin pole veel ühtegi tulemust',q?'':'Ole esimene!')],q&&note(q.note),go,way,
    ...past?[heading('Eelmine hooaeg'),note('Siis püsisid autod kurvis paremini teel.'),list(...past.top.map((r,i)=>line(r,i+1)))]:[]]
}
const draw=()=>{if(box)redraw(box,...pick?one():first())}
onSetup(()=>{
  w.score=score
  ;({box}=mount('scores','Edetabelid'))
  phoneApp.addApp('scores',{title:'Edetabelid',el:box,page:()=>pick&&titleOf(pick),
    back(){if(!pick)return false;const was=pick;pick=null;draw();phoneApp.refresh();ask();[...box.querySelectorAll('button')].find(b=>b.dataset.key===was)?.focus();return true},
    show(on){if(on){pick=null;draw();ask()}else clearTimeout(again)}})
  net.onScores=got
})
testApi({scores:{score,doorLabel,said:()=>[...said],board:g=>boards.get(g)||null,get firsts(){return firsts},
  get all(){return all},app:()=>box?.textContent||'',pick:go,get:g=>net.send({scores:{get:g}})}})
