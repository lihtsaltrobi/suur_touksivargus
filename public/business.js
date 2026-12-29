// B2086: a business of one's own: what the server tells about it (server/business.mjs) and the phone's app "Äri". The rules, sums
// and words are in business-rules.js, the hall and the scooters in the street in business-hall.js. The page only asks; each act
// carries a mark of its own, kept until it is answered and sent again after a break in the line, so that it counts once.
import {rates,places,placeKeys,rateAt,streakOf,boardAt,pace,riskWord,settle,emptyAt,todo,spell,say,priceOfFix,permitOf,permitDone,fleet,outside,lying,rentOf,kinds,dayView,dayOf,firmName,nameMost,hall,atHall,spotOf,worth,H,ridesOf,batteryOf,whereIs,chancePlace} from './business-rules.js'
import {candidates,offerOf,who,comfyOf,moodWord,onDuty,hourOf} from './business-staff.js'
import {kits,has,fameWord,waiting as caller} from './business-parts.js'
import {good,bad,surprises} from './business-lines.js'
import {mirror} from './hair.js'
import {helps} from './street-room.js'
import {colours,signs,signKeys} from './crew-rules.js'
import {signIcon} from './crew-art.js'
import {el,mount,button,actions,segmented,swatches,input,field,euros,inline,card,heading,text,note,figure,facts,bar,row,list,empty} from './phone-ui.js'
import {capOf} from './earn-rules.js'
import {funds,byCard} from './pay-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onSetup,onFrame,onUi,testApi,p,w,ui,net,stats,phoneApp,distance,renderer,down,G} from './game.js'

export let view=null,firms=[],front=null // front: what is seen of another's firm by whoever has none
export const changed=[] // business-hall.js: fn() when the state is new
// B2091: another kind of business is a page of the app of its own: {id, name, draw(): what stands under the switch, key(): what it is drawn from, back(): opened again}.
export const others=[]
let which=''
let got=false,gotOn=null,asked=0,box=null,tab='now',choice='',sure='',guided=false,waiting=null,drawn=''
const now=()=>net.now(),open=()=>phoneApp?.open&&phoneApp.app==='firma'
// The state brought up to this moment for show: what the server will say too, except for what breaks.
export function live(){
  if(!view)return null
  const b={...view,people:view.people.map(q=>({...q})),out:view.out&&{...view.out,part:0,badGood:0,badTape:0,got:[...view.out.got]}}
  return settle(b,Math.max(view.clock,now()),()=>view.rain||0)
}
export function load(force){
  if(!net?.online||!force&&(got&&gotOn===net.id||now()<asked))return
  asked=now()+5000;net.send({firm:{view:true}})
}
const mark=()=>'b'+Math.random().toString(36).slice(2,10)+Date.now().toString(36)
export function send(op,o={},then){
  if(!net.online)return toast('Pole ühendust')
  if(waiting&&now()<waiting.until)return
  waiting={o:{op,key:mark(),...o},until:now()+4000,tries:0,then};net.send({firm:waiting.o});draw(true)
}
// No answer: the same message again, with the same mark.
function again(){
  if(!waiting||now()<waiting.until||!net.online)return
  if(++waiting.tries>3){waiting=null;toast('Server ei vasta');return draw(true)}
  waiting.until=now()+4000;net.send({firm:waiting.o})
}
const said={buy:()=>'Äri on sinu!',look:()=>'Silt on vahetatud',go:()=>'Tõuksid läksid: '+places[view.out?.place]?.name,end:()=>'Ring on läbi. Too tõuksid ära.',
  van:()=>'Kaubik tõi tõuksid halli',fix:m=>(m.n===1?'1 tõuks':m.n+' tõuksi')+' jälle sõidukorras',more:()=>rates.step+' uut tõuksi on hallis',wake:()=>'Hall on lahti',put:()=>'Raha on kassas',take:()=>'Raha on sinu käes',close:m=>'Äri on kinni. Tagasi said €'+m.got,
  hire:m=>m.no?m.no+' ütles ära ja läks mujale':'Tere tulemast tööle!',fire:()=>'Teie teed läksid lahku',free:()=>'Täna on vaba päev',bonus:()=>'Preemia on makstud',kit:()=>'Uus asi on hallis',sell:()=>'Asi on müüdud'}
const news={flat:()=>view.people.some(q=>whereIs(view,q,now())?.at==='street')?['Tõuksid on tühjad','Töötajad läksid neid ära tooma']:['Tõuksid on tühjad','Too need ära, enne kui MUPO trahvi teeb'],tow:()=>['MUPO viis tõuksid halli','Arve on kassast maha võetud'],rest:()=>['Tõuksihall on kinni','Sind ei olnud kaua. Üür enam ei jookse'],
  home:()=>['Kõik tõuksid on hallis','Töötajad tõid need ära. Kuhu järgmisena?'],left:()=>[who(view,view.left).first+' läks ära','Ta oli juba ette hoiatanud'],
  warn:()=>[view.people.filter(q=>q.warn).map(q=>who(view,q).first).join(' ja ')+' tahab ära minna','Räägi temaga, anna vaba päev või preemia'],chance:()=>[surprises[view.chance.id].title,chanceText(view)]}
export const chanceName=b=>{const s=surprises[b.chance.id],q=b.people.find(q=>q.n===b.chance.n);return s.who||(q?who(b,q).first:'Töötaja')}
const chanceText=b=>surprises[b.chance.id].text.replace('{}',chanceName(b))
function receive(m){
  const mine=waiting&&(m.did===waiting.o.op||m.error)
  if('view' in m){view=m.view;firms=m.firms||firms;front=m.front||null;got=true;gotOn=net.id}
  if(m.error)toast(m.error)
  if(m.did){sound.ping();if(m.did==='pick')toast(m.left?'Sõidab ise koju · veel '+m.left:'Kõik on hallis. Kuhu järgmisena?');else if(said[m.did])toast(said[m.did](m))}
  if(m.did==='go'||m.did==='buy'||m.did==='van'||m.did==='end'){choice='';if(box)box.scrollTop=0}
  if(m.news&&news[m.news]){const [a,b]=news[m.news]();sound.ping();toast(a+' · '+b);if(!open())phoneApp?.mark('firma',1)}
  if(mine||waiting&&m.view&&!m.news&&!m.did&&!m.error&&waiting.tries){const f=waiting.then;waiting=null;if(!m.error)f?.(m)}
  if(guided&&(m.did==='pick'||m.did==='van')){if(view?.out)guide();else guided=false}
  for(const fn of changed)fn()
  draw(true)
}
export const way=(name,o)=>{if(w.trip?.choose)w.trip.choose({kind:'place',name,x:o.x,z:o.z});else w.destination={x:o.x,z:o.z,label:name}}
// Where those lie that are still out, the nearest first.
export const left=()=>{const o=live()?.out;return o?Array.from({length:outside(view)},(_,i)=>i).filter(i=>!o.got.includes(i)).map(i=>({i,...spotOf(o.place,i)})).sort((a,b)=>distance(a)-distance(b)):[]}
function guide(){const q=left()[0];if(!q)return;guided=true;way('Tühi tõuks',q)}
export function show(t,kind='firm'){which=kind;tab=t||tab;if(!phoneApp.open)phoneApp.toggle?.();phoneApp.use('firma')}

// ---- The app.
const keep={}
let look={colour:4,sign:'kruvi'}
export const picker=(q=look,set=v=>{look=v})=>{
  return [field('Värv',swatches(colours.map((v,i)=>({id:i,name:'Värv '+(i+1),look:v})),q.colour,i=>{set({...q,colour:i});draw(true)})),
    field('Märk',swatches(signKeys.map(k=>({id:k,name:signs[k],look:signIcon(k,q.colour,34)})),q.sign,k=>{set({...q,sign:k});draw(true)}))]
}
// A name to begin with, so that a controller needs no letters.
const nameField=()=>keep.name??=input({maxLength:nameMost,placeholder:'Näiteks Mari Rattad',value:firmName((p.name||'').slice(0,13)+' Rattad')||'Minu Rattad'},'Äri nimi')
const busy=()=>!!waiting
export const go=(t,fn,kind='go',ic,wait=busy())=>{const b=button(wait?'Oota…':t,fn,kind,ic);b.disabled=wait;return b}
export const twice=(key,name,fn,then,wait=busy())=>go(sure===key?then:name,()=>{if(sure===key){sure='';fn()}else{sure=key;draw(true);setTimeout(()=>{if(sure===key){sure='';draw(true)}},5000)}},'bad',undefined,wait)
export const cardPays=n=>byCard()&&(stats.card?.left()||0)>=n
const line=b=>[fleet(b)+' tõuksi',b.broken&&b.broken+' katki',b.tape+(b.out?.tape||0)&&(b.tape+(b.out?.tape||0))+' teibiga'].filter(Boolean).join(' · ')
function start(){
  if(!got)return [empty('firma','Küsin serverilt…')]
  const here=atHall({room:p.room,x:p.x,z:p.z}),n=nameField()
  const talk=card(figure('Tõuksirent','€'+rates.price.toLocaleString('et-EE'),hall.name+', '+hall.street),
    text('Sinu nimi sildil, '+rates.start+' tõuksi ja koht hallis. Sina otsustad, kuhu tõuksid lähevad, tood tühjad tagasi ja parandad katkised.'),
    note('Üür on '+say(rates.rent)+' päevas. Kui jätad äri hooletusse, jääd miinusesse. Oma rahakotist äri ise midagi ei võta.'))
  if(!here)return [talk,actions(button('Juhata Tõuksihalli',()=>{way(hall.name,hall);toast('Kaardil: '+hall.name)},'go','route')),note('Osta saad halli ukse juures.')]
  return [talk,heading('Sinu silt'),card(field('Nimi',n),...picker(),go('Osta äri · €'+rates.price.toLocaleString('et-EE'),()=>{
    const name=firmName(n.value);if(!name)return toast('Nimi: 3–20 tähte või numbrit')
    if(funds(stats)<rates.price)return toast('Raha ei jätku · vaja €'+rates.price)
    send('buy',{name,...look,price:rates.price,card:cardPays(rates.price)||undefined})
  }))]
}
const lasts=(place,b)=>spell(ridesOf(b)/rateAt(place,now(),b.rain||0,streakOf(b,place))*H)
function districts(b){
  const o=boardAt(now()),n=b.good+b.tape
  return [heading('Kuhu tõuksid lähevad?'),card(text(o.text),note((o.up?'Seal sõidetakse rohkem':'Seal sõidetakse vähem')+' veel '+spell(o.until-now())+'.')),
    list(...placeKeys.map(k=>{
      const q=places[k],r=rateAt(k,now(),b.rain||0,streakOf(b,k)),again=b.last===k&&b.streak>0
      const e=row({title:q.name,sub:pace(r)+' · aku kestab '+lasts(k,b)+' · '+riskWord(q.risk)+(choice===k?'. '+q.line:'')+(again?' Olid siin ka eelmine kord: sõitjaid on vähem.':''),value:choice===k?'valitud':'vali',cls:choice===k?'on':'',fn:()=>{choice=k;draw(true)}})
      e.setAttribute('aria-pressed',choice===k);e.dataset.key='koht-'+k;return e
    })),
    go(choice?'Saada '+n+' tõuksi · '+say(n*batteryOf(b)):'Vali linnaosa',()=>choice&&send('go',{place:choice})),
    note('Kiires kohas teenid kiiremini, aga keegi peab tühjad ka ära tooma. Kui lähed kauaks ära, vali vaikne koht.')]
}
function mending(b){
  if(!b.broken)return []
  const here=atHall({room:p.room,x:p.x,z:p.z}),fix=how=>()=>send('fix',{how})
  return [heading('Katki',String(b.broken)),card(text('Korralikult parandatud tõuks peab kaua vastu. Teibitud sõidab kohe, aga laguneb varsti uuesti.'),
    actions(go((here?'Paranda ise · ':'Mehaanik · ')+say(priceOfFix(b,here?'handy':'repair')),fix(here?'handy':'repair'),''),go('Teip · '+say(priceOfFix(b,'tape')),fix('tape'),'')),
    !here&&note('Hallis parandad ise poole odavamalt.'))]
}
function today(b){
  const t=todo(b,now()),o=b.out,out=[]
  if(caller(b,now()))out.push(...visitor(b))
  const head=card(el('div','ph-lineup',signIcon(b.sign,b.colour,48),el('div','',el('b','ph-big',b.name),el('small','',line(b)))),text(t.text))
  if(t.k==='rest'||t.k==='debt'){
    head.append(go(t.k==='debt'?'Mine kassasse':'Ava hall uuesti',()=>{if(t.k==='debt'){tab='till';draw(true)}else send('wake')}));out.push(head)
  }else if(t.k==='staff'){
    const n=lying(b)
    head.append(bar(1-n/outside(b)),actions(go('Aitan ise',()=>{guide();toast('Kaardil: tühi tõuks · '+places[o.place].name)},'','route'),go('Kutsu kaubik · '+say(n*rates.van),()=>send('van'),'')))
    out.push(head)
  }else if(o?.flat){
    const n=lying(b),late=b.people.find(q=>!onDuty(b,q,now(),dayOf(now()))&&q.off!==dayOf(now()))
    if(late)head.append(note(who(b,late).first+(hourOf(now())>=rates.to?' läks koju ja tuleb hommikul.':' tuleb tööle kell '+(who(b,late).bad==='late'?rates.late:rates.from)+'.')))
    head.append(go('Juhata lähima juurde',()=>{guide();toast('Kaardil: tühi tõuks · '+places[o.place].name)},'go','route'),go('Kutsu kaubik · '+say(n*rates.van),()=>send('van'),''))
    out.push(head,note(places[o.place].name+'. Mine tõuksi juurde ja vaheta aku, siis sõidab see ise halli. Nii jääb kaubiku raha alles.'))
  }else if(o){
    const at=emptyAt(b,now(),b.rain||0)
    head.append(bar(o.done/o.cap),facts(['Linnaosa',places[o.place].name],['Sõite selle ringiga',String(o.done)],['Aku tühi',permitDone(b)||!at?'homme':'umbes '+spell(at-now())+' pärast']))
    out.push(head,twice('end','Lõpeta ring kohe',()=>send('end'),'Sõitmata sõidud jäävad saamata · vajuta uuesti'))
  }else out.push(head,...(b.good+b.tape?districts(b):[]))
  out.push(...mending(b))
  const lines=book().get(dayOf(now()))||[],d=dayView(lines)
  out.push(heading('Täna'),card(d.up&&text(d.up),d.down&&text(d.down),facts(['Tulemus',signed(d.profit)],['Kassas',say(b.till)],['Lubatud sõite',b.rides+' / '+permitOf(b)]),bar(b.rides/permitOf(b)),note('Linn lubab igale tõuksile '+rates.permit+' sõitu päevas.')))
  return out
}
export const signed=c=>(c>0?'+':c<0?'−':'')+say(Math.abs(c))
function book(){const m=new Map();for(const l of view?.book||[]){if(!m.has(l.day))m.set(l.day,[]);m.get(l.day).push(l)}return m}
function till(b){
  const n=keep.sum??=euros('Summa',''),sum=()=>Math.floor(+n.input.value)||0,clear=()=>{n.input.value=''}
  return [card(figure('Kassa',say(b.till),b.till<0?'Kassa on võlgu':'Siit makstakse üür, akud ja remont'),inline(n.box,go('Pane',()=>sum()?send('put',{n:sum()},clear):toast('Kirjuta summa'),''),go('Võta välja',()=>sum()?send('take',{n:sum()},clear):toast('Kirjuta summa'))),
      note('Taskus on €'+Math.floor(stats.money)+'. Ise saad kassat täita kuni €'+rates.put+', kasumit saad välja võtta kuni €'+capOf('business').hour+' tunnis.')),
    note('Kassa ei lähe kunagi rohkem võlgu kui '+say(rates.floor)+'. Kui kaks päeva midagi ei tee, pannakse hall kinni ja üür enam ei jookse. Tõuksid jäävad sulle.')]
}
function ledger(){
  const m=book(),days=[...m.keys()].filter(d=>m.get(d).some(l=>l.cents))
  if(!days.length)return [empty('news','Raamat on tühi','Siia tulevad iga päeva tulud ja kulud.')]
  return days.flatMap((d,i)=>{
    const v=dayView(m.get(d)),name=d===dayOf(now())?'Täna':d===dayOf(now()-24*H)?'Eile':new Date(d+'T12:00Z').toLocaleDateString('et',{weekday:'long',day:'numeric',month:'long'})
    return i<3?[heading(name,signed(v.profit)),card(facts(...m.get(d).filter(l=>kinds[l.kind]&&l.cents).sort((a,b)=>b.cents-a.cents).map(l=>[kinds[l.kind]+(l.kind==='rides'?' · '+l.n:''),signed(l.cents)])),v.word&&text(v.word+'. '+[v.up,v.down].filter(Boolean).join(' ')))]:row({lead:v.profit<0?'out':'in',title:name,sub:v.why,value:signed(v.profit)})
  })
}
function firm(b){
  const n=nameField(),room=fleet(b)+rates.step<=rates.most
  if(!keep.named){n.value=b.name;look={colour:b.colour,sign:b.sign};keep.named=true}
  return [...equipment(b),heading('Kasvata'),card(row({lead:'firma',title:rates.step+' tõuksi juurde',sub:room?'Hallis '+fleet(b)+' / '+rates.most+' · üür '+say(rates.rentMore)+' päevas rohkem':'Hall on täis: '+rates.most+' tõuksi'}),room&&go('Osta '+rates.step+' tõuksi · '+say(rates.more),()=>send('more'),'')),
    facts(['Üür päevas',say(rentOf(b))],['Aku vahetus',say(batteryOf(b))+' tõuks'],['Maine',fameWord(b.fame)+(b.fame>=60?' · tõukse hoitakse':b.fame<40?' · tõukse lõhutakse':'')],['Kaubik',say(rates.van)+' tõuks'],['Trahv','alates '+spell(rates.grace)+' tühjalt']),
    heading('Silt'),card(field('Nimi',n),...picker(),go('Vaheta silt',()=>{const name=firmName(n.value);if(!name)return toast('Nimi: 3–20 tähte või numbrit');send('look',{name,...look})},'')),
    actions(button('Juhata Tõuksihalli',()=>{way(hall.name,hall);toast('Kaardil: '+hall.name)},'','route')),
    heading('Lõpeta'),b.out?note('Äri saad kinni panna, kui tõuksid on hallis.'):twice('close','Pane äri kinni',()=>send('close',{least:worth(b)+Math.max(0,Math.floor(b.till/100))}),'Tagasi saad €'+(worth(b)+Math.max(0,Math.floor(b.till/100)))+' · vajuta uuesti'),
    note('Tagasi tuleb '+Math.round(rates.back*100)+'% hinnast ja see, mis on kassas.')]
}
// ---- People. A face is drawn once and kept.
const faces=new Map(),wanted=[]
export function faceOf(q){
  const img=el('img','ph-face');img.alt='';img.width=img.height=56
  const url=faces.get(q.n+q.name);if(url)img.src=url;else if(!wanted.some(r=>r.n===q.n&&r.name===q.name))wanted.push(q)
  return img
}
onFrame(620.7,()=>{
  if(!wanted.length||!open())return
  const q=wanted.shift(),c=document.createElement('canvas');c.width=c.height=112
  try{mirror(c,1,q.profile,renderer,false,true);faces.set(q.n+q.name,c.toDataURL('image/jpeg',.85))}catch(e){faces.set(q.n+q.name,'data:,');console.warn('No face:',e)}
  if(!wanted.length)draw(true)
})
const traits=q=>[el('span','ph-text','+ '+good[q.good].line+'.'),el('span','ph-text','− '+bad[q.bad].line+'.')]
const person=(q,sub,...more)=>card(el('div','ph-lineup',faceOf(q),el('div','',el('b','ph-big',q.name),el('small','',sub))),...traits(q),...more)
function people(b){
  const day=dayOf(now()),here=b.people.map(q=>{
    const o=who(b,q),at=whereIs(b,q,now()),off=q.off===day
    const doing=off?'vaba päev':!at?'kodus':at.at==='street'?'toob tõukse linnast':at.busy?'parandab hallis':'hallis',n=q.day===day?q.count:0
    return person(o,doing+' · '+moodWord(q.mood),bar(q.mood/100,q.mood<rates.warn?'var(--bad)':q.mood<50?'var(--warn)':''),
      q.warn?text(o.first+' tahab ära minna. Kui tuju ei parane, lahkub ta ööpäeva pärast.'):q.short===day&&note('Palk jäi täna saamata: kassa oli tühi.'),
      facts(['Palk tööpäevas',say(q.wage)],['Täna tehtud',n+(n>comfyOf(b)?' · väsinud, ületunnid maksavad '+say(rates.over)+' tükk':' / '+comfyOf(b))]),
      actions(go('Vaba päev',()=>send('free',{n:q.n}),''),go('Preemia · '+say(rates.bonus),()=>send('bonus',{n:q.n}),'')),
      twice('fire'+q.n,'Lase lahti',()=>send('fire',{n:q.n}),'Lased lahti: '+o.first+' · vajuta uuesti'))
  })
  const free=rates.people-b.people.length,list=free>0&&!b.rest?candidates(b,now()):[]
  return [...here,...here.length?[note('Kiida neid hallis või tänaval: hea sõna ei maksa midagi. Vabal ja tööta päeval palka ei ole.')]:[],
    heading('Otsivad tööd',free>0?free+' koht'+(free>1?'a':'')+' vaba':'kohad on täis'),
    ...free<=0?[note('Hallis on tööd '+rates.people+' inimesele.')]:[!here.length&&note('Töötaja toob tühjad tõuksid ära. Palk tuleb kassast ainult päeval, mil tööd oli. Kui sõidutad vähe, on kaubik odavam.'),
      ...list.map(q=>person(q,'küsib '+say(q.wage)+' tööpäevas',actions(go('Võta tööle',()=>send('hire',{n:q.n})),go('Paku '+say(offerOf(q,true)),()=>send('hire',{n:q.n,less:true}),'')))),
      list.length?note('Tööriided maksavad '+say(rates.hire)+'. Madalama palga peale võib inimene ära öelda. Kes selle vastu võtab, tahab varem ära.'):note('Praegu ei otsi keegi tööd. Vaata homme uuesti.')]]
}
// Who has turned up, on the day's page.
function visitor(b){
  const c=b.chance,s=surprises[c.id],q=chancePlace(b),far=s.far[1],does=[far.till&&'+'+say(far.till*100)].filter(Boolean).join('')
  return [card(el('b','ph-big',s.title),text(chanceText(b)),actions(go('Lähen kohale',()=>{way(chanceName(b),q);toast('Kaardil: '+chanceName(b))},'go','route'),go(s.far[0]+(does?' · '+does:''),()=>send('meet',{id:c.id,way:'far'}),'')),
    note('Ootab veel '+spell(c.until-now())+'. Kohapeal saad parema tulemuse. Kui ei jõua, pole midagi kaotatud.'))]
}
function equipment(b){
  const room=rates.kits-b.kit.length
  return [heading('Varustus','ruumi '+room+' / '+rates.kits),...Object.entries(kits).sort((x,y)=>has(b,y[0])-has(b,x[0])).map(([id,k])=>{
    const own=has(b,id),c=rates[id].price
    return card(el('b','ph-big',k.name),text(k.line),own?twice('sell'+id,'Müü ära · '+say(Math.floor(c*rates.back)),()=>send('sell',{id}),'Tagasi saad '+say(Math.floor(c*rates.back))+' · vajuta uuesti'):room>0?go('Osta · '+say(c),()=>send('kit',{id}),''):note('Ruumi ei ole.'))
  })]
}
export function redraw(top){if(top&&box)box.scrollTop=0;draw(true)}
export const looking=kind=>open()&&(which||'firm')===kind
function draw(force){
  if(!box||!open())return
  const other=others.find(o=>o.id===which)
  const active=document.activeElement,typing=box.contains(active)&&active.tagName==='INPUT'
  if(typing&&!force)return
  const b=live(),here=atHall({room:p.room,x:p.x,z:p.z}),key=other?other.key():JSON.stringify([b,here,Math.floor(now()/60e3)]);if(!force&&key===drawn)return
  drawn=key
  const focus=box.contains(active)&&active.dataset.key,top=box.scrollTop
  const pick=others.length?[segmented([{id:'firm',text:'Tõuksirent'},...others.map(o=>({id:o.id,text:o.name}))],which||'firm',k=>{which=k;sure='';keep.named=false;draw(true);box.scrollTop=0;others.find(o=>o.id===k)?.back()},{label:'Äri'})]:[]
  if(other)box.replaceChildren(...pick,...other.draw())
  else if(!b)box.replaceChildren(...pick,...start())
  else box.replaceChildren(...pick,segmented([{id:'now',text:'Täna'},{id:'people',text:'Inimesed'},{id:'till',text:'Raha'},{id:'firm',text:'Äri'}],tab,t=>{tab=t;sure='';keep.named=false;draw(true);box.scrollTop=0},{label:'Vaade'}),...{now:today,people,till:b=>[...till(b),...ledger()],firm}[tab](b).flat())
  box.scrollTop=top
  if(typing&&box.contains(active))active.focus();else if(focus)box.querySelector('[data-key="'+focus+'"]')?.focus()
}
onSetup(()=>{
  ({box}=mount('firma','Äri'))
  phoneApp.addApp('firma',{title:'Äri',el:box,show:on=>{if(on){phoneApp.mark('firma',0);keep.named=false;which||=!view&&others.find(o=>o.mine())?.id||'firm';load(true);others.find(o=>o.id===which)?.back();draw(true)}}})
  net.onFirm=receive
})
let next=0
onUi(620.6,()=>{const t=performance.now();if(t<next)return;next=t+1000;if(!net?.online)return;load();again();draw(false);offer(t)})
// Somebody turns up only while the owner's hands are free: on foot in the street, no mission, no job, no police. The server keeps the time.
export const free=()=>p.room==='city'&&!w.game&&!p.seat&&!ui.modal&&!down()&&!(p.dead>0)&&!w.wanted&&!w.inMission?.()&&!G.busyHands&&!helps.care?.()&&!helps.favour?.()
let offered=0
function offer(t){if(t<offered||!view||view.rest||now()<view.gap||caller(view,now())||!free())return;offered=t+20000;net.send({firm:{ready:true}})}
testApi({firma:{get view(){return view},get front(){return front},faces,free,get firms(){return firms},live,send,show,left,load,guide,app:()=>box?.innerText||'',get waiting(){return waiting}}})
