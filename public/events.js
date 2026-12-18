// B897: the phone's Sündmused app. A player organises a shared event (type, place, start time in
// real or city time, title, description) or starts from a ready-made idea, checks the preview and
// publishes it. The server stores it and sends everyone online an invitation; "Osalen" toggles an
// RSVP, the organiser can cancel, and a map pin with a countdown stands at the place until it ends.
import {plan,types,typeOf,places,ideaPage,clean,key,countdown,endOf,nextAt,tallinnMinutes,tallinnTime} from './events-rules.js'
import {cityMinutes,dayMs} from './clock.js'
import {regulars,when} from './concert-calendar.js'
import {toast,mapMarks} from './hud.js'
import {onSetup,onFrame,onUi,testApi,p,w,net,phoneApp} from './game.js'

const errors={'Pick a name first':'Vali enne nimi','Not signed in':'Ühendus alles loob · proovi uuesti','Unknown type':'Vali sündmuse liik','Title missing':'Pealkiri puudub','Title too long':'Pealkiri on liiga pikk (kuni 40)','Description too long':'Kirjeldus on liiga pikk (kuni 140)','Not in the city':'„Siin“ töötab ainult linnas','Unknown place':'Vali koht','Start within the next 24 h':'Algus peab olema järgmise 24 h sees','Bad length':'Vali kestus','Bad city time':'Vigane linna aeg','Too many events':'Sul on juba 3 sündmust','Calendar full':'Kalender on täis','Wait a moment':'Oota minut enne järgmist','Event gone':'Sündmus on läbi','Cancelled':'Tühistatud','You host it':'Sa oled korraldaja','Only the organiser can cancel':'Tühistada saab ainult korraldaja','Bad request':'Vigane päring'}
const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
const opt=(value,text)=>Object.assign(tag('option','',text),{value})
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
  f.ideas.replaceChildren(...ideaPage(ideaN).map(i=>{
    const b=tag('button','idea',typeOf(i.type).icon+' '+i.title);b.type='button'
    b.onclick=()=>use(i);return b
  }))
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
  preview.querySelector('p').textContent=typeOf(r.type).icon+' '+title+' · '+where+' · '+timeText(r)+' · '+r.len+' min'+(clean(r.text)?' · '+clean(r.text):'')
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
  const fixed=regulars.map(r=>{
    const li=tag('li','event regular'+(r.on(now)?' on':''))
    li.append(tag('b','',r.icon+' '+r.who),tag('small','',r.where+' · '+r.when),tag('em','',when(r,now)))
    const row=tag('div','row'),b=tag('button','','🧭 Tee');b.onclick=()=>{w.destination={x:r.x,z:r.z};toast('Tee: '+r.where)};row.append(b)
    li.append(row);return li
  })
  list.replaceChildren(...fixed,...v.map(e=>{
    const li=tag('li','event'+(e.cancelled?' off':'')),t=typeOf(e.type)
    li.append(tag('b','',t.icon+' '+e.title),tag('small','',e.where+' · '+timeText(e)+' · '+e.len+' min'))
    if(e.text)li.append(tag('span','',e.text))
    li.append(tag('em',e.cancelled?'gone':'',countdown(e,now)+' · korraldab '+e.host))
    li.append(tag('small','who','Osalejad ('+(e.going.length+1)+'): '+[e.host+' ★',...e.going].join(', ')))
    const row=tag('div','row')
    if(!e.cancelled&&!mine(e)){const b=tag('button',going(e)?'on':'',going(e)?'✓ Osalen':'Osalen');b.dataset.rsvp=e.id;b.onclick=()=>rsvp(e.id);row.append(b)}
    if(!e.cancelled){const b=tag('button','','🧭 Tee');b.onclick=()=>{w.destination={x:e.x,z:e.z};toast('Tee: '+e.where)};row.append(b)}
    if(!e.cancelled&&mine(e)){const b=tag('button','cancel','Tühista');b.dataset.cancel=e.id;b.onclick=()=>cancel(e.id);row.append(b)}
    li.append(row);return li
  }))
  if(!v.length)list.append(tag('li','sys','Mängijate sündmusi pole. Korralda esimene või vaata Ideid!'))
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
  const b=tag('button','','📅 Sündmused');b.dataset.app='events';b.setAttribute('aria-pressed','false');b.title='Sündmused'
  document.getElementById('phoneApps').append(b)
  const box=tag('div','app');box.id='eventsApp';box.lang='et';box.hidden=true
  const form=tag('form');form.id='eventForm'
  const field=(label,input)=>{const l=tag('label','',label);l.append(input);form.append(l);return input}
  f.form=form
  const top=tag('div','row'),ideaB=tag('button','','💡 Ideed');ideaB.type='button';ideaB.onclick=showIdeas
  top.append(tag('b','','Korralda sündmus'),ideaB);form.append(top)
  f.ideas=tag('div','ideas');f.ideas.hidden=true;form.append(f.ideas)
  f.type=field('Liik',tag('select'));f.type.append(...types.map(t=>opt(t.id,t.icon+' '+t.name)))
  f.place=field('Koht',tag('select'));f.place.append(...places.map(q=>opt(q.id,q.name)),opt('here','📍 Siin (minu asukoht)'))
  const when=tag('div','when');f.clock=tag('select');f.clock.append(opt('real','Päris kell'),opt('city','Linna kell'))
  f.time=Object.assign(tag('input'),{type:'time',required:true});f.len=tag('select');f.len.append(...plan.lens.map(n=>opt(n,n<60?n+' min':n/60+' h')))
  f.len.value='60';when.append(f.clock,f.time,f.len);field('Algus · Tallinna või mängulinna kell · kestus',when)
  f.clock.onchange=defaults
  f.title=field('Pealkiri',Object.assign(tag('input'),{maxLength:plan.title,placeholder:'nt Piknik Toompargis',autocomplete:'off'}))
  f.text=field('Kirjeldus',Object.assign(tag('textarea'),{maxLength:plan.text,rows:2,placeholder:'Lühidalt, kuni 140 märki'}))
  const go=tag('button','go','Vaata üle');form.append(go)
  form.onsubmit=e=>{e.preventDefault();review()}
  preview=tag('div','preview');preview.hidden=true
  const ok=tag('button','go','✓ Kinnita ja avalda'),back=tag('button','','Muuda');ok.onclick=publish;back.onclick=edit
  preview.append(tag('p'),ok,back)
  note=tag('small','note');note.setAttribute('aria-live','polite')
  list=tag('ol');list.id='eventList'
  box.append(form,preview,note,tag('h4','','Tulevased sündmused'),list)
  document.getElementById('contacts').before(box)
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
})
testApi({events:{
  open:()=>{if(!phoneApp.open)phoneApp.toggle();phoneApp.use('events')},
  ideas:()=>{showIdeas();return [...f.ideas.children].map(b=>b.textContent)},
  pickIdea:i=>f.ideas.children[i].click(),
  form:()=>({type:f.type.value,place:f.place.value,title:f.title.value,text:f.text.value,time:f.time.value}),
  fill:o=>{for(const k in o)f[k].value=o[k]},
  review,publish,rsvp,cancel,request,
  send:create=>net.send({gather:{create}}),
  note:()=>note.textContent,
  view,
  pins:()=>mapMarks.filter(m=>m.icon==='📅').map(m=>m.label),
  list:()=>[...list.children].map(li=>li.textContent),
  regulars:()=>[...list.querySelectorAll('li.regular')].map(li=>li.textContent)
}})
