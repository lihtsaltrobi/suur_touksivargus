// B2117: the app "Kohver": 30 days of buying cheap and selling dear, played by the server (server/kohver.mjs, kohver-rules.js). The week's
// run has the same prices for everybody and counts once; a practice run may be played as often as one likes.
import {goods,markets,DAYS,START,CREDIT,answers} from './kohver-rules.js'
import * as L from './kohver-lines.js'
import {mount,el,card,text,note,facts,bar,heading,actions,button,list,row,segmented,redraw,keyed,empty} from './phone-ui.js'
import {net,onSetup,phoneApp,testApi} from './game.js'
import {ping,blip} from './sound.js'
import {page as turgPage,enter as turgEnter,onDraw} from './turg-app.js' // B2324: the real markets
import {setTab,near} from './turg.js'

let box=null,on=false,me=null,which='week',told='',good='',sent=0,sure=0
const euro=n=>(n<0?'−€':'€')+Math.abs(Math.round(n)).toLocaleString('et-EE')
const fill=(s,o)=>s.replace(/\{(\w)\}/g,(_,k)=>o[k]||''),pick=(a,n)=>a[Math.abs(n)%a.length]
const run=()=>which==='week'?me?.run:me?.practice
const send=o=>net.send({kohver:o}),move=act=>{if(performance.now()-sent<150)return;sent=performance.now();send({in:which,act})}
function heard(m){
  if(m.me)me=m.me
  if(m.error)told=m.error
  else if(m.did==='vastus')told=L.ends[m.end]||''
  else if(m.did==='ost'){told='Ostsid: '+goods[m.g].name+' ×'+m.n+' · '+euro(m.sum);blip()}
  else if(m.did==='muuk'){told='Müüsid: '+goods[m.g].name+' ×'+m.n+' · +'+euro(m.sum);ping()}
  else if(m.did==='maksid')told='Maksid võlast '+euro(m.sum)
  else if(m.did==='laenasid')told=L.lender+' andis '+euro(m.sum)
  else if(m.did)told=''
  if(m.did==='soit'||m.did==='algus')good=''
  draw()
}
const days=n=>n===1?'1 päev':n+' päeva'
function head(s){
  return card(el('b','ph-big',markets[s.at].name),facts(['Päev',s.day+' / '+DAYS],['Raha',euro(s.cash)],['Võlg',euro(s.debt)],s.hid.cash>0&&['Peidikus',euro(s.hid.cash)],['Kohver',s.load+' / '+s.room],['Tervis',s.hp+'%']),bar(s.day/DAYS))
}
function meeting(s){
  const q=s.meet,w=L.meets[q.k],cost={maksa:q.k==='vola'?Math.min(s.cash,q.n):q.cost,osta:q.cost}
  return keyed(card(el('b','ph-big',w.title),text(w.text),q.k==='leid'&&facts(['Pakis',goods[q.g].name+' ×'+q.n]),q.k==='kott'&&facts(['Ruumi juurde',String(q.room)]),
    actions(...answers[q.k].map(a=>{const b=button(w.how[a]+(cost[a]?' · '+euro(cost[a]):''),()=>move({answer:a}));if(cost[a]>s.cash)b.disabled=true;return b}))),'kohtumine')
}
// One good opened: how many to buy or to sell.
function trade(s,g){
  const q=goods[g],p=s.shut===s.day?0:s.board[g],have=s.bag[g]||0,can=p?Math.max(0,Math.floor(Math.min(s.cash/p,(s.room-s.load)/q.size))):0
  const some=(most,verb)=>[...new Set([1,10,Math.floor(most/2),most])].filter(n=>n>0&&n<=most).sort((a,b)=>a-b).map(n=>button(n===most?'Kõik '+n:String(n),()=>move({[verb]:[g,n]}),n===most?'go':''))
  return keyed(card(el('b','ph-big',q.name),text(L.notes[g]),facts(['Hind',p?euro(p):s.shut===s.day?'turg on täna kinni':'täna ei liigu'],['Tavaliselt',euro(q.lo)+' kuni '+euro(q.hi)],['Võtab ruumi',String(q.size)]),
    p&&can>0&&heading('Osta'),p&&can>0&&actions(...some(can,'buy')),p&&have>0&&heading('Müü'),p&&have>0&&actions(...some(have,'sell')),
    markets[s.at].home&&(have>0||s.hid.bag[g]>0)&&actions(have>0&&button('Peida kõik',()=>move({hide:{g,n:have}})),s.hid.bag[g]>0&&button('Võta peidikust '+s.hid.bag[g],()=>move({hide:{g,n:-s.hid.bag[g]}}))),
    actions(button('Tagasi turule',()=>{good='';draw()}))),'kaup'+g)
}
function home(s){
  const part=[1000,5000].filter(n=>n<Math.min(s.cash,s.debt)),all=Math.min(s.cash,s.debt)
  return [heading(L.lender,'võlg kasvab 5% päevas'),card(actions(...part.map(n=>button('Maksa '+euro(n),()=>move({pay:n}))),all>0&&button(all===s.debt?'Maksa kõik':'Maksa '+euro(all),()=>move({pay:all}),'go'),s.debt<CREDIT&&button('Laena '+euro(Math.min(5000,CREDIT-s.debt)),()=>move({borrow:Math.min(5000,CREDIT-s.debt)}))),
    actions(s.cash>0&&button('Peida pool rahast',()=>move({hide:{n:Math.ceil(s.cash/2)}})),s.hid.cash>0&&button('Võta peidikust '+euro(s.hid.cash),()=>move({hide:{n:-s.hid.cash}}))),note('Peidikust ei võta raha ei politsei ega röövel.'))]
}
function play(s){
  if(s.over)return [finish(s)]
  if(s.meet)return [head(s),meeting(s)]
  if(good)return [head(s),told&&note(told),trade(s,good)]
  const names=Object.keys(goods),n=s.day
  return [head(s),told&&note(told),...s.news.map(q=>note(fill(pick(L.events[q.e],n),{g:goods[q.g].name}),q.e==='laev'?'ok':'')),
    heading('Turg',s.shut===s.day?'täna kinni':''),list(...names.map(g=>row({title:goods[g].name,sub:s.bag[g]?'kohvris '+s.bag[g]:null,value:s.board[g]?euro(s.board[g]):'ei liigu',cls:s.board[g]?'':'off',fn:()=>{good=g;told='';draw()}}))),
    s.said.length&&heading('Kuulujutud','osa neist on valed'),...s.said.map(q=>note(fill(pick(L.said[q.e],q.day+q.g.length),{m:markets[q.m].name,g:goods[q.g].name})+' ('+(q.day===s.day?'täna':q.day===s.day+1?'homme':'ülehomme')+')')),
    ...markets[s.at].home?home(s):[],
    heading('Sõida edasi',s.day<DAYS?'jäänud '+days(DAYS-s.day):'viimane päev'),
    s.day<DAYS?actions(...Object.keys(markets).filter(m=>m!==s.at).map(m=>button(markets[m].name,()=>move({go:m})))):actions(button('Lõpeta ja loe raha üle',()=>move({end:true}),'go')),
    s.day<DAYS&&actions(button(Date.now()<sure?'Jah, lõpeta kohe':'Lõpeta mäng',()=>{if(Date.now()<sure){sure=0;return move({end:true})}sure=Date.now()+4000;draw();setTimeout(draw,4100)},'bad'))]
}
const finish=s=>card(el('b','ph-big',euro(s.score)),text(L.finals.find(q=>s.score>=q[0])[1]),facts(['Raha',euro(s.cash+s.hid.cash)],['Võlg',euro(s.debt)],which==='week'&&me.rank&&['Koht sel nädalal',me.rank+'.']))
const table=top=>list(...top.map((r,i)=>row({lead:el('span','ph-rank',i+1),title:r.name,sub:r.you&&'sina',value:euro(r.score),cls:r.you?'on':''})))
const choose=k=>{which=k;good='';told='';if(k==='turg')turgEnter();draw()}
const tabs=()=>segmented([{id:'turg',text:'Turud'},{id:'week',text:'Nädala mäng'},{id:'practice',text:'Harjutus'}],which,choose,{label:'Mis lahti on'})
setTab(choose);onDraw(()=>{if(which==='turg')draw()})
function draw(){
  if(!on||!box)return
  if(which==='turg')return redraw(box,tabs(),...turgPage())
  if(!me)return redraw(box,empty('coin','Kohver on kinni','Kohe avame.'))
  const s=run(),week=which==='week'
  redraw(box,tabs(),
    ...s?play(s):[keyed(card(el('b','ph-big',week?'Nädala mäng':'Harjutus'),text(L.intro),facts(['Alguses',euro(START.cash)],['Võlg',euro(START.debt)],['Aega',days(DAYS)]),
      actions(button(week?'Alusta nädala mängu':'Alusta harjutust',()=>send({start:which}),'go'))),'algus'),note(week?'Nädala mängu saad mängida ühe korra. Kõigil on samad hinnad ja parimad jõuavad tabelisse.':'Harjutuses on iga kord uued hinnad. Tabelisse see ei lähe.'),note('Raha on mängu oma. Sinu päris rahakotti see ei puutu.')],
    s?.over&&!week&&actions(button('Uus harjutus',()=>send({start:'practice'}),'go')),
    ...week&&(!s||s.over)?[heading('Selle nädala tabel'),me.top.length?table(me.top):empty('scores','Keegi pole veel lõpetanud','Ole esimene!'),...me.last.length?[heading('Eelmise nädala parimad'),table(me.last)]:[]]:[])
}
// B2442: the phone has it by a market and while one's thirty days run; whether they do is asked once.
let asked=false
function when(){if(!me&&!asked&&net.online){asked=true;send({look:true})}return near()||!!me?.run||!!me?.practice}
onSetup(()=>{net.onKohver=heard;({box}=mount('kohver','Kohver','kohverApp','Kohver'));phoneApp.addApp('kohver',{title:'Kohver',el:box,when,show:v=>{on=v;if(v){send({look:true});if(which==='turg')turgEnter();draw()}}})})
testApi({kohver:{state:()=>me,which:k=>{which=k;good='';draw()},move,send,open:g=>{good=g;draw()},text:()=>box?.textContent||''}})
