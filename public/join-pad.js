// B1982: the welcome screen with a game controller, for a TV or a console without a mouse or a keyboard. The game's own
// pad (gamepad.js) starts with the game; here the D-pad and the left stick go through the lines of the window (join-booth.js,
// window-ui.js) and change them, ✕ (A) takes and ○ (B) goes back. B2164: the rest is the same at every step and written at the
// bottom (padKeys): Options goes on, □ (X) takes by chance, △ (Y) writes the name, L1 and R1 the groups of the look, the right
// stick turns the character or moves the map.
import {B,menuMove,stickDir,steps,nearest} from './gamepad-rules.js'
import {padKeys} from './join-booth-rules.js'
import {read,moved,catcher} from './pad-buttons.js'
import {pad as hand} from './rumble.js'
import {write as letters,writes,writing,quick} from './pad-write.js'

const seen=e=>!e.disabled&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]')&&getComputedStyle(e).visibility!=='hidden'
const kind=g=>/xbox|xinput|045e/i.test(g.id)?'xbox':'ps'

export function joinPad(form){
  let was=null,dir=null,held=0,last=0,fresh=true,written=''
  const stop=new AbortController(),at=()=>top().contains(document.activeElement)?document.activeElement:null
  // B2008: the window for linking devices, B2040: the settings and the letters lie over the welcome screen's own window.
  const over=()=>writing()||document.querySelector('#link[open],.win[open]:not(#joinWin)')
  const top=()=>over()||document.querySelector('#joinWin')||form
  const win=()=>top().win||null
  const say=name=>form.dispatchEvent(new CustomEvent(name))
  const all=s=>[...top().querySelectorAll(s)].filter(seen)
  const choices=()=>all('button,select,input:not([type=radio])').filter(e=>!e.matches('.bases button'))
  const main=()=>all('.go')[0]||choices()[0]
  const go=e=>{if(e){e.focus();e.scrollIntoView?.({block:'nearest'})}}
  // The pad took over: its focus ring and its line show until a mouse, a finger or a real key is used.
  const using=on=>{
    if(on===document.body.classList.contains('padmenu'))return
    document.body.classList.toggle('padmenu',on)
    if(on&&!at())go(main())
  }
  const line=document.createElement('p');line.className='padkeys';form.append(line)
  function write(){
    const where=over()?'':form.dataset.scene||'',now=where+' '+form.dataset.pad
    if(now===written)return
    written=now
    line.replaceChildren(...where?padKeys(where,form.dataset.pad==='xbox').map(([k,t])=>{const s=document.createElement('span'),b=document.createElement('kbd');b.textContent=k;s.append(b,' '+t);return s}):[])
  }
  for(const k of ['pointerdown','keydown'])addEventListener(k,e=>{if(e.isTrusted){fresh=false;using(false)}},{capture:true,signal:stop.signal})
  function choose(e,by){
    let i=e.selectedIndex
    do i+=by;while(e.options[i]&&(e.options[i].disabled||e.options[i].value==='map')) // a point on the map needs a pointer
    if(e.options[i]){e.selectedIndex=i;e.dispatchEvent(new Event('change',{bubbles:true}))}
  }
  function move(d){
    const e=at(),side=d==='left'||d==='right',w=win()
    if(!e)return go(main())
    if(w){
      if(side&&e.turnBy)return e.turnBy(d==='left'?-1:1)
      if(side&&e.matches('input[type=range]')){d==='left'?e.stepDown():e.stepUp();return e.dispatchEvent(new Event('input',{bubbles:true}))}
      if(!side&&w.row(d==='down'?1:-1))return
    }
    if(side&&e.matches('select'))return choose(e,d==='left'?-1:1)
    const list=choices(),box=q=>{const r=q.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}}
    go(list[nearest(box(e),list.map(box),d)])
  }
  function take(){
    const e=at()
    if(!e)return go(main())
    if(e.matches('select'))choose(e,1)
    else if(writes(e))letters(e,form.dataset.pad==='xbox')
    else if(e.matches('button'))e.click()
    else if(win())win().first()
    else go(main())
  }
  const back=()=>over()?over().querySelector('.close,.win-close').click():say('padback')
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
      const d=[B.up,B.down,B.left,B.right].map(i=>down[i]&&menuMove(i)).find(Boolean)||stickDir(g.axes[0],g.axes[1])
      if(d||down.some((b,i)=>b&&edge(i))){form.dataset.pad=kind(g);if(!document.body.classList.contains('padmenu')){using(true);was=down;dir=d;held=0;return}}
      if(d!==dir){dir=d;held=0;if(d)move(d)}
      else if(d){const before=steps(held);held+=dt;if(steps(held)>before)move(d)}
      if(writing()&&[B.square,B.triangle,B.l1,B.r1,B.options,B.circle].some(i=>edge(i)&&quick(i))){was=down;return}
      const mine=!over(),place=mine&&form.dataset.scene==='place'
      if(edge(B.l1)||edge(B.r1))win()?.tab(edge(B.l1)?-1:1)
      else if(edge(B.l2)&&mine&&!place)form.querySelector('.settings')?.click()
      else if(edge(B.cross))take()
      else if(edge(B.circle))back()
      else if(mine){
        if(edge(B.options)){
          if(form.dataset.scene==='name'&&!form.elements.nickname.value.trim())say('padchance') // no name yet: one is made up, to be changed later
          say('padmain')
        }else if(edge(B.square))say('padchance')
        else if(edge(B.triangle)&&form.dataset.scene==='name')letters(form.elements.nickname,form.dataset.pad==='xbox')
      }
      const rx=g.axes[2]||0,ry=g.axes[3]||0
      if(place){ // B2140: the map of the start place
        const by=value[B.r2]-value[B.l2],far=v=>Math.abs(v)>.2?v:0
        if(far(rx)||far(ry)||by||edge(B.triangle))top().querySelector('#start canvas')?.dispatchEvent(new CustomEvent('padmap',{detail:{x:far(rx)*dt,y:far(ry)*dt,by:by*dt,pick:edge(B.triangle)}}))
      }else if(!mine){if(win()&&Math.abs(ry)>.2)win().body.scrollBy(0,ry*900*dt)}
      else if(Math.abs(rx)>.2)form.dispatchEvent(new CustomEvent('padturn',{detail:rx*dt*3.2}))
      write()
      was=down
    },
    close(){stop.abort();line.remove()}
  }
}
