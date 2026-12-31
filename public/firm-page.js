// B2213: what the pages of a place one walks into (café, bar) have in common: the talk with the server ({cafe:{…}}, {baar:{…}}, server/msg/business.mjs)
// and the parts of the page in the app "Äri" (business.js) that every such firm has: the visitor, the people, the till with its book, the
// equipment, the sign and the end. The page only asks; an act carries a mark of its own, kept until it is answered and sent again after a
// break in the line, so that it counts once. K: {id: the word of its messages, title, at: the place, rules: its rules file, mark: a letter for its marks,
// traits, surprises, words: {name, place, home, …}, said, news, looks, tabs, draw}: see cafe.js.
// B2106: may(): whether one may buy it from here (without it: at the place); yet(): what the page shows till then instead of the way there (plough.js).
import {rates,dayOf,say,spell,firmName,nameMost,DAY} from './business-rules.js'
import {candidates,who,offerOf,moodWord,placesOf} from './business-staff.js'
import {kitsOf,has,waiting as caller} from './business-parts.js'
import {others,redraw,looking,go as goOf,twice as twiceOf,cardPays,picker,signed,faceOf,way,free,wants,show as open} from './business.js'
import {signIcon} from './crew-art.js'
import {el,button,actions,segmented,field,input,euros,inline,card,heading,text,note,figure,facts,row,bar,empty} from './phone-ui.js'
import {capOf} from './earn-rules.js'
import {funds} from './pay-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onUi,p,w,net,stats,phoneApp} from './game.js'

const now=()=>net.now()
export function firmPage(K){
  const {id,at:place,rules}=K,{R}=rules,keep={}
  let gotOn=null,asked=0,waiting=null,look={...K.look},offered=0,next=0
  // view: one's own firm; front: the one another owns that one looks at (of: which), shops: all there are: {k, name, colour, sign, mine}.
  const F={view:null,skill:null,front:null,of:null,shops:[],tab:'now',changed:[],keep,here:()=>rules.atPlace({room:p.room,x:p.x,z:p.z}),inside:()=>w.game?.id===rules.room,get waiting(){return waiting}}
  // The state brought up to this moment, as the server will say it too.
  F.live=()=>{if(!F.view)return null;const v=F.view;return rules.settle(structuredClone(v),Math.max(v.clock,now()),()=>v.rain||0)}
  F.load=(force,to,open)=>{if(!net?.online||!force&&(gotOn===net.id||now()<asked))return;asked=now()+5000;net.send({[id]:{view:true,...to!==undefined?{of:to}:{},...open?{open:true}:{}}})}
  const mark=()=>K.mark+Math.random().toString(36).slice(2,10)+Date.now().toString(36)
  F.send=(op,o={},then,failed)=>{
    if(!net.online)return toast('Pole ühendust')
    if(waiting&&now()<waiting.until)return
    waiting={o:{op,key:mark(),...o},until:now()+4000,tries:0,then,failed};net.send({[id]:waiting.o});redraw()
  }
  function again(){
    if(!waiting||now()<waiting.until||!net.online)return
    if(++waiting.tries>3){const f=waiting.failed;waiting=null;toast('Server ei vasta');f?.();return redraw()}
    waiting.until=now()+4000;net.send({[id]:waiting.o})
  }
  F.chanceName=b=>{const q=b.people.find(q=>q.n===b.chance.n);return K.surprises[b.chance.id]?.who||(q?who(b,q).first:'Töötaja')}
  const chanceText=b=>(K.surprises[b.chance.id]?.text||'{} tahab palgast rääkida.').replace('{}',F.chanceName(b)),W=K.words
  const said={found:()=>W.name+' on sinu!',look:()=>'Silt on vahetatud',wake:()=>W.name+' on lahti',put:()=>'Raha on kassas',take:()=>'Raha on sinu käes',close:m=>W.name+' on kinni. Tagasi said €'+m.got,
    hire:m=>m.no?m.no+' ütles ära ja läks mujale':'Tere tulemast tööle!',fire:()=>'Teie teed läksid lahku',free:()=>'Täna on vaba päev',bonus:()=>'Preemia on makstud',kit:()=>'Uus asi on '+W.on,sell:()=>'Asi on müüdud',...K.said}
  const chance=()=>[K.surprises[F.view.chance?.id]?.title||'Külaline',F.view.chance?chanceText(F.view):'']
  const news={rest:()=>[W.name+' on kinni','Sind ei olnud kaua. Üür enam ei jookse'],left:()=>[who(F.view,F.view.left).first+' läks ära','Ta oli juba ette hoiatanud'],
    warn:()=>[F.view.people.filter(q=>q.warn).map(q=>who(F.view,q).first).join(' ja ')+' tahab ära minna','Räägi temaga, anna vaba päev või preemia'],chance,trouble:chance,...K.news}
  F.receive=m=>{
    const mine=waiting&&(m.did===waiting.o.op||m.error)
    if('skill' in m)F.skill=m.skill
    if('view' in m){F.view=m.view;F.shops=m.shops||[];F.front=m.front||null;F.of=m.of??null;gotOn=net.id}
    if(m.error)toast(m.error)
    if(m.did){sound.ping();const f=said[m.did]?.(m);if(f)toast(f)}
    if(m.news&&news[m.news]&&F.view){const [a,b]=news[m.news](m);sound.ping();toast(a+' · '+b);if(!looking(id))phoneApp?.mark('firma',1)}
    if(mine||waiting&&'view' in m&&!m.news&&!m.did&&!m.error&&waiting.tries){const f=m.error?waiting.failed:waiting.then;waiting=null;f?.(m)}
    K.got?.(m)
    for(const fn of F.changed)fn(m)
    if('view' in m||m.error)redraw(m.did==='found')
  }
  F.show=t=>{F.tab=t||F.tab;open(undefined,id);redraw(true)}
  F.to=t=>{F.tab=t;redraw(true)}

  // ---- The page.
  const busy=()=>!!waiting,go=F.go=(t,fn,kind,ic)=>goOf(t,fn,kind,ic,busy()),twice=F.twice=(k,name,fn,then)=>twiceOf(id+k,name,fn,then,busy())
  const guide=()=>{way(place.name,place);toast('Kaardil: '+place.name)},price='€'+R.price.toLocaleString('et-EE')
  const nameField=()=>keep.name??=input({maxLength:nameMost,placeholder:'Näiteks Mari '+W.last,value:firmName((p.name||'').slice(0,19-W.last.length)+' '+W.last)||'Minu '+W.last},W.of+' nimi')
  function start(){
    if(gotOn===null)return [empty('firma','Küsin serverilt…')]
    const n=nameField(),talk=card(figure(W.name,price,place.name+', '+place.street),text(W.what),note(W.catch))
    if(!(K.may||F.here)())return [talk,...K.yet?K.yet():[actions(button('Juhata '+W.to,guide,'go','route')),note('Osta saad '+W.of.toLowerCase()+' ukse juures või sees.')]]
    return [talk,heading('Sinu silt'),card(field('Nimi',n),...picker(look,v=>{look=v}),go((W.buy||'Osta '+W.name.toLowerCase())+' · '+price,()=>{
      const name=firmName(n.value);if(!name)return toast('Nimi: 3–20 tähte või numbrit')
      if(funds(stats)<R.price)return toast('Raha ei jätku · vaja €'+R.price)
      F.send('found',{name,...look,price:R.price,card:cardPays(R.price)||undefined})
    }))]
  }
  F.visitor=b=>{
    const c=b.chance,s=K.surprises[c.id],far=s?.far
    return card(el('b','ph-big',s?s.title:'Jutt palgast'),text(chanceText(b)),actions(go('Lähen '+W.to,guide,'go','route'),far?go(far[0],()=>F.send('meet',{id:c.id,way:'far'}),''):go('Räägime hiljem',()=>F.send('meet',{id:c.id,way:'far'}),'')),
      note('Ootab veel '+spell(c.until-now())+'. Kohapeal saad parema tulemuse. '+(s?.trouble?'Kui ei jõua, saavad töötajad ise hakkama, aga tuju on seni halb.':'Kui ei jõua, pole midagi kaotatud.')))
  }
  // The first card of the day: sign, name, how it goes; null when nothing else is to be shown before it is open again.
  F.head=(b,t,sub)=>{
    const head=card(el('div','ph-lineup',signIcon(b.sign,b.colour,48),el('div','',el('b','ph-big',b.name),el('small','',sub))),text(t.text))
    if(t.k==='debt')head.append(go('Mine kassasse',()=>F.to('till')))
    if(t.k==='rest')head.append(go('Ava '+W.name.toLowerCase()+' uuesti',()=>F.send('wake')))
    if(t.k==='people')head.append(go('Otsi töötajaid',()=>F.to('people')))
    return head
  }
  const line=q=>[el('span','ph-text','+ '+K.traits[q.good]+'.'),el('span','ph-text','− '+K.traits[q.bad]+'.')]
  const person=(q,sub,...more)=>card(el('div','ph-lineup',faceOf(q),el('div','',el('b','ph-big',q.name),el('small','',sub))),...line(q),...more)
  // does(q, off): where they are and what they do; done(q): the line of facts on the day's work.
  F.people=(b,{does,done,hint,room})=>{
    const day=dayOf(now()),mine=b.people.map(q=>{
      const o=who(b,q)
      return person(o,(q.off===day?'vaba päev':does(q))+' · '+moodWord(q.mood),bar(q.mood/100,q.mood<rates.warn?'var(--bad)':q.mood<50?'var(--warn)':''),
        q.warn?text(o.first+' tahab ära minna. Kui tuju ei parane, lahkub ta ööpäeva pärast.'):q.short===day&&note('Palk jäi täna saamata: kassa oli tühi.'),
        facts(['Palk tööpäevas',say(q.wage)],done(q)),actions(go('Vaba päev',()=>F.send('free',{n:q.n}),''),go('Preemia · '+say(rates.bonus),()=>F.send('bonus',{n:q.n}),'')),
        twice('fire'+q.n,'Lase lahti',()=>F.send('fire',{n:q.n}),'Lased lahti: '+o.first+' · vajuta uuesti'))
    }),places=placesOf(b)-b.people.length,l=places>0&&!b.rest?candidates(b,now()):[]
    return [...mine,mine.length>0&&note(hint),heading('Otsivad tööd',places>0?places+' koht'+(places>1?'a':'')+' vaba':'kohad on täis'),
      places<=0?note(room):!l.length&&note('Praegu ei otsi keegi tööd. Vaata homme uuesti.'),
      ...l.map(q=>person(q,'küsib '+say(q.wage)+' tööpäevas',actions(go('Võta tööle',()=>F.send('hire',{n:q.n})),go('Paku '+say(offerOf(q,true)),()=>F.send('hire',{n:q.n,less:true}),'')))),l.length>0&&note('Tööriided maksavad '+say(rates.hire)+'. Madalama palga peale võib inimene ära öelda.')].filter(Boolean)
  }
  F.money=b=>{
    const n=keep.sum??=euros('Summa',''),much=()=>Math.floor(+n.input.value)||0,clear=()=>{n.input.value=''},m=new Map(),{kinds,dayProfit}=rules
    for(const l of b.book||[]){if(!m.has(l.day))m.set(l.day,[]);m.get(l.day).push(l)}
    const all=[...m.keys()].filter(d=>m.get(d).some(l=>l.cents)),name=d=>d===dayOf(now())?'Täna':d===dayOf(now()-DAY)?'Eile':new Date(d+'T12:00Z').toLocaleDateString('et',{weekday:'long',day:'numeric',month:'long'})
    return [card(figure('Kassa',say(b.till),b.till<0?'Kassa on võlgu':W.pays),inline(n.box,go('Pane',()=>much()?F.send('put',{n:much()},clear):toast('Kirjuta summa'),''),go('Võta välja',()=>much()?F.send('take',{n:much()},clear):toast('Kirjuta summa'))),
        note('Taskus on €'+Math.floor(stats.money)+'. Ise saad kassat täita kuni €'+rates.put+', kasumit saad välja võtta kuni €'+capOf('business').hour+' tunnis kõigist äridest kokku.')),
      ...all.length?[heading('Raamat'),...all.map((d,i)=>i<3?card(el('b','ph-big',name(d)+' '+signed(dayProfit(m.get(d)))),facts(...m.get(d).filter(l=>kinds[l.kind]&&l.cents).sort((x,y)=>y.cents-x.cents).map(l=>[kinds[l.kind]+(l.kind==='sales'||l.kind==='guest'?' · '+l.n:''),signed(l.cents)]))):row({lead:dayProfit(m.get(d))<0?'out':'in',title:name(d),value:signed(dayProfit(m.get(d)))}))]:[empty('news','Raamat on tühi','Siia tulevad iga päeva tulud ja kulud.')]].filter(Boolean)
  }
  F.kits=b=>{const left=rates.kits-b.kit.length
    return [heading('Varustus','ruumi '+left+' / '+rates.kits),...Object.entries(kitsOf(b)).sort((x,y)=>has(b,y[0])-has(b,x[0])).map(([k,q])=>{const c=rates[k].price,sell=Math.floor(c*rates.back)
      return card(el('b','ph-big',q.name),text(q.line),has(b,k)?twice('sell'+k,'Müü ära · '+say(sell),()=>F.send('sell',{id:k}),'Tagasi saad '+say(sell)+' · vajuta uuesti'):left>0?go('Osta · '+say(c),()=>F.send('kit',{id:k}),''):note('Ruumi ei ole.'))})]}
  F.sign=b=>{
    const n=nameField(),back=rules.closing(b),not=rules.mayClose(b);if(!keep.named){n.value=b.name;look={colour:b.colour,sign:b.sign};keep.named=true}
    return [heading('Silt'),card(field('Nimi',n),...picker(look,v=>{look=v}),go('Vaheta silt',()=>{const name=firmName(n.value);if(!name)return toast('Nimi: 3–20 tähte või numbrit');F.send('look',{name,...look})},'')),
      actions(button('Juhata '+W.to,guide,'','route')),heading('Lõpeta'),not?note(not+'.'):twice('close','Pane '+W.name.toLowerCase()+' kinni',()=>F.send('close',{least:back}),'Tagasi saad €'+back+' · vajuta uuesti'),
      note('Tagasi tuleb '+Math.round(rates.back*100)+'% hinnast ja see, mis on kassas. '+W.lost)]
  }
  others.push({id,name:W.name,mine:()=>!!F.view,back(){keep.named=false;F.load(true,undefined,K.visits)},
    brief(){const b=F.live();if(!b)return {price:R.price,where:place.name+' · '+place.street};const t=rules.todo(b,now());return {name:b.name,colour:b.colour,sign:b.sign,line:t.text,till:b.till,call:wants(b,t.k)}},
    key(){const b=F.live();return JSON.stringify([id,F.tab,F.here(),b&&{...b,clock:0,owed:0,part:0,...K.blur(b),fame:Math.round(b.fame),people:b.people.map(q=>({...q,work:0,mood:Math.round(q.mood)}))},Math.floor(now()/60e3)])},
    draw(){const b=F.live();if(!b)return start();return [segmented(K.tabs.map(([id,text])=>({id,text})),F.tab,t=>{keep.named=false;F.to(t)},{label:'Vaade'}),...(K.draw[F.tab]||K.draw.now)(b)].flat().filter(Boolean)}})
  onUi(K.order,()=>{
    const t=performance.now();if(t<next)return;next=t+1000;if(!net?.online)return
    F.load();again()
    if(t>=offered&&F.view&&!F.view.rest&&now()>=F.view.gap&&!caller(F.view,now())&&(free()||F.inside())){offered=t+20000;net.send({[id]:{ready:true}})}
  })
  return F
}
