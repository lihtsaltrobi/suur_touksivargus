// B1982: the welcome screen with a game controller, for a TV or a console without a mouse or a keyboard. The game's own
// pad (gamepad.js) starts with the game; here the D-pad and the left stick move the focus over the panel, ✕ (A) takes and
// ○ (B) goes back. On the round buttons beside the character up and down pick the place and left and right change it, as
// the arrow keys do. □ (X) turns the character, △ (Y) goes to the height, the weight and back.
import {B,menuMove,stickDir,steps,nearest} from './gamepad-rules.js'
import {padName} from './join-booth-rules.js'

const keys={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}
const press=(e,key)=>e.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))
const seen=e=>!e.disabled&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]')&&getComputedStyle(e).visibility!=='hidden'

export function joinPad(form){
  let was=null,dir=null,held=0,last=0
  const stop=new AbortController(),at=()=>top().contains(document.activeElement)?document.activeElement:null
  // The chooser of the start place lies over the rest while it is open.
  const top=()=>form.classList.contains('places')?form.querySelector('#start'):form
  const all=s=>[...top().querySelectorAll(s)].filter(seen)
  // What the focus steps over: the panel's buttons and fields, and the round buttons as one more column.
  const choices=()=>all('button,select,input:not([type=radio],[type=search])').filter(e=>!e.matches('.arrow,.spin,.bases button'))
  const main=()=>all('.go,#start>.second')[0]||choices()[0]
  const go=e=>{if(e){e.focus();e.scrollIntoView?.({block:'nearest'})}}
  // The pad took over: its focus ring and its hint show until a mouse, a finger or a real key is used.
  const using=on=>{
    if(on===document.body.classList.contains('padmenu'))return
    document.body.classList.toggle('padmenu',on)
    if(on&&(!at()||at().matches('.mark')))go(main())
  }
  for(const k of ['pointerdown','keydown'])addEventListener(k,e=>{if(e.isTrusted)using(false)},{capture:true,signal:stop.signal})
  function choose(e,by){
    let i=e.selectedIndex
    do i+=by;while(e.options[i]&&(e.options[i].disabled||e.options[i].value==='map')) // a point on the map needs a pointer
    if(e.options[i]){e.selectedIndex=i;e.dispatchEvent(new Event('change',{bubbles:true}))}
  }
  function move(d){
    const e=at(),side=d==='left'||d==='right'
    if(!e)return go(main())
    if(e.matches('.mark')||side&&e.matches('.knob'))return press(e,keys[d])
    if(side&&e.matches('select'))return choose(e,d==='left'?-1:1)
    const list=choices(),box=q=>{const r=q.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}}
    go(list[nearest(box(e),list.map(box),d)])
  }
  function take(){
    const e=at()
    if(!e)return go(main())
    // No keyboard to write a name with: one is made up, to be changed later.
    const name=form.elements.nickname
    if(e.type==='submit'&&!name.value.trim()){name.value=padName();name.dispatchEvent(new Event('input',{bubbles:true}))}
    if(e.matches('select'))choose(e,1)
    else if(e.matches('button'))e.click()
    else go(main())
  }
  function back(){
    if(at()?.matches('.mark,.knob'))return go(main())
    press(at()||form,'Escape');go(main())
  }
  function sizes(){
    const list=all('.knob'),i=list.indexOf(at())
    go(list[i+1]||all('.mark.on')[0])
  }
  return {
    frame(now){
      const dt=Math.min(.1,(now-last)/1000);last=now
      const g=[...(navigator.getGamepads?.()||[])].find(g=>g&&g.connected&&g.mapping==='standard')
      if(!g){was=null;return}
      const down=g.buttons.map(b=>b.pressed),edge=i=>!!(was&&down[i]&&!was[i])
      const d=[B.up,B.down,B.left,B.right].map(i=>down[i]&&menuMove(i)).find(Boolean)||stickDir(g.axes[0],g.axes[1])
      if(d||down.some((b,i)=>b&&edge(i))){form.dataset.pad=/xbox|xinput|045e/i.test(g.id)?'xbox':'ps';if(!document.body.classList.contains('padmenu')){using(true);was=down;dir=d;held=0;return}}
      if(d!==dir){dir=d;held=0;if(d)move(d)}
      else if(d){const before=steps(held);held+=dt;if(steps(held)>before)move(d)}
      if(edge(B.cross))take()
      else if(edge(B.circle))back()
      else if(edge(B.square))all('.spin')[0]?.click()
      else if(edge(B.triangle))sizes()
      was=down
    },
    close(){stop.abort()}
  }
}
