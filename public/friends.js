// B1503: the phone's 🤝 Sõbrad app (friends-rules.js, server/friends.mjs). Its tile shows only while the server says
// the player sits in the Riigikogu or the government. A friend on the phone sends his flashy car: it comes through
// traffic like the ordered taxi (taxi.js), E gets in, and it drives to the chosen far town for free while he talks;
// K fast-forwards like the taxi. Each friend may have a perk a day, and the day's bill (eelnõu) shows what two of
// them want you to vote. The server checks the seat, the caps and the moods and pays the money; the wanted level
// and health that the wanted and spa perks change are this browser's own state.
import {friends,friendOf,places,placeOf,perks,billOf,bills,officeTitle,rules,cashOf,passed,thanks,chatter} from './friends-rules.js'
import {partyOf} from './election-rules.js'
import {friendCar} from './friends-art.js'
import {toast} from './hud.js'
import {seated} from './rumble.js'
import * as sound from './sound.js'
import {el,mount,button,actions,segmented,card,heading,note as small,chip,row,avatar,facts,empty} from './phone-ui.js'
import {cases} from './record-rules.js' // B2124
import {onSetup,onUi,testApi,p,w,net,cab,stats,phoneApp} from './game.js'

const errors={'Not in office':'Sõbrad on ainult riigikogulastel ja ministritel','Unknown friend':'Sellist sõpra pole','Offended':'Ta on solvunud ega võta toru',
  'No such place':'Sinna ta ei sõida','In the city only':'Helista linnas','Enough rides today':'Tänaseks on sõidud otsas ('+rules.rides+')',
  'No perk':'Temalt pole midagi küsida','Used today':'Täna juba küsisid','Purse full':'Rahakott ei võta praegu vastu','Already voted':'Täna juba hääletasid',
  'Bad vote':'Vali poolt või vastu','Bad request':'Vale päring','Too fast':'Liiga kiiresti · proovi uuesti'}
const say=e=>errors[e]||e
let box,tile,drawn='',note=null,to='polva',pending=null,talk=null,asked=0
const v=()=>net.friends
const seat=()=>v()?.office||null
const send=o=>{if(!net.online)return toast('Levi pole');net.send({friends:o})}
const refresh=()=>net.online&&net.send({friends:{}})
const pick=f=>f.hello[Math.floor(Math.random()*f.hello.length)]
// What the taxi needs to drive his car instead of its own (taxi.js order).
const pal=f=>({name:f.name,type:f.car.type,color:f.car.color,model:root=>friendCar(root,f),
  here:'🚘 '+f.name+' on kohal · '+f.car.label+', number '+f.car.plate+' · E istu sisse',
  board:'🚘 '+f.name+': Istu, sõber! Sõidame: '+(placeOf(to)?.name||'')+' · K kiirkerib',bye:'🚘 '+f.name+': '+f.arrive})

const dayAt=t=>new Date(t).toLocaleString('et-EE',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})
const ended=r=>(passed({yes:r.up,no:r.down})?'läks läbi':'kukkus läbi')+' '+r.up+' : '+r.down
function left(until){const m=Math.max(1,Math.ceil((until-net.now())/60000));return m+' min'}
function draw(force){
  const o=v(),me=seat()
  if(!box||!o)return
  const key=JSON.stringify(o)+to+note+Math.floor(net.now()/60000)+cab.phase
  if(!force&&key===drawn)return
  drawn=key
  if(!me){box.replaceChildren(empty('friends','Sõbrad on ainult riigikogulastel ja ministritel','Kandideeri ja võida valimised: siis tulevad sõbrad siia ise.',button('Ava Valimised',()=>phoneApp.use('election'),'go','election')));return}
  const now=net.now(),turn=o.turn||0,h=o.house,side=yes=>yes?'poolt':'vastu'
  const head=card(row({lead:'work',title:officeTitle(me),sub:partyOf(me.party)?.name}),small('Mõjukad sõbrad helistavad ise. Sina ainult hääleta õigesti.'),now<turn&&small('Uus kord algab: '+dayAt(turn)+'. Siis tänab sõber ainult siis, kui tema pool võidab: '+rules.bonus+' või '+rules.behind+' €. Ümbrikus on siis '+rules.cash+' €.','warn'))
  // The day's bill and what the friends wish.
  const bill=bills.find(b=>b.id===o.bill)||billOf(net.now()),voted=o.voted!==null&&o.voted!==undefined
  const law=card(heading('„'+bill.title+'“'),el('div','ph-chips',...Object.entries(bill.wish).map(([id,yes])=>chip(friendOf(id).name+': '+(yes?'poolt':'vastu'),yes?'good':'bad'))),
    h&&facts(['Poolt',String(h.yes)],['Vastu',String(h.no)],['Kõhkleb',String(h.open)]),
    h&&small('Läheb läbi, kui poolt on lõpuks rohkem. '+(voted?'':'Sinuga koos hääletab '+o.seats+' saadikut. Kui sinu pool võidab, tänab rahul sõber: poolt €'+thanks(h,true)+', vastu €'+thanks(h,false)+'. ')+'Tulemus '+left(o.ends)+' pärast.'),
    voted?small('Sa hääletasid: '+(o.voted?'poolt':'vastu')):actions(button('Poolt',()=>vote(true),'go'),button('Vastu',()=>vote(false))))
  const r=o.last,past=r&&card(heading('Eelmine tulemus'),small('„'+(bills.find(b=>b.id===r.bill)?.title||'')+'“ '+ended(r)),small('Sa hääletasid '+side(r.yes)+'. '+(r.paid?'Sõber tänas: €'+r.paid+'.':'Sinu pool kaotas, sõber ei tänanud.')))
  // Where a friend drives you.
  const where=segmented(places.map(q=>({id:q.id,text:q.name})),to,id=>{to=id;draw(true)},{wrap:true,label:'Kuhu sõidame?'})
  const people=friends.map(f=>{
    const sore=o.moods?.[f.id],call=button('Helista · '+placeOf(to).name,()=>ring(f),'go','phone'),acts=[call]
    call.disabled=!!sore||!!cab.phase||o.rides>=rules.rides
    if(f.perk){
      const k=perks[f.perk],b=button(k.label.replace(/^\P{L}+/u,'')+(f.perk==='cash'?' · €'+cashOf(now,turn):''),()=>favour(f));b.title=k.text
      b.disabled=!!sore||!!o.used?.[f.perk];acts.push(b)
    }
    return card(row({lead:avatar(f.name),title:f.name,sub:f.role+' · '+f.about}),small(f.car.label+' · '+f.car.plate),
      sore&&small('„'+f.offended+'“ · solvunud veel '+left(sore),'bad'),actions(...acts))
  })
  const foot=small('Sõite täna '+(o.rides||0)+'/'+rules.rides+' · tasuta · '+seated('pikal sõidul K kiirkerib kohale')+(cab.phase?' · '+(cab.friend?cab.friend.name+' on teel':'takso on tellitud'):''))
  box.replaceChildren(...[head,note&&card(small(note,'warn')),heading('Tänane eelnõu'),law,past,heading('Kuhu sõidame?'),where,heading('Sõbrad'),...people,foot].filter(Boolean))
}
function ring(f){
  if(cab.phase)return toast('Üks auto on juba tellitud')
  if(p.ride||p.seat)return toast('Astu enne sõidukist välja')
  send({ride:{friend:f.id,to}})
}
function favour(f){
  if(f.perk==='wanted'&&!(w.wanted>0)&&!net.record?.open?.some(e=>!cases[e[0]]?.hurt)){note='Politsei ei otsi sind praegu. '+f.name+' hoiab tuttava järgmiseks korraks.';return draw(true)}
  if(f.perk==='spa'&&stats.health>=100){note='Oled niigi terve nagu purikas. Spaa ootab.';return draw(true)}
  send({perk:f.id})
}
const vote=yes=>send({vote:yes})
// The answer to a call: the car is ordered once the roads to the town are known (the taxi's way, trip.js).
function start(r){
  const f=friendOf(r.friend),place=placeOf(r.to)
  if(!f||!place)return
  to=place.id;pending={f,place,t:performance.now(),set:0}
  w.trip?.load();w.trip?.choose({kind:place.kind,name:place.name,x:place.x,z:place.z})
  toast('📞 '+f.name+': '+pick(f));sound.blip()
  phoneApp.close()
}
function wait(){
  const q=pending,t=performance.now()
  if(!q)return
  if(cab.phase){pending=null;return}
  const why=cab.why,here=cab.pin&&Math.hypot(cab.pin.x-q.place.x,cab.pin.z-q.place.z)<1
  if(here&&!why){
    pending=null
    const no=cab.order(pal(q.f))
    if(no)return toast('🚘 '+q.f.name+' ei pääse: '+no)
    talk={f:q.f,i:Math.floor(Math.random()*q.f.chat.length),next:t+8000}
    return
  }
  if(t-q.set>1000){q.set=t;cab.set(q.place.x,q.place.z)}
  if(t-q.t>25000){pending=null;toast('🚘 '+q.f.name+' ei leia teed: '+(why||'proovi tänava pealt uuesti'))}
}
// Comic lines on the way, a few seconds apart.
function chat(){
  const t=performance.now()
  if(!talk)return
  if(cab.friend?.name!==talk.f.name){talk=null;return}
  if(cab.phase==='ride'&&t>=talk.next){talk.next=t+7000;toast('💬 '+talk.f.name+': '+chatter(talk.f,talk.i++))}
}
function got(o){
  const me=seat()
  if(tile)tile.hidden=!me
  if(!me&&phoneApp.open&&phoneApp.app==='friends')phoneApp.use('home')
  if(o.error){note=say(o.error);toast('🤝 '+note);sound.blip()}else note=null
  if(o.ride)start(o.ride)
  if(o.perk){
    const f=friendOf(o.perk.friend),k=perks[o.perk.perk]
    if(o.perk.perk==='wanted'){w.wanted=Math.max(0,(w.wanted||0)-10);if(!w.wanted)w.crime=''}
    if(o.perk.perk==='spa')stats.health=100
    note=f.name+': „'+k.line+'“'+(o.perk.paid?' +€'+o.perk.paid:'')
    toast('🤝 '+note);sound.blip()
  }
  if(o.cast){
    const lines=[...o.cast.pleased.map(id=>'😊 '+friendOf(id).name+': '+friendOf(id).pleased),...o.cast.offended.map(id=>'😤 '+friendOf(id).name+': '+friendOf(id).offended)]
    note=lines.join(' ')+(o.cast.paid?' · +€'+o.cast.paid:o.cast.waits?' Kui sinu pool võidab, saad €'+o.cast.waits+'.':'')
    lines.forEach((l,i)=>setTimeout(()=>toast(l),i*2600))
  }
  if(o.count){toast('🏛️ Eelnõu '+ended(o.count)+(o.count.paid?' · sõber tänab +€'+o.count.paid:' · sinu pool kaotas'));sound.blip()} // B2248: the day's bill is over
  draw(true)
}
onSetup(()=>{
  ({tile,box}=mount('friends','Sõbrad'));tile.hidden=true
  phoneApp.addApp('friends',{title:'Sõbrad',el:box,show:on=>{if(on){refresh();draw(true)}}})
  net.onFriends=got
  if(net.friends)got(net.friends)
})
// Ask for the seat once a name is in and every minute (the office changes with the weekly election).
onUi(459.5,()=>{
  const t=performance.now()
  if(p.name&&net.online&&(!asked||t-asked>60000)){asked=t;refresh()}
  wait();chat()
  if(phoneApp.open&&phoneApp.app==='friends')draw()
})
testApi({friends:{get view(){return v()},get pending(){return pending},get talk(){return talk},get note(){return note},
  ring:(id,place)=>{if(place)to=place;ring(friendOf(id))},favour:id=>favour(friendOf(id)),vote,refresh,
  seat:kind=>net.send({friends:{test:{office:kind}}}),open:()=>{if(!phoneApp.open)phoneApp.toggle();phoneApp.use('friends')}}})
