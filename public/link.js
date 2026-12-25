// B2008: "Seo teine seade": the window that ties another device to this player, from the ☰ menu and from the welcome screen,
// and "Mul on juba mängija teises seadmes" on the other one. It talks to the server over a socket of its own
// (server/msg/link.mjs), so the welcome screen needs no place in the game for it. Loaded before the game: a phone that
// opened the QR code's link sees whose player it is while the city is still coming.
// The change of player itself is made at the start of the next page (link-boot.js).
import {TOKEN,ASIDE,SWITCH,NOTE,signs,cleanCode,shown,linkOf,codeIn,deviceName,aside,putAside,forgetAside} from './link-rules.js'

const kind=deviceName(navigator.userAgent,navigator.maxTouchPoints)
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const json=t=>{try{return JSON.parse(t)}catch{return null}}
const was=()=>{try{return aside(localStorage)}catch{return null}}
const myName=()=>(read('name')||'').trim()
const el=(tag,cls,text,on)=>{
  const e=document.createElement(tag)
  if(tag==='button')e.type='button'
  if(cls)e.className=cls
  if(text!=null)e.textContent=text
  if(on)e.onclick=on
  return e
}
const strong=t=>el('strong','',t)
const para=(...parts)=>{const e=el('p');e.append(...parts);return e}

let box=null,body=null,sock=null,view='',me=null,list=[],found=null,code='',until=0,timer=0,sure='',busy=false,note=''
// --- the socket
function connect(){
  if(sock&&sock.readyState<2)return
  me=null;waiting=[];note='';body?.querySelector('.again')?.remove()
  const s=sock=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/?link=1')
  s.onopen=()=>s.send(JSON.stringify({op:'hi',token:read(TOKEN),device:kind}))
  s.onmessage=e=>{if(s===sock)hear(json(e.data)||{})}
  s.onclose=()=>{
    if(s!==sock)return
    sock=null;busy=false
    if(!box?.open)return
    clearInterval(timer);code=''
    say(note||'Ühendus serveriga katkes.',true);if(view==='show')draw('home');body.append(el('button','again','Proovi uuesti',()=>{say('');connect();draw(found?'home':view)}))
  }
}
let waiting=[] // asked before the server knew who asks
const ask=o=>{
  if(!sock||sock.readyState>1)connect() // closed meanwhile, as after too many wrong codes
  if(me===null)waiting.push(o);else if(sock.readyState===1)sock.send(JSON.stringify(o))
}
function hear(m){
  if('me' in m){me=!!m.me;list=m.devices||[];const all=waiting;waiting=[];all.forEach(ask);if(view==='home')draw('home');return}
  if(m.devices){list=m.devices;if(!m.linked&&(view==='home'||view==='done'))draw(view)}
  if(m.linked){code='';clearInterval(timer);sure='';draw('done',m.linked);return}
  if(m.code){code=m.code;until=Date.now()+m.left;draw('show');return}
  if(m.look){busy=false;found.name=m.look.name;draw('sure');return}
  if(m.taken)return take(m.taken)
  if(m.left===true)return change({back:true})
  if(m.unlinked)return change({gone:true})
  if(m.error){
    busy=false;note=m.why==='limit'?m.error:''
    try{forgetAside(localStorage)}catch{}
    if(view==='sure'||view==='look')draw('enter')
    say(m.error,true)
  }
}
// The page starts again with the other player.
function change(to){
  try{localStorage.setItem(SWITCH,JSON.stringify(to))}catch{return say('Brauser ei luba siin midagi meelde jätta. Kas see on privaatne aken?',true)}
  location.reload()
}
const take=({token,name,look,profile})=>change({to:{token,name,look,profile}})

// --- the window
function make(){
  if(box)return
  box=el('dialog');box.id='link';box.lang='et';box.setAttribute('aria-labelledby','linkTitle')
  const x=el('button','close','×',()=>box.close());x.setAttribute('aria-label','Sulge')
  body=el('section');box.append(x,body);document.body.append(box)
  // The game under it hears no keys; Esc closes the window itself.
  for(const k of ['keydown','keyup'])box.addEventListener(k,e=>e.stopPropagation())
  box.addEventListener('close',()=>{
    clearInterval(timer);if(code)ask({op:'cancel'})
    code='';found=null;sure='';note='';busy=false;const s=sock;sock=null;if(s)setTimeout(()=>s.close(),100)
  })
}
function say(text,bad=false){
  const e=body.querySelector('.say');if(!e)return
  e.textContent=text;e.classList.toggle('bad',bad)
}
function draw(to,extra){
  view=to
  if(!box?.open)return
  const title=(t,...rest)=>{const h=el('h2','',t);h.id='linkTitle';const s=el('p','say');s.setAttribute('role','status');body.className=to;body.replaceChildren(h,s,...rest)}
  views[to](title,extra)
  body.querySelector('[autofocus],.go,button')?.focus({preventScroll:true})
}
const when=t=>{
  const d=new Date(t),now=new Date(),time=d.toLocaleTimeString('et-EE',{hour:'2-digit',minute:'2-digit'})
  if(d.toDateString()===now.toDateString())return 'täna kell '+time
  return d.toLocaleDateString('et-EE',{day:'numeric',month:'long'})+(d.getFullYear()===now.getFullYear()?'':' '+d.getFullYear())
}
function devices(){
  const ul=el('ul','devices'),count={}
  for(const d of list){
    const i=count[d.name]=(count[d.name]||0)+1,name=d.name+(i>1?' '+i:''),li=el('li'),t=el('span')
    t.append(strong(name),el('small','',d.me?'see seade':d.live?'praegu mängus':'viimati '+when(d.seen)));li.append(t)
    if(!d.me){
      if(sure===d.n)li.append(el('button','bad','Jah, eemalda',()=>{sure='';ask({op:'drop',n:d.n})}),el('button','','Ei',()=>{sure='';draw(view)}))
      else{const b=el('button','','Eemalda',()=>{sure=d.n;draw(view);body.querySelector('.bad')?.focus()});b.setAttribute('aria-label','Eemalda '+name);li.append(b)}
    }
    ul.append(li)
  }
  return ul
}
function back(){
  const a=was();if(!a)return []
  const go=()=>{
    if(sure!=='back'){sure='back';draw(view);body.querySelector('.bad')?.focus();return}
    sure='';if(me)ask({op:'leave'});else change({back:true})
  }
  const text=a.name?para('Enne sidumist oli selles seadmes mängija ',strong(a.name),'. Ta on alles.'):para('Enne sidumist polnud selles seadmes mängijat.')
  const label=a.name?'Tagasi: '+a.name:'Lõpeta selles seadmes'
  if(sure!=='back')return [el('h3','','Senine mängija'),text,el('button','',label,go)]
  return [el('h3','','Senine mängija'),para(strong(myName()||'See mängija'),' jääb teistesse seadmetesse alles. See seade eemaldatakse tema juurest. Kui tahad siin jälle temaga mängida, küsi uus kood.'),
    el('button','bad','Jah, '+(a.name?'tagasi':'lõpeta'),go),el('button','','Ei',()=>{sure='';draw(view)})]
}
const getCode=()=>{
  const flat=read('flatKey'),phone=read('phone.token:'+myName().toLowerCase())
  say('Küsin koodi…');ask({op:'code',name:myName(),look:+read('look')||0,profile:json(read('appearance')),flat,phone})
}
const views={
  home(title){
    if(me===null)return title('Seo teine seade',para('Küsin serverist…'))
    if(!me)return title('Seo teine seade',para('Selles seadmes pole veel mängijat.'),el('button','go','Mul on juba mängija teises seadmes',()=>draw('enter')),...back())
    title('Seo teine seade',para('Mängi sama mängijaga nii arvutis kui ka telefonis. Raha, varustus, kodud ja edenemine on igas seadmes samad.'),
      el('button','go','Näita koodi',getCode),...was()?[]:[el('button','','Sisesta teise seadme kood',()=>draw('enter'))],
      el('h3','','Seotud seadmed'),devices(),...back())
  },
  show(title){
    const pic=el('canvas'),left=el('p','left'),link=linkOf(location.origin,code),how=el('div','how'),big=el('output','code',shown(code))
    pic.setAttribute('role','img');pic.setAttribute('aria-label','QR-kood teise seadme jaoks')
    how.append(para('Skaneeri kood telefoni kaameraga. Või ava teises seadmes ',strong(location.host),', vali „Seo teine seade“ või „Mul on juba mängija teises seadmes“ ja kirjuta:'),big,left,
      para('Ära näita koodi teistele: sellega saab mängida sinu mängijaga.'))
    title('Ava teises seadmes',pic,how,el('button','','Tagasi',()=>{ask({op:'cancel'});code='';clearInterval(timer);draw('home')}))
    import('./qr.js').then(q=>q.paint(pic,link)).catch(()=>pic.remove())
    clearInterval(timer)
    const tick=()=>{
      const s=Math.max(0,Math.ceil((until-Date.now())/1000));left.textContent='Kehtib veel '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
      if(s)return
      clearInterval(timer);code='';title('Kood aegus',para('Kood kehtib viis minutit.'),el('button','go','Näita uut koodi',getCode),el('button','','Tagasi',()=>draw('home')))
      body.querySelector('.go').focus()
    }
    timer=setInterval(tick,500);tick()
  },
  done(title,name){
    done=name||done
    title('Seade on seotud',para(strong(done),' mängib nüüd sama mängijaga. Korraga saab mängida ühes seadmes: kui alustad teises, jääb siin mäng seisma.'),
      para('Kui seda ei teinud sina, eemalda seade kohe.'),devices(),el('button','go','Selge',()=>box.close()))
  },
  enter(title){
    if(was())return title('Teise seadme mängija',para('Selles seadmes mängid juba seotud mängijaga. Mine enne tagasi oma senise mängija juurde.'),...back(),el('button','','Tagasi',()=>draw('home')))
    const form=el('form'),input=el('input'),go=el('button','go','Edasi'),pad=el('div','pad')
    go.type='submit'
    Object.assign(input,{maxLength:12,autocomplete:'off',spellcheck:false,placeholder:'ABCD-2345'});input.setAttribute('autocapitalize','characters');input.setAttribute('aria-label','Kood teisest seadmest');input.setAttribute('autofocus','')
    form.append(input,go)
    form.onsubmit=e=>{e.preventDefault();check(input.value)}
    // With a game controller there is no keyboard: the signs as buttons (style.css shows them only then).
    const type=c=>{const t=input.value.replace(/[\s-]/g,'').slice(0,7)+c;input.value=t.length>4?shown(t):t}
    for(const c of signs)pad.append(el('button','',c,()=>type(c)))
    const wipe=el('button','','⌫',()=>{const t=input.value.replace(/[\s-]/g,'').slice(0,-1);input.value=t.length>4?shown(t):t});wipe.setAttribute('aria-label','Kustuta viimane märk');pad.append(wipe)
    title('Teise seadme mängija',para('Ava teises seadmes menüüst ☰ „Seo teine seade“ ja vajuta „Näita koodi“. Kirjuta kood siia:'),form,pad)
  },
  look(title){title('Teise seadme mängija',para('Vaatan, kelle kood see on…'))},
  sure(title){
    const old=read(TOKEN)?myName():'',name=found.name
    title('Kas see on sinu mängija?',el('p','who',name),
      para(old?'Edaspidi mängid selles seadmes mängijaga ':'Mängid selles seadmes mängijaga ',strong(name),'. Tema raha, varustus, kodud ja edenemine on siin samad mis teises seadmes.'),
      ...old?[para('Selle seadme senine mängija ',strong(old),' pannakse kõrvale. Midagi ei liideta: tema raha ja asjad ei tule kaasa, aga ka ei kao. Tagasi saad tema juurde siitsamast, „Seo teine seade“ alt.')]:[],
      el('button','go','Jah, see on minu mängija',yes),el('button','','Ei, loobu',()=>{found=null;box.close()}))
  }
}
let done=''
function check(text){
  const c=cleanCode(text)
  if(!c)return say('Koodis on kaheksa märki, näiteks ABCD-2345. Selles pole kunagi 0, O, 1, I ega L.',true)
  if(busy)return
  busy=true;found={code:c};say('Vaatan…');ask({op:'look',code:c})
}
function yes(){
  if(busy)return
  try{putAside(localStorage)}catch{return say('Brauser ei luba siin mängijat alles hoida. Kas see on privaatne aken või on brauseri mälu täis?',true)}
  busy=true;say('Seon…');ask({op:'take',code:found.code,device:kind})
}
// where: '' for the device's own view, 'enter' to write a code, or a code of eight signs from a link.
export function openLink(where=''){
  make();document.exitPointerLock?.()
  if(!box.open)box.showModal()
  const c=cleanCode(where);found=null
  connect()
  draw(c&&!was()?'look':where?'enter':'home')
  if(view==='look')check(c)
}
// The link of a QR code. The code leaves the address bar and the history at once.
function arrived(){
  if(!location.hash.startsWith('#seo='))return
  const c=codeIn(location.hash)
  history.replaceState(null,'',location.pathname+location.search)
  openLink(c||'enter')
}
arrived();addEventListener('hashchange',arrived)
const button=document.getElementById('linkDevice')
if(button)button.onclick=()=>{document.getElementById('menu')?.close();openLink()}
// This device was removed from a player since the last page.
try{
  const n=json(sessionStorage.getItem(NOTE));sessionStorage.removeItem(NOTE)
  if(n){
    make();box.showModal();const h=el('h2','','See seade eemaldati');h.id='linkTitle'
    body.replaceChildren(h,para('Teises seadmes eemaldati see seade mängija ',strong(n.was||'?'),' juurest. ',n.now?'Siin on jälle senine mängija ':'Siin saad alustada uue mängijaga.',...n.now?[strong(n.now),'.']:[]),el('button','go','Selge',()=>box.close()))
  }
}catch{}
// Another tab of this browser changed the player: this one follows.
addEventListener('storage',e=>{if(e.key===TOKEN&&e.oldValue&&e.newValue&&e.newValue!==e.oldValue)location.reload()})
export const state=()=>({open:!!box?.open,view,code,me,list,aside:was()?.name??null})
