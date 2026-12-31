// B2091: the submarine yard on the page: what the server tells about it ({yard:{…}}, server/msg/business.mjs) and its page in the app "Äri"
// (business.js). The rules are in yard-rules.js, the hall in plugins/laevatehas, the launch on the quay in yard-launch.js. The page only
// asks; an act carries a mark of its own, kept until it is answered and sent again after a break in the line.
import {rates,R,clients,models,sources,paces,offers,priceOf,settle,todo,needOf,share,building,goes,doneAt,lateBy,leakWord,leakCost,result,dropCost,kinds,signKind,dayProfit,yard,atPlace,onQuay,closing,mayClose,stages,H,DAY,room,mayKeep,keepPrice,paints} from './yard-rules.js'
import {stageName,paceName,traits,surprises} from './yard-lines.js'
import {dayOf,say,spell,firmName,nameMost} from './business-rules.js'
import {candidates,who,offerOf as wageOf,comfyOf,moodWord,onDuty,placesOf} from './business-staff.js'
import {kitsOf,has,fameWord,waiting as caller} from './business-parts.js'
import {others,redraw,looking,go as goOf,twice as twiceOf,cardPays,picker,signed,faceOf,way,free,wants,show as open} from './business.js'
import {supply} from './goods.js' // B2255
import {ownSteel} from './yard-rules.js'
import {looks} from './sub-art.js'
import {signIcon} from './crew-art.js'
import {el,button,actions,segmented,field,input,euros,inline,card,heading,text,note,figure,facts,bar,row,list,empty,swatches} from './phone-ui.js'
import {capOf} from './earn-rules.js'
import {funds} from './pay-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onSetup,onUi,testApi,p,w,net,stats,phoneApp} from './game.js'

export let view=null,firms=[],front=null,event=null // event: the launch or the trial that is on now, everybody's
export const changed=[],shown=[] // fn() when the state is new; fn(event, mine) when a launch or a trial begins
let gotOn=null,asked=0,waiting=null,tab='ship',due=0
const now=()=>net.now(),keep={}
let look={colour:2,sign:'kilu'}
// The state brought up to this moment, as far as the page can know it: what leaks is the server's.
export function live(){
  if(!view)return null
  const b={...view,dice:0,rolls:0,taken:view.taken||[],log:view.log||[],people:view.people.map(q=>({...q})),ship:view.ship&&{...view.ship,hid:0,trouble:0,steel:view.ship.steel&&{...view.ship.steel},motor:view.ship.motor&&{...view.ship.motor}}}
  return settle(b,Math.max(view.clock,now()),()=>view.rain||0)
}
export function load(force){
  if(!net?.online||!force&&(gotOn===net.id||now()<asked))return
  asked=now()+5000;net.send({yard:{view:true}})
}
const mark=()=>'y'+Math.random().toString(36).slice(2,10)+Date.now().toString(36)
export function send(op,o={},then){
  if(!net.online)return toast('Pole ühendust')
  if(waiting&&now()<waiting.until)return
  waiting={o:{op,key:mark(),...o},until:now()+4000,tries:0,then};net.send({yard:waiting.o});redraw()
}
function again(){
  if(!waiting||now()<waiting.until||!net.online)return
  if(++waiting.tries>3){waiting=null;toast('Server ei vasta');return redraw()}
  waiting.until=now()+4000;net.send({yard:waiting.o})
}
const said={found:()=>'Laevatehas on sinu!',look:()=>'Silt on vahetatud',order:()=>'Tellimus on käes. Ettemaks on kassas.',buy:()=>'Tellitud',next:()=>stageName[view.ship?.stage]+' algab',pace:()=>'Tempo on '+paceName[view.ship?.pace][0].toLowerCase(),
  weld:m=>m.found?'Leidsid lekke ja panid selle kinni!':m.left?'Hea õmblus! Täna jaksad veel '+m.left:'Tänaseks aitab, silmad on väsinud',check:()=>'Laev läheb surve alla',mend:()=>'Laev tõsteti tagasi halli',
  hand:m=>'Laev on üle antud. Kassasse tuli '+say(m.got),drop:()=>'Tellimusest loobutud',keep:m=>m.kept?.at?'Laev on sinu! Ootab tehase kõrval ujuvkai otsas':'Laev on sinu! Too see kohale telefonist: Sõidukid',wake:()=>'Tehas on lahti',put:()=>'Raha on kassas',take:()=>'Raha on sinu käes',close:m=>'Tehas on kinni. Tagasi said €'+m.got,
  hire:m=>m.no?m.no+' ütles ära ja läks mujale':'Tere tulemast tööle!',fire:()=>'Teie teed läksid lahku',free:()=>'Täna on vaba päev',bonus:()=>'Preemia on makstud',kit:()=>'Uus asi on hallis',sell:()=>'Asi on müüdud'}
const news={stage:()=>[stageName[view.ship.stage]+' on valmis','Vaata üle ja alusta järgmist'],steel:()=>['Teras on hallis','Kerega saab alustada'],motor:()=>['Mootor on hallis','Kraana juba ootab'],
  checked:()=>[view.ship.found?'Surveproov leidis '+view.ship.found+(view.ship.found>1?' leket':' lekke'):'Surveproov: kõik tihe',view.ship.found?'Keevitajad panevad kinni':'Võib edasi minna'],mended:()=>['Vead on korras','Laev on uuesti vees'],
  late:()=>['Tähtaeg on möödas','Iga päev maksab trahvi '+say(view.ship.late)],rest:()=>['Laevatehas on kinni','Sind ei olnud kaua. Üür ja tähtaeg ootavad'],
  left:()=>[who(view,view.left).first+' läks ära','Ta oli juba ette hoiatanud'],warn:()=>[view.people.filter(q=>q.warn).map(q=>who(view,q).first).join(' ja ')+' tahab ära minna','Räägi temaga, anna vaba päev või preemia'],chance:()=>[surprises[view.chance.id]?.title||'Külaline',chanceText(view)]}
export const chanceName=b=>{const q=b.people.find(q=>q.n===b.chance.n);return surprises[b.chance.id]?.who||(q?who(b,q).first:'Töötaja')}
const chanceText=b=>(surprises[b.chance.id]?.text||'{} tahab palgast rääkida.').replace('{}',chanceName(b))
function receive(m){
  const mine=waiting&&(m.did===waiting.o.op||m.error)
  if('view' in m){view=m.view;firms=m.firms||firms;front=m.front||null;gotOn=net.id}
  if(m.show&&(!event||m.show.at!==event.at)){event=m.show;for(const fn of shown)fn(event,event.by===net.id)}
  if(m.error)toast(m.error)
  if(m.did){sound.ping();const f=said[m.did];if(f)toast(f(m))}
  if(m.news&&news[m.news]){const [a,b]=news[m.news]();sound.ping();toast(a+' · '+b);if(!looking('yard'))phoneApp?.mark('firma',1)}
  if(mine||waiting&&m.view&&!m.news&&!m.did&&!m.error&&waiting.tries){const f=waiting.then;waiting=null;if(!m.error)f?.(m)}
  for(const fn of changed)fn()
  if('view' in m||m.error)redraw(m.did==='order'||m.did==='found'||m.did==='hand'||m.did==='keep')
}
export function show(t){tab=t||tab;open(undefined,'yard');redraw(true)}
export const inside=()=>w.game?.id===room
export const here=()=>atPlace({room:p.room,x:p.x,z:p.z})

// ---- The pages.
const busy=()=>!!waiting,go=(t,fn,kind,ic)=>goOf(t,fn,kind,ic,busy()),twice=(k,name,fn,then)=>twiceOf(k,name,fn,then,busy())
const guide=()=>{way(yard.name,yard.door);toast('Kaardil: '+yard.name)}
// The ship from the side, filled as far as it is built.
function picture(model,part,h=54){
  const {top,low,trim}=looks[model],hex=n=>'#'+n.toString(16).padStart(6,'0'),long={vaatleja:150,aknalaev:190,kuldkala:225}[model],x=(240-long)/2,cut=part?x+long*part:0,id='s'+model
  const e=el('div','ph-ship');e.setAttribute('aria-hidden','true')
  const shape=`<path d="M${x} 38 Q${x+22} 20 ${x+long*.35} 20 H${x+long-20} Q${x+long} 21 ${x+long} 38 Q${x+long} 55 ${x+long-20} 56 H${x+long*.35} Q${x+22} 56 ${x} 38Z"/><path d="M${x+long*.44} 21 l4 -13 h${long*.15} l7 13Z"/><path d="M${x+long*.52} 8 v-7 h8" fill="none"/><path d="M${x+3} 38 l-7 -12 v24Z"/>`
  e.innerHTML=`<svg viewBox="0 0 240 60" height="${h}" role="presentation"><defs><clipPath id="${id}"><rect x="0" y="0" width="${cut}" height="60"/></clipPath></defs><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 4" opacity=".5">${shape}</g><g clip-path="url(#${id})"><g fill="${hex(top)}" stroke="${hex(top)}" stroke-width="2">${shape}</g><rect x="${x+8}" y="44" width="${long-20}" height="9" rx="4" fill="${hex(low)}"/>${[.36,.5,.64,.78].map(k=>`<circle cx="${x+long*k}" cy="33" r="5" fill="#8fdcf2" stroke="${hex(trim)}" stroke-width="2"/>`).join('')}</g></svg>`
  return e
}
const nameField=()=>keep.name??=input({maxLength:nameMost,placeholder:'Näiteks Mari Laevad',value:firmName((p.name||'').slice(0,13)+' Laevad')||'Minu Laevad'},'Tehase nimi')
function start(){
  if(gotOn===null)return [empty('firma','Küsin serverilt…')]
  const n=nameField(),talk=card(picture('kuldkala',1),figure('Allveelaevatehas','€'+R.price.toLocaleString('et-EE'),'Vana laevahall, '+yard.street),
    text('Siin ehitati allveelaevu juba sada aastat tagasi. Nüüd oled sina kapten: võtad tellimusi, ostad terast ja mootoreid, palkad keevitajad ja lased laevad vette.'),
    note('Üks laev valmib nelja kuni seitsme päevaga. Üür on '+say(R.rent)+' päevas. Oma rahakotist tehas ise midagi ei võta.'))
  if(!here())return [talk,actions(button('Juhata laevatehasesse',guide,'go','route')),note('Osta saad tehase ukse juures või hallis.')]
  return [talk,heading('Sinu silt'),card(field('Nimi',n),...picker(look,v=>{look=v}),go('Osta tehas · €'+R.price.toLocaleString('et-EE'),()=>{
    const name=firmName(n.value);if(!name)return toast('Nimi: 3–20 tähte või numbrit')
    if(funds(stats)<R.price)return toast('Raha ei jätku · vaja €'+R.price)
    send('found',{name,...look,price:R.price,card:cardPays(R.price)||undefined})
  }))]
}
const days=ms=>{const h=Math.max(1,Math.round(ms/H));return h<24?h+' h':Math.floor(h/24)+' p'+(h%24?' '+h%24+' h':'')}
function orders(b){
  return [heading('Kes tahab laeva?'),...offers(b,now()).map(o=>{
    const c=clients[o.client],m=models[o.model]
    return card(el('b','ph-big',c.name),text('„'+c.line+'“'),picture(o.model,1,44),facts(['Laev',m.name+' · '+m.line.toLowerCase()],['Hind',say(o.price)],['Ettemaks kohe',say(o.first)],['Aega',days(o.days*DAY)],['Iga leke',say(Math.round(o.price*o.leak/100)*100)],['Iga hiline päev',say(o.late)]),
      note(c.care+'.'),go('Võta tellimus',()=>send('order',{n:o.n})))
  }),note('Homme on siin uued soovid. Tühi hall maksab samuti üüri.'),...scrap()]
}
const scrap=()=>supply('yard',{raud:'Vanaraua-Villu võtab metalli terase hinnast maha.'})
const goods=(b,what)=>{
  const s=b.ship,q=s[what],names=sources[what],title=what==='steel'?'Teras':'Mootor'
  if(q)return q.here?null:row({lead:'route',title:title+' on teel',sub:names[q.from].name,value:spell(q.at-now())})
  return el('div','',heading(what==='steel'?'Kust tuleb teras?':'Kust tuleb mootor?'),list(...Object.keys(names).map(k=>{const c=priceOf(b,what,k,now());return row({title:names[k].name,sub:names[k].line,value:say(c-ownSteel(b,what,k,c).save),under:ownSteel(b,what,k,c).n?'+ '+ownSteel(b,what,k,c).n+' kg metalli':undefined,fn:()=>b.till<c-ownSteel(b,what,k,c).save?toast('Kassas on '+say(b.till)):send('buy',{what,from:k,price:c})})})),note('Hinnad muutuvad iga päev.'))
}
function visitor(b){
  const c=b.chance,s=surprises[c.id],far=s?.far
  return card(el('b','ph-big',s?s.title:'Jutt palgast'),text(chanceText(b)),actions(go('Lähen halli',guide,'go','route'),far?go(far[0],()=>send('meet',{id:c.id,way:'far'}),''):go('Räägime hiljem',()=>send('meet',{id:c.id,way:'far'}),'')),
    note('Ootab veel '+spell(c.until-now())+'. Hallis saad parema tulemuse. Kui ei jõua, pole midagi kaotatud.'))
}
function ship(b){
  const t=todo(b,now()),s=b.ship,out=[]
  if(caller(b,now()))out.push(visitor(b))
  const head=card(el('div','ph-lineup',signIcon(b.sign,b.colour,48),el('div','',el('b','ph-big',b.name),el('small','',s?models[s.model].name+' · '+clients[s.client].name:'Laevu ehitatud: '+b.built))),s&&picture(s.model,share(s)),text(t.text));out.push(head)
  if(t.k==='debt'||t.k==='rest'){head.append(go(t.k==='debt'?'Mine kassasse':'Ava tehas uuesti',()=>{if(t.k==='debt'){tab='till';redraw(true)}else send('wake')}));return out}
  if(!s)return [...out,...orders(b)]
  if(building(s)&&!s.ready){const need=needOf(s),end=doneAt(b,now());head.append(bar(s.done/need),note(stageName[s.stage]+' '+Math.floor(s.done/need*100)+'%'+(end?' · valmis umbes '+days(end-now())+' pärast':'')))}
  if(t.k==='next')head.append(go('Kõik on hea, edasi',()=>send('next')))
  if(t.k==='people')head.append(go('Otsi töötajaid',()=>{tab='people';redraw(true)}))
  if(t.k==='launch')head.append(...onQuay({room:p.room,x:p.x,z:p.z})?[go('Pidu ja veeskamine · '+say(R.party),()=>send('launch',{party:true})),go('Lase vaikselt vette',()=>send('launch',{party:false}),'')]:[go('Juhata kaile',guide,'go','route'),note('Laeva lased vette ise kohapeal. Vali hetk, millal kõik on näha.')])
  if(t.k==='trial')head.append(go('Alusta proovisõitu',()=>send('trial')),note('Kailt on kõige parem vaadata.'))
  if(t.k==='hand'){
    const {off,get}=result(s),n=s.trial.leaks
    head.append(facts(['Lekkeid',String(n)],['Mootor',s.trial.motor?'jäi seisma':'töötas hästi'],off&&['Tellija jätab maksmata',say(off)],['Kassasse tuleb',say(get)]),go('Anna laev üle',()=>send('hand')),...n||s.trial.motor?[go('Tagasi halli ja korda · '+say(R.back.price),()=>send('mend'),''),note('Parandus võtab aega. Tähtaeg '+(now()>s.due?'on juba möödas.':'on '+days(s.due-now())+' pärast.'))]:[])
  }
  if(t.k==='hand'&&mayKeep(s)){ // B2212
    const cost=keepPrice(s.model),c=paints[s.model].includes(keep.paint)?keep.paint:paints[s.model][0]
    out.push(heading('Või jäta endale'),card(text('Lase tellijal minna ja sõida ise. Sonar, haarats, raadio ja paberid tuleb laevale ise osta.'),
      swatches(paints[s.model].map(v=>({id:v,name:'#'+v.toString(16).padStart(6,'0'),look:'#'+v.toString(16).padStart(6,'0')})),c,v=>{keep.paint=v;redraw()}),
      facts(['Varustus ja paberid','€'+cost.toLocaleString('et-EE')],['Tellijale kassast',say(dropCost(s))],['Kaikoht','tasuta']),
      twice('keep','Jätan laeva endale',()=>funds(stats)<cost?toast('Raha ei jätku · vaja €'+cost):b.till<dropCost(s)?toast('Kassas on '+say(b.till)):send('keep',{colour:c,price:cost,card:cardPays(cost)||undefined}),'Maksad €'+cost.toLocaleString('et-EE')+' · vajuta uuesti')))
  }
  for(const what of ['steel','motor']){const g=stages.indexOf(s.stage)<2&&s.stage!=='mend'&&goods(b,what);if(g)out.push(g)}
  if(s.stage==='hull'&&!s.steel)out.push(...scrap())
  if(building(s)&&s.stage!=='mend')out.push(heading('Kuidas töötame?'),card(segmented(paces.map(k=>({id:k,text:paceName[k][0]})),s.pace,k=>send('pace',{pace:k}),{label:'Tempo'}),note(paceName[s.pace][1]+'.')))
  if(['engine','fit','ready'].includes(s.stage)||s.stage==='hull'&&s.ready){
    out.push(heading('Kas laev peab vett?'),card(text(s.check?'Laev on surve all.':leakWord(s.risk+s.found)),!s.check&&go('Surveproov · '+(has(b,'basin')?'tasuta':say(R.check.price)),()=>send('check'),''),note('Proov võtab '+spell(R.check.time*(has(b,'basin')?.5:1))+' ja siis laeval ei töötata. Iga leke maksab üleandmisel '+say(leakCost(s,1))+'.')))
  }
  const late=lateBy(s,now())
  out.push(heading('Tellimus'),card(facts(['Tellija',clients[s.client].name],['Tähtaeg',late?late+' p hiljaks jäänud':days(s.due-now())+' pärast'],['Veel saada',say(s.price-s.first)],['Selle laeva kulud',say(s.cost)],s.mended&&['Lekkeid kinni pandud',String(s.mended)]),note(clients[s.client].care+'.')),
    stages.indexOf(s.stage)<=2&&s.stage!=='mend'&&twice('drop','Loobu tellimusest',()=>send('drop'),'Maksad tagasi '+say(dropCost(s))+' · vajuta uuesti'))
  return out.filter(Boolean)
}
const line=q=>[el('span','ph-text','+ '+traits[q.good]+'.'),el('span','ph-text','− '+traits[q.bad]+'.')]
const person=(q,sub,...more)=>card(el('div','ph-lineup',faceOf(q),el('div','',el('b','ph-big',q.name),el('small','',sub))),...line(q),...more)
function people(b){
  const day=dayOf(now()),mine=b.people.map(q=>{
    const o=who(b,q),off=q.off===day,n=q.day===day?q.count:0
    return person(o,(off?'vaba päev':!onDuty(b,q,now(),day)?'kodus':goes(b.ship)?'tööl':'ootab tööd')+' · '+moodWord(q.mood),bar(q.mood/100,q.mood<rates.warn?'var(--bad)':q.mood<50?'var(--warn)':''),
      q.warn?text(o.first+' tahab ära minna. Kui tuju ei parane, lahkub ta ööpäeva pärast.'):q.short===day&&note('Palk jäi täna saamata: kassa oli tühi.'),
      facts(['Palk tööpäevas',say(q.wage)],['Töötunde täna',n+(n>comfyOf(b)?' · väsinud':' / '+comfyOf(b))]),actions(go('Vaba päev',()=>send('free',{n:q.n}),''),go('Preemia · '+say(rates.bonus),()=>send('bonus',{n:q.n}),'')),
      twice('yfire'+q.n,'Lase lahti',()=>send('fire',{n:q.n}),'Lased lahti: '+o.first+' · vajuta uuesti'))
  }),places=placesOf(b)-b.people.length,l=places>0&&!b.rest?candidates(b,now()):[]
  return [...mine,mine.length>0&&note('Kiida neid hallis: hea sõna ei maksa midagi. Päeval, mil tööd ei ole, palka ei maksta.'),heading('Otsivad tööd',places>0?places+' koht'+(places>1?'a':'')+' vaba':'kohad on täis'),
    places>0?l.length?note('Kaks keevitajat jõuavad rohkem, kolmas jääb juba natuke jalgu.'):note('Praegu ei otsi keegi tööd. Vaata homme uuesti.'):note('Laeva ümber mahub '+placesOf(b)+' inimest.'),
    ...l.map(q=>person(q,'küsib '+say(q.wage)+' tööpäevas',actions(go('Võta tööle',()=>send('hire',{n:q.n})),go('Paku '+say(wageOf(q,true)),()=>send('hire',{n:q.n,less:true}),'')))),l.length>0&&note('Tööriided maksavad '+say(rates.hire)+'. Madalama palga peale võib inimene ära öelda.')].filter(Boolean)
}
function money(b){
  const n=keep.sum??=euros('Summa',''),sum=()=>Math.floor(+n.input.value)||0,clear=()=>{n.input.value=''},m=new Map()
  for(const l of b.book||[]){if(!m.has(l.day))m.set(l.day,[]);m.get(l.day).push(l)}
  const all=[...m.keys()].filter(d=>m.get(d).some(l=>l.cents)),name=d=>d===dayOf(now())?'Täna':d===dayOf(now()-DAY)?'Eile':new Date(d+'T12:00Z').toLocaleDateString('et',{weekday:'long',day:'numeric',month:'long'})
  return [card(figure('Kassa',say(b.till),b.till<0?'Kassa on võlgu':'Siit makstakse palk, üür, teras ja mootorid'),inline(n.box,go('Pane',()=>sum()?send('put',{n:sum()},clear):toast('Kirjuta summa'),''),go('Võta välja',()=>sum()?send('take',{n:sum()},clear):toast('Kirjuta summa'))),
      note('Taskus on €'+Math.floor(stats.money)+'. Ise saad kassat täita kuni €'+rates.put+', kasumit saad välja võtta kuni €'+capOf('business').hour+' tunnis kõigist äridest kokku.')),
    b.ship&&note('Ettemaks ei ole veel kasum: selle laeva eest tuleb osta teras ja mootor.'),
    ...b.log.length?[heading('Valmis laevad',String(b.built)),list(...b.log.map(l=>row({lead:l.profit<0?'out':'in',title:models[l.model]?.name||'Laev',sub:[l.client==='ise'?'Jäi endale':clients[l.client]?.name,l.days+' p',l.leaks?l.leaks+(l.leaks>1?' leket':' leke'):'tihe',l.late&&l.late+' p hiljem'].filter(Boolean).join(' · '),value:signed(l.profit)})))]:[],
    ...all.length?[heading('Raamat'),...all.map((d,i)=>i<3?card(el('b','ph-big',name(d)+' '+signed(dayProfit(m.get(d)))),facts(...m.get(d).filter(l=>kinds[l.kind]&&l.cents).sort((x,y)=>y.cents-x.cents).map(l=>[kinds[l.kind],signed(l.cents)]))):row({lead:dayProfit(m.get(d))<0?'out':'in',title:name(d),value:signed(dayProfit(m.get(d)))}))]:[empty('news','Raamat on tühi','Siia tulevad iga päeva tulud ja kulud.')]].filter(Boolean)
}
function works(b){
  const n=nameField(),free_=rates.kits-b.kit.length,kits=kitsOf(b),back=closing(b)
  if(!keep.named){n.value=b.name;look={colour:b.colour,sign:b.sign};keep.named=true}
  return [heading('Varustus','ruumi '+free_+' / '+rates.kits),...Object.entries(kits).sort((x,y)=>has(b,y[0])-has(b,x[0])).map(([id,k])=>{const c=rates[id].price,sell=Math.floor(c*rates.back)
    return card(el('b','ph-big',k.name),text(k.line),has(b,id)?twice('ysell'+id,'Müü ära · '+say(sell),()=>send('sell',{id}),'Tagasi saad '+say(sell)+' · vajuta uuesti'):free_>0?go('Osta · '+say(c),()=>send('kit',{id}),''):note('Ruumi ei ole.'))}),
    facts(['Üür päevas',say(R.rent)],['Maine',fameWord(b.fame)+(b.fame>=60?' · makstakse rohkem':b.fame<40?' · makstakse vähem':'')],['Laevu ehitatud',String(b.built)]),
    heading('Silt'),card(field('Nimi',n),...picker(look,v=>{look=v}),go('Vaheta silt',()=>{const name=firmName(n.value);if(!name)return toast('Nimi: 3–20 tähte või numbrit');send('look',{name,...look})},'')),
    actions(button('Juhata laevatehasesse',guide,'','route')),heading('Lõpeta'),mayClose(b)?note(mayClose(b)+'.'):twice('yclose','Pane tehas kinni',()=>send('close',{least:back}),'Tagasi saad €'+back+' · vajuta uuesti'),
    note('Tagasi tuleb '+Math.round(rates.back*100)+'% hinnast ja see, mis on kassas. Pooleli tellimuse ettemaks läheb tellijale tagasi.')]
}
others.push({id:'yard',name:'Laevatehas',mine:()=>!!view,brief(){const b=live();if(!b)return {price:R.price,where:yard.name+' · '+yard.street};const t=todo(b,now());return {name:b.name,colour:b.colour,sign:b.sign,line:t.text,till:b.till,call:wants(b,t.k)}},back(){keep.named=false;load(true)},key(){const b=live();return JSON.stringify(['yard',tab,here(),b&&{...b,clock:0,owed:0},Math.floor(now()/60e3)])},
  draw(){const b=live();if(!b)return start();return [segmented([{id:'ship',text:'Laev'},{id:'people',text:'Inimesed'},{id:'till',text:'Raha'},{id:'works',text:'Tehas'}],tab,t=>{tab=t;keep.named=false;redraw(true)},{label:'Vaade'}),...{ship,people,till:money,works}[tab]?.(b)||ship(b)].flat()}})
onSetup(()=>{net.onYard=receive})
let next=0,offered=0
onUi(620.8,()=>{
  const t=performance.now();if(t<next)return;next=t+1000;if(!net?.online)return
  load();again()
  // A pressure test ends or goods come in: what the server knows of it is asked for once.
  if(view){const s=view.ship,at=s&&Math.min(...[s.check,s.steel&&!s.steel.here&&s.steel.at,s.motor&&!s.motor.here&&s.motor.at].filter(Boolean));if(at&&at<now()&&due!==at){due=at;load(true)}}
  if(t>=offered&&view&&!view.rest&&now()>=view.gap&&!caller(view,now())&&(free()||inside())){offered=t+20000;net.send({yard:{ready:true}})}
})
testApi({yard:{get view(){return view},get front(){return front},get event(){return event},live,send,show,load,get waiting(){return waiting},inside}})
