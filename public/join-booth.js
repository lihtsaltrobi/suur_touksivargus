// B2164: the welcome screen in the look of every other window (docs/ui.md): one slab beside the city, and the player in the city.
// A new one goes a step at a time, name, look, start (join-booth-rules.js steps); a press on the figure changes what is under
// it, and at the last step the made-up scooter licence with a picture lies beside the slab. One who has played before has one
// press to the game. The form of index.html stays underneath: its lists hold every choice (hidden here), so join.js reads and
// saves them as it always did, and ?test still shows it (join-tabs.js).
import {frameOf,baseScale} from './appearance.js'
import {swatches,hex,groups,groupOf} from './join-tabs-rules.js'
import {openLink} from './link.js'
import {filled} from './join-draft.js'
import {steps,after,before,fields,partAt,framing,eye,fov,randomLook,licence,clean,padName,blank,TRIES} from './join-booth-rules.js'
import {el} from './phone-ui.js'
import {windowFrame,choice,entry,words,action,actions,note} from './window-ui.js'

const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches,narrow=()=>innerWidth<=700
// kind: 'new' or 'back' (join-booth-rules.js visitor). actor(): the figure now, made again after every change.
export function openBooth({form,p,camera,renderer,kind,actor,ride}){
  const input=form.elements.nickname,start=form.querySelector('#start'),label=form.querySelector('label[for=nickname]'),stop=new AbortController(),signal=stop.signal
  let turn=0,goal=0,view=null,photo=null,mode='',kept=null,stale=true,part=groups[0].id,rows=new Map()

  // --- the choices, all of them the form's own fields
  const list=name=>form.elements[name]
  const radios=name=>[...form.querySelectorAll(`input[name=${name}]`)]
  const dyed=name=>name==='character'||name==='hairColor'
  const get=name=>dyed(name)?radios(name).findIndex(r=>r.checked):list(name).selectedIndex
  const size=name=>dyed(name)?radios(name).length:list(name).options.length
  const text=(name,i=get(name))=>dyed(name)?radios(name)[i].getAttribute('aria-label')||radios(name)[i].nextElementSibling.textContent:list(name).options[i]?.text||''
  const jacket=()=>radios('character')[get('character')].parentElement.style.getPropertyValue('--swatch')
  // The colour of a choice, or undefined for one that has none.
  const paint=(name,i)=>name==='character'?radios(name)[i].parentElement.style.getPropertyValue('--swatch')
    :name==='hairColor'?radios(name)[i].style.backgroundColor
    :swatches(name).length?swatches(name)[i]==null?jacket():hex(swatches(name)[i]):undefined
  function put(name,i){if(dyed(name))radios(name)[i].checked=true;else list(name).selectedIndex=i}
  const tell=name=>(dyed(name)?radios(name)[get(name)]:list(name)).dispatchEvent(new Event('change',{bubbles:true}))
  const worn=Object.keys(fields).filter(n=>n!=='preset')
  const look=()=>Object.fromEntries(worn.map(n=>[n,get(n)]))
  function wearAll(l){for(const n of worn)put(n,l[n]);tell('shoes')} // the shoes' change also finds the set of clothes (hair.js)

  // --- the steps. All of them stay in the window, one is shown: what is typed is the form's own field, wherever it stands.
  const box=(...kids)=>el('div','step',...kids),foot=el('div','win-foot')
  input.setAttribute('form','join');input.className='win-search';label.textContent='Nimi';label.className='win-h'
  const nameBox=box(label,input,note('Seda näevad teised mängijad. Nime saad hiljem muuta.'))
  if(kind!=='back')nameBox.append(entry('Mul on juba mängija','Seo seade',()=>openLink('enter'))) // B2008
  const lookBox=box(),placeBox=box(start)
  const mine=entry('Nimi',clean(input.value),()=>edit('name')),where=entry('Algus','',()=>edit('place'))
  const backBox=box(mine,entry('Välimus','Muuda',()=>edit('look')),where,entry('Teine seade','Seo',()=>openLink()))
  const boxes={name:nameBox,look:lookBox,place:placeBox,back:backBox}
  const d=windowFrame({id:'joinWin',title:' ',tabs:kind==='back'?[]:steps,tab:'name',draw:()=>Object.values(boxes),stay:()=>back()}),{win}=d,head=d.querySelector('h2')
  d.querySelector('.win-slab').append(foot)
  win.go=k=>show(k)
  // Q and E, LB and RB: the groups of the look. On the words of the steps themselves the arrows go through the steps.
  win.tab=by=>{
    if(document.activeElement?.getAttribute('role')==='tab'){show(by>0?after(mode,kind)||mode:before(mode,kind));d.querySelector('[aria-selected=true]')?.focus();return true}
    if(mode!=='look')return false
    const i=groups.findIndex(g=>g.id===part);shown(groups[(i+by+groups.length)%groups.length].id);return true
  }
  const hint='Vajuta tegelasel, et seda kohta muuta. Lohista, et teda pöörata.'
  function shown(id,name){
    part=id;rows=new Map(groups.find(g=>g.id===id).fields.map(name=>[name,choice(fields[name],Array.from({length:size(name)},(_,i)=>[i,text(name,i)]),get(name),v=>{put(name,v);tell(name);if(name==='bag')aim()},{help:hint})]))
    lookBox.replaceChildren(words(groups.map(g=>[g.id,g.name]),id,k=>shown(k)),...rows.values());chips();win.body.scrollTop=0
    if(mode==='look')rows.get(name||[...rows.keys()][0]).control.focus({preventScroll:!name})
  }
  function chips(){for(const [name,row] of rows){row.set(get(name));const c=paint(name,get(name));row.control.classList.toggle('dyed',!!c);if(c)row.control.style.setProperty('--c',c)}}
  // A bag on the back is looked at from behind; everything else from the front.
  function aim(){goal=Math.round(goal/(2*Math.PI))*2*Math.PI+(get('bag')===0?2.5:0)}

  // --- where to go next, and back
  const named=()=>!!clean(input.value)
  function ask(){win.help('Kirjuta nimi või võta juhuslik.');input.focus()}
  function main(){if(!named()&&mode!=='look')return mode==='name'?ask():show('name');const to=after(mode,kind);if(to)show(to);else form.requestSubmit()}
  function edit(to){kept={look:look(),name:input.value};show(to)}
  function back(){
    if(kind==='back'&&mode!=='back'){if(kept&&mode==='look')wearAll(kept.look);if(kept&&mode==='name')input.value=kept.name;show('back')}
    else if(kind!=='back')show(before(mode,kind))
  }
  function chance(){
    if(mode==='name'){input.value=padName();input.dispatchEvent(new Event('input',{bubbles:true}));foot.querySelector('.go').focus()}
    else if(mode==='look'){wearAll(randomLook());if(!calm())turn-=Math.PI*2}
  }
  const titles={name:'Kes sa oled?',look:'Välimus',place:'Kust alustad?'}
  function buttons(){
    const go=action(mode==='back'?'Mängi':kind==='back'?'Valmis':mode==='place'?'Alusta mängu':'Edasi',main,'go')
    foot.replaceChildren(actions(go,...mode==='name'?[action('Juhuslik nimi',chance)]:mode==='look'?[action('Juhuslik',chance)]:[]))
  }
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();main()}else if(e.key==='Escape'){e.preventDefault();back()}},{signal})
  input.addEventListener('input',()=>{win.help();facts()},{signal})
  form.addEventListener('change',()=>setTimeout(()=>{chips();facts()}),{signal})

  function show(to){
    if(!boxes[to]||to==='back'&&kind!=='back')return
    if(to!=='name'&&!named()){if(mode!=='name')show('name');return ask()}
    const from=mode;mode=form.dataset.scene=d.dataset.scene=win.at=to;stale=true
    for(const k in boxes)boxes[k].hidden=k!==to
    head.textContent=to==='back'?'Tere, '+clean(input.value)+'!':titles[to]
    if(to==='look')shown(part)
    if(to==='back')mine.set(clean(input.value))
    where.set(start.querySelector('select').selectedOptions[0]?.text||'Kontor')
    if(from==='look'&&goal%(2*Math.PI))goal=Math.round(goal/(2*Math.PI))*2*Math.PI
    win.draw();win.body.scrollTop=0;buttons();facts()
    if(!d.open)return
    if(to==='name')input.focus({preventScroll:true});else if(to==='back')foot.querySelector('.go').focus({preventScroll:true})
    else if(to==='place')start.querySelector('select').focus({preventScroll:true});else [...rows.values()][0].control.focus({preventScroll:true})
    if(to==='place'&&kind!=='back'&&!narrow())shoot()
  }

  // --- the licence, an invention: no arms, no flag, nothing of a real card's layout
  const card=el('div','licence'),picture=el('canvas',''),said=el('dl',''),flash=el('div','flash')
  picture.width=300;picture.height=360;picture.setAttribute('role','img');picture.setAttribute('aria-label','Sinu pilt')
  const small=document.createElement('canvas');small.width=small.height=8;const tiny=small.getContext('2d',{willReadFrequently:true})
  const fact=name=>{const dd=el('dd','');said.append(el('div','',el('dt','',name),dd));return dd}
  const holder=fact('Nimi'),cm=fact('Pikkus'),number=fact('Luba nr'),spot=fact('Algus')
  card.append(el('b','','TÕUKSILUBA'),picture,said)
  function facts(){holder.textContent=clean(input.value);cm.textContent=text('tall');number.textContent=licence(input.value);spot.textContent=start.querySelector('select').selectedOptions[0]?.text||'Kontor'}
  start.addEventListener('change',()=>setTimeout(facts),{signal,capture:true});start.addEventListener('click',()=>setTimeout(facts),{signal,capture:true})

  // --- the figure on the screen: in the part of the city that the slab leaves free
  const place=el('div','stage');form.prepend(place);form.append(card,flash);form.classList.add('scene');document.body.classList.add('booth')
  const grown=()=>{const f=frameOf(p.profile),[sx,sy]=baseScale[p.profile.model?1:0];return {x:sx*f.h*Math.max(1,f.girth),y:sy*f.h}}
  function layout(){
    const W=innerWidth,H=innerHeight,low=narrow(),left=low?0:d.offsetWidth,height=low?Math.max(150,H-d.offsetHeight):H
    form.style.setProperty('--from',left+'px')
    view=framing({left,top:low?8:H*.12,width:W-left,height:height*(low?1:.82)-(low?8:0)},W,H);stale=false
  }
  const again=()=>{stale=true}
  addEventListener('resize',again,{signal})
  const watch=new ResizeObserver(again)

  // A drag turns the figure; a press on it changes what is under the pointer, and the window shows that line.
  let down=null
  const under=e=>{if(!view||mode!=='look')return null;const g=grown();return partAt((e.clientX-view.x)/view.scale/g.x,(view.foot-e.clientY)/view.scale/g.y)}
  place.onpointerdown=e=>{if(e.button||!e.isPrimary)return;down={x:e.clientX,last:e.clientX,moved:false};place.setPointerCapture(e.pointerId)}
  place.onpointermove=e=>{
    if(down){
      if(Math.abs(e.clientX-down.x)>6)down.moved=true
      if(down.moved){turn+=(e.clientX-down.last)*.015;goal=turn}
      down.last=e.clientX
    }else if(e.pointerType==='mouse')place.classList.toggle('over',!!under(e))
  }
  place.onmousedown=e=>e.preventDefault() // a finger's comes after its pointerup and would take the focus off the line again
  place.onpointerup=e=>{
    const was=down;down=null
    const name=was&&!was.moved&&under(e);if(!name)return
    if(!rows.has(name))shown(groupOf(name),name)
    const {control}=rows.get(name);control.focus();control.turnBy(1)
  }
  place.onpointercancel=()=>{down=null}

  // The picture is taken in the next frame (drawn below), behind the flash. The step does not wait for it: while the city is
  // still being built a frame can take a second.
  function shoot(){
    if(photo)return
    flash.classList.remove('on');void flash.offsetWidth;flash.classList.add('on')
    ride.visible=false;photo={}
  }
  // B1982: the controller (join-pad.js): its right stick turns the figure, and it has buttons of its own for these.
  for(const [name,fn] of [['padturn',e=>{turn+=e.detail;goal=turn}],['padmain',main],['padback',back],['padchance',chance]])form.addEventListener(name,fn,{signal})
  win.draw();win.open();watch.observe(d);show(kind==='back'?'back':'name')

  let last=0
  return {
    // B2040: the page was loaded again from the settings: the look, the name and the step it was left at (join-draft.js).
    resume({scene,fields:was}){filled(form,was);tell('shoes');if(boxes[scene])show(scene)},
    // The camera and the figure's turn for this frame.
    frame(now){
      if(stale||!view)layout()
      const dt=Math.min(.1,(now-last)/1000);last=now
      turn=calm()?goal:turn+(goal-turn)*(1-Math.exp(-dt*7))
      const o=actor(),W=innerWidth,H=innerHeight,a=p.a,d=photo?2.4:view.d
      camera.position.set(p.x+d*Math.sin(a),p.y+eye,p.z+d*Math.cos(a));camera.rotation.set(0,a,0,'YXZ')
      o.rotation.y=a+Math.PI-.24+(photo?0:turn+.055*Math.sin(now*.001))
      if(!photo){camera.setViewOffset(W,H,view.ox,view.oy,W,H);return}
      // The picture: head and shoulders, .66 m high, as large as the screen lets it.
      const s0=H/(2*Math.tan(fov*Math.PI/360)*d),h=Math.min(H*.9,W*.95*1.2),k=h/.66/s0
      const y=H/2-(1.68*grown().y-eye)*s0
      photo.h=h;camera.setViewOffset(W,H,W/2-W/2/k,y-H/2/k,W/k,H/k);o.userData.eyes.lids.visible=false
    },
    drawn(){
      if(!photo)return
      const c=renderer.domElement,r=c.width/innerWidth,h=photo.h*r,w=h/1.2
      try{
        renderer.oneSubmit?.send() // B2002: WebGPU: drawn now, not at the end of the frame. Without it the canvas was still empty and the photo black (B2311)
        picture.getContext('2d').drawImage(c,(c.width-w)/2,(c.height-h)/2,w,h,0,0,picture.width,picture.height)
        tiny.drawImage(picture,0,0,8,8);photo.tries=(photo.tries||0)+1
        if(blank(tiny.getImageData(0,0,8,8).data)){
          picture.getContext('2d').clearRect(0,0,picture.width,picture.height) // the card's own paper, not a black square
          if(photo.tries<TRIES)return // nothing on it yet: the next frame is taken instead
        }
      }catch{}
      photo=null;ride.visible=true
    },
    close(){stop.abort();watch.disconnect();d.remove();document.body.classList.remove('booth')}
  }
}
