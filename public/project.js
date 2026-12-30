// B2090: the big shared projects on the page: what stands on the two plots (everybody is told: {project:{sites}}, server/msg/project.mjs), one's
// own part of it, and their pages in the app "Äri" (business.js). The rules are in project-rules.js, the plots in the city in project-site.js.
// The page only asks; an act carries a mark of its own, kept until it is answered and sent again after a break in the line, so that it counts once.
import {R,kinds,ids,facts as oddsOf,demand,stageAt,voteOf,riskOf,spotOf,partOf,lastsOf,rents,dayOf,H} from './project-rules.js'
import {spell,nameMost,firmName} from './business-rules.js'
import {others,redraw,looking,go as goOf,cardPays,way,show as open} from './business.js'
import {funds} from './pay-rules.js'
import {capOf} from './earn-rules.js'
import {actions,segmented,field,input,euros,inline,card,heading,text,note,figure,facts,bar,row,list,empty,button,label,keyed} from './phone-ui.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onSetup,onUi,testApi,net,stats,phoneApp} from './game.js'

export let sites=[],mine=null
export const changed=[] // project-site.js: fn() when the state is new
export const siteOf=id=>sites.find(s=>s.kind===id)||null,now=()=>net.now()
export const holds=id=>!!mine?.parts[id]
let gotOn=null,asked=0,waiting=null,tab='tower'
const keep={}
export function load(force){
  if(!net?.online||!force&&(gotOn===net.id||now()<asked))return
  asked=now()+5000;net.send({project:{view:true}})
}
const mark=()=>'p'+Math.random().toString(36).slice(2,10)+Date.now().toString(36),busy=()=>!!waiting
export function send(op,o={},then){
  if(!net?.online)return toast('Pole ühendust')
  if(waiting&&now()<waiting.until)return
  waiting={o:{op,key:mark(),...o},until:now()+4000,tries:0,then};net.send({project:waiting.o});redraw()
}
function again(){
  if(!waiting||now()<waiting.until||!net.online)return
  if(++waiting.tries>3){waiting=null;toast('Server ei vasta');return redraw()}
  waiting.until=now()+4000;net.send({project:waiting.o})
}
const eur=n=>'€'+Math.round(n).toLocaleString('et-EE'),cent=c=>'€'+(c/100).toLocaleString('et-EE',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2}),per=n=>(Math.round(n*10)/10).toLocaleString('et-EE')+' %'
const long=ms=>ms>10*H?Math.round(ms/H)+' h':spell(ms)
const said={put:m=>'€'+m.n.toLocaleString('et-EE')+' on projektis',vote:()=>'Hääl on antud',visit:()=>'Ehitus on üle vaadatud. Oht on väiksem.',take:m=>eur(m.n)+' on sinu käes'}
// What an owner hears when the clock has brought something: [title, text], or null.
export function newsOf(was,s){
  if(!was||was.run!==s.run)return was?.run&&!s.phase&&s.last?s.last.ended==='back'?[s.last.name+' jäi ära','Raha ei tulnud kokku. Sinu osa on tagasi']:[s.last.name+' on läbi','Krunt on jälle vaba']:null
  if(!s.phase)return null
  const k=kinds[s.kind],l=s.log.at(-1)
  if(s.log.length>was.log.length){const g=k.stages.find(g=>g.id===l.id);return l.bad?[g.options[l.pick].trouble,'See maksis '+eur(l.cost/100)]:[g.name+' on valmis',s.phase==='wait'?'Avamine on kell '+R.open:'Uus etapp algas: '+k.stages[stageAt(k,s)].name]}
  if(s.phase!==was.phase)return s.phase==='permit'?[s.name+' saab alguse','Raha on koos']:s.phase==='earn'?[s.name+' on avatud',demand[s.rate].name]:s.phase==='down'?[s.name+' on müüdud',eur(s.sold/100)+' jagati osanikele']:null
  return s.day>was.day?[s.name,'Päeva tulu jagati osanikele']:null
}
function receive(m){
  const own=waiting&&(m.did===waiting.o.op||m.error)
  if(m.sites){
    const old=sites;sites=m.sites
    if(!m.did)for(const s of sites)if(holds(s.kind)){const n=newsOf(old.find(q=>q.kind===s.kind),s);if(n){sound.ping();toast(n[0]+' · '+n[1]);if(!looking('project'))phoneApp?.mark('firma',1);if(!m.mine)load(true)}}
  }
  if(m.mine){mine=m.mine;gotOn=net.id}
  if(m.error)toast(m.error)
  if(m.did){sound.ping();if(said[m.did])toast(said[m.did](m))}
  if(own||waiting&&m.mine&&!m.did&&!m.error&&waiting.tries){const f=waiting.then;waiting=null;if(!m.error)f?.(m)}
  for(const f of changed)f(m)
  redraw()
}

// ---- The pages.
const go=(t,fn,kind='go',ic)=>goOf(t,fn,kind,ic,busy())
const lead=k=>button('Juhata kohale',()=>{const s=siteOf(k.id);way(s?.name||k.name,spotOf(k,s?.phase));toast('Kaardil: '+(s?.name||k.name))},'','route')
// What a choice costs and risks, in words. n: looks round the site that already lowered the risk.
function optionLine(k,key,o,n=0){
  if(key==='rent')return o.line+' Üür on '+(o.pay>1?per((o.pay-1)*100)+' kallim.':'tavaline.')+' Väike huvi: '+per(o.odds[0]*100)+', suur huvi: '+per(o.odds[2]*100)+'.'
  if(key==='sale')return o.line+' '+o.price.map(c=>eur(k.goal*c/10000)).join(' või ')+'.'
  return o.line+' '+(o.cost?'Maksab '+eur(k.goal*o.cost/10000)+'. ':'')+'Oht '+per(riskOf(o,n)*100)+': '+o.trouble.toLowerCase()+', kahju '+eur(k.goal*o.loss/10000)+'.'+(o.gain?' Kui hästi läheb, on tulu '+per(o.gain/100)+' suurem.':'')
}
function voteCard(k,s){
  const v=voteOf(k,s);if(!v||s.vote!==v.key)return []
  const my=mine?.parts[k.id],voted=my?.vote
  return [heading(v.ask,'veel '+long(s.until-now())),list(...v.options.map((o,i)=>{
    const e=row({title:o.name,sub:optionLine(k,v.key,o),value:voted===i?'sinu hääl':per(s.count?.[i]||0),cls:voted===i?'on':'',fn:my?()=>send('vote',{kind:k.id,vote:v.key,i}):undefined});if(my)e.setAttribute('aria-pressed',voted===i);return keyed(e,'v'+i)
  })),note(my?'Hääl kaalub nii palju kui sinu osa. Kui keegi ei hääleta, jääb esimene valik.':'Hääletavad osanikud.')]
}
// Written before one puts money in: what can go wrong, how likely, the most one can lose. n: the euros one thinks of.
function riskCards(k,n){
  const f=oddsOf(k.id),of=c=>eur(n*c/10000)
  return [heading('Kui paned '+eur(n)),card(facts(['Keskmiselt saad tagasi',of(f.safe.mean)],['Kõige parem lõpp',of(f.best)],['Kõige halvem lõpp',of(f.worst)]),
      text('Sajast projektist lõpeb miinusega '+Math.round(f.safe.lose*100)+', julgete valikutega '+Math.round(f.bold.lose*100)+'. Rohkem kui '+of(10000-f.worst)+' sa kaotada ei saa.'),
      note('Raha on kinni kuni '+lastsOf(k)+' päeva. Vahepeal seda välja võtta ei saa.')),
    heading('Mis võib valesti minna'),card(facts(...k.stages.map(g=>[g.options[0].trouble,per(g.options[0].risk*100)+' · '+of(g.options[0].loss)]),['Üürnikke on vähe',per(rents[0].odds[0]*100)+' · '+of(k.days*k.income*(1-demand[0].times))]),
      note('Iga rea lõpus on, kui tõenäoline see on ja mida see sulle maksab. Julgem valik on ohtlikum. Täringut veeretab server.'))]
}
function joinCards(k,s){
  const left=k.goal-(s.raised||0);if(left<=0)return [note('Kogu raha on koos. Uusi osanikke enam ei võeta.')]
  const least=Math.min(k.least,left),n=keep[k.id]??=euros('Summa',String(least)),sum=()=>Math.floor(+n.input.value)||0,set=v=>{n.input.value=String(Math.min(v,left));fresh()}
  const name=s.phase?null:keep['name'+k.id]??=input({maxLength:nameMost,value:k.first},'Projekti nimi'),v=()=>Math.max(least,Math.min(left,sum()))
  const put=()=>{
    const m=sum();if(m<least)return toast('Väikseim osa on '+eur(least));if(m>left)return toast('Puudu on veel '+eur(left));if(funds(stats)<m)return toast('Raha ei jätku · vaja '+eur(m))
    const title=name?firmName(name.value):undefined;if(name&&!title)return toast('Nimi: 3–20 tähte või numbrit')
    send('put',{kind:k.id,n:m,run:s.run??null,name:title,card:cardPays(m)||undefined},()=>{delete keep[k.id];redraw(true)})
  }
  // The words follow the sum while it is written; the page is not drawn anew, or the press that ends the writing would be lost.
  const share=()=>eur(v())+' on '+per(v()/k.goal*100)+' projektist. Sama osa saad igast tulust ja kannad igast kahjust.',ask=()=>(s.phase?'Pane ':'Alusta · ')+eur(v())
  const about=note(share()),b=go(ask(),put);let risks=riskCards(k,v())
  function fresh(){const l=riskCards(k,v());risks.forEach((e,i)=>e.replaceWith(l[i]));risks=l;about.textContent=share();if(!busy())label(b,ask())}
  n.input.oninput=fresh
  return [...risks,heading(s.phase?mine?.parts[k.id]?'Pane juurde':'Tule osanikuks':'Alusta projekti'),card(name&&field('Nimi hoone seinal',name),field('Sinu osa',n.box),
    actions(...[least,1000,5000].filter((q,i,l)=>q<=left&&l.indexOf(q)===i).map(q=>button(eur(q),()=>set(q),''))),
    about,b)]
}
const dot={permit:'news',pit:'drop',frame:'city',facade:'house'}
function steps(k,s){
  const i=stageAt(k,s)
  return list(...k.stages.map((g,j)=>{
    const l=s.log.find(q=>q.id===g.id),o=g.options[s.picks[g.id]||0]
    return row({lead:dot[g.id],title:g.name,sub:l?o.name+(l.bad?'. '+o.trouble+'.':''):j===i?o.name+'. Oht '+per(riskOf(o,s.visits)*100)+': '+o.trouble.toLowerCase()+'.':'',value:l?l.cost?'−'+eur(l.cost/100):'korras':j===i?long(s.until-now()):''})
  }))
}
function partCard(k,s){
  const my=mine?.parts[k.id];if(!my)return []
  const whole=s.phase==='raise'?s.raised:k.goal
  return [heading('Sinu osa'),card(facts(['Panid sisse',eur(my.put)],['Osa projektist',per(my.put/k.goal*100)],my.got>0&&['Tagasi tulnud',cent(my.got)])),
    list(...my.with.map(q=>row({title:q.me?'Sina':q.name,value:per(q.put/whole*100)})),...whole>s.raised?[row({title:'Linna fond',sub:'Katab, mis osanikel puudu jäi. Ei hääleta.',value:per((whole-s.raised)/whole*100)})]:[])]
}
function page(k){
  const s=siteOf(k.id);if(!s||!mine)return [empty('firma','Küsin serverilt…')]
  const i=stageAt(k,s),my=mine.parts[k.id]
  if(!s.phase)return [card(figure(k.name,'osa alates '+eur(k.least),k.where),text(k.line),facts(['Kogu projekt',eur(k.goal)],['Kestab kuni',lastsOf(k)+' päeva']),lead(k)),
    s.last&&card(text('Viimati seisis siin '+s.last.name+'. '+(s.last.ended==='back'?'Raha ei tulnud kokku ja kõik said oma osa tagasi.':'Osanikud said €100 kohta tagasi '+cent(Math.round(s.last.back*100/k.goal))+'.'))),...joinCards(k,s)].filter(Boolean)
  const head=(title,sub,...more)=>card(figure(s.name,title,sub),...more)
  if(s.phase==='raise')return [head(eur(s.raised)+' / '+eur(k.goal),k.where,bar(s.raised/k.goal),facts(['Osanikke',String(s.holders)],['Aega veel',long(s.until-now())]),
      note(s.raised<k.goal*R.part?'Osanikud peavad ise koguma '+eur(k.goal*R.part)+'. Muidu saavad kõik oma raha tagasi.':'Piisavalt on koos. Kui midagi jääb puudu, paneb selle linna fond.'),lead(k)),...voteCard(k,s),...partCard(k,s),...joinCards(k,s)]
  if(i>=0){
    const today=s.visitDay===dayOf(now()),full=s.visits>=R.most
    return [head(k.stages[i].name,k.where,bar(partOf(s,now())),lead(k)),steps(k,s),my&&note(full?'See etapp on üle vaadatud.':today?'Täna vaatas ehituse üle '+s.visitor+'.':'Mine väravasse ja vaata ehitus üle. Siis jääb ohust alles '+per(R.visit*100)+'. Seda saab teha kord päevas.'),...voteCard(k,s),...partCard(k,s)].filter(Boolean)
  }
  if(s.phase==='wait')return [head('Avamine kell '+R.open,k.where,text(now()<s.openAt?'Uksed avatakse '+long(s.openAt-now())+' pärast. Tule vaatama!':'Lint ootab. Osanik, kes on kohal, lõikab selle läbi.'),note('Kui osanik lõikab lindi, on esimese päeva tulu '+per(R.first/100)+' suurem.'),lead(k)),steps(k,s),...partCard(k,s)]
  if(s.phase==='earn')return [head('Päev '+(s.day+1)+' / '+k.days,demand[s.rate].name,bar(partOf(s,now())),facts(['Ehitusest jäi üle',eur(s.reserve/100)],['Tulu seni',eur(s.income/100)],['Järgmine tulu',long(s.until-now())+' pärast']),lead(k)),...voteCard(k,s),...partCard(k,s)]
  return [head('Müüdud',eur(s.sold/100),text('Hoone võetakse lahti ja viiakse minema. Krunt on vaba '+long(s.until-now())+' pärast.')),...partCard(k,s)]
}
function purse(){
  if(!mine)return [empty('firma','Küsin serverilt…')]
  const n=keep.take??=euros('Summa',''),sum=()=>Math.floor(+n.input.value)||0
  return [card(figure('Projektidest tulnud',cent(mine.cents),'Siia tuleb sinu osa igast projektist'),mine.cents>=100&&inline(n.box,go('Võta välja',()=>sum()?send('take',{n:sum()},()=>{n.input.value='';redraw()}):toast('Kirjuta summa'),'')),
      mine.cents>=100&&go('Võta kõik · '+eur(Math.floor(mine.cents/100)),()=>send('take',{n:Math.floor(mine.cents/100)})),
      note('Oma raha saad tagasi piiranguta, kasumit kuni €'+capOf('project').hour+' tunnis. Raha ootab sind, ka siis, kui kaua ei mängi.')),
    ...mine.past.length?[heading('Lõppenud projektid'),list(...mine.past.map(q=>row({lead:q.got>=q.put*100?'in':'out',title:q.name,sub:q.how==='back'?'Jäi ära':'Panid '+eur(q.put),value:cent(q.got)})))]:[]]
}
const call=()=>sites.some(s=>s.vote&&holds(s.kind)&&mine.parts[s.kind].vote==null)
others.push({id:'project',name:'Suured projektid',icon:'city',mine:()=>!!mine&&(!!Object.keys(mine.parts).length||mine.cents>=100),
  key:()=>JSON.stringify([tab,sites,mine,Math.floor(now()/60e3)]),back(){load(true);const own=ids.find(holds);if(own&&!holds(tab))tab=own},
  brief(){
    const l=sites.filter(s=>holds(s.kind))
    if(!l.length&&!(mine?.cents>=100))return {price:0,where:'Torn või sadam koos teistega. Osa alates '+eur(Math.min(...ids.map(k=>kinds[k].least)))}
    const word=s=>s.name+': '+(s.phase==='raise'?'kogub raha':s.phase==='wait'?'avamine kell '+R.open:s.phase==='earn'?'teenib':s.phase==='down'?'on müüdud':kinds[s.kind].stages[stageAt(kinds[s.kind],s)].name.toLowerCase())
    return {name:'Suured projektid',line:l.map(word).join(' · ')||'Raha ootab sind',till:mine?.cents||0,call:call()}
  },
  draw:()=>[segmented([...ids.map(id=>({id,text:kinds[id].name})),{id:'money',text:'Raha'}],tab,t=>{tab=t;redraw(true)},{label:'Vaade'}),...tab==='money'?purse():page(kinds[tab])].flat().filter(Boolean)})
export function show(id){open(undefined,'project');tab=id;redraw(true)} // opening it goes to one's own first (back)
onSetup(()=>{net.onProject=receive;if(net.project)receive(net.project)})
let next=0
onUi(620.96,()=>{const t=performance.now();if(t<next)return;next=t+1000;if(!net?.online)return;load();again()})
testApi({project:{get sites(){return sites},get mine(){return mine},send,load,show,get waiting(){return waiting},hurry:ms=>net.send({project:{hurry:ms}})}})

