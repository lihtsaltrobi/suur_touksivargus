// B844: on-screen controls for phones and tablets. They appear only on a coarse
// pointer or after the first touch, so a desktop never sees them. Buttons send
// the same key codes as the keyboard, so every action runs through pressKey.
// B1574: which buttons show comes from touch-rules.js: a stick on the left, two or three
// big buttons on the right, small chips above them, the yellow action button only when
// something is near, and ⋯ for the rest of what one has (B2436).
import {layout,keyCode,steerVector,roomKeys} from './touch-rules.js'
import {forTouch,bare} from './hud-rules.js'
import {over} from './screen.js'
export {keyCode}

// The stick's travel as a move vector. Up on the screen is forward. A small
// dead zone stops drift, and an axis that is barely used snaps to zero so a
// push straight ahead still counts as straight (the wall climb needs that).
// Pushing to the rim sprints.
export function stickVector(dx,dy,radius,dead=.18){
  const len=Math.hypot(dx,dy),reach=len/radius
  if(!(reach>dead))return {forward:0,side:0,amount:0,sprint:false}
  const amount=(Math.min(1,reach)-dead)/(1-dead)
  let forward=-dy/len*amount,side=dx/len*amount
  if(Math.abs(forward)<.22*amount)forward=0
  if(Math.abs(side)<.22*amount)side=0
  return {forward:forward||0,side:side||0,amount,sprint:reach>=.92}
}
// Clamp a knob offset to the rim.
export function knob(dx,dy,radius){
  const d=Math.hypot(dx,dy)
  return d>radius?[dx/d*radius,dy/d*radius]:[dx,dy]
}
// Holding the fist button this long guards (Z) until it is let go.
export const GUARD_MS=320

const html=`<div class=stick><i></i></div>
<div class=util></div>
<div class=side><button class=act hidden></button><div class=chips></div></div>
<div class=cluster></div>`

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
function draw(b,i){
  const data=b.hold?' data-hold='+b.hold:b.step?' data-step=1':' data-key='+b.key
  const cls=[b.id,i==null?'chip':'b'+i,b.big?'big':'',b.small?'small':'',b.id==='skip'?'skip':''].filter(Boolean).join(' ')
  return '<button class="'+cls+'"'+data+(b.title?' aria-label="'+esc(b.title)+'"':'')+'>'+esc(b.label)+(b.count?'<b class=count></b>':'')+'</button>'
}

export function touchControls({pad,fire,aim,next,rest}){
  let root=null,stick=null,last='',extra=[],said='',left=null
  const press=(code,type='keydown')=>document.body.dispatchEvent(new KeyboardEvent(type,{code,key:'',bubbles:true}))
  const held=new Map();let pressed=false
  function down(e){
    const b=e.target.closest('button');if(!b||!root.contains(b))return
    pressed=!!b.dataset.press
    // Opening a dialog on touch-down lets the same tap click a choice
    // under the finger. Complete a city interaction on the click instead.
    // ⏩ may open the stop list too (B1490).
    // B1943: an action that is held (a cast) goes down with the finger.
    if(!root.dataset.game&&b.matches('.act[data-key="KeyE"]:not([data-press])')||b.matches('.skip,.rest'))return
    e.preventDefault();b.setPointerCapture?.(e.pointerId)
    const code=b.dataset.key,hold=b.dataset.hold,entry={b,code,hold,guard:null}
    b.classList.add('on')
    if(hold==='fire'){
      fire(true)
      if(root.classList.contains('fists'))entry.guard=setTimeout(()=>{entry.guard='on';press('KeyZ')},GUARD_MS)
    }
    else if(hold==='aim')aim()
    else if(b.dataset.step)next()
    else if(code)press(code)
    held.set(e.pointerId,entry)
  }
  // On the window: a button redrawn under a finger (getting out of a car) still lets go of its key.
  function up(e){
    const h=held.get(e.pointerId);if(!h)return
    held.delete(e.pointerId);h.b.classList.remove('on')
    if(h.guard==='on')press('KeyZ','keyup');else clearTimeout(h.guard)
    if(h.hold==='fire')fire(false)
    else if(h.code)press(h.code,'keyup')
  }
  // The stick is centred where the thumb lands, inside the left zone.
  const zone=()=>root.querySelector('.stick'),dot=()=>root.querySelector('.stick i')
  function grab(e){
    if(stick||e.target.closest('button'))return
    e.preventDefault();zone().setPointerCapture?.(e.pointerId)
    stick={id:e.pointerId,x:e.clientX,y:e.clientY}
    zone().classList.add('on');zone().style.setProperty('--x',e.clientX+'px');zone().style.setProperty('--y',e.clientY+'px')
    steer(e)
  }
  function steer(e){
    if(stick?.id!==e.pointerId)return
    const r=parseFloat(getComputedStyle(zone()).getPropertyValue('--r'))||56
    // B1639: in a vehicle the stick is a steering wheel: the knob moves only sideways, and up or down does nothing.
    if(root.dataset.mode==='drive'){
      const x=Math.max(-r,Math.min(r,e.clientX-stick.x)),steer=steerVector(x,r)
      dot().style.transform='translate('+x+'px,0)'
      Object.assign(pad,{on:true,forward:0,side:steer,amount:Math.abs(steer),sprint:false,steer:true})
      return
    }
    const [x,y]=knob(e.clientX-stick.x,e.clientY-stick.y,r)
    dot().style.transform='translate('+x+'px,'+y+'px)'
    Object.assign(pad,stickVector(x,y,r),{on:true,steer:false})
  }
  function drop(e){
    if(e&&stick?.id!==e.pointerId)return
    stick=null;Object.assign(pad,{on:false,forward:0,side:0,amount:0,sprint:false,steer:false})
    if(root){zone().classList.remove('on');zone().style.removeProperty('--x');zone().style.removeProperty('--y');dot().style.transform=''}
  }
  function reset(){
    drop()
    for(const id of [...held.keys()])up({pointerId:id})
  }
  function enable(){
    if(root)return
    document.body.classList.add('touch')
    root=document.createElement('div');root.id='pad';root.innerHTML=html
    over(root)
    root.querySelector('.act').addEventListener('click',e=>{
      if(!root.dataset.game&&e.currentTarget.dataset.key==='KeyE'&&!pressed){
        press('KeyE');press('KeyE','keyup')
      }
    })
    root.querySelector('.chips').addEventListener('click',e=>{
      const b=e.target.closest('.skip');if(b){press(b.dataset.key);press(b.dataset.key,'keyup')}
    })
    root.querySelector('.util').addEventListener('click',e=>{if(e.target.closest('.rest'))rest()})
    root.addEventListener('pointerdown',down)
    addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true)
    const z=zone()
    z.addEventListener('pointerdown',grab);z.addEventListener('pointermove',steer)
    z.addEventListener('pointerup',drop);z.addEventListener('pointercancel',drop)
    root.addEventListener('contextmenu',e=>e.preventDefault())
    addEventListener('blur',reset)
    // iOS Safari ignores user-scalable=no; this stops pinch zoom on the page.
    document.addEventListener('gesturestart',e=>e.preventDefault())
  }
  if(matchMedia('(pointer:coarse)').matches)enable()
  else addEventListener('touchstart',enable,{once:true,passive:true})
  return {
    get on(){return !!root},
    // What one has that has no button now, for ⋯ (actions.js).
    get more(){return root?extra:[]},
    // s comes from the game each HUD tick (input.js touchState). Only changed parts touch the DOM.
    update(s){
      if(!root)return
      const {main,chips,more,exit,act}=layout(s)
      extra=more
      const button=root.querySelector('.act')
      button.hidden=!act
      if(act){
        const code=keyCode(act[0])
        if(button.dataset.key!==code)button.dataset.key=code
        if(!!act[2]!==!!button.dataset.press){if(act[2])button.dataset.press=1;else delete button.dataset.press}
        // B1650: what it does, without the key. Plugin labels may contain player names: text only.
        const text=bare(forTouch(act[1],roomKeys[s.room]||s.court||[]))
        // B2272: what it does stands large, the rest of the line small under it.
        if(said!==text){
          said=text;const [verb,...rest]=text.split(' · ');button.textContent=verb
          if(rest.length){const small=document.createElement('small');small.textContent=rest.join(' · ');button.append(small)}
        }
      }
      const state=JSON.stringify([s.mode,s.room,s.fists,main,chips,exit,s.spare||more.length>0])
      if(state!==last){
        // B1639: getting in with a thumb on the stick: it stops driving forward and only steers from its next move.
        if(stick&&s.mode==='drive'&&!pad.steer)Object.assign(pad,{forward:0,sprint:false})
        last=state
        root.dataset.mode=s.mode;root.dataset.game=s.room||''
        root.classList.toggle('fists',!!s.fists)
        root.querySelector('.cluster').innerHTML=main.map(draw).join('')
        root.querySelector('.chips').innerHTML=chips.map(b=>draw(b)).join('')
        root.querySelector('.util').innerHTML=(exit?draw({id:'exit',label:exit.label,key:exit.key}):'')+(s.spare||more.length?draw({id:'rest',label:'⋯',title:'Veel',key:''}):'')
        left=null
      }
      // B2289: by itself, so that a shot does not make the buttons anew under the fingers.
      if(left!==s.rounds){
        left=s.rounds
        const n=root.querySelector('.count');if(n){n.textContent=left;n.classList.toggle('none',!left)}
      }
      root.querySelector('.side').classList.toggle('low',!main.length)
      root.querySelector('[data-hold=aim]')?.classList.toggle('held',!!s.aiming)
    },
    reset
  }
}
