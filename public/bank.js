// B902: bank branches, the account and the wealth leaderboard. The account is kept
// per player name in localStorage, so it outlives knockouts (wounds.js only takes
// cash) and later visits; cash still lives in the tab session (resume.js). The
// server keeps only the latest reported wealth per name for the top ten.
import {banks,bankOf,revive,deposit,withdraw,choose,accrue,moveFee,depositFee,withdrawFee,withdrawable,wealthOf,euro} from './bank-rules.js'
import {group,box,sign} from './art.js'
import {toast} from './hud.js'
import {onSetup,onFrame,onPrompt,onUi,ask,testApi,p,w,net,stats,outside,distance,floor} from './game.js'
import {releaseMouse} from './input.js'
import {damage} from './wounds.js'

const store='pank',kood='pank-kood'
let board=[],here=null,said='',reported=0,kiosks=null
// Read-modify-write on every use: two tabs with one name never spend one balance twice.
function all(){try{return JSON.parse(localStorage.getItem(store)||'{}')}catch{return {}}}
function read(){const a=revive(all()[p.name||'']);accrue(a,Date.now());return a}
function write(a){try{const o=all();o[p.name||'']=a;localStorage.setItem(store,JSON.stringify(o))}catch{}}
// A cheat this tab session (survives the update reload like the cash it gave).
const cheated=()=>{try{return sessionStorage.getItem(kood)==='1'}catch{return false}}
// The resume save runs every 1.5 s; a reload in between must not bring back the cash just banked.
export function keepResume(){
  try{const s=JSON.parse(sessionStorage.getItem('resume'));if(s){s.money=stats.money;sessionStorage.setItem('resume',JSON.stringify(s))}}catch{}
}
function act(fn){
  const a=read(),r=fn(a)
  if(r.ok){write(a);keepResume();report(true)}
  said=r;toast(r.text)
  if(open())draw()
  return r
}
const put=n=>act(a=>deposit(a,stats,n,cheated()))
const take=n=>act(a=>withdraw(a,stats,n))
const pick=id=>act(a=>choose(a,id))
export function report(now){
  if(!net.online||!p.name||(!now&&performance.now()-reported<3000))return
  reported=performance.now()
  const a=read();if(a.bank)write(a) // keeps the interest earned so far
  net.send({wealth:wealthOf(a,stats,cheated())})
}

const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const panel=()=>document.getElementById('panel')
const open=()=>panel()?.open?panel().querySelector('#pank'):null
const pct=v=>String(v).replace('.',',')+'%'
function terms(a){
  const rows=banks.map(b=>{
    const mine=a.bank===b.id,fee=moveFee(a)
    const label=mine?'Sinu pank':a.bank?'Vii üle'+(fee?' · −'+euro(fee):''):'Vali'
    return '<tr'+(mine?' class=mine':'')+'><td><b style="color:'+b.color+'">'+b.name+'</b><small>'+b.where+'</small></td><td>'+pct(b.fee)+'</td><td>'+
      (b.out[0]?'€'+b.out[0]:'')+(b.out[0]&&b.out[1]?' + ':'')+(b.out[1]?pct(b.out[1]):'')+(b.out[0]||b.out[1]?'':'0')+'</td><td>'+pct(b.rate)+'</td><td>'+
      (b.limit<1e9?euro(b.limit):'piiranguta')+'</td><td>'+pct(b.move)+'</td><td><button data-pick='+b.id+(mine||!here?' disabled':'')+'>'+label+'</button></td></tr>'
  }).join('')
  return '<table class=terms><tr><th>Pank</th><th>Sissemakse tasu</th><th>Väljamakse tasu</th><th>Intress tunnis</th><th>Korraga välja</th><th>Üleviimine</th><th></th></tr>'+rows+'</table>'
}
function leaders(){
  const rows=board.map((r,i)=>'<li'+(r.name===p.name?' class=me':'')+'><span>'+(i+1)+'. '+esc(r.name)+(r.cheat?' <i class=kood title="Kasutas rahakoodi (HESOYAM/MOTHERLODE)">kood</i>':'')+
    (r.online?'':' <small>võrgust väljas</small>')+'</span><b>'+euro(r.cash+r.bank)+'</b></li>').join('')
  return rows||'<li>Edetabel laeb…</li>'
}
function draw(){
  const a=read(),b=bankOf(a.bank),served=here&&b&&here.id===b.id
  panel().querySelector('section').innerHTML='<div id=pank><h2>'+(here?here.name:'Pank')+' · '+esc(p.name||'?')+'</h2>'+
    '<p class=sum><span>Sularaha <b>'+euro(stats.money)+'</b></span><span>Kontol <b>'+euro(a.balance)+'</b> '+(b?b.name:'pank valimata')+'</span><span>Kokku '+euro(stats.money+a.balance)+'</span></p>'+
    terms(a)+
    (served?'<form class=till><input name=n type=number min=1 step=1 placeholder="Summa €" autocomplete=off>'+
      '<button name=in>Sisesta</button><button type=button name=out>Võta välja</button>'+
      '<button type=button name=allin>Kogu sularaha</button><button type=button name=allout>Kõik kontolt · '+euro(withdrawable(a))+'</button><small class=fee></small></form>':
      '<p class=hint>'+(!here?'Raha liigutamiseks mine panga kontorisse (kaardil kollane €).':b?'Sissemaksed ja väljamaksed teeb '+b.name+' oma kontoris ('+b.where+'). Siin saad konto üle viia.':'Vali pank, et kontot avada. Esimene valik on tasuta.')+'</p>')+
    (said?'<p class="said'+(said.ok?'':' bad')+'">'+esc(said.text)+'</p>':'')+
    '<h3>Rikkuse edetabel · sularaha + konto</h3><ol id=pankboard>'+leaders()+'</ol>'+
    '<p class=hint>Kontoraha jääb alles, kui sind pikali lüüakse; sularahast kaob nagu varem. Tasud lähevad pangale, mitte kellelegi teisele. '+
    'Intress kogub esimeselt '+euro(10000)+'-lt. "kood" tähendab, et mängija kasutas selles sessioonis rahakoodi või hoiab sellest raha kontol: ta on tabelis, aga märgiga.</p></div>'
  const f=panel().querySelector('.till')
  if(!f)return
  const n=()=>Math.floor(+f.elements.n.value)||0,fee=f.querySelector('.fee')
  f.onkeydown=e=>e.stopPropagation()
  f.oninput=()=>{fee.textContent=n()>0?'Sisse: tasu '+euro(depositFee(b,n()))+' · välja: tasu '+euro(withdrawFee(b,n())):''}
  f.onsubmit=e=>{e.preventDefault();put(n())}
  f.elements.out.onclick=()=>take(n())
  f.elements.allin.onclick=()=>put(stats.money)
  f.elements.allout.onclick=()=>take(withdrawable(read()))
}
function show(at){
  here=at||null;said=''
  const d=panel()
  document.getElementById('atlas')?.close()
  if(d.open)d.close()
  draw();d.showModal();releaseMouse();report(true)
  d.querySelector('section').onclick=e=>{const id=e.target.dataset?.pick;if(id)pick(id)}
}
// The branch: a small glass kiosk with the bank's name and a gold € above it.
function build(){
  kiosks=banks.map(b=>{
    const g=group(outside,b.x,0,b.z,0),c=parseInt(b.color.slice(1),16)
    box(g,c,0,1.3,0,2.4,2.6,1.6);box(g,0xbfe3ff,0,1.2,-.81,1.6,1.6,.04);box(g,0x202838,0,2.72,0,2.6,.24,1.8)
    sign(g,b.name,0,3.25,0,Math.max(2.4,b.name.length*.17),.5,b.color,'#ffffff',true)
    sign(g,'€',0,4.15,0,.8,.8,'#f2c94c','#202838',true)
    g.visible=false;return g
  })
}
onSetup(()=>{
  w.events.addEventListener('cheat',()=>{try{sessionStorage.setItem(kood,'1')}catch{};report(true)})
  net.onBoard=rows=>{board=Array.isArray(rows)?rows:[];const o=open()?.querySelector('#pankboard');if(o)o.innerHTML=leaders()}
  const line=document.createElement('div');line.id='bankline';document.getElementById('cash')?.after(line)
})
onFrame(483,()=>{
  if(!kiosks)build()
  banks.forEach((b,i)=>{
    const g=kiosks[i]
    g.visible=!w.game&&distance(b)<400
    if(g.visible)g.position.y=floor(b.x,b.z)
  })
})
const near=()=>banks.find(b=>distance(b)<3.2)
onPrompt(152,()=>{
  if(w.game||p.ride||p.seat||p.carry)return
  const b=near()
  return b&&ask('E',b.name+' · pank',()=>show(b))
})
onUi(455,()=>{
  const a=read(),el=document.getElementById('bankline'),text=a.bank?'Kontol '+euro(a.balance):''
  if(el&&el.textContent!==text)el.textContent=text
  report(false)
})
testApi({bank:{account:read,show,put,take,pick,get board(){return board},cheated,hurt:n=>damage(n,null,'Test')}})
