// B1525: the Hädaolukorra Hüüdja's emergency alert (alarm-rules.js). The server sends {alert} to everyone when a
// player did something wild it saw itself; here it shows as a cell-broadcast style banner over the city (OK closes
// it, and it goes by itself after alarm.show), the phone button shakes (and a real phone vibrates), and a distant
// city siren rises and falls for alarm.siren seconds through the game's sound (silent while the sound is off; the
// banner's own button hushes it). The phone keeps the latest alerts in its Hoiatused app.
import {agency,title,alarm,sweep,remember} from './alarm-rules.js'
import {ago} from './news-rules.js'
import {outside as audio} from './sound.js'
import {el,mount,card,row,empty,text as words} from './phone-ui.js'
import {onSetup,onUi,net,phoneApp} from './game.js'
import {show as onScreen} from './screen.js'
import {offer as onWheel} from './pad-extras.js'

const storeKey='alerts',seenKey='alerts.seen'
const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
let banner,text,meta,mute,box,list,hide=0,siren=null,alerts=[],seen=0,drawn=''
try{alerts=JSON.parse(localStorage.getItem(storeKey)||'[]').filter(a=>Number.isSafeInteger(a?.id)&&typeof a.text==='string').slice(0,alarm.keep);seen=+localStorage.getItem(seenKey)||0}catch{alerts=[]}
const reading=()=>phoneApp?.open&&phoneApp.app==='alerts'
const clock=at=>new Date(at).toLocaleTimeString('et-EE',{hour:'2-digit',minute:'2-digit'})

// The siren: two detuned saws a little apart (two poles across town) through a low-pass, so it sounds far away.
function wail(secs){
  hush()
  const live=audio()
  if(!live)return
  try{
    const {ctx,master}=live,t=ctx.currentTime,gain=ctx.createGain(),low=ctx.createBiquadFilter()
    low.type='lowpass';low.frequency.value=1500;low.Q.value=.7
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.07,t+2)
    gain.gain.setValueAtTime(.07,t+secs-4);gain.gain.linearRampToValueAtTime(0,t+secs)
    low.connect(gain);gain.connect(master)
    const oscs=[[0,1,.6],[1.4,1.03,.4]].map(([late,pitch,share])=>{
      const osc=ctx.createOscillator(),g=ctx.createGain(),s=t+late
      osc.type='sawtooth';g.gain.value=share
      sweep(secs).forEach(([at,hz],i)=>i?osc.frequency.linearRampToValueAtTime(hz*pitch,s+at):osc.frequency.setValueAtTime(hz*pitch,s))
      osc.connect(g);g.connect(low);osc.start(s);osc.stop(t+secs+.1)
      return osc
    })
    siren={ctx,gain,oscs}
  }catch{siren=null}
}
function hush(){
  if(!siren)return
  const {ctx,gain,oscs}=siren,t=ctx.currentTime
  siren=null
  try{gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(0,t+.4);for(const o of oscs)o.stop(t+.5)}catch{}
}
function shake(){
  for(const el of [document.getElementById('menuButton'),document.getElementById('phone'),banner]){
    if(!el)continue
    el.classList.remove('quake');void el.offsetWidth;el.classList.add('quake')
  }
  try{navigator.vibrate?.([400,150,400,150,800])}catch{}
}
function close(){if(banner)banner.hidden=true;clearTimeout(hide)}
function show(a){
  if(!banner)return
  meta.textContent=agency.name+' · '+clock(a.at)
  text.textContent=a.text
  mute.hidden=false;mute.disabled=false;mute.textContent='Vaigista sireen'
  banner.hidden=false;banner.dataset.kind=a.kind||''
  clearTimeout(hide);hide=setTimeout(close,alarm.show)
  shake()
  wail(Math.min(30,Math.max(5,Number.isFinite(a.secs)?a.secs:alarm.siren)))
  if(!siren)mute.hidden=true
}
function mark(){
  if(reading()&&alerts.length){seen=Math.max(seen,alerts[0].id);try{localStorage.setItem(seenKey,String(seen))}catch{}}
  phoneApp?.mark('alerts',reading()?0:alerts.filter(a=>a.id>seen).length)
}
function draw(force){
  if(!box||!reading())return
  const now=net.now(),key=alerts.map(a=>a.id).join()+':'+Math.floor(now/30000)
  if(!force&&key===drawn)return
  drawn=key
  list.replaceChildren(...alerts.map(a=>card(row({lead:'alerts',title,sub:ago(a.at,now)}),words(a.text))))
  if(!alerts.length)list.append(empty('check','Hoiatusi pole','Linn on rahulik (praegu).'))
}
function got(a){
  if(!a||!Number.isSafeInteger(a.id)||typeof a.text!=='string'||alerts.some(b=>b.id===a.id))return
  const clean={id:a.id,at:Number.isFinite(a.at)?a.at:Date.now(),kind:String(a.kind||''),text:a.text.slice(0,alarm.text*2),secs:a.secs}
  alerts=remember(alerts,clean)
  try{localStorage.setItem(storeKey,JSON.stringify(alerts))}catch{}
  show(clean);mark();draw(true)
}
onSetup(()=>{
  banner=tag('section','');banner.id='alert';banner.lang='et';banner.hidden=true
  banner.setAttribute('role','alertdialog');banner.setAttribute('aria-labelledby','alertTitle');banner.setAttribute('aria-describedby','alertText')
  const head=tag('header'),b=tag('b','',title);b.id='alertTitle'
  meta=tag('small','meta');head.append(b,meta)
  text=tag('p');text.id='alertText'
  const buttons=tag('div','row'),ok=tag('button','ok','OK')
  mute=tag('button','mute');ok.type=mute.type='button'
  mute.onclick=()=>{hush();mute.disabled=true;mute.textContent='Sireen on vait';mute.blur()}
  ok.onclick=()=>{close();ok.blur()}
  buttons.append(mute,ok);banner.append(head,text,buttons)
  onScreen(banner,'alert')
  // B2361: for a controller, on the wheel: no pointer gets to the buttons there.
  onWheel('',()=>!banner.hidden&&'Sulge hädaohuteade',()=>ok.click());onWheel('',()=>!banner.hidden&&!mute.hidden&&!mute.disabled&&'Vaigista sireen',()=>mute.click())
  // The phone's list of alerts.
  ;({box}=mount('alerts','Hoiatused','alertsApp',agency.name))
  list=el('div','app-part');list.setAttribute('role','log')
  box.append(card(row({lead:'phone',title:agency.name,sub:agency.motto})),list)
  phoneApp.addApp('alerts',{title:'Hoiatused',el:box,show:on=>{if(on){drawn='';mark();draw(true)}}})
  net.onAlert=got
  mark()
})
onUi(461,()=>{if(reading())draw()})
