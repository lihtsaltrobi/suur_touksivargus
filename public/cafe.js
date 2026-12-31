// B2088: the café on the page: what the server tells about it ({cafe:{…}}, server/msg/business.mjs) and its page in the app "Äri" (business.js).
// The rules are in cafe-rules.js, the room in plugins/kohvik, the front in the street in cafe-street.js; what it shares with the bar is firm-page.js.
import * as rules from './cafe-rules.js'
import {levelName,traits,surprises} from './cafe-lines.js'
import {dayOf,say} from './business-rules.js'
import {comfyOf,onDuty} from './business-staff.js'
import {fameWord,waiting as caller} from './business-parts.js'
import {signed} from './business.js'
import {firmPage} from './firm-page.js'
import {supply} from './goods.js' // B2255
import {worth} from './market-goods-rules.js'
import {el,actions,segmented,card,heading,text,note,facts,row,list,keyed} from './phone-ui.js'
import {toast} from './hud.js'
import {onSetup,testApi,net} from './game.js'

const {R,goods,events,goodKeys,levels,priceAt,priceOf,stockOf,comingOf,lifeOf,dayWants,eventOf,dayNumber,rentOf,soonCost,todo,dayProfit,lesson,isOpen,cafe,tomorrow,regulars}=rules
const now=()=>net.now(),low=g=>goods[g].name.toLowerCase()
export const firm=firmPage({id:'cafe',at:cafe,rules,mark:'c',traits,surprises,look:{colour:3,sign:'kilu'},order:620.9,
  words:{name:'Kohvik',of:'Kohviku',to:'kohvikusse',on:'kohvikus',last:'Kohvik',pays:'Siit makstakse kaup, palk ja üür',lost:'Kauba ja laudade eest ei maksta midagi.',
    what:'Sinu nimi sildil, viis asja letis ja uks tänavale. Sina otsustad, mida müüd, mis hinnaga ja kui palju pagar igal hommikul toob.',
    catch:'Mis õhtuks müümata jääb, läheb varsti prügikasti. Mis otsa saab, jääb müümata. Üür on '+say(R.rent)+' päevas. Oma rahakotist kohvik ise midagi ei võta.'},
  said:{menu:()=>'Tahvel on uus',plan:()=>'Pagar teab',soon:()=>'Kaup on teel. Kohal poole tunni pärast.',more:()=>'Uued lauad on saalis'},
  news:{guest:m=>[(m.by||'Keegi')+' sõi sinu juures',goods[m.g]?.name+' · +€'+m.price],empty:()=>{const b=firm.view;return ['Midagi sai otsa',b.menu&&rules.list(Object.keys(b.menu).filter(g=>!stockOf(b,g)&&!comingOf(b,g)).map(low))]}},
  blur:b=>({queue:Math.round(b.queue)}),
  tabs:[['now','Täna'],['counter','Lett'],['people','Inimesed'],['till','Raha'],['place','Koht']],draw:{now:today,counter,people,till:b=>firm.money(b),place}})
export const {live,load,send,show,changed,inside,here,chanceName}=firm
const go=(...q)=>firm.go(...q)

// ---- The pages.
const sum=q=>Object.values(q||{}).reduce((s,n)=>s+n,0)
const eventCard=(n,name)=>{const e=events[eventOf(n)];return card(el('b','ph-big',name+': '+e.name.toLowerCase()),text(e.text))}
function today(b){
  const t=todo(b,now()),out=[],n=dayNumber(dayOf(now()))
  if(caller(b,now()))out.push(firm.visitor(b))
  const head=firm.head(b,t,(isOpen(b,now())?'lahti':'kinni')+' · '+fameWord(b.fame)+' maine');out.push(head)
  if(t.k==='debt'||t.k==='rest')return out
  if(t.k==='empty'||t.k==='plan')head.append(go(t.k==='plan'?'Pagari nimekiri':'Vaata letti',()=>firm.to('counter')))
  out.push(heading('Täna'),card(facts(['Müüdud',sum(b.sold)+' asja'],sum(b.missed)&&['Otsas, kui küsiti',sum(b.missed)+' korda'],Math.round(b.queue)&&['Järjekorrast lahkus',Math.round(b.queue)+' inimest'],['Tulemus',signed(dayProfit((b.book||[]).filter(l=>l.day===dayOf(now()))))],['Kassas',say(b.till)])))
  if(b.was)out.push(heading('Mida eilne õpetas'),card(text(lesson(b.was))))
  out.push(eventCard(n+1,'Homme'),note('Seisa ise leti taha: kuni '+R.counter.day+' klienti päevas, igaüks teeb kohviku nime paremaks.'+(b.shifts?' Täna teenindasid '+b.shifts+'.':'')))
  const l=regulars.map((r,i)=>({r,j:b.regs?.[i]||0}));if(l.some(q=>q.j))out.push(heading('Püsikliendid'),list(...l.map(({r,j})=>row({lead:'friends',title:r.name,sub:'kell '+r.hour+' · '+low(r.wants),value:j>=R.regular.joy?'käib alati':j?'käib vahel':'ei käi'}))))
  return out
}
// The counter: each thing with its price, what is left, and how many the baker brings; what a day asks for is the guide.
const asks=(b,g,n)=>Math.round(dayWants(b,g,n))
function counter(b){
  const n=tomorrow(now()),out=[eventCard(n,'Homme'),heading('Letis',Object.keys(b.menu).length+' / '+R.menu)],send=firm.send
  for(const g of Object.keys(b.menu)){
    const left=stockOf(b,g),come=comingOf(b,g),yes=b.was,plan=b.plan[g]||0,want=asks(b,g,n),step=d=>()=>send('plan',{g,n:Math.max(0,Math.min(R.shelf,plan+d))})
    const minus=go('5 vähem',step(-5),''),plus=go('5 rohkem',step(5),'');minus.disabled||=plan<=0;plus.disabled||=plan>=R.shelf;keyed(minus,'miinus-'+g);keyed(plus,'pluss-'+g);minus.setAttribute('aria-label',goods[g].name+': viis vähem');plus.setAttribute('aria-label',goods[g].name+': viis rohkem')
    const need=Math.max(5,Math.min(20,Math.ceil((want-left-come)/5)*5)),free_=R.shelf-left-come,m=Math.min(need,free_),cost=soonCost(b,g,m)
    out.push(card(el('div','ph-lineup',el('div','',el('b','ph-big',goods[g].name+' · '+say(priceOf(b,g))),el('small','',goods[g].line+' · peab '+lifeOf(b,g)+' p'))),
      segmented(levels.map(k=>({id:k,text:levelName[k]+' '+say(priceAt(g,k))})),b.menu[g],k=>{if(k!==b.menu[g])send('menu',{g,level:k})},{label:goods[g].name+': hind'}),
      facts(['Riiulil',left+(come?' · teel '+come:'')],yes&&['Eile müüdud',(yes.sold[g]||0)+(yes.missed[g]?' · puudu '+yes.missed[g]:'')+(yes.waste[g]?' · prügi '+yes.waste[g]:'')],['Homme küsitakse','umbes '+want],['Pagar täidab hommikul',plan+' tükini']),
      actions(minus,plus),
      left+come<3&&m>0&&go('Too kohe '+m+' · '+say(cost),()=>send('soon',{g,n:m,price:cost}),''),
      Object.keys(b.menu).length>1&&go('Võta letist ära',()=>send('menu',{g,level:null}),'')))
  }
  const rest=goodKeys.filter(g=>!b.menu[g]);out.push(note('Pagar täidab riiuli igal hommikul kell '+R.morning+' nii mitmeni, kui siin kirjas. Kohe toomine on kallim.'))
  if(rest.length)out.push(heading('Mida veel müüa?'),list(...rest.map(g=>row({lead:'plus',title:goods[g].name,sub:goods[g].line+' · homme küsitaks umbes '+asks(b,g,n),value:say(priceAt(g,'tava')),fn:()=>Object.keys(b.menu).length>=R.menu?toast('Letti mahub '+R.menu+' asja. Võta enne midagi ära.'):send('menu',{g,level:'tava'})}))))
  out.push(...supply('cafe',{kala:'Üks ports teeb ühe võileiva '+say(worth('kala'))+' odavamaks.',aed:'Pool kasti teeb ühe supi '+say(worth('aed')/2)+' odavamaks.'})) // B2255
  return out
}
function people(b){
  const day=dayOf(now())
  return firm.people(b,{does:q=>!onDuty(b,q,now(),day)?'kodus':isOpen(b,now())?'leti taga':'valmistab ette',done:q=>{const n=q.day===day?q.count:0;return ['Kandikuid täna',n+(n>comfyOf(b)?' · väsinud':' / '+comfyOf(b))]},
    hint:'Kiida neid kohvikus: hea sõna ei maksa midagi. Üks jõuab vaikse päeva, kaks tavalise, kolm ka laupäeva.',room:'Leti taga on ruumi '+R.people+' inimesele.'})
}
function place(b){
  return [heading('Lauad'),card(text(b.more<R.more.most?'Rohkem laudu tähendab rohkem inimesi, aga ka suuremat üüri ja pikemat järjekorda.':'Saal on laudu täis.'),b.more<R.more.most&&go('Osta kaks lauda · '+say(R.more.price),()=>firm.send('more'),''),b.more<R.more.most&&note('Üür on siis '+say(R.more.rent)+' päevas suurem.')),
    ...firm.kits(b),
    facts(['Üür päevas',say(rentOf(b))],['Lahti','kell '+R.open+'–'+R.shut],['Maine',fameWord(b.fame)+(b.fame>=60?' · käib rohkem rahvast':b.fame<40?' · käib vähem rahvast':'')]),...firm.sign(b)]
}
onSetup(()=>{net.onCafe=firm.receive})
testApi({cafe:{get view(){return firm.view},get front(){return firm.front},get shops(){return firm.shops},get of(){return firm.of},live,send,show,load,get waiting(){return firm.waiting},inside}})
