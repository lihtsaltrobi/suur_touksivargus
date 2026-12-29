// B2070: the cashier: the window in which money becomes chips and back (window-ui.js), then the moment at the counter: the cashier says a line and the chips
// slide over; and how many chips one has, in the corner of the screen, only in the casino. Two counters: the foyer's and the window towards the hall.
import {windowFrame,choice,note,actions,action} from '../../window-ui.js'
import {el} from '../../phone-ui.js'
import {p,stats,w} from '../../game.js'
import {T} from '../../art.js'
import {releaseMouse} from '../../input.js'
import {toast} from '../../hud.js'
import {purse} from '../../purse.js'
import {amounts,stackOf,words,limits} from '../../casino-rules.js'
import {till,request,shownChips} from './till.js'
import {chipPiles,chipSvg,click} from './chip-art.js'
import {L} from './plan.js'
import {cashierLines} from './lines.js'

const D=L.foyer.desk.z-.93,at=L.cash.x
export const counters=[
  {x:7.15,z:D,from:[8.5,1.095,D],to:[8,1.095,D],eye:[7.2,1.6,D+.74],look:[8.42,1,D-.16]},
  {x:at,z:14.15,from:[at,1.137,15.18],to:[at,1.137,14.8],eye:[at+.74,1.62,14.2],look:[at-.16,1.04,15.42]}
]
export const counterNear=()=>p.y<1&&counters.find(c=>Math.hypot(p.x-c.x,p.z-c.z)<1.35)||null
const LAST=3.2
let win=null,badge=null,shown='',here=null,busy=false,amount=0,way='cash',lines=0,moment=null
const card=()=>{const a=purse.account();return a.bank?Math.floor(a.balance):0}
const say=list=>'Kassapidaja: „'+list[lines++%list.length]+'“'
const picture=n=>{const e=el('div','win-note');e.innerHTML=stackOf(n,12).map(([v,k])=>chipSvg(v,44).repeat(k)).join('');return e}
function draw(tab){
  const buying=tab==='osta',sources=[['cash',buying?'Sularahas':'Taskusse'],...purse.account().bank?[['bank',buying?'Kaardiga':'Pangakontole']]:[]]
  if(!sources.some(s=>s[0]===way))way='cash'
  const have=buying?way==='bank'?card():stats.money:till.n,list=amounts(have);if(!list.includes(amount))amount=list.includes(100)?100:list.at(-1)||0
  const pile=picture(amount),go=action('',()=>change(buying),'go'),text=()=>{go.textContent=buying?'Osta '+amount+' € eest':'Vaheta '+amount+' €';pile.innerHTML=picture(amount).innerHTML};text()
  const own=note('Sul on '+till.n+' €'+' eest žetoone. Žetoon väärtusega 1 on 1 €. See on mänguraha: päris raha siin ei käi.')
  if(buying&&till.known&&!till.left)return [note(words('day',till)),own]
  if(!list.length)return [note(buying?'Selles taskus ei ole raha.':'Sul ei ole žetoone, mida tagasi vahetada.'),buying&&sources.length>1&&choice('Maksan',sources,way,v=>{way=v;win.win.draw()}),own]
  return [
    choice('Kogus',list.map(n=>[n,n+' €']),amount,v=>{amount=v;text()},{help:'Korraga kuni '+limits.change+' €.'}),
    choice(buying?'Maksan':'Raha läheb',sources,way,v=>{way=v;if(buying)win.win.draw()},{help:'Taskus on '+stats.money+' €'+(purse.account().bank?', pangakontol '+card()+' €':'')+'.'}),
    pile,actions(go),own,buying&&till.most?note('Täna võid kaotada veel kuni '+till.left+' €. Siis paneb kassa su jaoks pausi.'):null
  ]
}
export function openCashier(c){
  here=c;releaseMouse();win??=windowFrame({id:'kassa',title:'Kassa',tabs:[['osta','Osta žetoone'],['tagasi','Vaheta tagasi']],draw});win.win.at='osta';win.win.open()
}
async function change(buying){
  if(busy||!amount)return
  busy=true;const n=amount,r=await request(buying?{buy:n,from:way}:{sell:n,to:way});busy=false
  if(!w.game||w.game.id!=='kasiino')return
  if(!r.ok){toast(words(r.why,till));if(win?.open)win.win.draw();return}
  win?.win.shut();amount=0
  begin(buying?r.bought:r.sold,buying);toast(r.kept?'Kassapidaja: „'+words('cap')+'“':say(cashierLines[buying?'buy':'sell']))
}
// ---- The moment: chips over the counter while the camera looks there.
function begin(n,buying){
  stop();const c=here||counters[0],piles=chipPiles(w.root,48);moment={c,n,buying,piles,t:0};click(Math.min(8,2+n/50),.55)
}
function stop(){moment?.piles.free();moment=null}
export const paying=()=>!!moment
export function tickCashier(dt){
  hud()
  if(win?.open&&!here)win.win.shut()
  if(!moment)return
  const m=moment;m.t+=dt;if(m.t>LAST||m.t>.8&&p.moving)return stop()
  const {from,to}=m.c,k=Math.min(1,Math.max(0,(m.t-.45)/.75)),e=k*k*(3-2*k),u=m.buying?e:1-e,gone=m.t>2.3&&m.buying?Math.min(1,(m.t-2.3)/.5):0
  m.piles.begin();if(gone<1&&!(m.buying?m.t<.2:m.t>2.5))m.piles.stack(from[0]+(to[0]-from[0])*u,from[1]+gone*.12,from[2]+(to[2]-from[2])*u,m.n,{split:10,size:1.35,a:from[0]===to[0]?0:Math.PI/2});m.piles.end()
}
const want=new T.Matrix4(),q=new T.Quaternion(),eye=new T.Vector3(),look=new T.Vector3(),up=new T.Vector3(0,1,0)
// k: 0 the player's own camera, 1 the one at eye looking at look.
export function aim(camera,from,to,k){eye.fromArray(from);look.fromArray(to);q.setFromRotationMatrix(want.lookAt(eye,look,up));camera.position.lerp(eye,k);camera.quaternion.slerp(q,k)}
export function viewCashier(camera){
  if(!moment)return false
  const k=Math.min(1,moment.t/.4,Math.max(0,(LAST-moment.t)/.5));aim(camera,moment.c.eye,moment.c.look,k*k*(3-2*k));return true
}
// ---- How many chips one has, under the money.
function hud(){
  const text=till.known?String(shownChips()):''
  if(!badge){badge=document.createElement('div');badge.id='chips';badge.lang='et';badge.style.cssText='display:flex;justify-content:flex-end;align-items:center;gap:6px;font-size:clamp(20px,1.9vw,30px);line-height:1.2;font-weight:1000;color:#ffca28;-webkit-text-stroke:4px #172233;paint-order:stroke fill';document.getElementById('cash').after(badge)}
  if(text===shown)return
  shown=text;badge.hidden=!text;badge.style.display=text?'flex':'none';badge.setAttribute('aria-label',text+' € žetoonides');badge.innerHTML=chipSvg(100,24,false)+'<span></span>';badge.lastChild.textContent=text
}
export function leaveCashier(){stop();if(win){if(win.open)win.close();win.remove();win=null}badge?.remove();badge=null;shown='';here=null;busy=false}
