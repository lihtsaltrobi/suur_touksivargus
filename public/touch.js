// B844: on-screen controls for phones and tablets. They appear only on a coarse
// pointer or after the first touch, so a desktop never sees them. Buttons send
// the same key codes as the keyboard, so every action runs through pressKey.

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
// The prompt's key letter as a key code: 'E' is KeyE, '6' is Digit6, 'Space' stays Space.
export const keyCode=k=>/^\d$/.test(k)?'Digit'+k:k.length===1?'Key'+k:k
// Clamp a knob offset to the rim.
export function knob(dx,dy,radius){
  const d=Math.hypot(dx,dy)
  return d>radius?[dx/d*radius,dy/d*radius]:[dx,dy]
}

const html=`<div class=stick><i></i></div>
<div class=util></div>
<button class=act hidden></button>
<div class=cluster>
<button class=fire data-hold=fire>Fire</button>
<button class=jump data-key=Space>Jump</button>
<button class=aim data-hold=aim>Aim</button>
<button class=gun data-hold=gun aria-label="Next weapon">⟳</button>
<button class=fist data-key=KeyB aria-label="Fists or gun">✊</button>
<div class=extra></div>
</div>`

export function touchControls({pad,fire,aim,next}){
  let root=null,stick=null,last=''
  const press=(code,type='keydown')=>document.body.dispatchEvent(new KeyboardEvent(type,{code,key:'',bubbles:true}))
  const held=new Map()
  function down(e){
    const b=e.target.closest('button');if(!b||!root.contains(b))return
    // Opening a dialog on touch-down lets the same tap click a choice
    // under the finger. Complete a city interaction on the click instead.
    // ⏩ may open the stop list too (B1490).
    if(!root.dataset.game&&b.matches('.act[data-key="KeyE"]')||b.matches('.skip'))return
    e.preventDefault();b.setPointerCapture?.(e.pointerId)
    const code=b.dataset.key,hold=b.dataset.hold
    b.classList.add('on')
    if(hold==='fire')fire(true)
    else if(hold==='aim')aim()
    else if(hold==='gun')next()
    else if(code)press(code)
    held.set(e.pointerId,b)
  }
  function up(e){
    const b=held.get(e.pointerId);if(!b)return
    held.delete(e.pointerId);b.classList.remove('on')
    if(b.dataset.hold==='fire')fire(false)
    else if(b.dataset.key)press(b.dataset.key,'keyup')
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
    const [x,y]=knob(e.clientX-stick.x,e.clientY-stick.y,r)
    dot().style.transform='translate('+x+'px,'+y+'px)'
    Object.assign(pad,stickVector(x,y,r),{on:true})
  }
  function drop(e){
    if(e&&stick?.id!==e.pointerId)return
    stick=null;Object.assign(pad,{on:false,forward:0,side:0,amount:0,sprint:false})
    if(root){zone().classList.remove('on');zone().style.removeProperty('--x');zone().style.removeProperty('--y');dot().style.transform=''}
  }
  function reset(){
    drop()
    for(const [id,b] of held)up({pointerId:id,target:b})
  }
  function enable(){
    if(root)return
    document.body.classList.add('touch')
    root=document.createElement('div');root.id='pad';root.innerHTML=html
    document.body.append(root)
    root.querySelector('.act').addEventListener('click',e=>{
      if(!root.dataset.game&&e.currentTarget.dataset.key==='KeyE'){
        press('KeyE');press('KeyE','keyup')
      }
    })
    root.querySelector('.extra').addEventListener('click',e=>{
      const b=e.target.closest('.skip');if(b){press(b.dataset.key);press(b.dataset.key,'keyup')}
    })
    root.addEventListener('pointerdown',down)
    root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up)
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
  const button=(code,label,cls='')=>'<button data-key='+code+(cls?' class='+cls:'')+'>'+label+'</button>'
  return {
    get on(){return !!root},
    // ctx comes from the game each HUD tick. Only changed parts touch the DOM.
    update(ctx){
      if(!root)return
      const act=root.querySelector('.act')
      act.hidden=!ctx.prompt
      if(ctx.prompt){
        const code=keyCode(ctx.prompt[0])
        if(act.dataset.key!==code)act.dataset.key=code
        // Plugin labels may contain player names: text nodes only.
        const kbd=document.createElement('kbd');kbd.textContent=ctx.prompt[0]
        if(act.textContent!==ctx.prompt[0]+' '+ctx.prompt[1])act.replaceChildren(kbd,' '+ctx.prompt[1])
      }
      const state=[ctx.mode,ctx.game,ctx.fists,ctx.aiming,ctx.armed,ctx.exit,ctx.skip,ctx.extras.join(),ctx.utility.join()].join('|')
      if(state===last)return
      last=state
      root.dataset.mode=ctx.mode;root.dataset.game=ctx.game||''
      root.classList.toggle('fists',ctx.fists);root.classList.toggle('armed',ctx.armed)
      root.querySelector('.aim').classList.toggle('held',ctx.aiming)
      root.querySelector('.jump').textContent=ctx.mode==='drive'?'Brake':'Jump'
      root.querySelector('.fire').textContent=ctx.fists?'Punch':'Fire'
      root.querySelector('.aim').textContent=ctx.fists?'Kick':'Aim'
      root.querySelector('.fist').textContent=ctx.fists?'🔫':'✊'
      root.querySelector('.extra').innerHTML=(ctx.skip?'<button data-key=KeyK class=skip aria-label="Fast-forward">⏩</button>':'')+ctx.extras.map(k=>button(keyCode(k),k)).join('')
      const names={KeyM:'Map',KeyC:'Style',KeyH:'Help',KeyO:'Phone',KeyI:'Stats',KeyV:'Sound',F2:'Viga'}
      root.querySelector('.util').innerHTML=(ctx.exit?button(ctx.exit,ctx.exit==='KeyE'?'Exit':'Leave','exit'):'')+ctx.utility.map(k=>button(k,names[k]||k.slice(3))).join('')
    },
    reset
  }
}
