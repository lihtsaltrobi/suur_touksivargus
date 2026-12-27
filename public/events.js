// B897: the phone's Sündmused app. A player organises a shared event (type, place, start time in
// real or city time, title, description) or starts from a ready-made idea, checks the preview and
// publishes it. The server stores it and sends everyone online an invitation; "Osalen" toggles an
// RSVP, the organiser can cancel, and a map pin with a countdown stands at the place until it ends.
import {plan,types,typeOf,places,ideaPage,clean,key,countdown,endOf,nextAt,tallinnMinutes,tallinnTime} from './events-rules.js'
import {cityMinutes,dayMs} from './clock.js'
import {regulars,when} from './concert-calendar.js'
import {toast,mapMarks} from './hud.js'
import {el,mount,button,actions,input,select,textarea,field as fieldOf,card,heading,text,facts,note as small,chip,row,list as rows,empty} from './phone-ui.js'
import {onSetup,onFrame,onUi,testApi,p,w,net,phoneApp,seldom} from './game.js'

const errors={'Pick a name first':'Vali enne nimi','Not signed in':'Ühendus alles loob · proovi uuesti','Unknown type':'Vali sündmuse liik','Title missing':'Pealkiri puudub','Title too long':'Pealkiri on liiga pikk (kuni 40)','Description too long':'Kirjeldus on liiga pikk (kuni 140)','Not in the city':'„Siin“ töötab ainult linnas','Unknown place':'Vali koht','Start within the next 24 h':'Algus peab olema järgmise 24 h sees','Bad length':'Vali kestus','Bad city time':'Vigane linna aeg','Too many events':'Sul on juba 3 sündmust','Calendar full':'Kalender on täis','Wait a moment':'Oota minut enne järgmist','Event gone':'Sündmus on läbi','Cancelled':'Tühistatud','You host it':'Sa oled korraldaja','Only the organiser can cancel':'Tühistada saab ainult korraldaja','Bad request':'Vigane päring'}
let f={},list,note,preview,drawn='',ideaN=-1,pending=null,before=new Map(),marks=[]
const view=()=>net.events?.list||[]
const mine=e=>e.by?e.by===net.uid:!!p.name&&key(e.host)===key(p.name) // B1368: by identity
const going=e=>e.going.some(n=>key(n)===key(p.name||''))
const timeText=e=>'kl '+tallinnTime(e.at)+(e.clock==='city'?' · linnas '+e.cityAt:'')

// The form as a create request; the start time becomes server milliseconds.
function request(){
  const now=net.now(),city=f.clock.value==='city'
  const at=city?nextAt(now,cityMinutes(now,net.epoch),f.time.value,dayMs/1440):nextAt(now,tallinnMinutes(now),f.time.value)
  return {type:f.type.value,place:f.place.value,clock:city?'city':'real',cityAt:city?f.time.value:'',at,len:+f.len.value,title:f.title.value,text:f.text.value}
}
function defaults(){
  const now=net.now(),city=f.clock.value==='city'
  const m=city?cityMinutes(now,net.epoch)+60:tallinnMinutes(now)+30,r=Math.ceil(m/5)*5%1440
  f.time.value=String(Math.floor(r/60)).padStart(2,'0')+':'+String(r%60).padStart(2,'0')
}
function showIdeas(){
  ideaN++
  f.ideas.replaceChildren(rows(...ideaPage(ideaN).map(i=>row({lead:'bulb',title:i.title,sub:typeOf(i.type).name,fn:()=>use(i)}))))
  f.ideas.hidden=false
}
function use(i){
  f.type.value=i.type;f.place.value=i.place;f.title.value=i.title;f.text.value=i.text
  f.ideas.hidden=true;say('Idee on vormis. Vali aeg, vaata üle ja kinnita.')
}
function say(t){note.textContent=t}
function review(){
  const r=request(),title=clean(r.title)
  if(!title)return say(errors['Title missing']),false
  if([...title].length>plan.title)return say(errors['Title too long']),false
  if([...clean(r.text)].length>plan.text)return say(errors['Description too long']),false
  if(r.at==null)return say('Vali algusaeg'),false
  pending=r
  const where=r.place==='here'?'Siin (sinu asukoht)':places.find(q=>q.id===r.place).name
  f.sum.replaceChildren(row({lead:'events',title,sub:typeOf(r.type).name}),facts(['Koht',where],['Algus',timeText(r)],['Kestus',r.len+' min']),clean(r.text)?text(clean(r.text)):'')
  preview.hidden=false;f.form.hidden=true;say('Kontrolli üle. Kõik mängijad saavad kutse.')
  return true
}
function publish(){
  if(!pending)return false
  if(!net.online)return say('Levi pole'),false
  net.send({gather:{create:pending}});pending=null;preview.hidden=true;say('Avaldan…')
  return true
}
function edit(){pending=null;preview.hidden=true;f.form.hidden=false;say('')}
function draw(force){
  const now=net.now(),v=view(),k=JSON.stringify([v,p.name,Math.floor(now/30e3)])
  if(!force&&k===drawn)return
  drawn=k
  // B1508: the concerts that come round by themselves, first.
  const way=(x,z,where,kind='')=>button('Tee',()=>{w.destination={x,z};toast('Tee: '+where)},kind,'route')
  const fixed=regulars.map(r=>{
    const c=card(row({lead:'star',title:r.who,sub:r.where+' · '+r.when,value:way(r.x,r.z,r.where,'sm')}),el('div','ph-chips',chip(when(r,now),r.on(now)?'good':'on')))
    c.classList.add('regular');return c
  })
  list.replaceChildren(...fixed,...v.map(e=>{
    const acts=[]
    if(!e.cancelled&&!mine(e)){const b=button(going(e)?'Osalen':'Osale',()=>rsvp(e.id),going(e)?'':'go',going(e)&&'check');b.dataset.rsvp=e.id;b.setAttribute('aria-pressed',going(e));acts.push(b)}
    if(!e.cancelled)acts.push(way(e.x,e.z,e.where))
    if(!e.cancelled&&mine(e)){const b=button('Tühista',()=>cancel(e.id),'bad');b.dataset.cancel=e.id;acts.push(b)}
    return card(row({lead:'events',title:e.title,sub:typeOf(e.type).name+' · '+e.where+' · '+timeText(e)+' · '+e.len+' min',cls:e.cancelled?'off':''}),
      el('div','ph-chips',chip(countdown(e,now),e.cancelled?'bad':'on'),chip('Korraldab '+e.host)),e.text&&text(e.text),
      small('Osalejad ('+(e.going.length+1)+'): '+[e.host,...e.going].join(', ')),acts.length>0&&actions(...acts))
  }))
  if(!v.length)list.append(empty('events','Mängijate sündmusi pole','Korralda esimene või vaata ideid!'))
}
const rsvp=id=>net.send({gather:{rsvp:id}})
const cancel=id=>net.send({gather:{cancel:id}})
function got(m){
  if(m.error){say(errors[m.error]||m.error);toast('📅 '+(errors[m.error]||m.error))}
  if(m.made){say('Avaldatud! Kõik said kutse.');f.title.value='';f.text.value='';f.form.hidden=false}
  const inv=m.invite&&m.list?.find(e=>e.id===m.invite)
  if(inv)toast('📅 Kutse: '+inv.title+' · '+inv.where+' · '+timeText(inv)+' · telefonis Sündmused')
  // Someone you joined cancels: tell those going.
  for(const e of m.list||[])if(e.cancelled&&before.get(e.id)===false&&going(e)&&!mine(e))toast('📅 Tühistatud: '+e.title)
  before=new Map((m.list||[]).map(e=>[e.id,e.cancelled]))
  marks=(m.list||[]).filter(e=>!e.cancelled).map(e=>({id:e.id,x:e.x,z:e.z,color:typeOf(e.type).color,icon:'📅',label:e.title}))
  draw(true)
}
onSetup(()=>{
  const {box}=mount('events','Sündmused')
  const form=el('form','ph-card');form.id='eventForm'
  const field=(name,i)=>{form.append(fieldOf(name,i));return i}
  f.form=form
  form.append(heading('Korralda sündmus',button('Ideed',showIdeas,'sm','bulb')))
  f.ideas=el('div');f.ideas.hidden=true;form.append(f.ideas)
  f.type=field('Liik',select(types.map(t=>[t.id,t.name])))
  f.place=field('Koht',select([...places.map(q=>[q.id,q.name]),['here','Siin (minu asukoht)']]))
  f.clock=select([['real','Päris kell'],['city','Linna kell']]);f.time=input({type:'time',required:true})
  f.len=select(plan.lens.map(n=>[n,n<60?n+' min':n/60+' h']));f.len.value='60'
  form.append(el('div','ph-inline',fieldOf('Tallinna või linna aeg',f.clock)),el('div','ph-inline',fieldOf('Algus',f.time),fieldOf('Kestus',f.len)))
  f.clock.onchange=defaults
  f.title=field('Pealkiri',input({maxLength:plan.title,placeholder:'nt Piknik Toompargis'}))
  f.text=field('Kirjeldus',textarea({maxLength:plan.text,rows:2,placeholder:'Lühidalt, kuni 140 märki'}))
  const go=button('Vaata üle',null,'go');go.type='submit';form.append(go)
  form.onsubmit=e=>{e.preventDefault();review()}
  f.sum=el('div','app-part')
  preview=card(heading('Eelvaade'),f.sum,actions(button('Muuda',edit),button('Kinnita ja avalda',publish,'go')));preview.classList.add('preview');preview.hidden=true
  note=small('');note.setAttribute('aria-live','polite')
  list=el('div','app-part');list.id='eventList'
  box.append(form,preview,note,heading('Tulevased sündmused'),list)
  phoneApp.addApp('events',{title:'Sündmused',el:box,show:on=>{if(on){if(!f.time.value)defaults();draw(true)}}})
  net.onEvents=got
  if(net.events)got({list:net.events.list})
})
onUi(458,()=>{
  if(phoneApp.open&&phoneApp.app==='events')draw()
  const now=net.now()
  for(const m of marks){const e=view().find(q=>q.id===m.id);if(e)m.label=e.title+' · '+countdown(e,now)}
})
// After work (248): pins at each live event's place, until it ends.
onFrame(249,()=>{
  const now=net.now?.()??Date.now()
  for(let i=mapMarks.length;i--;)if(mapMarks[i].icon==='📅'&&!marks.includes(mapMarks[i]))mapMarks.splice(i,1)
  for(const m of marks){
    const e=view().find(q=>q.id===m.id),i=mapMarks.indexOf(m),on=e&&!e.cancelled&&endOf(e)>now
    if(on&&i<0)mapMarks.push(m)
    if(!on&&i>=0)mapMarks.splice(i,1)
  }
  return seldom
},{turn:true})
testApi({events:{
  open:()=>{if(!phoneApp.open)phoneApp.toggle();phoneApp.use('events')},
  ideas:()=>{showIdeas();return [...f.ideas.querySelectorAll('button')].map(b=>b.textContent)},
  pickIdea:i=>f.ideas.querySelectorAll('button')[i].click(),
  form:()=>({type:f.type.value,place:f.place.value,title:f.title.value,text:f.text.value,time:f.time.value}),
  fill:o=>{for(const k in o)f[k].value=o[k]},
  review,publish,rsvp,cancel,request,
  send:create=>net.send({gather:{create}}),
  note:()=>note.textContent,
  view,
  pins:()=>mapMarks.filter(m=>m.icon==='📅').map(m=>m.label),
  list:()=>[...list.children].map(li=>li.textContent),
  regulars:()=>[...list.querySelectorAll('.regular')].map(li=>li.textContent)
}})
