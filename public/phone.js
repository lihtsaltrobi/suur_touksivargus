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

// The phone slides up in the corner as a non-modal dialog, so the city stays visible.
// An open dialog counts as ui.modal: pointer lock is released and game keys are blocked.
export function phone(w){
  const {net}=w,$=id=>document.getElementById(id)
  const box=$('phone'),list=$('contacts'),thread=$('thread'),form=$('compose'),input=form.elements.text,badge=$('unread')
  const threads=new Map(),unread=new Map(),names=new Map()
  let current=null,shown='',app='messages'
  // B923: other phone apps (camera, photo wall) register a screen; Messages is built in.
  const apps=new Map(),nav=$('phoneApps')
  const item=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;el.textContent=text;return el}
  function badges(){
    const n=unreadTotal(unread)
    badge.textContent=n>9?'9+':n;badge.hidden=!n
  }
  function render(force){
    $('phoneClock').textContent=$('clock').textContent
    if(app!=='messages'){
      $('phoneTitle').textContent=apps.get(app).title;$('phoneBack').hidden=list.hidden=thread.hidden=form.hidden=true
      return
    }
    const person=current!=null&&contacts(net.players,net.id,threads,unread,names).find(c=>c.id===current)
    $('phoneTitle').textContent=person?person.name:'Messages'
    $('phoneBack').hidden=!person;list.hidden=!!person;thread.hidden=form.hidden=!person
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
          forget(threads,person.id,m)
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
    current=id;unread.delete(id);badges();render(true)
    if(id!=null)input.focus()
    else list.querySelector('button')?.focus()
  }
  function use(name){
    if(name!=='messages'&&!apps.has(name))return
    app=name;shown=''
    for(const [k,a] of apps){a.el.hidden=k!==name;a.show?.(k===name&&box.open)}
    for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.app===name)
    render(true)
  }
  nav.onclick=e=>{const b=e.target.closest('button');if(b)use(b.dataset.app)}
  function open(){
    if(box.open||document.querySelector('dialog[open]'))return
    box.show();box.classList.add('up')
    // An unread conversation opens straight away.
    const first=[...unread.keys()][0]
    if(first!=null)app='messages'
    use(app);if(app==='messages')select(first??current)
  }
  function close(){
    box.classList.remove('up');box.close();shown='';apps.get(app)?.show?.(false)
    document.activeElement?.blur()
  }
  const toggle=()=>box.open?close():open()
  $('phoneButton').onclick=e=>{e.currentTarget.blur();toggle()}
  $('phoneBack').onclick=()=>select(null)
  $('phoneShut').onclick=close
  // Typing stays in the phone. Esc closes, and P closes too unless you are writing.
  box.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.code==='Escape'){e.preventDefault();close()}
    else if(e.code==='KeyO'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){e.preventDefault();close()}
  })
  // O opens the phone through the game's key handler, after the typed cheat code has had its say:
  // HESOYAM has an O in it, and a listener of its own would open the phone halfway through the word.
  function key(e){
    if(e.code!=='KeyO'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return false
    if(box.open||document.querySelector('dialog[open]'))return false
    // preventDefault keeps the O out of the input that takes focus.
    e.preventDefault();open()
    return true
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const text=messageText(input.value)
    if(!text||current==null)return
    if(!net.online)return w.toast('No signal · reconnecting')
    net.direct(current,text);names.set(current,$('phoneTitle').textContent)
    record(threads,current,{me:true,text,at:Date.now()})
    input.value='';render(true)
  }
  net.onDirect=m=>{
    if(m.dmFail!=null){
      if(threads.has(m.dmFail))record(threads,m.dmFail,{sys:true,text:'Not delivered · player offline',at:Date.now()})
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
    if(box.open&&current===from)return
    unread.set(from,(unread.get(from)||0)+1);badges()
    w.toast('📱 '+name+': '+preview(text))
  }
  // Players come and go while the phone is open.
  setInterval(()=>{if(box.open)render()},1000)
  for(const q of net.players)names.set(q.id,q.name)
  badges()
  return {get open(){return box.open},get app(){return app},addApp:(name,o)=>apps.set(name,o),use,toggle,key,threads,unread}
}
