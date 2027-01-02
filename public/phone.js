// In-game phone: direct text messages to other players, free of charge.
// Pure rules come first so the server and tests can use them without a browser.
import {ping} from './sound.js'
import {el,icon,icons,row,avatar,empty,button,press} from './phone-ui.js'
import {groups,groupOf,appsOf,strips,landing,beside} from './phone-groups-rules.js'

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
}
// B983: contacts are identities (pid), not sockets. Online players with an identity except
// yourself, plus everyone you have talked with. Names are not proof of who someone is, so two
// contacts with the same name show a short id tag. Unread first, then online, then the latest
// conversation, then by name.
export function contacts(players,self,threads,unread,names){
  const list=new Map()
  for(const q of players)if(q.pid&&q.pid!==self&&!list.has(q.pid))list.set(q.pid,{id:q.pid,name:q.name||'?',room:q.room,online:true})
  for(const id of threads.keys())if(!list.has(id))list.set(id,{id,name:names.get(id)||'?',online:false})
  const count=new Map()
  for(const c of list.values()){const k=c.name.toLowerCase();count.set(k,(count.get(k)||0)+1)}
  return [...list.values()].map(c=>{
    const t=threads.get(c.id),last=t?.[t.length-1]
    return {...c,name:count.get(c.name.toLowerCase())>1?c.name+' #'+c.id.slice(0,4):c.name,unread:unread.get(c.id)||0,last:last?.text||'',at:last?.at||0}
  }).sort((a,b)=>(b.unread>0)-(a.unread>0)||b.online-a.online||b.at-a.at||a.name.localeCompare(b.name))
}
export const unreadTotal=unread=>[...unread.values()].reduce((a,b)=>a+b,0)
// The server's history ({with,name,unread,items}) as the phone's maps; it replaces what was shown.
export function load(rows,threads,unread,names){
  threads.clear();unread.clear()
  for(const r of Array.isArray(rows)?rows:[]){
    if(typeof r?.with!=='string')continue
    threads.set(r.with,(r.items||[]).map(m=>({id:m.id,me:!!m.me,text:messageText(m.text),at:m.at})).filter(m=>m.text).slice(-threadLength))
    names.set(r.with,messageText(r.name))
    if(r.unread>0)unread.set(r.with,r.unread)
  }
}
// The identity token for a name lives in localStorage; the server issued it, a guess cannot open it.
export const tokenKey=name=>'phone.token:'+name.trim().toLowerCase()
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
// onClose to release and take back the mouse. B1799: phone-view.js holds it up in 3D (onShown, onHidden).
export function phone(w){
  const {net}=w,$=id=>document.getElementById(id)
  const box=$('phone'),list=$('contacts'),thread=$('thread'),form=$('compose'),input=form.elements.text,badge=$('unread')
  const threads=new Map(),unread=new Map(),names=new Map() // B983: filled from the server
  const marks=new Map() // B1520: other apps' unread counts (mark()), shown on their tiles and as a dot on the phone button
  let current=null,shown='',app='home'
  // B923: other phone apps (camera, photo wall) register a screen; Messages is built in.
  const apps=new Map(),nav=$('phoneApps')
  const count=n=>n>9?'9+':String(n)
  function badges(){
    const n=unreadTotal(unread),other=[...marks.values()].reduce((a,b)=>a+b,0)
    // Messages show their count; news and the like only a small dot when nothing else is waiting.
    badge.textContent=n?count(n):other?'':'0';badge.hidden=!n&&!other;badge.classList.toggle('soft',!n&&!!other)
    badge.setAttribute('aria-label',n?'Lugemata sõnumid':'Uued teated')
    for(const dot of nav.querySelectorAll('.tile .dot')){
      const name=dot.parentElement.dataset.app,g=groupOf(name),k=g?appsOf(g).reduce((a,q)=>a+waits(q),0):waits(name) // B2442: a tile counts for all its pages
      dot.textContent=count(k);dot.hidden=!k
    }
    for(const b of tabs.querySelectorAll('button'))b.classList.toggle('new',b.dataset.all.split(' ').some(q=>q!==app&&waits(q)))
  }
  // B2442: the pages of one tile (phone-groups-rules.js). A tile that is hidden by its app is not there yet.
  const waits=name=>name==='messages'?unreadTotal(unread):marks.get(name)||0
  const tileOf=name=>nav.querySelector('button[data-app="'+name+'"]')
  // when: an app that is only needed at times (a market close by, a car under one) says so itself; it stays while it is open or has news.
  const there=name=>name==='messages'||apps.has(name)&&!tileOf(name)?.hidden&&(name===app||waits(name)>0||(apps.get(name).when?.()??true))
  const tabs=el('nav','ph-tabs');tabs.lang='et';tabs.hidden=true;box.querySelector('.top').after(tabs)
  function strip(){
    const l=app==='home'?[]:strips(app,there),key=JSON.stringify(l)
    tabs.hidden=!l.length
    if(key===tabs.dataset.key)return
    tabs.dataset.key=key
    tabs.replaceChildren(...l.map(s=>{const row=el('div','ph-tabrow'+(s.length>5?' many':''),...s.map(q=>{
      const b=press('',()=>use(q.on?app:landing({apps:[[q.all,'']]},there,waits)),q.word||tileOf(q.name).dataset.word)
      b.setAttribute('aria-pressed',q.on);b.dataset.all=q.all.join(' ');return b
    }));row.setAttribute('role','group');return row}))
    for(const b of tabs.querySelectorAll('[aria-pressed=true]'))b.scrollIntoView({block:'nearest',inline:'center'}) // B2411: on both strips
    badges()
  }
  // Other modules append plain buttons with the app's name (phone-ui.js mount); the home screen draws them as icon tiles.
  // B1839: the icon of that app from phone-ui.js, else the emoji or first letter of the text.
  function tiles(){
    for(const b of nav.querySelectorAll('button:not(.tile)')){
      const t=iconLabel(b.textContent),d=el('b','dot');d.hidden=true
      b.className='tile';b.title||=t.label
      b.replaceChildren(el('i','ico',icons[b.dataset.app]?icon(b.dataset.app):t.icon),el('span','',t.label),d)
      b.dataset.word=t.label
    }
    // One tile a group, in the groups' order, what has none after them: the first page that is there lends its tile, the others' stay out of sight.
    for(const g of groups){
      const l=appsOf(g).filter(there)
      for(const name of appsOf(g)){const b=tileOf(name);if(b)b.classList.toggle('in',name!==l[0])}
      const b=l.length&&tileOf(l[0]);if(!b)continue
      if(g.icon)b.querySelector('.ico').replaceChildren(icon(g.icon))
      b.querySelector('span').textContent=b.title=g.name;nav.append(b)
    }
    for(const b of [...nav.querySelectorAll('.tile')])if(!groupOf(b.dataset.app))nav.append(b)
    badges()
  }
  const order=()=>[...nav.querySelectorAll('button:not([hidden],.in)')].map(b=>b.dataset.app) // B1503: a hidden tile has no digit
  function render(force){
    $('phoneClock').textContent=$('clock').textContent
    $('phoneCash').textContent=$('cash').textContent
    box.dataset.app=app;nav.hidden=app!=='home'
    if(app!=='messages'){
      $('phoneTitle').textContent=app==='home'?'Telefon':apps.get(app).page?.()||apps.get(app).title // B2028: page() names the page of an app that has some
      $('phoneBack').hidden=app==='home';list.hidden=thread.hidden=form.hidden=true
      return
    }
    const person=current!=null&&contacts(net.players,net.pid,threads,unread,names).find(c=>c.id===current)
    $('phoneTitle').textContent=person?person.name:'Sõnumid'
    $('phoneBack').hidden=false;list.hidden=!!person;thread.hidden=!person;form.hidden=!person
    if(person){
      const t=threads.get(current)||[],key='t'+current+':'+t.length+':'+t.at(-1)?.id+':'+person.online
      if(!force&&key===shown)return
      shown=key
      thread.replaceChildren(...t.map(m=>{
        const li=el('li',m.sys?'sys':m.me?'me':'',m.text)
        const remove=el('button','remove',icon('close'))
        remove.type='button'
        remove.title='Kustuta minu telefonist'
        remove.setAttribute('aria-label',remove.title)
        remove.onclick=()=>{
          const offset=thread.scrollTop
          forget(threads,person.id,m)
          if(m.id!=null)net.send({phone:{del:m.id}}) // gone from the server for you; their copy stays
          render(true)
          thread.scrollTop=offset
        }
        li.prepend(remove)
        return li
      }))
      if(!t.length)thread.append(el('li','sys','Sõnumeid veel pole. Ütle tere!'))
      if(!person.online)thread.append(el('li','sys','Pole mängus · saab sõnumid kätte, kui liitub'))
      thread.scrollTop=thread.scrollHeight
      return
    }
    const people=contacts(net.players,net.pid,threads,unread,names),key=JSON.stringify(people)
    if(!force&&key===shown)return
    shown=key
    list.replaceChildren(...people.map(c=>{
      return el('li','',row({lead:avatar(c.name),title:c.name,sub:c.last?preview(c.last,60):c.online?(c.room==='city'?'Linnas':'Mängib · '+c.room):'Pole mängus',
        value:c.unread?el('span','ph-count',c.unread):null,cls:c.online?'':'off',fn:()=>select(c.id)}))
    }))
    if(!people.length)list.append(el('li','',empty('messages','Keegi teine pole praegu mängus','Siia tulevad kõik, kes linnas on: vajuta nimele ja kirjuta. Seni vaata, mida teised on pildistanud.',button('Ava Pildisein',()=>use('wall'),'go','wall'))))
  }
  function select(id){
    current=id;if(unread.delete(id))net.send({phone:{read:id}})
    badges();render(true)
    if(id!=null)input.focus()
    else list.querySelector('button')?.focus()
  }
  function use(name){
    if(name!=='messages'&&name!=='home'&&!apps.has(name))return
    if(apps.get(name)?.go){close();return apps.get(name).go()} // B2436: a window of its own in place of a screen
    app=name;shown=''
    if(name==='home')tiles()
    for(const [k,a] of apps){a.el.hidden=k!==name;a.show?.(k===name&&box.open)}
    for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.app===name)
    strip();render(true)
  }
  // A press on a tile, or its digit: the group's page with something new on it, else its first.
  function enter(name){const g=groupOf(name),to=g?landing(g,there,waits):name;if(to){use(to);if(to==='messages')select(current)}}
  nav.onclick=e=>{const b=e.target.closest('button');if(b)enter(b.dataset.app)}
  function open(){
    if(box.open||document.querySelector('dialog[open]'))return
    api.onOpen?.()
    box.show();box.classList.add('up')
    api.onShown?.() // B1799: phone-view.js brings up the hand with the phone
    // An unread conversation opens straight away; otherwise the home screen.
    const first=[...unread.keys()][0]
    use(first!=null?'messages':'home');if(app==='messages')select(first)
  }
  // gesture: closed by a click or a key that lets the browser lock the pointer again (not Esc).
  function close(gesture=true){
    if(!box.open)return
    box.classList.remove('up');box.close();api.onHidden?.();shown='';apps.get(app)?.show?.(false)
    document.activeElement?.blur()
    api.onClose?.(gesture)
  }
  function back(){
    if(apps.get(app)?.back?.())return // B2028: an app with pages or a sheet goes back inside itself first
    const to=backFrom(app,current)
    if(to==='contacts')select(null)
    else if(to==='home')use(apps.get(app)?.up||'home') // B2013: a page of another app goes back to it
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
    // B2138, B2140: what the yellow hint beside the phone says (actions.js handy)
    const hint=e.code==='KeyE'&&!e.repeat&&api.handy?.(true)
    if(hint){e.preventDefault();document.body.dispatchEvent(new KeyboardEvent('keydown',{code:hint,key:'',bubbles:true,cancelable:true}));return true}
    const to=app==='home'&&appAt(order(),e.code)
    if(to){e.preventDefault();enter(to);return true}
    return false
  }
  // Typing stays in the phone. B1799: W, A, S and D walk on when the phone is in the hand (phone-view.js).
  box.addEventListener('keydown',e=>{e.stopPropagation();if(!inside(e)&&!e.repeat&&api.walkKey?.(e))e.preventDefault()})
  // O opens the phone through the game's key handler, so the onKey order decides who sees it first.
  // The open phone also gets keys pressed while the focus is outside it, unless another dialog is on top.
  function key(e){
    if(e.repeat||typing(e.target))return false
    if(box.open)return document.querySelectorAll('dialog[open]').length===1&&(inside(e)||!!api.walkKey?.(e))
    if(e.code!=='KeyO'||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return false
    // preventDefault keeps the O out of the input that takes focus.
    e.preventDefault();open()
    return true
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const text=messageText(input.value)
    if(!text||current==null)return
    if(!net.online||!net.pid)return w.toast('Levi pole · ühendan uuesti')
    net.direct(current,text) // the server's echo adds it to the thread
    input.value=''
  }
  // B983: each connection proves the identity with its token; the server answers with the history.
  net.onPhoneConnect=()=>{
    let token=null
    try{token=localStorage.getItem(tokenKey(w.p.name))}catch{}
    net.pid=null;net.send({phone:{hello:{token,name:w.p.name}}})
  }
  if(net.online)net.onPhoneConnect()
  net.onDirect=m=>{
    if(m.phone?.me){
      const {id,token}=m.phone.me
      if(token)try{localStorage.setItem(tokenKey(w.p.name),token)}catch{} // blocked storage: a new identity each visit
      net.pid=id;load(m.phone.threads,threads,unread,names)
      if(current!=null&&!threads.has(current)&&!net.players.some(q=>q.pid===current))current=null
      shown='';badges();if(box.open)render(true)
      return
    }
    if(m.phone?.error)return w.toast(m.phone.error) // B1377: over the cap on new numbers
    if(m.dmFail!=null){
      if(threads.has(m.dmFail))record(threads,m.dmFail,{sys:true,text:'Ei jõudnud kohale · mängija pole mängus',at:Date.now()})
      return box.open&&render(true)
    }
    if(!m.dm)return
    const {with:from,id,me,at}=m.dm,text=messageText(m.dm.text)
    if(typeof from!=='string'||!text)return
    const name=messageText(m.dm.name)||names.get(from)||'?'
    names.set(from,name)
    record(threads,from,{id,me:!!me,text,at})
    if(me){if(box.open)render(true);return} // our own send, echoed to every device
    ping()
    if(box.open)render(true)
    // The open conversation shows it already (and tells the server); anything else gets a toast and a badge.
    const reading=box.open&&app==='messages'&&current===from
    if(reading)net.send({phone:{read:from}})
    else unread.set(from,(unread.get(from)||0)+1)
    badges()
    if(reading)return
    w.toast('📱 '+name+': '+preview(text))
  }
  // Players come and go while the phone is open.
  setInterval(()=>{if(box.open)render()},1000)
  badges()
  // B1483: the same people as the contact list (online players and past conversations), for the gift counter.
  const people=()=>contacts(net.players,net.pid,threads,unread,names)
  const api={get open(){return box.open},get app(){return app},addApp:(name,o)=>apps.set(name,o),mark:(name,n)=>{marks.set(name,n);badges()},use,toggle,close,back,turn(by){const to=app==='home'?app:beside(app,by,there);if(to===app)return false;use(to);return true},refresh:()=>{if(box.open)render(true)},key,threads,unread,people,onOpen:null,onClose:null,onShown:null,onHidden:null,walkKey:null,handy:null}
  return api
}
