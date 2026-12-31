// B2115: a haulage firm of one's own on the page: what the server tells about it ({veod:{…}}, server/msg/business.mjs) and its page in the
// app "Äri" (business.js): the day, the lines, the lorries and garages, the people and the till. The rules are in haul-firm-rules.js, what it
// shares with the other firms in firm-page.js; how a garage looks is haul-firm-yard.js. It may be founded from anywhere, once driving for
// the forwarding firm (haul.js) has taught enough.
import * as rules from './haul-firm-rules.js'
import {traits,surprises} from './haul-firm-lines.js'
import {dayOf,say,spell} from './business-rules.js'
import {comfyOf,who} from './business-staff.js'
import {fameWord,waiting as caller} from './business-parts.js'
import {way} from './business.js'
import {firmPage} from './firm-page.js'
import {open as openHauls} from './haul.js'
import {cares} from './haul-firm-lines.js'
import {el,segmented,card,heading,text,note,facts,row,bar,actions,button} from './phone-ui.js'
import {toast} from './hud.js'
import {onSetup,testApi,net} from './game.js'

const {R,garages,garageKeys,clients,lorries,prices,byId,townName,lineName,payOf,rivalOf,agrees,fineOf,helpOf,offers,dealAt,tripOf,tripWith,roomOf,dueOn,dayNumber,dayWord,serviceCost,garagePrice,partOf,whereTrip,todo,mayFound,skillWord}=rules
const now=()=>net.now(),day=()=>dayNumber(dayOf(now())),count=(n,one,many)=>n+' '+(n===1?one:many),km=m=>Math.round(m/1000)+' km'
export const firm=firmPage({id:'veod',at:rules.garageAt,rules,mark:'v',visits:true,traits,surprises,look:{colour:5,sign:'kummik'},order:620.95,
  may:()=>mayFound(firm.skill),yet:()=>[card(el('b','ph-big','Enne võõras rool, siis oma firma'),text(firm.skill?skillWord(firm.skill)+'.':'Kogemus tuleb rekka rooli taga.'),bar((firm.skill?.exp||0)/R.skill.exp),
    actions(button('Ava veod',openHauls,'go')),note('Tööd annab Malle Telg. Ta ütleb, et kõik head juhid lähevad lõpuks ära. Halvad ka.'))],
  words:{name:'Veofirma',of:'Firma',to:'garaaži',on:'garaažis',last:'Veod',buy:'Asuta firma',pays:'Siit makstakse kütus, hooldus, palk ja garaaži rent',lost:'Liinid võtavad teised vedajad endale samal päeval.',
    what:'Saad garaaži Muugal ja vana rekka. Võtad juhid tööle ja annad neile liinid teistesse linnadesse. Rekkad sõidavad ka siis, kui sina magad.',
    catch:'Koorem peab minema õigel päeval, muidu tuleb trahv. Kassas on alguses '+say(R.cash)+'. Oma rahakotist firma midagi ei võta.'},
  said:{sign:()=>'Liin on sinu. Esimene koorem ootab',drop:()=>'Liin on lõpetatud',raise:()=>'Klient on nõus rohkem maksma',help:()=>'Teine vedaja viis koorma ära',care:()=>'Töökoda teab',service:()=>'Rekka on hoolduses',buy:()=>'Rekka ootab garaažis',part:()=>'Rekka on müüdud',move:()=>'Rekka on nüüd teises garaažis',garage:()=>'Uus garaaž on sinu!'},
  news:{lost:()=>[lineName(firm.view.lost.p),'Liiga palju vahele jäänud päevi · liin on läbi'],broke:()=>['Rekka jäi tee peale seisma','Mehaanik läks appi, koorem hilineb'],late:()=>['Koorem jäi maha','Klient tegi trahvi']},
  blur:b=>({trips:b.trips.map(r=>[r.i,r.k]),lorries:b.lorries.map(l=>[l.i,l.type,l.home,Math.floor(l.wear/5),l.down])}),
  tabs:[['now','Täna'],['lines','Liinid'],['trucks','Rekkad'],['people','Inimesed'],['till','Raha']],draw:{now:today,lines,trucks,people,till:b=>firm.money(b)}})
export const {live,load,send,show,here}=firm
const go=(...q)=>firm.go(...q),twice=(...q)=>firm.twice(...q)
const driver=(b,n)=>{const q=b.people.find(q=>q.n===n);return q?who(b,q).first:'juht'}
const often=p=>['','iga päev','üle päeva','iga kolme päeva tagant'][byId[p].every]
const lineSub=p=>km(byId[p].m)+(byId[p].ferry?' ja praam':'')+' · '+often(p)
// Where a lorry on its way is, in words, and how much of the trip is done.
const where=r=>{const o=whereTrip(r,now());return !o?'jõudis tagasi':o.at?(o.at===byId[r.p].from?'laadib: ':'tühjendab: ')+townName(o.at):o.to===byId[r.p].to?'teel, siht '+townName(o.to):'tuleb tagasi'}
const done=r=>(now()-r.at)/(r.ts.at(-1)-r.at)

function today(b){
  const t=todo(b,now()),n=day(),out=[],due=dueOn(b,n),head=firm.head(b,t,fameWord(b.fame)+' maine')
  if(caller(b,now()))out.push(visitor(b))
  out.push(head);if(t.k==='debt'||t.k==='rest')return out
  if(t.k==='deals')head.append(go('Vali liin',()=>firm.to('lines')))
  if(t.k==='worn')head.append(go('Vaata rekkaid',()=>firm.to('trucks')))
  if(b.trips.length)out.push(heading('Praegu teel'),...b.trips.map(r=>card(el('b','ph-big',lineName(r.p)),text(driver(b,r.who)+' · '+where(r)),bar(done(r)),note('Tagasi umbes '+spell(r.ts.at(-1)-now())+' pärast.'))))
  if(due.length)out.push(heading('Ootab minekut'),...due.map(p=>{const d=dealAt(b,p),c=helpOf(b,p);return card(el('b','ph-big',lineName(p)),facts(['Kaup',clients[byId[p].to].cargo],['Aeg',dayWord(d.due,n)],['Tasu',say(payOf(p,d.price)*(d.due<n?R.half:1))]),
    actions(go('Teine vedaja viib · '+say(c),()=>send('help',{p}),'')))}),note(b.people.length?'Juht võtab koorma niipea, kui ta ja rekka on vabad. Pärast kella '+R.lastOut+' ei alusta sama juht teist ringi.':'Ilma juhita ei lähe midagi teele.'))
  if(b.was)out.push(heading('Eelmine tööpäev'),card(facts(['Kohale viidud',count(b.was.trips,'koorem','koormat')],b.was.late>0&&['Maha jäi',count(b.was.late,'koorem','koormat')],['Tasu',say(b.was.paid)],['Sõidetud',b.was.km+' km'])))
  return out
}
function visitor(b){
  const c=b.chance,s=surprises[c.id],far=s?.far,name=firm.chanceName(b)
  return card(el('b','ph-big',s?s.title:'Jutt palgast'),text(s?s.text:name+' tahab palgast rääkida.'),actions(go('Lähen garaaži',()=>{way(name,rules.garageAt);toast('Kaardil: '+rules.garageAt.name)},'go','route'),go(far?far[0]:'Räägime hiljem',()=>send('meet',{id:c.id,way:'far'}),'')),
    note('Ootab veel '+spell(c.until-now())+'. '+(s?.trouble?'Garaažis on see odavam. Kui keegi ei tule, maksab see '+say(R.damage)+' ja hea nime.':'Garaažis saad parema tulemuse. Kui ei jõua, pole midagi kaotatud.')))
}
function lines(b){
  const n=day(),l=b.rest?[]:offers(b,n),out=[],up={odav:'tava',tava:'kallis'}
  if(b.deals.length)out.push(heading('Sinu liinid',b.deals.length+' / '+R.deals),...[...b.deals].sort((x,y)=>x.due-y.due).map(d=>{const to=up[d.price],r=tripWith(b,d.p),may=to&&d.done>=R.raise&&d.late<1&&agrees(b,d.p,to,n)
    return card(el('b','ph-big',lineName(d.p)),el('small','',lineSub(d.p)),facts(['Tasu iga kord',say(payOf(d.p,d.price))],['Järgmine koorem',r?'teel':dayWord(d.due,n)],['Kohale viidud',d.done],d.late>=1&&['Vahele jäi',Math.ceil(d.late)+' / '+R.lates]),
      may&&go('Küsi rohkem · '+say(payOf(d.p,to)),()=>send('raise',{p:d.p})),!r&&twice('maha'+d.p,'Lõpeta',()=>send('drop',{p:d.p}),'Leppetrahv '+say(R.drop)+' · vajuta uuesti'))}))
  out.push(heading('Otsivad vedajat',b.deals.length>=R.deals?'liine on küllalt':''))
  if(b.deals.length>=R.deals)return out
  for(const id of l){
    const o=byId[id],q=clients[o.to],may=rules.priceKeys.filter(k=>agrees(b,id,k,n)),best=may.includes('tava')?'tava':may.at(-1)
    const c=card(el('b','ph-big',lineName(id)),el('small','',q.cargo+' · '+lineSub(id)),text(q.who+': „'+q.line+'“'),facts(['Teised küsivad',say(rivalOf(id,n))],['Edasi-tagasi','umbes '+spell(rules.spell(b,{type:'vana'},id).all)],['Trahv, kui hilined',say(fineOf(id))]),
      may.length?actions(...may.map(k=>go(prices[k].name+' · '+say(payOf(id,k)),()=>send('sign',{p:id,price:k}),k===best?'go':''))):note('Teised on siin praegu odavamad. Hea maine aitab.'))
    c.dataset.key='liin-'+id;out.push(c)
  }
  out.push(note(l.length?'Pikk liin maksab rohkem, aga hoiab rekka ja juhi terve päeva kinni. '+prices.kallis.name+' hind: '+prices.kallis.line.toLowerCase()+'.':'Praegu ei otsi keegi. Vaata homme uuesti.'));return out
}
function trucks(b){
  const t=now(),out=[]
  for(const g of b.garages){
    const here=b.lorries.filter(l=>l.home===g),others=b.garages.filter(o=>o!==g&&roomOf(b,o)>0);out.push(heading(garages[g].name,here.length+' / '+R.slots))
    for(const l of here){const q=lorries[l.type],r=tripOf(b,l.i),down=l.down>t,c=serviceCost(b,l)
      out.push(card(el('b','ph-big',l.i+'. '+q.name.toLowerCase()),el('small','',down?'hoolduses veel '+spell(l.down-t):r?driver(b,r.who)+' · '+where(r):'seisab garaažis'),facts(['Kulumine',Math.round(l.wear)+'%'],['Sõidetud',l.km.toLocaleString('et-EE')+' km']),bar(Math.min(1,l.wear/100),l.wear>=R.risk.from?'var(--warn)':''),
        !r&&!down&&actions(l.wear>=5&&go('Hooldus · '+say(c),()=>send('service',{m:l.i}),l.wear>=R.risk.from?'go':''),...others.map(o=>go('Vii: '+garages[o].name,()=>send('move',{m:l.i,home:o}),'')),b.lorries.length>1&&twice('muuk'+l.i,'Müü · '+say(partOf(l)),()=>send('part',{m:l.i}),'Müüd rekka · vajuta uuesti'))))}
    if(!b.rest&&roomOf(b,g)>0)out.push(...Object.entries(lorries).map(([k,q])=>row({title:q.name,sub:q.line,value:go('Osta · '+say(R.lorries[k].price),()=>send('buy',{type:k,price:R.lorries[k].price,home:g}),'')})))
  }
  out.push(heading('Millal hooldusse?'),card(segmented(Object.entries(cares).map(([id,o])=>({id,text:o.name})),b.care,to=>{if(to!==b.care)send('care',{to})},{label:'Hooldus'}),text(cares[b.care].line+'.')))
  const more=garageKeys.filter(g=>!b.garages.includes(g));if(more.length&&!b.rest)out.push(heading('Uus garaaž'),...more.map(g=>card(el('b','ph-big',garages[g].name),text(garages[g].line),facts(['Rent päevas',say(R.rent)],['Kohti',count(R.slots,'rekka','rekkat')+', '+count(R.people,'juht','juhti')]),go('Võta garaaž · '+say(garagePrice(b)),()=>send('garage',{home:g,price:garagePrice(b)}),''))))
  out.push(...firm.kits(b),facts(['Garaažide rent päevas',say(R.rent*b.garages.length)],['Maine',fameWord(b.fame)]),...firm.sign(b));return out
}
function people(b){const d=dayOf(now());return firm.people(b,{does:q=>{const r=b.trips.find(r=>r.who===q.n);return r?lineName(r.p)+' · '+where(r):rules.whereIs(b,q,now())?'garaažis, ootab koormat':'kodus'},done:q=>{const n=q.day===d?q.count:0;return ['Tööd täna',n+(n>comfyOf(b)?' · väsinud':' / '+comfyOf(b))]},
  hint:'Ühe rekka peal on üks juht. Iga '+Math.round(R.part/1000)+' km liini pikkusest on üks töö. Päevatasu makstakse ainult päeval, mil sõideti.',room:'Garaažis on tööd '+R.people+' juhile. Uus garaaž annab kohti juurde.'})}
onSetup(()=>{net.onHaulFirm=firm.receive})
testApi({haulFirm:{rules,firm,get view(){return firm.view},get skill(){return firm.skill},live,send,show,load,to:t=>firm.to(t)}})
