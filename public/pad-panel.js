// B2140: the picture of the controller in the Controls window: what each button does now, by what one is doing, and which
// button does what, to the player's taste. Choose a button, press the one that shall do its work (or choose it): the two
// trade places. Kept on this device (pad-buttons.js keep). Self-contained: panel() is the whole of it, wherever the settings put it.
import {B,cap,keep,plain,isPlain,moved,catcher} from './pad-buttons.js'
import {states,sides,at,traded} from './pad-panel-rules.js'

const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
const tint={[B.cross]:'#5fc36a',[B.circle]:'#e8584f',[B.square]:'#4f9be8',[B.triangle]:'#f2c230'}
// Where each button is in the drawing; a PlayStation pad has the left stick and the cross the other way round.
function places(xbox){
  const s=xbox?[118,104]:[158,158],d=xbox?[158,158]:[118,104]
  return {[B.l2]:[104,22],[B.r2]:[296,22],[B.l1]:[112,48],[B.r1]:[288,48],[B.create]:[176,104],[B.options]:[224,104],[B.l3]:s,[B.r3]:[242,158],
    [B.up]:[d[0],d[1]-17],[B.down]:[d[0],d[1]+17],[B.left]:[d[0]-17,d[1]],[B.right]:[d[0]+17,d[1]],[B.triangle]:[286,80],[B.square]:[262,104],[B.circle]:[310,104],[B.cross]:[286,128]}
}
function drawing(xbox){
  const at=places(xbox);let s='<svg viewBox="0 0 400 260" aria-hidden="true"><path class="padBody" d="M112 58h176c40 0 62 26 74 78 9 40 16 92-12 98-26 5-40-38-62-40H112c-22 2-36 45-62 40-28-6-21-58-12-98 12-52 34-78 74-78z"/>'
  for(const [i,[x,y]] of Object.entries(at)){
    const n=+i,trigger=n===B.l2||n===B.r2,bumper=n===B.l1||n===B.r1,big=n===B.l3||n===B.r3,cross=n>=B.up&&n<=B.right,text=cap(n,xbox)
    s+=`<g data-part="${n}">`+(trigger||bumper?`<rect x="${x-27}" y="${y-(trigger?16:9)}" width="54" height="${trigger?26:18}" rx="8"/>`:cross?`<rect x="${x-9}" y="${y-9}" width="18" height="18" rx="3"/>`:`<circle cx="${x}" cy="${y}" r="${big?23:n===B.create||n===B.options?12:14}"/>`)
      +`<text x="${x}" y="${y+(trigger?1:4)}"${tint[n]?` style="fill:${tint[n]}"`:''}${text.length>2?' class="small"':''}>${text}</text></g>`
  }
  return s+'</svg>'
}
// pad: {on, xbox, mode} (rumble.js connected); changed(): the marks are others now, for the lists beside.
export function panel(pad,changed=()=>{}){
  const box=el('div','padPanel'),tabs=el('div','padStates'),stage=el('div','padStage'),say=el('p','padSay'),reset=el('button','padReset','Taasta algne järjestus')
  const xbox=pad.xbox||!pad.on,labels=new Map()
  let state=states.some(([k])=>k===pad.mode)?pad.mode:pad.mode==='jet'?'heli':'foot',from=null
  say.setAttribute('aria-live','polite');reset.type='button'
  const middle=el('div','padPicture');middle.innerHTML=drawing(xbox)
  const lit=(n,on)=>middle.querySelector(`[data-part="${n}"]`)?.classList.toggle('on',on)
  const idle=()=>'Vali nupp ja vajuta siis puldil seda, mis selle töö endale saab.'
  function draw(){
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.state===state))
    for(const [n,b] of labels){
      const what=at(state,n);b.children[1].textContent=what||'–';b.classList.toggle('idle',!what);b.classList.toggle('moved',moved[n]!==n);b.classList.toggle('from',from===n)
      b.setAttribute('aria-label',cap(n,xbox)+': '+(what||'ei tee siin midagi'))
    }
    reset.hidden=isPlain()
  }
  function stop(text){from=null;catcher.take=null;say.textContent=text||idle();draw()}
  function pick(n){
    if(from===null){
      if(n===B.options)return stop(cap(n,xbox)+' jääb paigale, et menüüsse saaks alati.')
      from=n;catcher.take=n=>box.isConnected&&box.getClientRects().length?pick(n):stop()
      say.textContent='Vajuta nuppu, mis hakkab tegema seda, mida praegu teeb '+cap(n,xbox)+'. '+cap(B.options,xbox)+' loobub.';return draw()
    }
    const a=from
    if(n===a||n===B.options)return stop('Kõik jäi nii, nagu oli.')
    const list=traded(a,n);if(!list)return stop('See nupp jääb paigale.')
    keep(list);stop(cap(a,xbox)+' ja '+cap(n,xbox)+' vahetasid töö.');changed()
  }
  for(const [k,name] of states){const b=el('button',null,name);b.type='button';b.dataset.state=k;b.onclick=()=>{state=k;draw()};tabs.append(b)}
  const columns=sides.map((list,side)=>{
    const c=el('div','padSide'+(side?' right':''))
    for(const n of list){
      const b=el('button','padLabel');b.type='button';b.dataset.button=n;const m=el('b',null,cap(n,xbox));if(tint[n])m.style.color=tint[n]
      b.append(m,el('span'));b.onclick=()=>pick(n);b.onfocus=b.onmouseenter=()=>lit(n,true);b.onblur=b.onmouseleave=()=>lit(n,document.activeElement===b)
      labels.set(n,b);c.append(b)
    }
    return c
  })
  reset.onclick=()=>{keep(plain());stop('Kõik nupud on jälle omal kohal.');labels.get(B.cross).focus();changed()}
  stage.append(columns[0],middle,columns[1]);box.append(tabs,stage,say,reset);stop()
  return box
}
