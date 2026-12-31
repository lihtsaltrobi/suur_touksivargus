// B2255: the market of goods on the page: "Kaubaturg" in the app Äri (business.js), what a firm's own window says about where its goods are cheaper
// (supply), and a catch or a part kept instead of sold at once. Prices and sums are in market-goods-rules.js, the server is server/goods.mjs. The
// page only asks; an act carries a mark of its own, kept until it is answered and sent again after a break in the line, so that it counts once.
import {goods,goodKeys,R,firms,mine,ownMost,takes,fade,cityBuys,citySells,levels,quote,fee,worth,say,count,garden} from './market-goods-rules.js'
import {spell} from './business-rules.js'
import {others,redraw,looking,show as open,go} from './business.js'
import {actions,segmented,card,heading,text,note,figure,facts,row,list,empty,keyed,button} from './phone-ui.js'
import {produce} from './farm-trade-rules.js'
import {takeHere} from './farm-trade.js'
import {earn} from './earn.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onSetup,onUi,testApi,net,stats,phoneApp} from './game.js'

export let view=null
let gotOn=null,gotAt=0,asked=0,waiting=null,tab='kala',n=10,level=1,to=mine,kept=[],told=-1
const now=()=>net.now(),mark=()=>'k'+Math.random().toString(36).slice(2,10)+Date.now().toString(36)
export function load(force){
  if(!net?.online||now()<asked||!force&&gotOn===net.id&&now()-gotAt<20e3)return
  asked=now()+(force?400:5000);net.send({kaup:{view:true}})
}
export function send(op,o={},then){
  if(!net?.online)return toast('Pole ühendust')
  if(waiting&&now()<waiting.until)return
  waiting={o:{op,key:mark(),...o},until:now()+4000,tries:0,then};net.send({kaup:waiting.o});redraw()
}
function again(){
  for(const q of parts)if(net.online&&now()>=q.until){q.until=now()+4000;net.send({kaup:{part:q.euros,key:q.key}})}
  if(!waiting||now()<waiting.until||!net.online)return
  if(++waiting.tries>3){waiting=null;toast('Server ei vasta');return redraw()}
  waiting.until=now()+4000;net.send({kaup:waiting.o})
}
// ---- A part from Kapajev kept for the market (kapajev.js): asked of the server until it answers, as it alone knows whether it was counted. What it
// will not take (the store or the hour is full) is paid as before. True when it is on its way.
const parts=[]
export const keeps=g=>kept.includes(g)
export function keepPart(euros){
  if(!keeps('osa')||!net?.online)return false
  const q={euros,key:mark(),until:now()+4000};parts.push(q);net.send({kaup:{part:euros,key:q.key}});return true
}
// ---- What comes.
const where=at=>at===mine?'':' · '+(view?.at?.[at]?.name||firms[at]?.name||'')
const newsText=q=>q.did==='muudud'?['Müüdud: '+count(q.g,q.n)+' '+goods[q.g].name.toLowerCase(),'+'+say(q.cents)+where(q.at)]:q.did==='saadud'?['Ostetud: '+count(q.g,q.n)+' '+goods[q.g].name.toLowerCase(),say(q.cents)+where(q.at)]
  :[(q.side==='sell'?'Pakkumise':'Soovi')+' aeg sai läbi',count(q.g,q.n)+' '+goods[q.g].name.toLowerCase()+(q.side==='sell'?' on tagasi':': raha on tagasi')]
const said={ost:m=>'Ostetud: '+count(m.g,m.n)+' · '+say(m.cents),muuk:m=>'Müüdud: '+count(m.g,m.n)+' · +'+say(m.cents),
  pakkumine:m=>m.left?m.left<m.n?count(m.g,m.n-m.left)+' müüdud kohe, '+m.left+' on müügis':'Müügis: '+count(m.g,m.n):'Kõik müüdud · +'+say(m.cents),
  soov:m=>m.left?m.left<m.n?count(m.g,m.n-m.left)+' ostetud kohe, '+m.left+' jäi ootama':'Soov on üleval: '+count(m.g,m.n):'Kõik ostetud · '+say(m.cents),
  tagasi:m=>m.side==='sell'?'Kaup on tagasi':'Raha on tagasi',viidud:m=>count(m.g,m.n)+' '+firms[m.at].to,toodud:m=>'+'+count(m.g,m.n)+' köögivilja',hoia:m=>m.on?'Jääb sulle, müüd siis, kui tahad':'Müüakse jälle kohe'}
function receive(m){
  const own=waiting&&m.key===waiting.o.key
  if(m.keep)kept=m.keep
  if(m.part!==undefined){
    const i=parts.findIndex(q=>q.key===m.part);if(i<0)return
    const [q]=parts.splice(i,1);if(m.no){earn(stats,q.euros,'kapajev');toast('+€'+q.euros+' · hoiukoht on täis')}else toast(m.n?'+'+count('osa',m.n)+' kaubaturule':'Osa kaubaturule');load(true);return
  }
  if(m.view){
    view=m.view;gotOn=net.id;gotAt=now();kept=view.keep
    const fresh=view.notes.filter(q=>!q.seen&&q.n>told);if(view.notes.length)told=Math.max(told,view.notes[0].n)
    if(fresh.length&&looking('kaup')&&tab==='minu')seen()
    else if(fresh.length){const [a,b]=newsText(fresh[0]);sound.ping();toast(a+' · '+b+(fresh.length>1?' · ja veel '+(fresh.length-1):''));phoneApp?.mark('firma',1)}
  }
  if(m.fresh)load(true)
  if(m.error)toast(m.error)
  if(m.did){sound.ping();if(m.took)takeHere(m.took.k,m.took.n);if(said[m.did])toast(said[m.did](m))}
  if(own){const f=waiting.then;waiting=null;if(!m.error)f?.(m)}
  redraw()
}
function seen(){const q=view?.notes[0];if(q&&view.notes.some(q=>!q.seen)){net.send({kaup:{seen:q.n}});for(const q of view.notes)q.seen=true}}

// ---- The page.
const v=g=>fade(view.goods[g].v,now()-gotAt),G=g=>view.goods[g],busy=()=>!!waiting
const btn=(k,t,fn,kind='')=>keyed(go(t,fn,kind,undefined,busy()),k)
const best=(g,up)=>(up?G(g).offers:G(g).wishes)[0]?.[0]
// What n of g cost just now, and from whom.
const costOf=(g,k)=>quote(g,G(g).offers,v(g),k,true),brings=(g,k)=>quote(g,G(g).wishes,v(g),k,false)
const from=q=>q.players?q.city?q.players+' mängijatelt, '+q.city+' linnast':'mängijatelt':'linnast',into=q=>q.players?q.city?q.players+' mängijatele, '+q.city+' linnale':'mängijatele':'linnale'
const places=g=>[mine,...Object.keys(view.at).filter(id=>takes(id,g))],placeName=id=>id===mine?'Endale':view.at[id].name
const heap=g=>view.at.jaatmed?.heap?.[g]||0
const amounts=(most,have)=>[...new Set([1,5,10,25,50,100,250].filter(k=>k<=Math.max(10,most)).concat(have||[]))].sort((a,b)=>a-b)
function page(g){
  const q=G(g),d=goods[g],have=q.have,ph=heap(g),out=[],own=places(g);if(!own.includes(to))to=own[1]||mine
  const at=view.at[to],room=to===mine?ownMost(g)-have:Math.floor(takes(to,g)-(at.stock[g]||0)),opts=amounts(Math.max(have,ph,Math.min(room,250)),have||ph);if(!opts.includes(n))n=opts.at(-1)<n?opts.at(-1):10
  const c=levels(g)[level],sum=c*n
  out.push(card(figure(d.name,have+' '+(have===1?d.unit:d.many),d.line),facts(['Linn ostab',say(cityBuys(g,v(g)))],['Linn müüb',say(citySells(g,v(g)))],['Mängijad müüvad',best(g,true)?'alates '+say(best(g,true)):'praegu ei müü'],['Mängijad soovivad',best(g,false)?'kuni '+say(best(g,false)):'soove ei ole'])))
  if(g==='kala'||g==='osa')out.push(card(text(g==='kala'?'Kui saad kala:':'Kui saad Kapajevi juures osa lahti:'),keyed(segmented([{id:false,text:'Müü kohe'},{id:true,text:'Jäta endale'}],kept.includes(g),on=>{if(on!==kept.includes(g))send('keep',{g,on})},{label:'Mis saagist saab'}),'hoia'),kept.includes(g)&&note('Teised mängijad maksavad rohkem kui kohe müües, linn vähem.')))
  if(g==='aed'){const l=garden.filter(k=>view.farm?.[k]);out.push(l.length?card(text('Lapitalust sinu käes:'),...l.map(k=>btn('too-'+k,'Too turule '+view.farm[k]+' × '+produce[k].name.toLowerCase(),()=>send('bring',{k,n:Math.min(99,view.farm[k])})))):note('Köögivilja kasvatad Lapitalus. Siit saad saagi turule tuua.'))}
  out.push(heading('Kui palju?'),keyed(segmented(opts.map(k=>({id:k,text:k===(have||ph)?'kõik '+k:String(k)})),n,k=>{n=k;redraw()},{label:'Kogus',wrap:true}),'kogus'),
    keyed(segmented(levels(g).map((c,i)=>({id:i,text:say(c),sub:['odav','keskmine','kallis'][i]})),level,i=>{level=i;redraw()},{label:'Sinu hind'}),'hind'))
  // Selling.
  if(have>0||ph>0){
    const k=Math.min(n,have),get=k&&brings(g,k),here=ph>0&&(have<n||g==='raud'&&ph>=have),m=Math.min(n,here?ph:have)
    out.push(heading('Müü'),card(k>0&&btn('muu','Müü '+k+' kohe · saad '+say(get.cents),()=>send('sell',{g,n:k,least:get.cents}),'go'),k>0&&note('Läheb '+into(get)+'.'),
      m>0&&btn('paku','Pane '+m+' müüki · '+say(c)+' '+d.unit,()=>send('offer',{g,n:m,cents:c,...here&&{at:'jaatmed'}})),m>0&&note((here?'Jäätmefirma hunnikust. ':'')+'Kui kõik ostetakse, saad '+say(c*m-fee(c*m))+'. Turu osa on '+Math.round(R.fee*100)+'%.')))
  }
  // Buying.
  const k=Math.min(n,Math.max(0,room)),pay=k&&costOf(g,k)
  out.push(heading('Osta'),card(own.length>1&&keyed(segmented(own.map(id=>({id,text:placeName(id)})),to,id=>{to=id;redraw()},{label:'Kellele'}),'kellele'),
    to!==mine&&note('Laos '+(at.stock[g]||0)+' / '+takes(to,g)+'. Maksab äri kassa: '+say(at.till)+'.'),
    ...k>0?[btn('osta','Osta '+k+' kohe · '+say(pay.cents),()=>send('buy',{g,n:k,at:to,most:pay.cents})),note('Tuleb '+from(pay)+'.'+(to!==mine&&pay.city?' Linnast ostab äri puuduva ka ise ja odavamalt.':'')),
      btn('soovi','Soovi '+k+' · '+say(c)+' '+d.unit,()=>send('wish',{g,n:k,at:to,cents:c})),note('Kõrvale läheb '+say(c*k)+'. Kui keegi '+R.lasts/864e5+' päeva jooksul ei müü, saad raha tagasi.')]:[note('Rohkem ei mahu.')],
    to!==mine&&have>0&&k>0&&btn('vii','Vii '+Math.min(k,have)+' '+firms[to].to,()=>send('carry',{g,n:Math.min(k,have),at:to})),
    to==='yard'&&ph>0&&k>0&&btn('veda','Too hunnikust '+Math.min(k,ph)+' kilo',()=>send('carry',{g,n:Math.min(k,ph),at:to,from:'jaatmed'}))))
  void sum;return out
}
function own(){
  const b=view.box,wait=b.city+b.sold+b.back,l=view.orders
  seen()
  return [...wait>=1?[card(figure('Ootab turu kassas',say(wait),'Täis eurod tulevad ise taskusse'),b.city+b.sold>=100&&note('Tunnis saab kaubaga teenida piiratud summa. Ülejäänu tuleb hiljem.'))]:[],
    heading('Üleval',l.length+' / '+R.orders),...l.length?l.map(o=>card(facts([(o.side==='sell'?'Müügis: ':'Soovid: ')+goods[o.g].name.toLowerCase()+where(o.at),o.qty+(o.qty<o.was?' / '+o.was:'')+' · '+say(o.cents)],['Aega',spell(Math.max(0,o.until-now()))]),btn('tagasi-'+o.n,o.side==='sell'?'Võta kaup tagasi':'Võta raha tagasi · '+say(o.qty*o.cents),()=>send('cancel',{n:o.n})))):[note('Sul ei ole midagi müügis ega soovis.')],
    heading('Uudised'),view.notes.length?list(...view.notes.map(q=>{const [a,b]=newsText(q);return row({lead:q.did==='muudud'?'in':q.did==='saadud'?'kaup':'back',title:a,sub:b})})):note('Siia tuleb teade, kui keegi sinuga kaupa teeb.')]
}
const short={kala:'Kala',aed:'Köögivili',osa:'Autoosad',raud:'Metall',minu:'Minu'}
others.push({id:'kaup',market:true,name:'Kaubaturg',icon:'kaup',mine:()=>false,back(){load(true)},
  key:()=>JSON.stringify([tab,n,level,to,busy(),view,kept,Math.floor(now()/60e3)]),
  brief(){const l=view?.orders.length,have=view&&goodKeys.reduce((s,g)=>s+G(g).have,0);return {price:0,where:l?'Üleval '+l+(l===1?' pakkumine või soov':' pakkumist ja soovi'):have?'Sul on '+have+' ühikut kaupa':'Kala, köögivili, autoosad ja metall'}},
  draw:()=>!view?[empty('kaup','Küsin serverilt…')]:[keyed(segmented([...goodKeys,'minu'].map(id=>({id,text:short[id]+(id==='minu'&&view.notes.some(q=>!q.seen)?' •':'')})),tab,t=>{tab=t;redraw(true)},{label:'Kaup',wrap:true}),'kaubad'),...tab==='minu'?own():page(tab)].flat().filter(Boolean)})
export function showMarket(g,at){if(g){tab=g;if(at)to=at}open(undefined,'kaup');redraw(true)}

// ---- In a firm's own window: its stock, and where the goods it uses are cheaper just now.
export function supply(at,saves){
  load();if(!view?.at?.[at])return []
  return [heading('Oma kaup','odavam kui linnast'),...Object.keys(firms[at].takes).map(g=>{
    const d=goods[g],have=view.at[at].stock[g]||0,room=Math.floor(takes(at,g)-have),rows=G(g).offers,cheap=rows.reduce((s,q)=>s+q[1],0),k=Math.min(room,cheap,g==='raud'?200:20),q=k>0&&costOf(g,k),mineHas=Math.min(G(g).have,room)
    return card(facts([d.name+' laos',have+' / '+takes(at,g)],['Praegu odavaim',cheap?'mängijalt '+say(rows[0][0]):'linnast, äri ostab ise']),
      q&&btn('varu-'+g,'Osta '+k+' · '+say(q.cents),()=>send('buy',{g,n:k,at,most:q.cents})),q&&note('Säästad '+say(k*worth(g)-q.cents)+'. '+(saves[g]||'')),
      !cheap&&note((saves[g]||'')+' Mängijad praegu ei müü. Pane soov üles, siis tuleb kaup ise.'),
      actions(mineHas>0&&btn('vii-'+g,'Too enda kaubast '+mineHas,()=>send('carry',{g,n:mineHas,at})),keyed(button('Kaubaturg',()=>showMarket(g,at),'','kaup'),'turg-'+g)))
  })]
}
onSetup(()=>{net.onKaup=receive})
let next=0
onUi(620.97,()=>{const t=performance.now();if(t<next)return;next=t+1000;if(!net?.online)return;if(looking('kaup'))load();again()})
testApi({goods:{get view(){return view},get waiting(){return waiting},get kept(){return kept},get parts(){return parts},send,load,show:showMarket,keepPart,set(o){if(o.tab)tab=o.tab;if(o.n)n=o.n;if(o.to)to=o.to;redraw()}}})
