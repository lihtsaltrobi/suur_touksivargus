// B2106: the clearing firm on the page: what the server tells about it ({sahk:{…}}, server/msg/business.mjs) and its page in the app "Äri"
// (business.js). The rules are in plough-rules.js, what it shares with the café and the bar in firm-page.js; the places, the machines and the
// driving are in plough-street.js. One may found it from anywhere, once the shovel (lumi.js) has taught enough.
import * as rules from './plough-rules.js'
import {traits,surprises} from './plough-lines.js'
import {dayOf,say,spell} from './business-rules.js'
import {comfyOf,onDuty,who} from './business-staff.js'
import {fameWord,waiting as caller} from './business-parts.js'
import {signed,way} from './business.js'
import {firmPage} from './firm-page.js'
import {el,segmented,card,heading,text,note,facts,row,list,bar,actions,button} from './phone-ui.js'
import {track} from './job-registry.js'
import {toast} from './hud.js'
import {onSetup,testApi,net,p,G} from './game.js'

const {R,MINE,customers,sorts,stuff,machines,paces,byId,yard,stuffOf,fallOf,payOf,dayPay,helpOf,offers,priceOf,jobAt,busy,doneOf,dayNumber,todo,hoursTo,mayFound,skillWord}=rules
const now=()=>net.now(),day=()=>dayNumber(dayOf(now())),driving={fn:null,home:null} // set by plough-street.js
export const drives=o=>Object.assign(driving,o)
export const firm=firmPage({id:'sahk',at:yard,rules,mark:'s',traits,surprises,look:{colour:1,sign:'kummik'},order:620.93,
  may:()=>mayFound(firm.skill),yet:()=>[card(el('b','ph-big','Enne labidas, siis masin'),text(firm.skill?skillWord(firm.skill)+'.':'Kogemus tuleb labidaga.'),bar(firm.skill?Math.min(1,firm.skill.paths/R.skill.paths)*.5+Math.min(1,firm.skill.regulars/R.skill.regulars)*.5:0),
    note('Võta labidas lumelükkajate käest. Püsiklient on see, kelle tee oled puhtaks teinud kaks korda. Talvel on tööd viies kohas.'))],
  words:{name:'Lumefirma',of:'Firma',to:'õue',on:'õues',last:'Lükkaja',buy:'Asuta firma',pays:'Siit makstakse masinate rent, kütus ja palk',lost:'Renditud masinad lähevad tagasi, enda masinate eest saad pool hinnast.',
    what:'Rendid masina, võtad lepingud ja lükkad ise. Hiljem ostad masina välja ja palkad inimesed. Suvel pühid tänavaid, sügisel lehti.',
    catch:'Masina rent jookseb ka siis, kui lund ei tule. Hiljaks jääda maksab trahvi. Kassas on alguses '+say(R.cash)+'. Oma rahakotist firma midagi ei võta.'},
  said:{sign:()=>'Leping on sinu. Töö ootab kohe',drop:()=>'Leping on lõpetatud',terms:()=>'Uus tasu hakkab kehtima järgmisel nädalal',who:()=>'Kokku lepitud',pace:()=>'Töötajad teavad',help:()=>'Naaberfirma tegi töö ära',rent:()=>'Masin ootab õues',give:()=>'Masin läks tagasi',own:()=>'Masin on nüüd sinu!',part:()=>'Masin on müüdud',drive:()=>'Masin on väljas',park:()=>'Masin on õues'},
  news:{fall:()=>[stuff[stuffOf(firm.view.season)].falls[fallOf(day(),stuffOf(firm.view.season)).amount],'Kliendid ootavad'],late:()=>['Aeg sai läbi','Klient tegi trahvi'],lost:()=>[customers[firm.view.lost?.p]?.name||'Klient','Liiga palju hilinemisi · leping on läbi'],gone:()=>['Rendifirma viis masina ära','Kassas ei olnud rendiraha']},
  blur:b=>({jobs:b.jobs.map(j=>[j.p,j.who,j.late,Math.round(doneOf(j)*20)]),mine:b.mine&&b.mine.m}),
  tabs:[['now','Täna'],['deals','Lepingud'],['yard','Õu'],['people','Inimesed'],['till','Raha']],draw:{now:today,deals,yard:yardPage,people,till:b=>firm.money(b)}})
export const {live,load,send,show,changed,here}=firm
const go=(...q)=>firm.go(...q),twice=(...q)=>firm.twice(...q)
export const guide=id=>{const s=byId[id];way(customers[id].name,s);toast('Kaardil: '+customers[id].name)}
const whose=(b,n)=>{const q=b.people.find(q=>q.n===n);return q?who(b,q).first:''}
const kindOf=id=>sorts[byId[id].kind].name

function today(b){
  const t=todo(b,now()),k=stuffOf(b.season),w=stuff[k],n=day(),out=[]
  if(caller(b,now()))out.push(visitor(b))
  const head=firm.head(b,t,fameWord(b.fame)+' maine');out.push(head)
  if(t.k==='debt'||t.k==='rest')return out
  if(t.k==='deals')head.append(go('Vali leping',()=>firm.to('deals')))
  if(t.k==='machine')head.append(go('Rendi masin',()=>firm.to('yard')))
  if(b.jobs.length)out.push(heading('Praegu teha'),...[...b.jobs].sort((x,y)=>x.due-y.due).map(j=>{
    const c=helpOf(b,j.p,j.k,j.a),by=j.who===MINE?'sina':j.who?whose(b,j.who):'keegi veel ei tee',left=j.late?'aeg sai läbi':hoursTo(j.due,now())
    return card(el('b','ph-big',customers[j.p].name),facts(['Aega',left],['Teeb',by],['Tasu',rules.dealAt(b,j.p)?.terms==='paev'?'päevatasu sees':say(payOf(b,j.p,j.k,j.a)*(j.late?R.half:1))]),j.who>0&&bar(doneOf(j)),
      actions(button('Juhata kohale',()=>guide(j.p),j.who?'':'go','route'),j.who!==MINE&&twice('abi'+j.p,'Naaber teeb · '+say(c),()=>send('help',{p:j.p}),'Maksad '+say(c)+' · vajuta uuesti')))
  }))
  if(b.mine)out.push(note('Oled masinaga väljas. Too see õue tagasi, siis saavad seda ka teised kasutada.'),actions(go('Saada masin õue',home,'')))
  out.push(heading('Lähipäevad'),list(...[0,1,2].map(i=>{const f=fallOf(n+i,k);return row({title:['Täna','Homme','Ülehomme'][i],sub:f.amount?'alates kella '+f.hour+' paiku':'võid masina tagasi anda',value:w.falls[f.amount]})})))
  if(b.was)out.push(heading('Eelmine tööpäev'),card(facts(['Puhtaks tehtud',b.was.done],b.was.late>0&&['Hiljaks jäi',b.was.late],['Tasu',say(b.was.paid)])))
  return out
}
const home=()=>{if(driving.home?.())return toast('Sa istud praegu selle roolis');send('park')}
// Whoever waits, waits at a place of its own, not at the door of the firm.
function visitor(b){
  const c=b.chance,s=surprises[c.id],q=rules.chancePlace(b),far=s?.far,name=firm.chanceName(b)
  return card(el('b','ph-big',s?s.title:'Jutt palgast'),text(s?s.text:name+' tahab palgast rääkida.'),actions(q&&go('Lähen kohale',()=>{way(name,q);toast('Kaardil: '+name)},'go','route'),go(far?far[0]:'Räägime hiljem',()=>send('meet',{id:c.id,way:'far'}),'')),
    note('Ootab veel '+spell(c.until-now())+'. '+(s?.trouble?'Kohapeal on see odavam. Kui keegi ei tule, maksab see '+say(R.damage)+' ja hea nime.':'Kohapeal saad parema tulemuse. Kui ei jõua, pole midagi kaotatud.')))
}
function deals(b){
  const n=day(),k=stuffOf(b.season),l=b.rest?[]:offers(b,n),out=[]
  if(b.deals.length)out.push(heading('Sinu lepingud',b.deals.length+' / '+R.deals),...b.deals.map(d=>card(el('b','ph-big',customers[d.p].name),el('small','',kindOf(d.p)+' · '+customers[d.p].who),
    facts([d.terms==='paev'?'Tasu päevas':'Tasu korra eest',d.terms==='paev'?say(dayPay(b,d.p,k)):'alates '+say(payOf(b,d.p,k,1))],['Tehtud',d.done],d.late>0&&['Hiljaks jäi',d.late+' / '+R.lates]),
    segmented([{id:'kord',text:'Iga kord'},{id:'paev',text:'Iga päev'}],d.next||d.terms,t=>send('terms',{p:d.p,terms:t}),{label:'Tasu'}),d.next&&note('Uus tasu algab '+(d.until-n<=1?'homme':(d.until-n)+' päeva pärast')+'.'),
    b.people.length>0&&segmented([{id:'',text:'Kes jõuab'},{id:MINE,text:'Mina'},...b.people.map(q=>({id:q.n,text:who(b,q).first}))],d.who,who=>send('who',{p:d.p,n:who}),{label:'Kes teeb',wrap:true}),
    actions(button('Juhata',()=>guide(d.p),'','route'),twice('lahti'+d.p,'Lõpeta',()=>send('drop',{p:d.p}),'Leppetrahv '+say(R.drop)+' · vajuta uuesti')))))
  out.push(heading('Otsivad lükkajat',b.deals.length>=R.deals?'lepinguid on küllalt':''))
  if(b.deals.length<R.deals)out.push(...l.map(id=>{const s=byId[id],q=customers[id],r=R.sorts[s.kind],c=card(el('b','ph-big',q.name),el('small','',kindOf(id)+' · '+q.who),text('„'+q.line+'“'),note(sorts[s.kind].trap),
    facts(['Aega on',Math.round(r.due/rules.H)+' tundi'],['Hiljaks jäämine',say(r.fine)]),
    actions(go('Iga kord '+say(payOf(b,id,k,1))+'+',()=>send('sign',{p:id,terms:'kord'})),go('Iga päev '+say(dayPay(b,id,k)),()=>send('sign',{p:id,terms:'paev'}),'')));c.dataset.key='klient-'+id;return c}),
    l.length?note('Iga korra eest saad rohkem, kui sajab palju. Päevatasu tuleb ka kuival päeval.'):note('Praegu ei otsi keegi. Vaata homme uuesti.'))
  return out
}
function yardPage(b){
  const t=now(),room=R.most-b.machines.length,near=here(),out=[heading('Masinad',b.machines.length+' / '+R.most)]
  for(const m of b.machines){
    const q=machines[m.type],r=R.machines[m.type],mine=b.mine?.m===m.i,out_=busy(b,m)&&!mine,down=m.down>t,c=priceOf(m)
    out.push(card(el('b','ph-big',q.name),el('small','',down?'remondis veel '+hoursTo(m.down,t):mine?'sinu käes':out_?whose(b,b.jobs.find(j=>j.m===m.i&&j.who>0)?.who)+' on sellega tööl':'seisab õues'),
      m.own?facts(['Omanik','sina']):facts(['Rent päevas',say(r.rent)],['Hind praegu',say(c)]),
      !m.own&&bar(m.paid/(r.price*R.creditMost)),
      mine?actions(go('Saada õue',home,'')):!out_&&!down&&actions(near?go('Sõida välja',()=>driving.fn?.(m.i),'go'):button('Juhata õue',()=>{way(yard.name,yard);toast('Kaardil: '+yard.name)},'go','route')),
      m.own?!out_&&!mine&&twice('muuk'+m.i,'Müü ära · '+say(Math.floor(r.price*rules.rates.back)),()=>send('part',{m:m.i}),'Müüd masina · vajuta uuesti'):actions(twice('osta'+m.i,'Osta välja · '+say(c),()=>send('own',{m:m.i,price:c}),'Maksad '+say(c)+' · vajuta uuesti'),!mine&&twice('tagasi'+m.i,'Anna tagasi',()=>send('give',{m:m.i}),'Rendi osa läheb kaotsi · vajuta uuesti'))))
  }
  if(b.machines.some(m=>!m.own))out.push(note('Pool rendist läheb hinnast maha, kuni '+Math.round(R.creditMost*100)+'% hinnast.'))
  if(room>0&&!b.rest)out.push(heading('Rendi päevaks'),...Object.entries(machines).map(([k,q])=>{const r=R.machines[k];return card(el('b','ph-big',q.name),text(q.line),go('Rendi · '+say(r.rent)+' päevas',()=>send('rent',{type:k}),b.machines.length?'':'go'))}))
  out.push(...firm.kits(b),facts(['Õue rent päevas',say(R.rent)],['Maine',fameWord(b.fame)]),...firm.sign(b))
  return out
}
function people(b){
  const d=dayOf(now()),out=firm.people(b,{does:q=>{const o=rules.whereIs(b,q,now());return !o?'kodus':o.at==='place'?'lükkab: '+customers[o.p].name:o.at==='kebab'?'kebabis':'ootab õues'},done:q=>{const n=q.day===d?q.count:0;return ['Täna tehtud',n+(n>comfyOf(b)?' · väsinud':' / '+comfyOf(b))]},
    hint:'Iga töötaja vajab masinat. Päevatasu makstakse ainult päeval, mil tööd oli.',room:'Õues on tööd '+R.people+' inimesele.'})
  if(b.people.length)out.unshift(heading('Kuidas nad töötavad?'),card(segmented(Object.entries(paces).map(([id,q])=>({id,text:q.name})),b.pace,to=>{if(to!==b.pace)send('pace',{to})},{label:'Kuidas nad töötavad?'}),text(paces[b.pace].line+'.')))
  return out
}
// The work after the shovel: the first open job of one's own firm, for the map and the list of jobs.
onSetup(()=>{net.onPlough=firm.receive})
export const open=()=>{const b=live();return b?[...b.jobs].filter(j=>!j.who||j.who===MINE).sort((x,y)=>x.due-y.due)[0]:null}
testApi({plough:{rules,get view(){return firm.view},get skill(){return firm.skill},get front(){return firm.front},live,send,show,load,get waiting(){return firm.waiting},to:t=>firm.to(t),open}})
