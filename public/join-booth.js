// B1916: the welcome screen without a form. A returning player sees their character and one button; a new one stands in
// a photo booth on the pavement and is changed by clicking the figure itself, then has a picture taken and writes a name
// on the made-up scooter licence that slides out. The form of index.html stays underneath: its lists hold every
// choice (hidden here), so join.js reads and saves them as it always did, and ?test still shows it (join-tabs.js).
import {T,group} from './art.js'
import {frameOf,baseScale,statures,masses} from './appearance.js'
import {swatches,hex,iconOf,stepped} from './join-tabs-rules.js'
import {openLink} from './link.js'
import {filled} from './join-draft.js'
import {parts,partAt,cycle,spread,framing,eye,fov,tallAt,massAt,randomLook,licence,clean,reach,blank,TRIES} from './join-booth-rules.js'

const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function el(tag,cls,text,on){
  const e=document.createElement(tag)
  if(tag==='button')e.type='button'
  if(cls)e.className=cls
  if(text!=null)e.textContent=text
  if(on)e.onclick=on
  return e
}
// The booth's back wall: a curtain with a height chart, one plane. It stands behind the figure and is scaled about the
// camera's height (frame below), so its lines are at the figure's own heights on the screen.
const wide=2.1,high=2.38,behind=.6
function wall(parent){
  const g=group(parent),c=document.createElement('canvas');c.width=840;c.height=952
  const q=c.getContext('2d'),k=400,y=m=>c.height-m*k
  for(let x=0;x<c.width;x+=8){const f=.5+.5*Math.sin(x*.075);q.fillStyle=`rgb(${104+f*16|0},${166+f*16|0},${172+f*14|0})`;q.fillRect(x,0,8,c.height)}
  q.font='800 25px DM,Arial';q.textBaseline='middle'
  for(let cm=10;cm<=200;cm+=10){
    const tall=cm>=150;q.fillStyle=tall?'#ffffffd0':'#ffffff48'
    q.fillRect(24,y(cm/100)-(tall?2:1),c.width-48,tall?4:2)
    if(tall&&cm<=200){
      q.fillStyle='#172233';q.textAlign='left';q.fillText(cm,30,y(cm/100)-18);q.textAlign='right';q.fillText(cm,c.width-30,y(cm/100)-18)
    }
  }
  q.fillStyle='#172233';q.fillRect(0,0,c.width,y(2.15));q.fillStyle='#ffca28';q.fillRect(0,y(2.15),c.width,8)
  q.fillRect(0,0,14,c.height);q.fillRect(c.width-14,0,14,c.height)
  q.font='1000 54px DM,Arial';q.textAlign='center';q.fillText('PILDIPUTKA',c.width/2,y(2.268))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(wide,high),new T.MeshBasicMaterial({map,toneMapped:false}))
  m.position.y=high/2;m.userData.own=true;g.add(m)
  return g
}

// kind: 'new' or 'back' (join-booth-rules.js visitor). actor(): the figure now, made again after every change.
export function openBooth({form,p,stage,camera,renderer,kind,actor,ride}){
  const input=form.elements.nickname,submit=form.querySelector('button[type=submit]'),start=form.querySelector('#start')
  const logo=form.querySelector('.logo'),label=form.querySelector('label[for=nickname]'),stop=new AbortController()
  let turn=0,goal=0,view=null,part=parts[2],hover=null,photo=null,mode='',curtain=null,kept=null,stale=true,behindNow=false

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
  function set(name,i){if(i!==get(name)&&i>=0&&i<size(name)){put(name,i);tell(name)}}
  const fields=[...reach()].filter(n=>n!=='preset')
  const look=()=>Object.fromEntries(fields.map(n=>[n,get(n)]))
  function wearAll(l){for(const n of fields)put(n,l[n]);tell('shoes')} // the shoes' change also finds the set of clothes (hair.js)

  // --- the figure's place: the round buttons, the arrows and the two knobs
  const place=el('div','stage'),bar=el('div','marks'),ring=el('div','ring'),rule=el('i','rule')
  bar.setAttribute('role','toolbar');bar.setAttribute('aria-orientation','vertical')
  bar.setAttribute('aria-label','Sinu tegelane: üles ja alla valib koha, vasakule ja paremale muudab')
  const marks=parts.map(q=>{
    const b=el('button','mark'+(q.side>0?' right':''));b.dataset.part=q.id;b.append(el('i','',q.icon),el('span','',q.name));b.firstChild.ariaHidden='true'
    let was=false
    b.onpointerdown=()=>{was=part===q}
    b.onfocus=()=>choose(q)
    b.onclick=e=>{if(!e.detail||was)step(1);else choose(q);was=true} // the first click picks the place, the next ones change it
    b.onpointerenter=()=>{hover=q;ringAt()};b.onpointerleave=()=>{hover=null;ringAt()}
    bar.append(b);return b
  })
  bar.addEventListener('keydown',e=>{
    const at=parts.indexOf(part),up={ArrowUp:-1,ArrowDown:1}[e.key],side={ArrowLeft:-1,ArrowRight:1}[e.key]
    if(up)marks[stepped(at,parts.length,up)].focus();else if(side)step(side);else return
    e.preventDefault()
  })
  const arrow=(by,cls)=>{const b=el('button',cls,by<0?'‹':'›',()=>step(by));b.setAttribute('aria-label',by<0?'Eelmine':'Järgmine');b.tabIndex=-1;return b}
  const arrows=[arrow(-1,'arrow'),arrow(1,'arrow')]
  // A slider on the figure. to: the pointer to an index.
  function knob(cls,name,title,to){
    const b=el('div','knob '+cls),out=el('b');b.append(out);b.tabIndex=0
    b.setAttribute('role','slider');b.setAttribute('aria-label',title);b.setAttribute('aria-valuemin',0);b.setAttribute('aria-valuemax',size(name)-1)
    b.onpointerdown=e=>{if(e.button)return;b.setPointerCapture(e.pointerId);e.stopPropagation()}
    b.onpointermove=e=>{if(b.hasPointerCapture(e.pointerId)&&view)set(name,to(e))}
    b.onkeydown=e=>{
      const by={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:3,PageDown:-3,Home:-99,End:99}[e.key]
      if(by){set(name,Math.min(size(name)-1,Math.max(0,get(name)+by)));e.preventDefault()}
    }
    return {el:b,draw(){out.textContent=text(name);b.setAttribute('aria-valuenow',get(name));b.setAttribute('aria-valuetext',text(name))}}
  }
  const tall=knob('tall','tall','Pikkus',e=>tallAt((view.foot-e.clientY)/view.scale)),track=el('div','scales')
  const mass=knob('mass','mass','Kaal',e=>{const r=track.getBoundingClientRect();return massAt((e.clientX-r.left-32)/(r.width-64))})
  track.append(mass.el)
  track.onpointerdown=e=>{if(e.target===track){const r=track.getBoundingClientRect();set('mass',massAt((e.clientX-r.left-32)/(r.width-64)))}e.stopPropagation()}
  const spin=el('button','spin','↻',()=>{goal+=Math.PI/4});spin.setAttribute('aria-label','Pööra tegelast')
  const hint=el('p','hint');hint.append(el('span','mouse','Klõpsa tegelasel või kasuta nooli · lohista, et pöörata'),el('span','touch','Puuduta tegelast · lohista, et pöörata'))
  place.append(rule,ring,bar,...arrows,tall.el,track,spin,hint)

  // --- the panel: the greeting, or what is chosen for the part picked
  const side=el('div','side'),hello=el('div','hello'),shelf=el('div','shelf'),links=el('div','links')
  const go=el('button','go');go.type='submit';go.innerHTML='Edasi mängima <span aria-hidden="true">→</span>'
  const link=(t,fn)=>el('button','link',t,fn)
  const whereTo=[link('',e=>places(true,e.currentTarget)),link('',e=>places(true,e.currentTarget))]
  hello.append(el('p','','Tere tagasi,'),el('h1','',clean(input.value)+'!'),go,links)
  links.append(link('Muuda välimust',()=>{kept=look();show('booth')}),link('Uus nimi',()=>shoot()),whereTo[0],link('Seo teine seade',()=>openLink()))
  const what=el('div','what'),value=el('div','value'),rows=el('div','rows')
  value.setAttribute('aria-live','polite');value.append(el('b'),el('span'))
  what.append(arrow(-1,'step'),value,arrow(1,'step'))
  const dice=el('button','second','🎲 Juhuslik',()=>{wearAll(randomLook());if(behindNow){behindNow=false;goal=0}if(!calm())turn-=Math.PI*2})
  const quick=el('button','second',kind==='back'?'Jäta vanaks':'Alusta kohe',()=>{
    if(kind==='back'){wearAll(kept);show('back');return}
    wearAll(randomLook());shoot()
  })
  const snap=el('button','go','Pildista 📸',()=>shoot()),pair=el('div','pair');pair.append(dice,quick)
  shelf.append(el('h1','',kind==='back'?'Uus välimus':'Kes sa oled?'),what,rows,pair,snap)
  if(kind!=='back')shelf.append(link('Mul on juba mängija teises seadmes',()=>openLink('enter'))) // B2008
  side.append(logo,hello,shelf)

  // --- the licence, an invention: no arms, no flag, nothing of a real card's layout
  const desk=el('div','desk'),card=el('div','card'),picture=el('canvas'),facts=el('dl'),flash=el('div','flash')
  picture.width=300;picture.height=360;picture.setAttribute('role','img');picture.setAttribute('aria-label','Sinu pilt')
  const small=document.createElement('canvas');small.width=small.height=8;const tiny=small.getContext('2d',{willReadFrequently:true})
  const fact=(name,v)=>{const d=el('div'),dd=el('dd','',v);d.append(el('dt','',name),dd);facts.append(d);return dd}
  const cm=fact('Pikkus',''),number=fact('Luba nr','');fact('Kehtib','kuni akut jätkub')
  const head=el('header');head.append(el('b','','TÕUKSILUBA'),el('i','','🛴'));head.lastChild.ariaHidden='true'
  const body=el('div','lines');label.textContent='Nimi';body.append(label,input,facts)
  card.append(head,picture,body)
  submit.className='go';submit.innerHTML=(kind==='back'?'Edasi mängima':'Alusta mängu')+' <span aria-hidden="true">→</span>'
  const under=el('div','links');under.append(link('Muuda välimust',()=>{if(kind==='back')kept??=look();show('booth')}),whereTo[1])
  desk.setAttribute('role','group');desk.setAttribute('aria-label','Tõuksiluba: kirjuta oma nimi');desk.append(card,submit,under)
  input.addEventListener('input',()=>{number.textContent=licence(input.value)},{signal:stop.signal})

  // Where to start (start-map.js), a sheet over all of it.
  let from=null
  const done=el('button','second','Valmis',()=>places(false));start.append(done)
  start.setAttribute('role','group');start.setAttribute('aria-label','Alguskoht')
  function places(open,by){
    form.classList.toggle('places',open);from=open?by:from
    for(const b of whereTo)b.textContent='Alguskoht: '+(start.querySelector('select').selectedOptions[0]?.text||'Kontor')
    if(open)start.querySelector('select').focus();else from?.focus()
  }

  form.prepend(place,side,desk);form.append(flash);form.classList.add('scene');document.body.classList.add('booth')
  places(false)

  // --- what a change redraws
  function step(by){
    const q=part;set(q.field,cycle(get(q.field),size(q.field),by,q.from));aim()
  }
  // A bag on the back is changed from behind; everything else from the front.
  function aim(){
    const back=part.id==='bag'&&get('bag')===0
    if(back!==behindNow){behindNow=back;goal=Math.round(goal/(2*Math.PI))*2*Math.PI+(back?2.5:0)}
  }
  function choose(q){if(part===q)return;part=q;aim();fill();draw()}
  // The rows of choices for the part: swatches where they are colours, else words.
  let buttons=[]
  function fill(){
    buttons=[];rows.replaceChildren(...part.rows.map(name=>{
      const row=el('div','row');row.setAttribute('role','radiogroup');row.setAttribute('aria-label',name==='character'?'Jaki värv':part.rows.includes(part.field)?part.name:'Värv')
      if(name==='character')row.append(el('small','','Jakk'))
      const list=[]
      for(let i=name===part.field&&part.from||0;i<size(name);i++){
        const c=paint(name,i),b=el('button',c?'dot':'word',c?null:iconOf(text(name,i))+' '+text(name,i),()=>{set(name,i);aim()})
        b.setAttribute('role','radio');b.title=text(name,i);b.setAttribute('aria-label',text(name,i))
        list.push({b,name,i});row.append(b)
      }
      row.onkeydown=e=>{
        const by={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key]
        if(!by)return
        const n=list[stepped(Math.max(0,list.findIndex(o=>o.b===document.activeElement)),list.length,by)]
        set(name,n.i);n.b.focus();aim();e.preventDefault()
      }
      buttons.push(list);return row
    }))
  }
  function draw(){
    for(const [i,b] of marks.entries()){const on=parts[i]===part;b.classList.toggle('on',on);b.tabIndex=on?0:-1;b.setAttribute('aria-label',parts[i].name+': '+text(parts[i].field))}
    value.firstChild.textContent=part.name;value.lastChild.textContent=text(part.field)
    for(const list of buttons){
      const at=list.findIndex(o=>o.i===get(o.name))
      for(const [k,{b,name,i}] of list.entries()){
        b.setAttribute('aria-checked',k===at);b.tabIndex=k===Math.max(0,at)?0:-1
        const c=paint(name,i);if(c)b.style.setProperty('--c',c)
      }
      const c=list[at]?.b,row=c?.parentElement;if(c&&row.scrollWidth>row.clientWidth)row.scrollLeft=c.offsetLeft-(row.clientWidth-c.offsetWidth)/2
    }
    tall.draw();mass.draw();cm.textContent=text('tall');number.textContent=licence(input.value);stale=true
  }
  form.addEventListener('change',()=>setTimeout(draw),{signal:stop.signal})
  form.addEventListener('padturn',e=>{turn+=e.detail;goal=turn},{signal:stop.signal}) // B1982: the pad's right stick

  // --- the figure on the screen, and the buttons round it
  const grown=()=>{const f=frameOf(p.profile),[sx,sy]=baseScale[p.profile.model?1:0];return {x:sx*f.h*Math.max(1,f.girth),y:sy*f.h}}
  // The bag on the back has its place there, not at the hands.
  const zoneOf=q=>q.id==='bag'&&get('bag')===0?[.9,1.4,.34]:q.zone
  const move=(e,x,y)=>{e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`}
  function ringAt(){
    const q=hover||part;if(!view)return
    const g=grown(),[lo,hi,half]=zoneOf(q),s=view.scale,top=view.local-hi*g.y*s,low=view.local-lo*g.y*s,w=half*g.x*s
    Object.assign(ring.style,{left:view.mid-w+'px',top:top+'px',width:2*w+'px',height:low-top+'px'})
    ring.classList.toggle('faint',q!==part)
    const [a,b,wide]=zoneOf(part),c=Math.min(.37,wide),y=wide===.4?view.local-1.25*g.y*s:view.local-(a+b)/2*g.y*s,x=Math.max(30,c*g.x*s+4)
    move(arrows[0],view.mid-x,y);move(arrows[1],view.mid+x,y)
  }
  function layout(){
    const r=place.getBoundingClientRect(),booth=mode!=='back',pad=booth?[innerWidth<700&&innerHeight>innerWidth?50:10,62]:[r.height*.1,r.height*.05]
    view=framing({left:r.left,top:r.top+pad[0],width:r.width,height:r.height-pad[0]-pad[1]},innerWidth,innerHeight)
    view.mid=r.width/2;view.local=view.foot-r.top
    if(booth){
      const g=grown(),s=view.scale,off=.37*s+(r.width<360?32:42),knobX=Math.max(27,view.mid-off-58)
      for(const d of [-1,1]){
        const mine=parts.map((q,i)=>[q,marks[i]]).filter(([q])=>q.side===d)
        spread(mine.map(([q])=>view.local-q.at*g.y*s),Math.min(48,(view.local-34)/6),24,view.local-6).forEach((y,i)=>move(mine[i][1],view.mid+d*off,y))
      }
      const y=view.local-statures[get('tall')]/100*s
      move(tall.el,knobX,y);Object.assign(rule.style,{left:knobX+'px',top:y+'px',width:view.mid-knobX+'px'})
      Object.assign(track.style,{left:view.mid+'px',top:view.local+13+'px'})
      mass.el.style.left=32+get('mass')/(masses.length-1)*(track.clientWidth-64)+'px'
      ringAt()
    }
    stale=false
  }
  const again=()=>{stale=true}
  addEventListener('resize',again,{signal:stop.signal})
  const watch=new ResizeObserver(again);watch.observe(place)

  // --- the pointer on the figure: a drag turns it, a click changes what is under it
  let down=null
  const under2=e=>{if(!view)return null;const g=grown();return partAt((e.clientX-view.x)/view.scale/g.x,(view.foot-e.clientY)/view.scale/g.y)}
  place.onpointerdown=e=>{if(e.button||!e.isPrimary||e.target.closest('button'))return;down={x:e.clientX,last:e.clientX,moved:false};place.setPointerCapture(e.pointerId)}
  place.onpointermove=e=>{
    if(down){
      if(Math.abs(e.clientX-down.x)>6)down.moved=true
      if(down.moved){turn+=(e.clientX-down.last)*.015;goal=turn}
      down.last=e.clientX
    }else if(mode==='booth'&&e.pointerType==='mouse'){
      const id=e.target.closest('button')?null:under2(e),q=parts.find(o=>o.id===id)||null
      if(!e.target.closest('.mark')&&q!==hover){hover=q;ringAt()}
      place.classList.toggle('over',!!q)
    }
  }
  place.onpointerup=e=>{
    const d=down;down=null
    if(!d||d.moved||mode!=='booth')return
    const q=parts.find(o=>o.id===under2(e))
    if(q){choose(q);step(1);marks[parts.indexOf(q)].focus({preventScroll:true})}
  }
  place.onpointercancel=()=>{down=null}

  // --- the three scenes: 'back', 'booth' and 'card'
  function show(to){
    mode=form.dataset.scene=to;hover=null;stale=true
    place.inert=to!=='booth'&&to!=='back';bar.inert=to!=='booth'
    if(to!=='back'&&!curtain)curtain=wall(stage)
    if(curtain)curtain.visible=to!=='back'
    ride.visible=to==='back' // it would stand half in the wall
    if(to==='booth'){fill();draw();marks[parts.indexOf(part)].focus({preventScroll:true})}
    if(to==='back'){hello.querySelector('h1').textContent=clean(input.value)+'!';goal=0;go.focus({preventScroll:true})}
    if(to==='card'){draw();input.focus({preventScroll:true});input.select()}
  }
  // The picture is taken in the next frame (drawn below), behind the flash. The licence does not wait for it: while the
  // city is still being built a frame can take a second, and the name can be written meanwhile.
  function shoot(){
    if(photo)return
    flash.classList.remove('on');void flash.offsetWidth;flash.classList.add('on')
    if(!curtain)curtain=wall(stage)
    curtain.visible=true;ride.visible=false;photo={}
    setTimeout(()=>{if(!stop.signal.aborted)show('card')},150)
  }
  form.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    if(form.classList.contains('places'))places(false)
    else if(mode==='card')show(kind==='back'&&!kept?'back':'booth')
    else if(mode==='booth'&&kind==='back')quick.click()
  },{signal:stop.signal})
  show(kind==='back'?'back':'booth')

  let last=0
  return {
    // B2040: the page was loaded again from the settings: the look, the name and the place it was left at (join-draft.js).
    resume({scene,fields:was}){
      kept=look();filled(form,was);tell('shoes')
      if(scene==='card')shoot();else if(scene==='booth'||scene==='back'&&kind==='back')show(scene)
    },
    // The camera and the figure's turn for this frame.
    frame(now){
      if(stale||!view)layout()
      const dt=Math.min(.1,(now-last)/1000);last=now
      turn=calm()?goal:turn+(goal-turn)*(1-Math.exp(-dt*7))
      const o=actor(),W=innerWidth,H=innerHeight,a=p.a,d=photo?2.4:view.d
      camera.position.set(p.x+d*Math.sin(a),p.y+eye,p.z+d*Math.cos(a));camera.rotation.set(0,a,0,'YXZ')
      o.rotation.y=a+Math.PI-.24+(photo?0:turn+.055*Math.sin(now*.001))
      if(curtain){
        const s=(d+behind)/d
        curtain.position.set(p.x-behind*Math.sin(a),p.y+eye*(1-s),p.z-behind*Math.cos(a));curtain.rotation.y=a;curtain.scale.set(s,s,1)
      }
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
      photo=null
    },
    close(){stop.abort();watch.disconnect();document.body.classList.remove('booth')}
  }
}
