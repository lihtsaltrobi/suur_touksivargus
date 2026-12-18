// B1592: the phone's Pank. The account of the bank you chose (B902) with the interest so far and per hour, the
// term deposits (1, 6 or 24 real hours at 1.5, 2 or 3 times the rate) and the statement. Terms move money only
// inside the account, so the phone does them anywhere; cash in and out stays at a branch, so a robbery still
// takes what is in your pocket. The server keeps everything (server/money.mjs).
import {banks,bankOf,accrue,cap,terms,termPay,euro} from './bank-rules.js'
import {purse} from './purse.js'
import {toast} from './hud.js'
import {onSetup,net,phoneApp} from './game.js'

const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
const words={in:'Sissemakse',out:'Väljamakse',fee:'Tasu',interest:'Intress',term:'Hoiusele',back:'Hoiuselt tagasi',move:'Panga vahetus'}
let box
const open=()=>phoneApp.open&&phoneApp.app==='bankapp'
const read=()=>{const a=purse.account();accrue(a,Date.now());return a}
function button(text,fn){const b=tag('button','',text);b.type='button';b.onclick=fn;return b}
async function act(op){const r=await purse.bank(op);toast(r.text);draw()}
const when=t=>new Date(t).toLocaleString('et-EE',{weekday:'short',hour:'2-digit',minute:'2-digit'})
function left(ms){const m=Math.max(0,Math.ceil(ms/60000));return m>=60?Math.floor(m/60)+' h '+m%60+' min':m+' min'}
function draw(){
  if(!box||!open())return
  const a=read(),b=bankOf(a.bank),now=Date.now(),out=[]
  if(!b){
    out.push(tag('h4','','🏦 Sul pole veel pangakontot'),tag('p','','Ava konto mõnes kontoris (E kontori ees). Kontol olev raha jääb alles ka siis, kui sind röövitakse või nokauti lüüakse, ja teenib intressi ka siis, kui sa midagi ei tee.'))
    for(const o of banks)out.push(tag('p','',`${o.name} · ${o.where} · intress ${o.rate}% tunnis (kuni ${euro(cap)})`))
    box.replaceChildren(...out);return
  }
  const hourly=Math.min(a.balance,cap)*b.rate/100
  const top=tag('section','acct')
  top.append(tag('h4','',b.name),tag('big','',euro(a.balance)),
    tag('small','',`Intress ${b.rate}% tunnis kuni ${euro(cap)} pealt · praegu umbes ${euro(Math.round(hourly))} tunnis, ka siis kui oled mängust ära (kuni 24 h)`),
    tag('small','',`Taskus sularaha ${euro(purse.cash)} · sisse ja välja ${b.where} kontoris`))
  const t=tag('section','terms')
  t.append(tag('h4','','⏳ Tähtajaline hoius'))
  for(const [i,o] of (a.terms||[]).entries()){
    const done=o.to<=now
    t.append(tag('p','',`${euro(o.n)} · ${o.rate}% tunnis · ${done?'valmis':'veel '+left(o.to-now)} → ${euro(termPay(o))}`),
      button(done?'Võta kontole':'Katkesta (ilma intressita)',()=>act(done?{collect:true}:{unlock:i})))
  }
  const n=tag('input');n.type='number';n.min='1';n.step='1';n.placeholder='€';n.inputMode='numeric';n.value=String(Math.min(a.balance,500)||'')
  t.append(n,...terms.map(o=>button(`${o.hours} h · ${+(b.rate*o.times).toFixed(2)}%/h`,()=>act({term:{n:+n.value,hours:o.hours}}))))
  const log=tag('section','log')
  log.append(tag('h4','','📄 Väljavõte'))
  const rows=(a.log||[]).slice().reverse()
  if(!rows.length)log.append(tag('p','sys','Tehinguid veel pole.'))
  for(const e of rows){const li=tag('p','');li.append(tag('span','',when(e.t)+' · '+(words[e.k]||e.k)),tag('b',e.n<0?'neg':'pos',(e.n<0?'−':'+')+euro(Math.abs(e.n))));log.append(li)}
  box.replaceChildren(top,t,log)
}
onSetup(()=>{
  const b=tag('button','','🏦 Pank');b.dataset.app='bankapp';b.setAttribute('aria-pressed','false');b.title='Pank'
  document.getElementById('phoneApps').append(b)
  box=tag('div','app');box.id='bankApp';box.lang='et';box.hidden=true
  document.getElementById('contacts').before(box)
  phoneApp.addApp('bankapp',{title:'Pank',el:box,show:on=>{if(on)draw()}})
  setInterval(()=>{if(open()&&!box.contains(document.activeElement))draw()},10000)
})
