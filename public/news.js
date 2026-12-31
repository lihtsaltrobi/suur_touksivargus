// B1520: the phone's Uudised app, Tõuksi Tõde (news-rules.js). The latest stories come from /news when the
// app opens (and once after joining, for the badge); new ones arrive live over the socket. Newest first, with
// the time since; what this browser has not seen yet shows as a count on the tile and a dot on the phone button.
// B2252: Majandusleht, the paper's second page: the city's money week by week (server/economy-page.mjs, news-money.js).
import {paper,ago,unseen,news} from './news-rules.js'
import {toast} from './hud.js'
import {mount,el,segmented,button,keyed,redraw} from './phone-ui.js'
import {moneyPage} from './news-money.js' // B2252
import {openRich} from './rich-list.js' // B2227
import {paper as gold} from './rich-rules.js'
import {onSetup,onUi,p,net,phoneApp} from './game.js'

const seenKey='news.seen'
const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
let box,list,rich,view='news',pages=[],leaf=0,items=[],seen=0,drawn='',asked=0,wasOnline=false
try{seen=+localStorage.getItem(seenKey)||0}catch{}
const reading=()=>phoneApp.open&&phoneApp.app==='news'
function mark(){
  const u=unseen(items,seen)
  seen=u.seen
  if(reading()&&items.length){seen=Math.max(seen,items[0].id);try{localStorage.setItem(seenKey,String(seen))}catch{}}
  phoneApp.mark('news',reading()?0:unseen(items,seen).count)
}
function take(list){
  const ok=list.filter(i=>Number.isSafeInteger(i?.id)&&typeof i.headline==='string')
  items=ok.sort((a,b)=>b.id-a.id).slice(0,news.keep)
  mark();draw(true)
}
const turn=(v,n=0)=>{view=v;leaf=n;draw(true);box.scrollTop=0}
function load(){
  asked=performance.now()
  fetch('/news').then(r=>r.ok?r.json():null).then(o=>{if(Array.isArray(o?.money))pages=o.money;if(Array.isArray(o?.items))take(o.items)}).catch(()=>{})
}
function draw(force){
  if(!box||!reading())return
  const now=net.now(),key=view+leaf+pages.length+':'+items.map(i=>i.id).join()+':'+Math.floor(now/30000)
  if(!force&&key===drawn)return
  drawn=key
  const head=tag('div','masthead')
  head.append(tag('b','',paper.name),tag('small','',paper.motto+' · '+new Date(now).toLocaleDateString('et-EE',{weekday:'long',day:'numeric',month:'long'})))
  const tabs=segmented([{id:'news',text:'Uudised'},{id:'money',text:'Majandusleht'}],view,id=>turn(id),{label:'Lehekülg'})
  ;[...tabs.children].forEach((b,i)=>keyed(b,'tab'+i))
  if(view==='money'){
    leaf=Math.max(0,Math.min(leaf,pages.length-1))
    const step=(text,n)=>keyed(button(text,()=>turn('money',n)),text)
    redraw(box,head,el('div','pages',tabs),moneyPage(pages[leaf],[pages[leaf+1]&&step('Eelmine nädal',leaf+1),leaf>0&&step('Järgmine nädal',leaf-1)]))
    return
  }
  list.replaceChildren(...items.map(i=>{
    const li=tag('li',i.who&&i.who===p.name?'mine':'')
    li.dataset.kind=i.kind
    li.append(tag('small','meta',(i.section||'Linn')+' · '+ago(i.at,now)),tag('b','',i.headline))
    if(i.body)li.append(tag('p','',i.body))
    return li
  }))
  if(!items.length)list.append(tag('li','sys','Toimetus magab veel. Uudised tulevad varsti.'))
  redraw(box,head,el('div','pages',tabs),el('div','pages',rich),list)
}
function got(m){
  const item=m?.item
  if(!item||!Number.isSafeInteger(item.id)||typeof item.headline!=='string')return
  items=[item,...items.filter(i=>i.id!==item.id&&i.id!==m.drop)].slice(0,news.keep)
  if(item.kind==='money'&&reading())load() // the page it tells of
  mark();draw(true)
  if(item.who&&item.who===p.name&&!reading())toast('📰 '+paper.name+' kirjutab sinust: '+item.headline)
}
onSetup(()=>{
  ({box}=mount('news','Uudised','newsApp',paper.name))
  rich=button('Rikaste edetabel · '+gold.name,()=>{phoneApp.toggle();openRich()});keyed(rich,'rich')
  list=tag('ol','news');list.setAttribute('aria-live','polite')
  phoneApp.addApp('news',{title:'Uudised',el:box,show:on=>{if(on){drawn='';view='news';leaf=0;load();mark();draw(true)}}})
  net.onNews=got
})
// After joining, and after a reconnect, ask once for the stories missed (for the badge).
onUi(459,()=>{
  if(net.online&&!wasOnline&&(!asked||performance.now()-asked>5000))load()
  wasOnline=net.online
  if(reading())draw()
})
