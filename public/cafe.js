// B2088: the café on the page: what the server tells about it ({cafe:{…}}, server/msg/business.mjs) and its page in the app "Äri" (business.js).
// The rules are in cafe-rules.js, the room in plugins/kohvik, the front in the street in cafe-street.js. The page only asks; an act carries a
// mark of its own, kept until it is answered and sent again after a break in the line, so that it counts once.
import {rates,R,goods,events,goodKeys,levels,priceAt,priceOf,stockOf,comingOf,lifeOf,dayWants,eventOf,dayNumber,rentOf,soonCost,settle,todo,kinds,signKind,dayProfit,lesson,closing,mayClose,isOpen,cafe,atPlace,tomorrow,list as words,room,regulars,DAY} from './cafe-rules.js'
import {levelName,traits,surprises} from './cafe-lines.js'
import {dayOf,say,spell,firmName,nameMost} from './business-rules.js'
import {candidates,who,offerOf as wageOf,comfyOf,moodWord,onDuty,placesOf} from './business-staff.js'
import {kitsOf,has,fameWord,waiting as caller} from './business-parts.js'
import {others,redraw,looking,go as goOf,twice as twiceOf,cardPays,picker,signed,faceOf,way,free,wants,show as open} from './business.js'
import {signIcon} from './crew-art.js'
import {el,button,actions,segmented,field,input,euros,inline,card,heading,text,note,figure,facts,bar,row,list,empty,keyed} from './phone-ui.js'
import {capOf} from './earn-rules.js'
import {funds} from './pay-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onSetup,onUi,testApi,p,w,net,stats,phoneApp} from './game.js'

// view: one's own café; front: the one another owns that one looks at (of: which), shops: all there are: {k, name, colour, sign, mine}.
export let view=null,front=null,of=null,shops=[]
export const changed=[] // fn() when the state is new
let gotOn=null,asked=0,waiting=null,tab='now'
const now=()=>net.now(),keep={}
let look={colour:3,sign:'kilu'}
// The state brought up to this moment, as the server will say it too.
export function live(){
  if(!view)return null
  const b=structuredClone(view);return settle(b,Math.max(view.clock,now()),()=>view.rain||0)
}
export function load(force,to){
  if(!net?.online||!force&&(gotOn===net.id||now()<asked))return
  asked=now()+5000;net.send({cafe:{view:true,...to!==undefined?{of:to}:{}}})
}
const mark=()=>'c'+Math.random().toString(36).slice(2,10)+Date.now().toString(36)
export function send(op,o={},then,failed){
  if(!net.online)return toast('Pole ühendust')
  if(waiting&&now()<waiting.until)return
  waiting={o:{op,key:mark(),...o},until:now()+4000,tries:0,then,failed};net.send({cafe:waiting.o});redraw()
}
function again(){
  if(!waiting||now()<waiting.until||!net.online)return
  if(++waiting.tries>3){const f=waiting.failed;waiting=null;toast('Server ei vasta');f?.();return redraw()}
  waiting.until=now()+4000;net.send({cafe:waiting.o})
}
const said={found:()=>'Kohvik on sinu!',look:()=>'Silt on vahetatud',menu:()=>'Tahvel on uus',plan:()=>'Pagar teab',soon:()=>'Kaup on teel. Kohal poole tunni pärast.',more:()=>'Uued lauad on saalis',wake:()=>'Kohvik on lahti',put:()=>'Raha on kassas',take:()=>'Raha on sinu käes',close:m=>'Kohvik on kinni. Tagasi said €'+m.got,
  hire:m=>m.no?m.no+' ütles ära ja läks mujale':'Tere tulemast tööle!',fire:()=>'Teie teed läksid lahku',free:()=>'Täna on vaba päev',bonus:()=>'Preemia on makstud',kit:()=>'Uus asi on kohvikus',sell:()=>'Asi on müüdud'}
const low=g=>goods[g].name.toLowerCase()
const news={guest:m=>[(m.by||'Keegi')+' sõi sinu juures',goods[m.g]?.name+' · +€'+m.price],empty:()=>['Midagi sai otsa',view.menu&&words(Object.keys(view.menu).filter(g=>!stockOf(view,g)&&!comingOf(view,g)).map(low))],
  rest:()=>['Kohvik on kinni','Sind ei olnud kaua. Üür enam ei jookse'],left:()=>[who(view,view.left).first+' läks ära','Ta oli juba ette hoiatanud'],
  warn:()=>[view.people.filter(q=>q.warn).map(q=>who(view,q).first).join(' ja ')+' tahab ära minna','Räägi temaga, anna vaba päev või preemia'],chance:()=>[surprises[view.chance.id]?.title||'Külaline',chanceText(view)]}
export const chanceName=b=>{const q=b.people.find(q=>q.n===b.chance.n);return surprises[b.chance.id]?.who||(q?who(b,q).first:'Töötaja')}
const chanceText=b=>(surprises[b.chance.id]?.text||'{} tahab palgast rääkida.').replace('{}',chanceName(b))
function receive(m){
  const mine=waiting&&(m.did===waiting.o.op||m.error)
  if('view' in m){view=m.view;shops=m.shops||[];front=m.front||null;of=m.of??null;gotOn=net.id}
  if(m.error)toast(m.error)
  if(m.did){sound.ping();const f=said[m.did];if(f)toast(f(m))}
  if(m.news&&news[m.news]&&view){const [a,b]=news[m.news](m);sound.ping();toast(a+' · '+b);if(!looking('cafe'))phoneApp?.mark('firma',1)}
  if(mine||waiting&&'view' in m&&!m.news&&!m.did&&!m.error&&waiting.tries){const f=m.error?waiting.failed:waiting.then;waiting=null;f?.(m)}
  for(const fn of changed)fn()
  if('view' in m||m.error)redraw(m.did==='found')
}
export function show(t){tab=t||tab;open(undefined,'cafe');redraw(true)}
export const inside=()=>w.game?.id===room
export const here=()=>atPlace({room:p.room,x:p.x,z:p.z})

// ---- The pages.
const busy=()=>!!waiting,go=(t,fn,kind,ic)=>goOf(t,fn,kind,ic,busy()),twice=(k,name,fn,then)=>twiceOf(k,name,fn,then,busy())
const guide=()=>{way(cafe.name,cafe);toast('Kaardil: '+cafe.name)}
const nameField=()=>keep.name??=input({maxLength:nameMost,placeholder:'Näiteks Mari Kohvik',value:firmName((p.name||'').slice(0,13)+' Kohvik')||'Minu Kohvik'},'Kohviku nimi')
function start(){
  if(gotOn===null)return [empty('firma','Küsin serverilt…')]
  const n=nameField(),talk=card(figure('Kohvik','€'+R.price.toLocaleString('et-EE'),cafe.name+', '+cafe.street),
    text('Sinu nimi sildil, viis asja letis ja uks tänavale. Sina otsustad, mida müüd, mis hinnaga ja kui palju pagar igal hommikul toob.'),
    note('Mis õhtuks müümata jääb, läheb varsti prügikasti. Mis otsa saab, jääb müümata. Üür on '+say(R.rent)+' päevas. Oma rahakotist kohvik ise midagi ei võta.'))
  if(!here())return [talk,actions(button('Juhata kohvikusse',guide,'go','route')),note('Osta saad kohviku ukse juures või sees.')]
  return [talk,heading('Sinu silt'),card(field('Nimi',n),...picker(look,v=>{look=v}),go('Osta kohvik · €'+R.price.toLocaleString('et-EE'),()=>{
    const name=firmName(n.value);if(!name)return toast('Nimi: 3–20 tähte või numbrit')
    if(funds(stats)<R.price)return toast('Raha ei jätku · vaja €'+R.price)
    send('found',{name,...look,price:R.price,card:cardPays(R.price)||undefined})
  }))]
}
function visitor(b){
  const c=b.chance,s=surprises[c.id],far=s?.far
  return card(el('b','ph-big',s?s.title:'Jutt palgast'),text(chanceText(b)),actions(go('Lähen kohvikusse',guide,'go','route'),far?go(far[0],()=>send('meet',{id:c.id,way:'far'}),''):go('Räägime hiljem',()=>send('meet',{id:c.id,way:'far'}),'')),
    note('Ootab veel '+spell(c.until-now())+'. Kohapeal saad parema tulemuse. Kui ei jõua, pole midagi kaotatud.'))
}
const sum=q=>Object.values(q||{}).reduce((s,n)=>s+n,0)
const eventCard=(n,name)=>{const e=events[eventOf(n)];return card(el('b','ph-big',name+': '+e.name.toLowerCase()),text(e.text))}
function today(b){
  const t=todo(b,now()),out=[],n=dayNumber(dayOf(now()))
  if(caller(b,now()))out.push(visitor(b))
  const open_=isOpen(b,now()),head=card(el('div','ph-lineup',signIcon(b.sign,b.colour,48),el('div','',el('b','ph-big',b.name),el('small','',(open_?'lahti':'kinni')+' · '+fameWord(b.fame)+' maine'))),text(t.text));out.push(head)
  if(t.k==='debt'||t.k==='rest'){head.append(go(t.k==='debt'?'Mine kassasse':'Ava kohvik uuesti',()=>{if(t.k==='debt'){tab='till';redraw(true)}else send('wake')}));return out}
  if(t.k==='people')head.append(go('Otsi töötajaid',()=>{tab='people';redraw(true)}))
  if(t.k==='empty'||t.k==='plan')head.append(go(t.k==='plan'?'Pagari nimekiri':'Vaata letti',()=>{tab='counter';redraw(true)}))
  out.push(heading('Täna'),card(facts(['Müüdud',sum(b.sold)+' asja'],sum(b.missed)&&['Otsas, kui küsiti',sum(b.missed)+' korda'],Math.round(b.queue)&&['Järjekorrast lahkus',Math.round(b.queue)+' inimest'],['Tulemus',signed(dayProfit((b.book||[]).filter(l=>l.day===dayOf(now()))))],['Kassas',say(b.till)])))
  if(b.was)out.push(heading('Mida eilne õpetas'),card(text(lesson(b.was))))
  out.push(eventCard(n+1,'Homme'),note('Seisa ise leti taha: kuni '+R.counter.day+' klienti päevas, igaüks teeb kohviku nime paremaks.'+(b.shifts?' Täna teenindasid '+b.shifts+'.':'')))
  const l=regulars.map((r,i)=>({r,j:b.regs?.[i]||0}));if(l.some(q=>q.j))out.push(heading('Püsikliendid'),list(...l.map(({r,j})=>row({lead:'friends',title:r.name,sub:'kell '+r.hour+' · '+low(r.wants),value:j>=R.regular.joy?'käib alati':j?'käib vahel':'ei käi'}))))
  return out
}
// The counter: each thing with its price, what is left, and how many the baker brings; what a day asks for is the guide.
const asks=(b,g,n)=>Math.round(dayWants(b,g,n))
function counter(b){
  const n=tomorrow(now()),out=[eventCard(n,'Homme'),heading('Letis',Object.keys(b.menu).length+' / '+R.menu)]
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
  return out
}
const line=q=>[el('span','ph-text','+ '+traits[q.good]+'.'),el('span','ph-text','− '+traits[q.bad]+'.')]
const person=(q,sub,...more)=>card(el('div','ph-lineup',faceOf(q),el('div','',el('b','ph-big',q.name),el('small','',sub))),...line(q),...more)
function people(b){
  const day=dayOf(now()),mine=b.people.map(q=>{
    const o=who(b,q),off=q.off===day,n=q.day===day?q.count:0
    return person(o,(off?'vaba päev':!onDuty(b,q,now(),day)?'kodus':isOpen(b,now())?'leti taga':'valmistab ette')+' · '+moodWord(q.mood),bar(q.mood/100,q.mood<rates.warn?'var(--bad)':q.mood<50?'var(--warn)':''),
      q.warn?text(o.first+' tahab ära minna. Kui tuju ei parane, lahkub ta ööpäeva pärast.'):q.short===day&&note('Palk jäi täna saamata: kassa oli tühi.'),
      facts(['Palk tööpäevas',say(q.wage)],['Kandikuid täna',n+(n>comfyOf(b)?' · väsinud':' / '+comfyOf(b))]),actions(go('Vaba päev',()=>send('free',{n:q.n}),''),go('Preemia · '+say(rates.bonus),()=>send('bonus',{n:q.n}),'')),
      twice('cfire'+q.n,'Lase lahti',()=>send('fire',{n:q.n}),'Lased lahti: '+o.first+' · vajuta uuesti'))
  }),places=placesOf(b)-b.people.length,l=places>0&&!b.rest?candidates(b,now()):[]
  return [...mine,mine.length>0&&note('Kiida neid kohvikus: hea sõna ei maksa midagi. Üks jõuab vaikse päeva, kaks tavalise, kolm ka laupäeva.'),heading('Otsivad tööd',places>0?places+' koht'+(places>1?'a':'')+' vaba':'kohad on täis'),
    places<=0?note('Leti taga on ruumi '+placesOf(b)+' inimesele.'):!l.length&&note('Praegu ei otsi keegi tööd. Vaata homme uuesti.'),
    ...l.map(q=>person(q,'küsib '+say(q.wage)+' tööpäevas',actions(go('Võta tööle',()=>send('hire',{n:q.n})),go('Paku '+say(wageOf(q,true)),()=>send('hire',{n:q.n,less:true}),'')))),l.length>0&&note('Tööriided maksavad '+say(rates.hire)+'. Madalama palga peale võib inimene ära öelda.')].filter(Boolean)
}
function money(b){
  const n=keep.sum??=euros('Summa',''),much=()=>Math.floor(+n.input.value)||0,clear=()=>{n.input.value=''},m=new Map()
  for(const l of b.book||[]){if(!m.has(l.day))m.set(l.day,[]);m.get(l.day).push(l)}
  const all=[...m.keys()].filter(d=>m.get(d).some(l=>l.cents)),name=d=>d===dayOf(now())?'Täna':d===dayOf(now()-DAY)?'Eile':new Date(d+'T12:00Z').toLocaleDateString('et',{weekday:'long',day:'numeric',month:'long'})
  return [card(figure('Kassa',say(b.till),b.till<0?'Kassa on võlgu':'Siit makstakse kaup, palk ja üür'),inline(n.box,go('Pane',()=>much()?send('put',{n:much()},clear):toast('Kirjuta summa'),''),go('Võta välja',()=>much()?send('take',{n:much()},clear):toast('Kirjuta summa'))),
      note('Taskus on €'+Math.floor(stats.money)+'. Ise saad kassat täita kuni €'+rates.put+', kasumit saad välja võtta kuni €'+capOf('business').hour+' tunnis kõigist äridest kokku.')),
    ...all.length?[heading('Raamat'),...all.map((d,i)=>i<3?card(el('b','ph-big',name(d)+' '+signed(dayProfit(m.get(d)))),facts(...m.get(d).filter(l=>kinds[l.kind]&&l.cents).sort((x,y)=>y.cents-x.cents).map(l=>[kinds[l.kind]+(l.kind==='sales'||l.kind==='guest'?' · '+l.n:''),signed(l.cents)]))):row({lead:dayProfit(m.get(d))<0?'out':'in',title:name(d),value:signed(dayProfit(m.get(d)))}))]:[empty('news','Raamat on tühi','Siia tulevad iga päeva tulud ja kulud.')]].filter(Boolean)
}
function place(b){
  const n=nameField(),free_=rates.kits-b.kit.length,kits=kitsOf(b),back=closing(b)
  if(!keep.named){n.value=b.name;look={colour:b.colour,sign:b.sign};keep.named=true}
  return [heading('Lauad'),card(text(b.more<R.more.most?'Rohkem laudu tähendab rohkem inimesi, aga ka suuremat üüri ja pikemat järjekorda.':'Saal on laudu täis.'),b.more<R.more.most&&go('Osta kaks lauda · '+say(R.more.price),()=>send('more'),''),b.more<R.more.most&&note('Üür on siis '+say(R.more.rent)+' päevas suurem.')),
    heading('Varustus','ruumi '+free_+' / '+rates.kits),...Object.entries(kits).sort((x,y)=>has(b,y[0])-has(b,x[0])).map(([id,k])=>{const c=rates[id].price,sell=Math.floor(c*rates.back)
    return card(el('b','ph-big',k.name),text(k.line),has(b,id)?twice('csell'+id,'Müü ära · '+say(sell),()=>send('sell',{id}),'Tagasi saad '+say(sell)+' · vajuta uuesti'):free_>0?go('Osta · '+say(c),()=>send('kit',{id}),''):note('Ruumi ei ole.'))}),
    facts(['Üür päevas',say(rentOf(b))],['Lahti','kell '+R.open+'–'+R.shut],['Maine',fameWord(b.fame)+(b.fame>=60?' · käib rohkem rahvast':b.fame<40?' · käib vähem rahvast':'')]),
    heading('Silt'),card(field('Nimi',n),...picker(look,v=>{look=v}),go('Vaheta silt',()=>{const name=firmName(n.value);if(!name)return toast('Nimi: 3–20 tähte või numbrit');send('look',{name,...look})},'')),
    actions(button('Juhata kohvikusse',guide,'','route')),heading('Lõpeta'),mayClose(b)?note(mayClose(b)+'.'):twice('cclose','Pane kohvik kinni',()=>send('close',{least:back}),'Tagasi saad €'+back+' · vajuta uuesti'),
    note('Tagasi tuleb '+Math.round(rates.back*100)+'% hinnast ja see, mis on kassas. Kauba ja laudade eest ei maksta midagi.')]
}
others.push({id:'cafe',name:'Kohvik',mine:()=>!!view,back(){keep.named=false;load(true)},
  brief(){const b=live();if(!b)return {price:R.price,where:cafe.name+' · '+cafe.street};const t=todo(b,now());return {name:b.name,colour:b.colour,sign:b.sign,line:t.text,till:b.till,call:wants(b,t.k)}},
  key(){const b=live();return JSON.stringify(['cafe',tab,here(),b&&{...b,clock:0,owed:0,part:0,queue:Math.round(b.queue),fame:Math.round(b.fame),people:b.people.map(q=>({...q,work:0,mood:Math.round(q.mood)}))},Math.floor(now()/60e3)])},
  draw(){const b=live();if(!b)return start();return [segmented([{id:'now',text:'Täna'},{id:'counter',text:'Lett'},{id:'people',text:'Inimesed'},{id:'till',text:'Raha'},{id:'place',text:'Koht'}],tab,t=>{tab=t;keep.named=false;redraw(true)},{label:'Vaade'}),...{now:today,counter,people,till:money,place}[tab]?.(b)||today(b)].flat().filter(Boolean)}})
onSetup(()=>{net.onCafe=receive})
let next=0,offered=0
onUi(620.9,()=>{
  const t=performance.now();if(t<next)return;next=t+1000;if(!net?.online)return
  load();again()
  if(t>=offered&&view&&!view.rest&&now()>=view.gap&&!caller(view,now())&&(free()||inside())){offered=t+20000;net.send({cafe:{ready:true}})}
})
testApi({cafe:{get view(){return view},get front(){return front},get shops(){return shops},get of(){return of},live,send,show,load,get waiting(){return waiting},inside}})
