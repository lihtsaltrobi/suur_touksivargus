// B1982: the welcome screen with a game controller, for a TV or a console without a mouse or a keyboard. The game's own
// pad (gamepad.js) starts with the game; here the D-pad and the left stick move the focus over the panel, ✕ (A) takes and
// ○ (B) goes back. In the booth every button has one thing of its own, written on the screen (padKeys): up and down pick the
// place on the character, left and right change it, L1 and R1 its colour, the right stick turns the character, △ (Y) gives
// the arrows to the height and the weight, □ (X) is a random look, Options starts at once and ✕ (A) goes on.
import {B,menuMove,stickDir,steps,nearest} from './gamepad-rules.js'
import {padName,padKeys} from './join-booth-rules.js'
import {read,moved,catcher} from './pad-buttons.js'
import {pad as hand} from './rumble.js'
import {write as letters,writes,writing,quick} from './pad-write.js'

const keys={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}
const press=(e,key)=>e.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))
const seen=e=>!e.disabled&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]')&&getComputedStyle(e).visibility!=='hidden'

const kind=g=>/xbox|xinput|045e/i.test(g.id)?'xbox':'ps'

export function joinPad(form){
  let was=null,dir=null,held=0,last=0,fresh=true,written=''
  const stop=new AbortController(),at=()=>top().contains(document.activeElement)?document.activeElement:null
  // The chooser of the start place lies over the rest while it is open.
  // B2008: so does the window for linking devices, a dialog of its own.
  // B2040: and the settings, a window with lines and tabs (window-ui.js).
  const linking=()=>writing()||document.querySelector('#link[open],.win[open]')
  const win=()=>{const d=linking();return d?.win?d:null}
  const top=()=>linking()||(form.classList.contains('places')?form.querySelector('#start'):form)
  const all=s=>[...top().querySelectorAll(s)].filter(seen)
  // What the focus steps over: the panel's buttons and fields, and the round buttons as one more column.
  const choices=()=>all('button,select,input:not([type=radio])').filter(e=>!e.matches('.arrow,.spin,.bases button'))
  const main=()=>all('.go,#start>.second')[0]||choices()[0]
  const go=e=>{if(e){e.focus();e.scrollIntoView?.({block:'nearest'})}}
  // The pad took over: its focus ring and its hint show until a mouse, a finger or a real key is used.
  const using=on=>{
    if(on===document.body.classList.contains('padmenu'))return
    document.body.classList.toggle('padmenu',on)
    if(on&&!at())go(main())
  }
  // The booth (join-booth.js) with nothing over it: the buttons act by themselves, whatever has the focus.
  const booth=()=>form.dataset.scene==='booth'&&!linking()&&!form.classList.contains('places')
  const sizing=()=>!!at()?.matches('.knob')
  const mark=()=>all('.mark.on')[0]
  const click=s=>all(s)[0]?.click()
  // What each button does here, as a line at the bottom and as a mark on the button of the screen that it presses.
  const line=document.createElement('p');line.className='padkeys';form.append(line)
  function write(){
    const where=win()?'window':linking()?'link':form.classList.contains('places')?'places':booth()?sizing()?'size':'booth':form.dataset.scene
    const now=where+' '+form.dataset.pad+' '+!!all('.dot').length
    if(now===written)return
    written=now
    const {keys:list,on}=padKeys(where,form.dataset.pad==='xbox',!!all('.dot').length)
    line.replaceChildren(...list.map(([k,t])=>{const s=document.createElement('span'),b=document.createElement('kbd');b.textContent=k;s.append(b,' '+t);return s}))
    for(const e of form.querySelectorAll('[data-padkey]'))delete e.dataset.padkey
    for(const [s,k] of Object.entries(on)){const e=form.querySelector(s);if(e)e.dataset.padkey=k}
  }
  function colour(by){
    const row=all('.row').find(r=>r.querySelector('.dot'));if(!row)return
    const list=[...row.querySelectorAll('.dot')],i=list.findIndex(b=>b.getAttribute('aria-checked')==='true')
    list[(Math.max(0,i)+by+list.length)%list.length].click()
  }
  for(const k of ['pointerdown','keydown'])addEventListener(k,e=>{if(e.isTrusted){fresh=false;using(false)}},{capture:true,signal:stop.signal})
  function choose(e,by){
    let i=e.selectedIndex
    do i+=by;while(e.options[i]&&(e.options[i].disabled||e.options[i].value==='map')) // a point on the map needs a pointer
    if(e.options[i]){e.selectedIndex=i;e.dispatchEvent(new Event('change',{bubbles:true}))}
  }
  function move(d){
    const e=at(),side=d==='left'||d==='right',w=win()
    if(w){
      if(side&&e?.turnBy)return e.turnBy(d==='left'?-1:1)
      if(side&&e?.matches('input[type=range]')){d==='left'?e.stepDown():e.stepUp();return e.dispatchEvent(new Event('input',{bubbles:true}))}
      if(!side&&w.win.row(d==='down'?1:-1))return
    }
    if(booth()){
      if(!sizing()){const m=mark();if(m!==e)m?.focus();return press(m||form,keys[d])}
      return press(form.querySelector(side?'.mass':'.tall'),keys[d])
    }
    if(!e)return go(main())
    if(e.matches('.mark')||side&&e.matches('.knob'))return press(e,keys[d])
    if(side&&e.matches('select'))return choose(e,d==='left'?-1:1)
    const list=choices(),box=q=>{const r=q.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}}
    go(list[nearest(box(e),list.map(box),d)])
  }
  function take(){
    if(booth())return click('.shelf .go')
    const e=at()
    if(win())return e?.matches('button')?e.click():win().win.first()
    if(!e)return go(main())
    if(e.type==='submit')named()
    if(e.matches('select'))choose(e,1)
    else if(writes(e))letters(e,form.dataset.pad==='xbox')
    else if(e.matches('button'))e.click()
    else go(main())
  }
  function back(){
    if(linking())return linking().querySelector('.close,.win-close').click()
    if(booth()&&sizing())return go(mark())
    press(at()||form,'Escape');go(booth()?mark():main())
  }
  const sizes=()=>go(sizing()?mark():all('.knob')[0])
  // Without a name one is made up, to be changed later.
  function named(){if(!form.elements.nickname.value.trim())rename()}
  function rename(){const n=form.elements.nickname;n.value=padName();n.dispatchEvent(new Event('input',{bubbles:true}))}
  let scene=null,settled=0
  return {
    frame(now){
      const dt=Math.min(.1,(now-last)/1000);last=now
      const g=[...(navigator.getGamepads?.()||[])].find(g=>g&&g.connected&&g.mapping==='standard')
      if(!g){was=null;hand.on=false;return}
      const down=[],value=[];read(g,down,value)
      const edge=i=>!!(was&&down[i]&&!was[i])
      hand.on=true;hand.xbox=kind(g)==='xbox'
      // B2040: the settings wait for a button that trades its place (pad-panel.js).
      if(catcher.take){const i=down.findIndex((b,i)=>edge(i));if(i>=0){was=down;return catcher.take(moved[i])}}
      // The page of a console begins with the pad: nothing else has been touched yet.
      if(fresh){fresh=false;form.dataset.pad=kind(g);using(true)}
      // A new scene begins on its main button; looked at again for a moment, for an app may learn a little late what lies where.
      if(scene!==form.dataset.scene){scene=form.dataset.scene;settled=now+600}
      if(now<settled){
        if(down.some((b,i)=>edge(i)))settled=0
        else if(document.body.classList.contains('padmenu')&&top()===form){const e=booth()?mark():main();if(e&&e!==at())go(e)}
      }
      const d=[B.up,B.down,B.left,B.right].map(i=>down[i]&&menuMove(i)).find(Boolean)||stickDir(g.axes[0],g.axes[1])
      if(d||down.some((b,i)=>b&&edge(i))){form.dataset.pad=kind(g);if(!document.body.classList.contains('padmenu')){using(true);was=down;dir=d;held=0;return}}
      if(d!==dir){dir=d;held=0;if(d)move(d)}
      else if(d){const before=steps(held);held+=dt;if(steps(held)>before)move(d)}
      if(writing()&&[B.square,B.triangle,B.l1,B.r1,B.options,B.circle].some(i=>edge(i)&&quick(i))){was=down;return}
      if(win()&&(edge(B.l1)||edge(B.r1)))win().win.tab(edge(B.l1)?-1:1)
      else if(edge(B.l2)&&!linking()&&!form.classList.contains('places'))click('.settings')
      else if(edge(B.cross))take()
      else if(edge(B.circle))back()
      else if(booth()){
        if(edge(B.square))click('.pair .second')
        else if(edge(B.triangle))sizes()
        else if(edge(B.create))click('.link') // B2140: a player of another device
        else if(edge(B.l1)||edge(B.r1))colour(edge(B.l1)?-1:1)
        else if(edge(B.options))click('.pair .second+.second')
      }else if(form.dataset.scene==='card'){
        if(edge(B.square)&&top()===form)rename()
        else if(edge(B.triangle)&&top()===form)letters(form.elements.nickname,form.dataset.pad==='xbox')
        else if(edge(B.options)){named();click('.desk>.go')}
      }
      const rx=g.axes[2]||0,ry=g.axes[3]||0
      if(top()!==form&&form.classList.contains('places')&&!linking()){ // B2140: the map of the start place
        const by=value[B.r2]-value[B.l2],far=v=>Math.abs(v)>.2?v:0
        if(far(rx)||far(ry)||by||edge(B.triangle))top().querySelector('canvas')?.dispatchEvent(new CustomEvent('padmap',{detail:{x:far(rx)*dt,y:far(ry)*dt,by:by*dt,pick:edge(B.triangle)}}))
      }else if(win()){if(Math.abs(ry)>.2)win().win.body.scrollBy(0,ry*900*dt)}
      else if(Math.abs(rx)>.2)form.dispatchEvent(new CustomEvent('padturn',{detail:rx*dt*3.2}))
      write()
      was=down
    },
    close(){stop.abort();line.remove()}
  }
}
