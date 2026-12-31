// B2108: a waste firm of one's own on the page: what the server tells about it ({jaatmed:{…}}, server/msg/business.mjs) and its page in the
// app "Äri" (business.js): the day, the contracts, the round on its small map, the yard, the people and the till. The rules are in
// waste-firm-rules.js, what it shares with the other firms in firm-page.js; the yard, the bins, the lorries and the people in the street are
// waste-firm-street.js and a round one drives oneself is waste.js. One may found it from anywhere, once Kolm Kotti's rounds have taught enough.
import * as rules from './waste-firm-rules.js'
import {traits,surprises} from './waste-firm-lines.js'
import {dayOf,say,spell} from './business-rules.js'
import {comfyOf,who} from './business-staff.js'
import {fameWord,waiting as caller} from './business-parts.js'
import {way} from './business.js'
import {firmPage} from './firm-page.js'
import {firmHooks} from './waste.js'
import {showMarket} from './goods.js' // B2255
import {send as job,mine as driving} from './waste-bins.js'
import {bossAt,at,tip,weigh} from './waste-rules.js'
import {lineOf} from './waste-firm-places.js'
import {nodes,edges} from './waste-ways.js'
import {colourOf} from './crew-art.js'
import {el,segmented,card,heading,text,note,facts,row,list,bar,actions,button,keyed} from './phone-ui.js'
import {toast} from './hud.js'
import {releaseMouse} from './input.js'
import {onSetup,testApi,net,p,w,ui,phoneApp} from './game.js'

const {R,MINE,FRIEND,customers,sorts,lorries,loads,prices,stuff,byId,yard,tour,payOf,rivalOf,agrees,fineOf,helpOf,offers,sellOf,priceWord,dealAt,lorryAt,roundOf,roundBy,holdOf,heapOf,binsOf,binsIn,dueOn,fits,riskOf,dayNumber,todo,dayWord,mayFound,skillWord}=rules
const scale=at(tip,weigh.u,weigh.v),now=()=>net.now(),day=()=>dayNumber(dayOf(now())),count=(n,one,many)=>n+' '+(n===1?one:many)
export const firm=firmPage({id:'jaatmed',at:yard,rules,mark:'j',visits:true,traits,surprises,look:{colour:3,sign:'kass'},order:620.94,
  may:()=>mayFound(firm.skill),yet:()=>[card(el('b','ph-big','Enne Kolm Koti auto, siis enda oma'),text(firm.skill?skillWord(firm.skill)+'.':'Kogemus tuleb prügiautoga.'),bar((firm.skill?.rounds||0)/R.skill.rounds),
    actions(button('Juhata Kolm Koti õue',()=>{way('Kolm Kotti',bossAt);toast('Kaardil: Kolm Kotti')},'go','route')),note('Tööd annab Ülo Kolk. Ta ei tea veel, et õpetab välja konkurenti.'))],
  words:{name:'Prügifirma',of:'Firma',to:'õue',on:'õues',last:'Jäätmed',buy:'Asuta firma',pays:'Siit makstakse jaama värav, kütus, palk ja õue rent',lost:'Lepingud saab endale Kolm Kotti. Tema üle ei kurda.',
    what:'Saad õue, vana prügiauto ja oma nime kastidele. Võtad kliendid, sõidad ringid ise või saadad töötaja. Papi, metalli ja taara müüd maha.',
    catch:'Kast tuleb tühjendada õigel päeval, muidu tuleb trahv. Kui küsid palju, pakub Kolm Kotti vähem. Kassas on alguses '+say(R.cash)+'. Oma rahakotist firma midagi ei võta.'},
  said:{sign:()=>'Leping on sinu. Kastid on juba täis',drop:()=>'Leping on lõpetatud',match:()=>'Klient jäi sinu juurde, odavamalt',talk:()=>'Klient jäi sinu juurde, sama hinnaga',raise:()=>'Klient on nõus rohkem maksma',lorry:()=>'Kokku lepitud',load:()=>'Töötajad teavad',
    sort:()=>firm.view?.sort?'Prügi sorteeritakse õues':'Kõik läheb nüüd jaama',open:()=>firm.view?.open?'Teised saavad nüüd sinu ringe sõita':'Abilisi enam ei võeta',help:()=>'Kolm Kotti käis ära. Kolk saatis tervisi',buy:()=>'Auto ootab õues',part:()=>'Auto on müüdud',trade:m=>'Müüdud · kassas +'+say(m.got||0)},
  news:{lost:()=>{const l=firm.view.lost;return [customers[l?.p]?.name||'Klient',l?.why==='kolk'?'Läks Kolm Koti juurde':'Liiga palju vahele jäänud päevi · leping on läbi']},broke:()=>['Auto läks katki','Koorem vedati jaama, auto on remondis'],
    bid:()=>{const d=firm.view.deals.find(d=>d.bid);return ['Kolm Kotti pakkus vähem',d?customers[d.p].name+' ootab su vastust':'']},late:()=>['Kastid jäid täis','Klient tegi trahvi'],due:()=>['Kastid on täis',count(firm.view?dueOn(firm.view,day()).length:0,'klient ootab','klienti ootab')]},
  blur:b=>({rounds:b.rounds.map(r=>[r.i,r.m,r.who,r.k,r.did]),store:rules.stuffKeys.map(k=>Math.floor(b.store[k]))}),
  tabs:[['now','Täna'],['deals','Lepingud'],['round','Ring'],['yard','Õu'],['people','Inimesed'],['till','Raha']],draw:{now:today,deals,round,yard:yardPage,people,till:b=>firm.money(b),pere:()=>firm.family?.()||[],jaam:()=>firm.clean?.()||[]}}) // pere: B2110, waste-family.js; jaam: B2111, waste-clean.js
export const {live,load,send,show,here}=firm
const go=(...q)=>firm.go(...q),twice=(...q)=>firm.twice(...q)
export const guide=id=>{way(customers[id].name,byId[id].lorry);toast('Kaardil: '+customers[id].name)}
const home=()=>{way(yard.name,yard);toast('Kaardil: '+yard.name)},driver=(b,n)=>{const q=b.people.find(q=>q.n===n);return q?who(b,q).first:n===MINE?'sina':b.rounds.find(r=>r.who===n)?.name||'sõber'}
const share=p=>count(byId[p].bins,'kast','kasti')+' · '+['','iga päev','üle päeva','iga kolme päeva tagant'][byId[p].every]

// ---- The round: which customers are on it now. picked: null, those that fit by themselves; else the player's own choice.
let picked=null
export function chosen(b,of){
  const n=day(),due=dueOn(b,n),l=of||b.lorries.find(l=>!(l.down>now())&&!roundOf(b,l.i))||b.lorries[0];if(picked){picked=picked.filter(p=>due.includes(p));if(!picked.length)picked=null}
  const ids=tour(picked||(due.length?fits({...b,load:'paras'},l,due,n):[])).ids;return {l,due,ids,n,bins:binsIn(b,ids,n),hold:holdOf(b,l)}
}
export const pick=ids=>{picked=ids}
const pressed=(b,q)=>{const over=q.bins/q.hold;return over>R.cram?['Nii palju ei mahu','bad']:over>1.001?['Triiki täis · auto läheb kergesti katki','bad']:[riskOf(b,q.l,q.bins)>.05?'Mahub · auto on vana':'Mahub kenasti','']}
// The stops in their order on both maps, the streets between them found by the map itself.
export function onMap(ids){
  const t=w.trip;if(!t?.choose||!ids.length)return
  t.load?.();ids.slice(0,7).forEach((id,i)=>{const s={kind:'place',name:customers[id].name,x:byId[id].lorry.x,z:byId[id].lorry.z,reach:16};if(i)t.add(s);else t.choose(s)})
  t.add({kind:'place',name:'Jäätmejaam',x:scale.x,z:scale.z,reach:20})
}
export function driveOut(m,ids){
  const b=live();if(!b)return;const q=chosen(b,m&&lorryAt(b,m));if(!here())return toast('Autod seisavad firma õues')
  if(job({own:true,m:m||q.l.i,ids:ids||q.ids})){phoneApp.close?.(false);picked=null}
}
const small=n=>Math.round(n)
// The streets of Lasnamäe as the lorries know them, the way of the round over them, a dot for each customer.
const PAD=170
const NS='http://www.w3.org/2000/svg',path=l=>'M'+l.map(([x,z])=>small(x)+' '+small(z)).join('L');let streets=''
function drawing(b,q){
  const s=document.createElementNS(NS,'svg'),add=(tag,o)=>{const e=document.createElementNS(NS,tag);for(const k in o)e.setAttribute(k,o[k]);s.append(e);return e},paint=colourOf(b.colour)
  const all=[...q.ids.length?lineOf(q.ids):[],...b.deals.map(d=>[byId[d.p].x,byId[d.p].z]),[scale.x,scale.z],[yard.x,yard.z]],xs=all.map(q=>q[0]),zs=all.map(q=>q[1]),box=[Math.min(...xs)-PAD,Math.min(...zs)-PAD,Math.max(...xs)+PAD,Math.max(...zs)+PAD].map(small)
  s.setAttribute('viewBox',[box[0],box[1],box[2]-box[0],box[3]-box[1]].join(' '));s.setAttribute('role','img');s.setAttribute('aria-label','Ringi kaart');s.setAttribute('class','ph-map')
  streets||=edges.map(([a,b,,line])=>path([nodes[a],...line||[],nodes[b]])).join('')
  add('path',{d:streets,fill:'none',stroke:'#3a475a','stroke-width':20,'stroke-linecap':'round'})
  if(q.ids.length){const d=path(lineOf(q.ids));add('path',{d,fill:'none',stroke:'#0b111b','stroke-width':44,'stroke-linejoin':'round'});add('path',{d,fill:'none',stroke:paint,'stroke-width':26,'stroke-linejoin':'round'})}
  const mark=(x,z,r,fill,t)=>{add('circle',{cx:small(x),cy:small(z),r,fill,stroke:'#0b111b','stroke-width':10});if(t){const e=add('text',{x:small(x),y:small(z)+r*.38,'text-anchor':'middle','font-size':r*1.25,'font-weight':900,fill:'#0b111b'});e.textContent=t}}
  for(const d of b.deals){const o=byId[d.p],k=q.ids.indexOf(d.p);if(k<0)mark(o.x,o.z,q.due.includes(d.p)?70:46,q.due.includes(d.p)?'#ffffff':'#66758a')}
  q.ids.forEach((p,k)=>mark(byId[p].x,byId[p].z,105,'#ffffff',k+1));mark(scale.x,scale.z,95,'#8fb7dd','J');mark(yard.x,yard.z,95,paint,'Õ')
  return s
}

// ---- The pages.
function today(b){
  const t=todo(b,now()),n=day(),out=[...firm.story?.()||[]],due=dueOn(b,n),run=driving()
  if(caller(b,now()))out.push(visitor(b))
  const head=firm.head(b,t,fameWord(b.fame)+' maine');out.push(head)
  if(t.k==='debt'||t.k==='rest')return out
  if(t.k==='deals')head.append(go('Vali leping',()=>firm.to('deals')))
  if((t.k==='due'||t.k==='late')&&!run)head.append(go(b.people.length?'Vaata ringi':'Mine ringile',()=>firm.to('round')))
  if(run?.v.own)head.append(note('Oled praegu ringil. Kui koorem on jaamas maas, on ring tehtud.'))
  for(const d of b.deals.filter(d=>d.bid))out.push(bidding(b,d,n))
  if(due.length)out.push(heading('Täis kastid'),...due.map(p=>{const d=dealAt(b,p),c=helpOf(b,p);return card(el('b','ph-big',customers[p].name),facts(['Kasti',binsOf(d,n)],['Aeg',dayWord(d.due,n)],['Tasu',say(payOf(p,d.price)*(d.due<n?R.half:1))]),
    actions(button('Juhata',()=>guide(p),'','route'),go('Kolm Kotti teeb · '+say(c),()=>send('help',{p}),'')))}))
  const soon=[1,2,3].map(i=>[i,b.deals.filter(d=>d.due===n+i)]).filter(q=>q[1].length);if(soon.length)out.push(heading('Lähipäevad'),list(...soon.map(([i,l])=>row({title:['','Homme','Ülehomme','Kolme päeva pärast'][i],sub:l.map(d=>customers[d.p].name).slice(0,2).join(', ')+(l.length>2?' …':''),value:count(l.length,'klient','klienti')}))))
  if(b.was)out.push(heading('Eelmine tööpäev'),card(facts(['Tühjendatud',count(b.was.bins,'kast','kasti')],b.was.late>0&&['Vahele jäi',count(b.was.late,'klient','klienti')],['Tasu',say(b.was.paid)],['Sõidetud',Math.round(b.was.m/1000)+' km'])))
  return out
}
// Kolm Kotti has asked less of a customer: cheaper, or some words on the spot.
function bidding(b,d,n){
  const near=rules.atCustomer({room:p.room,x:p.x,z:p.z},d.p),c=card(el('b','ph-big',customers[d.p].name),text('Kolm Kotti küsib vähem kui sina.'),facts(['Sina',say(payOf(d.p,d.price))],['Kolm Kotti',say(Math.min(rivalOf(d.p,n),payOf(d.p,d.price)-100))],['Vasta',spell(d.bid.until-now())+' jooksul']),
    actions(near?go('Räägin kliendiga · '+say(R.bid.talk),()=>send('talk',{p:d.p})):button('Lähen rääkima',()=>guide(d.p),'go','route'),go('Teen odavamaks · '+say(payOf(d.p,'odav')),()=>send('match',{p:d.p}),'')),
    note('Kohapeal jääb hind samaks, kulub ainult kohv ja kook. Kui sa ei vasta, läheb klient ära.'));c.dataset.key='pakkumine-'+d.p;return c
}
function visitor(b){
  const c=b.chance,s=surprises[c.id],q=rules.chancePlace(b),far=s?.far,name=firm.chanceName(b)
  return card(el('b','ph-big',s?s.title:'Jutt palgast'),text(s?s.text:name+' tahab palgast rääkida.'),actions(go('Lähen kohale',()=>{way(name,q);toast('Kaardil: '+name)},'go','route'),go(far?far[0]:'Räägime hiljem',()=>send('meet',{id:c.id,way:'far'}),'')),
    note('Ootab veel '+spell(c.until-now())+'. '+(s?.trouble?'Kohapeal on see odavam. Kui keegi ei tule, maksab see '+say(R.damage)+' ja hea nime.':'Kohapeal saad parema tulemuse. Kui ei jõua, pole midagi kaotatud.')))
}
function deals(b){
  const n=day(),l=b.rest?[]:offers(b,n),out=[],up={odav:'tava',tava:'kallis'}
  for(const d of b.deals.filter(d=>d.bid))out.push(bidding(b,d,n))
  if(b.deals.length)out.push(heading('Sinu lepingud',b.deals.length+' / '+R.deals),...[...b.deals].sort((x,y)=>x.due-y.due).map(d=>{const to=up[d.price],may=to&&!d.bid&&d.done>=R.raise&&d.late<1&&agrees(b,d.p,to,n)
    return card(el('b','ph-big',customers[d.p].name),el('small','',sorts[byId[d.p].kind].name+' · '+customers[d.p].who+' · '+share(d.p)),
      facts(['Tasu iga kord',say(payOf(d.p,d.price))],['Kastid täis',dayWord(d.due,n)],d.late>=1&&['Vahele jäi',Math.ceil(d.late)+' / '+R.lates]),
      b.lorries.length>1&&segmented([{id:0,text:'Mis vaba on'},...b.lorries.map((q,i)=>({id:q.i,text:i+1+'. auto'}))],d.m,m=>send('lorry',{p:d.p,m}),{label:'Mis autoga'}),
      may&&go('Küsi rohkem · '+say(payOf(d.p,to)),()=>send('raise',{p:d.p})),
      actions(button('Juhata',()=>guide(d.p),'','route'),twice('lahti'+d.p,'Lõpeta',()=>send('drop',{p:d.p}),'Leppetrahv '+say(R.drop)+' · vajuta uuesti')))}))
  out.push(heading('Otsivad vedajat',b.deals.length>=R.deals?'lepinguid on küllalt':''))
  if(b.deals.length>=R.deals)return out
  for(const id of l){
    const s=byId[id],q=customers[id],may=rules.priceKeys.filter(k=>agrees(b,id,k,n)),best=may.includes('tava')?'tava':may.at(-1)
    const c=card(el('b','ph-big',q.name),el('small','',sorts[s.kind].name+' · '+s.address+' · '+share(id)),text('„'+q.line+'“'),facts(['Kolm Kotti küsib',say(rivalOf(id,n))],['Trahv, kui hilined',say(fineOf(id))]),
      may.length?actions(...may.map(k=>go(prices[k].name+' · '+say(payOf(id,k)),()=>send('sign',{p:id,price:k}),k===best?'go':''))):note('Kolm Kotti on siin praegu odavam. Hea maine aitab.'))
    c.dataset.key='klient-'+id;out.push(c)
  }
  out.push(l.length?note('Odavale hinnale Kolm Kotti vahele ei tule. Kalli hinna juures tuleb kindlasti. '+(b.deals.length?'':'Alusta kliendist, kelle kaste on vähe.')):note('Praegu ei otsi keegi. Vaata homme uuesti.'))
  return out
}
function round(b){
  const q=chosen(b),out=[],run=driving(),mineNow=roundBy(b,MINE),[word,kind]=pressed(b,q),many=q.bins/q.hold,free=b.lorries.some(l=>!(l.down>now())&&!roundOf(b,l.i)),staff=b.rounds.filter(r=>r.who!==MINE)
  const c=card(drawing(b,q));out.push(c)
  if(b.rest)return [note('Firma on kinni.')]
  if(!q.due.length)c.append(...[text(b.rounds.length?'Auto on teel. Täna rohkem kaste ei oota.':b.deals.length?'Kõik kastid on tühjad. Järgmine ring tuleb siis, kui kastid täis saavad.':'Kliente ei ole veel.'),!b.deals.length&&go('Vali leping',()=>firm.to('deals'))].filter(Boolean))
  else{
    c.append(facts(['Ring',(tour(q.ids).m/1000).toFixed(1).replace('.',',')+' km'],['Kaste',q.bins+' / '+q.hold]),bar(Math.min(1,many),many>1.001?'var(--bad)':''),kind?text(word+'.'):note(word+'.'))
    if(run)c.append(note('Oled juba ringil.'));else if(!free)c.append(note('Ükski auto ei ole praegu õues vaba.'))
    else c.append(actions(here()?go('Sõidan ise',()=>driveOut(),'go'):button('Juhata õue',home,'go','route'),button('Näita kaardil',()=>{onMap(q.ids);toast('Ring on kaardil')},'','route')))
    if(b.people.length&&!run&&!mineNow)c.append(note('Kui sa ise ei lähe, viib töötaja kastid ära niipea, kui jõuab.'))
    out.push(heading('Kelle juures käid?',q.ids.length+' / '+q.due.length),list(...q.due.map(p=>{const on=q.ids.includes(p),d=dealAt(b,p),o=row({lead:on?'check':'bin',title:(on?q.ids.indexOf(p)+1+'. ':'')+customers[p].name,sub:dayWord(d.due,q.n)+' · '+say(payOf(p,d.price)*(d.due<q.n?R.half:1)),value:count(binsOf(d,q.n),'kast','kasti'),
      fn:()=>{picked=on?q.ids.filter(k=>k!==p):[...q.ids,p];firm.to('round')}});o.setAttribute('aria-pressed',on);return keyed(o,'ring-'+p)})))
  }
  if(staff.length)out.push(heading('Praegu teel'),list(...staff.map(r=>{const at=rules.whereRound(r,now()),l=lorryAt(b,r.m);return row({title:driver(b,r.who),sub:r.who===FRIEND?'sõidab su ringi osa eest':at?.at&&at.at!=='tip'?customers[at.at].name:at?.at==='tip'||at?.to==='tip'?'jäätmejaam':at?.to==='yard'?'tuleb õue tagasi':at?'teel · '+customers[at.to].name:'teel',value:lorries[l?.type||'vana'].name})})))
  if(b.people.length)out.push(heading('Kui täis laovad töötajad auto?'),card(segmented(Object.entries(loads).map(([id,o])=>({id,text:o.name})),b.load,to=>{if(to!==b.load)send('load',{to})},{label:'Kui täis?'}),text(loads[b.load].line+'.')))
  out.push(heading('Sõber rooli?'),card(segmented([{id:false,text:'Ei võta kedagi'},{id:true,text:'Võtan abilisi'}],b.open,on=>{if(on!==b.open)send('open',{on})},{label:'Abilised'}),text(b.open?'Teised mängijad saavad sinu õuest ringi võtta või sinuga kaasa tulla. Osa on '+Math.round(R.friend*100)+'% ringi tasust.':'Kui lubad, saab teine mängija sinu ringi sõita ja oma osa teenida.')))
  return out
}
function yardPage(b){
  const t=now(),n=day(),out=[heading('Autod',b.lorries.length+' / '+R.most)]
  b.lorries.forEach((l,i)=>{const q=lorries[l.type],r=roundOf(b,l.i),down=l.down>t,c=rules.partOf(l)
    out.push(card(el('b','ph-big',i+1+'. '+q.name),el('small','',down?'remondis veel '+spell(l.down-t):r?driver(b,r.who)+(r.who===MINE?' oled sellega ringil':' on sellega ringil'):'seisab õues'),facts(['Mahutab',holdOf(b,l)+' kasti'],['Läheb katki',riskOf(b,l,0)<.013?'harva':riskOf(b,l,0)<.02?'vahel':'kergesti']),
      !r&&!down&&actions(here()?go('Sõidan ise',()=>driveOut(l.i),'go'):button('Juhata õue',home,'','route'),b.lorries.length>1&&twice('muuk'+l.i,'Müü · '+say(c),()=>send('part',{m:l.i}),'Müüd auto · vajuta uuesti'))))})
  if(b.lorries.length<R.most&&!b.rest)out.push(...Object.entries(lorries).filter(([k])=>k!=='elekter'||b.volt).map(([k,q])=>{const r=R.lorries[k];return card(el('b','ph-big',q.name),text(q.line),facts(['Mahutab',r.hold+' kasti']),go('Osta · '+say(r.price),()=>send('buy',{type:k,price:r.price}),''))}))
  out.push(heading('Hunnikud','müü siis, kui hind on hea'),card(...rules.stuffKeys.flatMap(k=>{const q=stuff[k],have=Math.floor(b.store[k]),c=sellOf(k,n);return [el('div','ph-lineup',el('div','',el('b','',q.name),el('small','',have+' '+q.of+' · '+priceWord(k,n)))),bar(b.store[k]/heapOf(b),'#'+q.color.toString(16).padStart(6,'0')),have>0&&keyed(go('Müü · '+say(have*c),()=>send('trade',{k,price:c}),priceWord(k,n)==='hea hind'?'go':''),'hunnik-'+k),k==='metall'&&have>0&&keyed(button('Paku teistele äridele',()=>showMarket('raud'),'','kaup'),'turule')]})),
    card(segmented([{id:false,text:'Kõik jaama'},{id:true,text:'Sorteerime'}],b.sort,on=>{if(on!==b.sort)send('sort',{on})},{label:'Sorteerimine'}),text(b.sort?'Papp, metall ja taara tulevad õue. Ring võtab kauem aega, aga jaamas maksad vähem.':'Kõik läheb jaama ja jaam võtab iga kasti eest '+say(R.gate)+'.')))
  if(!b.kit.includes('katus')&&b.store.paber>20)out.push(note('Vihm teeb papi märjaks ja märga pappi ei osta keegi.'))
  out.push(...firm.kits(b),facts(['Õue rent päevas',say(R.rent)],['Maine',fameWord(b.fame)]),...firm.sign(b));return out
}
function people(b){const d=dayOf(now());return firm.people(b,{does:q=>{const o=rules.whereIs(b,q,now());return !o?'kodus':o.at==='place'?'tühjendab: '+customers[o.p].name:o.at==='road'?'ringil':'õues, kastid on tühjad'},done:q=>{const n=q.day===d?q.count:0;return ['Kliente täna',n+(n>comfyOf(b)?' · väsinud':' / '+comfyOf(b))]},
  hint:'Ühe auto peal on üks töötaja. Päevatasu makstakse ainult päeval, mil tööd oli.',room:'Õues on tööd '+R.people+' inimesele.'})}

// ---- What the round itself says: the way goes on the map when it begins, the first firm is spoken of after enough rounds.
firmHooks.took=()=>{const r=driving();if(r?.v.own)onMap(r.v.own.ids)}
firmHooks.over=o=>{
  if(o.firm)return
  if(o.how==='done')load(true)
  if(o.rounds===R.skill.rounds&&!firm.view)setTimeout(()=>toast('Nüüd võiksid teha oma prügifirma · telefon, Äri'),6500)
}
firmHooks.offer=()=>!firm.view&&firm.skill&&mayFound(firm.skill)?['Teen hoopis oma firma',()=>{releaseMouse();setTimeout(()=>ui.choose('Ülo Kolk','„Oma firma? Tore. Auto saad odavalt, kliendid kallilt. Turul näeme.“',[['Asutan kohe',()=>show()],['Mõtlen veel',()=>{}]],{here:true}),50)}]:null
onSetup(()=>{net.onWasteFirm=firm.receive})
testApi({wasteFirm:{rules,firm,get view(){return firm.view},get skill(){return firm.skill},get front(){return firm.front},live,send,show,load,get waiting(){return firm.waiting},to:t=>firm.to(t),chosen:()=>chosen(live()),pick,driveOut,onMap,guide}})
