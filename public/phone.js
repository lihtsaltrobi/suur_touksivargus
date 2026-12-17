// In-game phone: direct text messages to other players, free of charge.
// Pure rules come first so the server and tests can use them without a browser.
import {ping} from './sound.js'

export const messageLength=200,threadLength=50
// Other clients draw the text: drop control and format characters (bidi, zero-width), collapse spaces, keep 200 code points.
export const messageText=s=>typeof s==='string'?[...s.replace(/\p{C}/gu,' ').replace(/\s+/g,' ').trim()].slice(0,messageLength).join('').trim():''
// Shorten for a toast or a contact row, with an ellipsis when cut.
export const preview=(text,n=60)=>{const c=[...text];return c.length>n?c.slice(0,n-1).join('').trimEnd()+'…':text}
// Append to a contact's thread, oldest dropped past threadLength.
export function record(threads,id,message){
  const t=threads.get(id)||[]
  t.push(message)
  if(t.length>threadLength)t.splice(0,t.length-threadLength)
  threads.set(id,t)
  return t
}
// Remove this exact copy, even when two texts and their timestamps match.
export function forget(threads,id,message){
  const t=threads.get(id),index=t?.indexOf(message)??-1
  if(index<0)return
  t.splice(index,1)
  if(!t.length)threads.delete(id)
}
// Online players except yourself, plus offline people you have talked to.
// Unread first, then online, then the latest conversation, then by name.
export function contacts(players,self,threads,unread,names){
  const list=new Map()
  for(const q of players)if(q.id!==self)list.set(q.id,{id:q.id,name:q.name||'P'+q.id,room:q.room,online:true})
  for(const id of threads.keys())if(!list.has(id))list.set(id,{id,name:names.get(id)||'P'+id,online:false})
  return [...list.values()].map(c=>{
    const t=threads.get(c.id),last=t?.[t.length-1]
    return {...c,unread:unread.get(c.id)||0,last:last?.text||'',at:last?.at||0}
  }).sort((a,b)=>(b.unread>0)-(a.unread>0)||b.online-a.online||b.at-a.at||a.name.localeCompare(b.name))
}
export const unreadTotal=unread=>[...unread.values()].reduce((a,b)=>a+b,0)
// A reload keeps the tab, but a new server can reuse a previous player's number.
// Negative IDs are read-only archives. Never route a reply by display name.
export function mailbox(name,storage=()=>sessionStorage){
  const key='phone.v1:'+name,threads=new Map(),unread=new Map(),names=new Map()
  let epoch
  try{
    const data=JSON.parse(storage().getItem(key))
    if(Number.isSafeInteger(data?.epoch)&&Array.isArray(data.rows)){
      epoch=data.epoch
      for(const row of data.rows.slice(0,40)){
        if(!Number.isSafeInteger(row?.id)||!row.id||!Array.isArray(row.items)||threads.has(row.id))continue
        for(const m of row.items.slice(-threadLength)){
          const text=messageText(m?.text)
          if(text&&Number.isSafeInteger(m.at))record(threads,row.id,{text,at:m.at,me:m.me===true,sys:m.sys===true})
        }
        if(!threads.has(row.id))continue
        names.set(row.id,messageText(row.name))
        if(Number.isInteger(row.count)&&row.count>0)unread.set(row.id,Math.min(row.count,threads.get(row.id).length))
      }
    }
  }catch{} // Storage may be disabled.
  function save(){
    const rows=[...threads].sort((a,b)=>b[1].at(-1).at-a[1].at(-1).at).slice(0,40)
      .map(([id,items])=>({id,items,name:names.get(id),count:unread.get(id)}))
    try{storage().setItem(key,JSON.stringify({epoch,rows}))}catch{}
  }
  function connect(next){
    if(next===epoch)return false
    let archive=-1
    for(const [id,items] of [...threads]){
      if(id<0)continue
      while(threads.has(archive))archive--
      threads.set(archive,items);threads.delete(id)
      names.set(archive,names.get(id));names.delete(id)
      if(unread.has(id)){unread.set(archive,unread.get(id));unread.delete(id)}
    }
    epoch=next
    if(threads.size)save()
    return true
  }
  return {threads,unread,names,save,connect}
}
// B938: Back (the ‹ button or Esc) steps out one level: a conversation to the contacts,
// an app to the home screen, and the home screen closes the phone.
export const backFrom=(app,person)=>app==='messages'&&person!=null?'contacts':app==='home'?'close':'home'
// Digits 1–9 on the home screen open the app in that slot.
export const appAt=(names,code)=>/^Digit[1-9]$/.test(code)?names[code[5]-1]??null:null
// A home screen tile from a nav button text like "💼 Tööd": the emoji and the name.
export function iconLabel(text){
  const t=text.trim(),m=/^(\S+)\s+(.+)$/su.exec(t)
  return m&&/\p{Extended_Pictographic}/u.test(m[1])?{icon:m[1],label:m[2]}:{icon:t[0]||'',label:t}
}
const typing=el=>/^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName)

// The phone slides up beside the city as a non-modal dialog, so the city stays visible.
// An open dialog counts as ui.modal: game keys are blocked. phone-play.js sets onOpen and
// onClose to release and take back the mouse.
export function phone(w){
  const {net}=w,$=id=>document.getElementById(id)
  const box=$('phone'),list=$('contacts'),thread=$('thread'),form=$('compose'),input=form.elements.text,badge=$('unread')
  const {threads,unread,names,save,connect}=mailbox(w.p.name)
  let current=null,shown='',app='home'
  // B923: other phone apps (camera, photo wall) register a screen; Messages is built in.
  const apps=new Map(),nav=$('phoneApps')
  const item=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;el.textContent=text;return el}
  function badges(){
    const n=unreadTotal(unread)
    badge.textContent=n>9?'9+':n;badge.hidden=!n
    const dot=nav.querySelector('[data-app=messages] .dot')
    if(dot){dot.textContent=badge.textContent;dot.hidden=!n}
  }
  // Other modules append plain "emoji Name" buttons; the home screen draws them as icon tiles.
  function tiles(){
    for(const b of nav.querySelectorAll('button:not(.tile)')){
      const {icon,label}=iconLabel(b.textContent)
      b.className='tile';b.title||=label
      b.replaceChildren(item('i','ico',icon),item('span','',label))
      if(b.dataset.app==='messages'){const d=item('b','dot','');d.hidden=true;b.append(d)}
    }
    badges()
  }
  const order=()=>[...nav.querySelectorAll('button')].map(b=>b.dataset.app)
  function render(force){
    $('phoneClock').textContent=$('clock').textContent
    $('phoneCash').textContent=$('cash').textContent
    box.dataset.app=app;nav.hidden=app!=='home'
    if(app!=='messages'){
      $('phoneTitle').textContent=app==='home'?'Telefon':apps.get(app).title
      $('phoneBack').hidden=app==='home';list.hidden=thread.hidden=form.hidden=true
      return
    }
    const person=current!=null&&contacts(net.players,net.id,threads,unread,names).find(c=>c.id===current)
    $('phoneTitle').textContent=person?person.name:'Messages'
    $('phoneBack').hidden=false;list.hidden=!!person;thread.hidden=!person;form.hidden=!person?.online
    if(person){
      const t=threads.get(current)||[],key='t'+current+':'+t.length+':'+person.online
      if(!force&&key===shown)return
      shown=key
      thread.replaceChildren(...t.map(m=>{
        const li=item('li',m.sys?'sys':m.me?'me':'',m.text)
        const remove=item('button','remove','×')
        remove.type='button'
        remove.title='Delete for me'
        remove.setAttribute('aria-label',remove.title)
        remove.onclick=()=>{
          const offset=thread.scrollTop
          forget(threads,person.id,m);save()
          if(!threads.has(person.id)&&!net.players.some(q=>q.id===person.id))return select(null)
          render(true)
          thread.scrollTop=offset
        }
        li.prepend(remove)
        return li
      }))
      if(!t.length)thread.append(item('li','sys','No messages yet. Say hi!'))
      if(!person.online)thread.append(item('li','sys','Offline · messages will not arrive'))
      thread.scrollTop=thread.scrollHeight
      return
    }
    const people=contacts(net.players,net.id,threads,unread,names),key=JSON.stringify(people)
    if(!force&&key===shown)return
    shown=key
    list.replaceChildren(...people.map(c=>{
      const li=document.createElement('li'),b=document.createElement('button')
      b.append(item('b','',c.name),item('small','',c.last?preview(c.last,34):c.online?(c.room==='city'?'In the city':'Playing '+c.room):'Offline'))
      if(c.unread)b.append(item('i','',c.unread))
      if(!c.online)b.className='off'
      b.onclick=()=>select(c.id)
      li.append(b);return li
    }))
    if(!people.length)list.append(item('li','sys','Nobody else is online. Messages are free once friends join.'))
  }
  function select(id){
    current=id;if(unread.delete(id))save()
    badges();render(true)
    if(id!=null)input.focus()
    else list.querySelector('button')?.focus()
  }
  function use(name){
    if(name!=='messages'&&name!=='home'&&!apps.has(name))return
    app=name;shown=''
    if(name==='home')tiles()
    for(const [k,a] of apps){a.el.hidden=k!==name;a.show?.(k===name&&box.open)}
    for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.app===name)
    render(true)
  }
  nav.onclick=e=>{const b=e.target.closest('button');if(b)use(b.dataset.app)}
  function open(){
    if(box.open||document.querySelector('dialog[open]'))return
    api.onOpen?.()
    box.show();box.classList.add('up')
    // An unread conversation opens straight away; otherwise the home screen.
    const first=[...unread.keys()][0]
    use(first!=null?'messages':'home');if(app==='messages')select(first)
  }
  // gesture: closed by a click or a key that lets the browser lock the pointer again (not Esc).
  function close(gesture=true){
    if(!box.open)return
    box.classList.remove('up');box.close();shown='';apps.get(app)?.show?.(false)
    document.activeElement?.blur()
    api.onClose?.(gesture)
  }
  function back(){
    const to=backFrom(app,current)
    if(to==='contacts')select(null)
    else if(to==='home')use('home')
    else close(false)
  }
  const toggle=()=>box.open?close():open()
  $('phoneButton').onclick=e=>{e.currentTarget.blur();toggle()}
  $('phoneBack').onclick=back
  $('phoneHome').onclick=()=>use('home')
  $('phoneShut').onclick=()=>close()
  // Keys on an open phone: Esc goes back a level, O closes unless you are writing, digits open apps from home.
  function inside(e){
    if(e.code==='Escape'){e.preventDefault();back();return true}
    if(typing(e.target)||e.ctrlKey||e.metaKey||e.altKey)return false
    if(e.code==='KeyO'){e.preventDefault();close();return true}
    const to=app==='home'&&appAt(order(),e.code)
    if(to){e.preventDefault();use(to);if(to==='messages')select(current);return true}
    return false
  }
  // Typing stays in the phone.
  box.addEventListener('keydown',e=>{e.stopPropagation();inside(e)})
  // O opens the phone through the game's key handler, so the onKey order decides who sees it first.
  // The open phone also gets keys pressed while the focus is outside it, unless another dialog is on top.
  function key(e){
    if(e.repeat||typing(e.target))return false
    if(box.open)return document.querySelectorAll('dialog[open]').length===1&&inside(e)
    if(e.code!=='KeyO'||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return false
    // preventDefault keeps the O out of the input that takes focus.
    e.preventDefault();open()
    return true
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const text=messageText(input.value)
    if(!text||current==null||current<0)return
    if(!net.online)return w.toast('No signal · reconnecting')
    net.direct(current,text);names.set(current,$('phoneTitle').textContent)
    record(threads,current,{me:true,text,at:Date.now()});save()
    input.value='';render(true)
  }
  net.onPhoneConnect=()=>{
    if(!connect(net.epoch))return
    current=null;input.value='';badges()
    if(box.open)render(true)
  }
  if(net.online)net.onPhoneConnect()
  net.onDirect=m=>{
    if(m.dmFail!=null){
      if(threads.has(m.dmFail))record(threads,m.dmFail,{sys:true,text:'Not delivered · player offline',at:Date.now()})
      save()
      return box.open&&render(true)
    }
    const {from}=m.dm,text=messageText(m.dm.text)
    if(!Number.isSafeInteger(from)||!text)return
    const name=messageText(m.dm.name)||w.name(from)
    names.set(from,name)
    record(threads,from,{text,at:Date.now()})
    ping()
    if(box.open)render(true)
    // The open conversation shows it already; anything else gets a toast and a badge.
    const reading=box.open&&app==='messages'&&current===from
    if(!reading)unread.set(from,(unread.get(from)||0)+1)
    save();badges()
    if(reading)return
    w.toast('📱 '+name+': '+preview(text))
  }
  // Players come and go while the phone is open.
  setInterval(()=>{if(box.open)render()},1000)
  for(const q of net.players)names.set(q.id,q.name)
  badges()
  const api={get open(){return box.open},get app(){return app},addApp:(name,o)=>apps.set(name,o),use,toggle,close,back,key,threads,unread,onOpen:null,onClose:null}
  return api
}
