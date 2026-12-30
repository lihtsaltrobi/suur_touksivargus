// B1753: the cash machine's face in the #panel dialog: a screen with keys at its sides, a number pad under a hood and
// the slots for the card, the receipt and the money. The steps are in atm-rules.js; bank.js gives what the machine
// sees (view) and does the operation (act). Made once per visit, then only the screen's text changes; the card and the
// notes are moved by style.css from data-step and data-kind.
import {open,press,tick,answer,rows,stay,digitsPick,feeOf,feeText,feeLine,guest,percent,receipt,top,keyOf,PIN} from './atm-rules.js'
import {banks,bankOf,moveFee,guestFee,balanceDay,exact,euro as money} from './bank-rules.js'
import {beep,rustle} from './sound.js'

const euro=n=>money(n).replace(/ /g,'\xa0') // a sum is never broken over two lines
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const h=(title,text='')=>'<h2>'+title+'</h2>'+(text&&'<p>'+text+'</p>')
const lines=list=>'<dl>'+list.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
const pages={
  card:()=>h('Tere tulemast!','Kaart läheb sisse…'),
  pin:s=>h('Sisestage PIN-kood','<span class=stars>'+Array.from({length:PIN},(_,i)=>'<i>'+(i<s.pin?'*':'')+'</i>').join('')+'</span>')+'<small>Sobivad ükskõik millised neli numbrit</small>',
  menu(s,v){
    const b=bankOf(v.a.bank)
    return h('Tere, '+esc(v.name)+'!',!v.here?'Raha liigutamiseks minge panga automaadi juurde':!b?'Teil pole veel kontot. Avage see siin':guest(v)?'Teie konto: '+b.name+'. Siin lisandub '+euro(guestFee):b.id!==v.here.id?'Teie konto: '+b.name+', '+b.where:'Valige teenus')
  },
  amount(s,v){
    const {limit}=bankOf(v.a.bank)||v.here
    return h(s.kind==='out'?'Sularaha välja':'Sularaha sisse','Valige või sisestage summa')+
      '<small>'+(s.kind==='out'?'Kontol '+euro(v.a.balance):'Taskus '+euro(v.cash))+' · tasu: '+feeLine(s.kind,v)+(s.kind==='out'&&limit<1e9?' · korraga kuni '+euro(limit):'')+'</small>'
  },
  other(s,v){
    const n=+s.text
    return h(s.kind==='out'?'Sularaha välja':'Sularaha sisse','Sisestage summa')+'<output>'+euro(n)+'</output><p>'+(n?'Tasu '+euro(feeOf(s.kind,v,n))+' · kinnitage rohelise nupuga':'Võimalik kuni '+euro(top(s.kind,v)))+'</p>'
  },
  wait:s=>h(s.kind==='in'?'Loen raha':'Palun oodake',s.kind==='in'?'Palun oodake':'')+'<span class=dots><i></i><i></i><i></i></span>',
  cash:()=>h('Võtke raha'),
  back:()=>h('Võtke kaart'),
  slip:(s,v)=>h('Aitäh! Võtke kaart ja kviitung')+'<div class=paper>'+lines(receipt(s.bill,v))+'</div>',
  fail:s=>h('Tehing jäi tegemata','<b class=bad>'+esc(s.text)+'</b>'),
  move:(s,v)=>h('Kas tuua konto siia?',bankOf(v.a.bank).name+' jätab endale '+euro(moveFee(v.a))+'. Ülejäänud raha tuleb panka '+v.here.name+'.'),
  balance(s,v){
    const b=bankOf(v.a.bank)
    return h('Kontojääk')+lines([['Kontol',euro(v.a.balance)],['Sularaha',euro(v.cash)],['Kokku',euro(v.a.balance+v.cash)],['Konto intress päevas',b?'umbes '+exact(balanceDay(v.a,Date.now())).replace(/ /g,'\xa0'):'–']])+
      '<small>Kontoraha jääb alles, kui teid pikali lüüakse. Hoiused ja intressi tabel on telefoni äpis Pank.</small>'
  },
  info:(s,v)=>h('Pangad ja tasud')+banks.map(b=>'<section'+(b.id===v.a.bank?' class=mine':'')+'><b>'+b.name+'</b> · '+b.where+(b.id===v.a.bank?' · teie pank':'')+
    '<small>Sisse: '+feeText(b,'in')+' · välja: '+feeText(b,'out')+' · korraga '+(b.limit<1e9?'kuni '+euro(b.limit):'piiranguta')+' · üleviimine '+percent(b.move)+'</small></section>').join('')+'<small>Teise panga tänavaautomaat: lisaks '+euro(guestFee)+' iga kord.</small>',
  board:(s,v)=>h('Rikkuse edetabel')+'<ol>'+v.board()+'</ol><small>Sularaha ja konto kokku. „Kood“: mängija kasutas rahakoodi.</small>',
}
const keys=[['1','1'],['2','2'],['3','3'],['cancel','Tühista'],['4','4'],['5','5'],['6','6'],['fix','Paranda'],['7','7'],['8','8'],['9','9'],['ok','Kinnita'],['0','0']]
const side=from=>'<div class=side>'+[0,1,2,3].map(i=>'<button type=button data-row='+(from+i)+'></button>').join('')+'</div>'
const slot=(name,label,what)=>'<div class="slot '+name+'"><small>'+label+'</small><div class=slit></div><div class=mouth><i>'+what+'</i></div></div>'
const frame=v=>'<div id=pank tabindex=-1 lang=et style="--bank:'+(v.here?.color||'#2f6fd0')+'"><div class=brand><b>'+(v.here?.name||'Pank')+'</b><small>Sularahaautomaat</small></div>'+
  '<div class=face>'+side(0)+'<div class=screen><div class=page aria-live=polite></div><div class=rows>'+Array.from({length:8},(_,i)=>'<span data-row='+i+'></span>').join('')+'</div></div>'+side(4)+'</div>'+
  '<div class=desk><div class=pad>'+keys.map(([k,t])=>'<button type=button data-key='+k+'>'+t+'</button>').join('')+'</div>'+
  '<div class=slots>'+slot('card','Kaart','')+slot('slip','Kviitung','')+'</div></div>'+slot('cash','Raha','<em></em><em></em><em></em>')+'</div>'

// dialog: the #panel; view(): {here, a, cash, name, board()}; act(op): the operation's {ok, text}; missed(text): the
// same for a player who has left.
export function machine(dialog,{view,act,missed}){
  const box=dialog.querySelector('section')
  box.innerHTML=frame(view())
  const root=box.firstChild,page=root.querySelector('.page'),labels=[...root.querySelectorAll('.rows span')],sides=[...root.querySelectorAll('.side button')]
  let s=open(view()),timer=0
  const live=()=>root.isConnected&&dialog.open
  function draw(){
    const v=view(),list=rows(s,v),pick=digitsPick(s)
    root.dataset.step=s.step;root.dataset.kind=s.kind
    page.innerHTML=pages[s.step](s,v)
    list.forEach((r,i)=>{
      const b=sides[i],off=!r||!!r.off
      if(off&&document.activeElement===b)root.focus({preventScroll:true}) // the keys must still be heard
      b.disabled=off;b.setAttribute('aria-label',r?r.label:'')
      labels[i].className=!r?'':r.off?'on off':'on'
      labels[i].innerHTML=r?(pick?'<kbd>'+(i+1)+'</kbd>':'')+'<b>'+r.label+(r.sub?'<small>'+r.sub+'</small>':'')+'</b>':''
    })
  }
  function to(next){
    if(next===s)return
    const was=s.step;s=next
    if(s.step==='gone')return dialog.close()
    draw()
    if(s.step!==was&&(s.step==='cash'||s.step==='wait'&&s.kind==='in'))rustle(s.step==='cash'?.6:.5)
    const op=s.op
    // The player may have left by the time the server answers; the money has moved all the same.
    if(op)act(op).then(r=>live()?to(answer(s,r)):missed(r.text))
    if(was!=='wait'||s.step!=='wait')arm() // an answer that comes early does not start the wait again
  }
  function arm(){
    clearTimeout(timer)
    const ms=stay(s)
    if(ms)timer=setTimeout(()=>{if(live())to(tick(s))},ms)
  }
  function key(k){const next=press(s,view(),k);beep(next!==s);to(next)}
  root.onclick=e=>{
    const el=e.target.closest('[data-row],[data-key]')
    if(!el||el.matches('span:not(.on)'))return
    key(el.dataset.key||+el.dataset.row)
  }
  // A press leaves the focus where it was, so Enter stays the green key; only Tab or a gamepad brings it to a button.
  root.onmousedown=e=>{e.preventDefault();root.focus({preventScroll:true})}
  root.onkeydown=e=>{
    const k=keyOf(e.code)
    if(!k||e.ctrlKey||e.altKey||e.metaKey)return
    e.stopPropagation()
    if(k==='ok'&&e.target.closest('button'))return
    e.preventDefault()
    if(!e.repeat)key(k)
  }
  dialog.addEventListener('close',()=>clearTimeout(timer),{once:true})
  return {
    // Once the dialog is open: the first picture, and the card goes in.
    start(){root.focus({preventScroll:true});draw();arm()},
    // Something shown has changed (the board, the account).
    refresh(step){if(live()&&s.step===step)draw()},
    get state(){return s},live,key
  }
}
