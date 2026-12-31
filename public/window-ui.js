// B2050: the shared parts of every window outside the phone (docs/ui.md, direction A "Linn on menüü"): one frame that slides in
// beside the city, tabs, and lines with the name at the left and the choice at the right. Styled only by window.css; a window
// brings its data and its words, and no buttons, colours, corners or text sizes of its own.
// Keys: up and down between the lines, left and right change the one in focus, Q and E the tab, Esc shuts. On a controller
// (gamepad.js) the same with the D-pad, LB and RB, and ○; it asks win.tab() and turnBy() here.
import {el} from './phone-ui.js'
import {next,step,whole} from './window-ui-rules.js'

const button=(cls,fn,...kids)=>{const b=el('button',cls,...kids);b.type='button';b.onclick=fn;return b}

// ---- Lines. Each is an element with .control (what takes the focus), .set(value) and .value.
// name: at the left; help: one sentence, shown at the bottom of the window while the line has the focus; off: why it cannot be
// changed now: the line stays, goes quiet and says so itself.
let ids=0
function line(name,control,value,{help='',off=''}={}){
  const n=el('span','win-name',name),e=el('div','win-row',n,value);n.id='win-n'+ids++
  control.setAttribute('aria-labelledby',n.id)
  e.control=control;e.dataset.help=help
  if(off){e.classList.add('off');const why=el('small','',whole(off));why.id=n.id+'w';control.setAttribute('aria-disabled','true');control.setAttribute('aria-describedby',why.id);e.append(why)}
  // A press anywhere on the line is a press on its control.
  e.addEventListener('click',ev=>{if(!value.contains(ev.target))control.focus()})
  return e
}
const arrow=(way,fn)=>{const a=el('span','win-arrow',way<0?'‹':'›');a.setAttribute('aria-hidden','true');a.onclick=ev=>{ev.stopPropagation();fn()};return a}
// One of a few: items [[value,text]…]. A press takes the next, the arrows beside it the last and the next.
export function choice(name,items,value,pick,o={}){
  const said=el('b',''),b=button('win-value',()=>turn(1),said),off=!!o.off
  let at=Math.max(0,items.findIndex(i=>i[0]===value)),e
  const show=()=>{said.textContent=items[at]?.[1]??'';b.setAttribute('aria-valuetext',said.textContent);b.setAttribute('aria-valuenow',at)}
  const turn=by=>{if(off||items.length<2)return;at=next(at,by,items.length);show();pick(items[at][0])}
  b.setAttribute('role','spinbutton');b.setAttribute('aria-valuemin',0);b.setAttribute('aria-valuemax',Math.max(0,items.length-1));b.turnBy=turn
  const go=by=>()=>{b.focus();turn(by)}
  e=line(name,b,el('div','win-val',arrow(-1,go(-1)),b,arrow(1,go(1))),o)
  e.set=v=>{const i=items.findIndex(i=>i[0]===v);if(i>=0){at=i;show()}};Object.defineProperty(e,'value',{get:()=>items[at]?.[0]})
  show();return e
}
// A form's own fields (labels with a select, a row of colours as radios) as lines: the form keeps the answers and hears its
// change; the fields go out of sight. tint(field name, index): the colour beside the word, or nothing.
export function formLines(form,box,tint=()=>''){
  const all=[],put=(name,words,at,to,field)=>{const e=choice(name,words.map((w,i)=>[i,w]),at(),to);all.push([e,at,field]);return e}
  for(const e of [...box.children]){
    const s=e.querySelector('select'),dots=[...e.querySelectorAll('input[type=radio]')],heard=t=>t.dispatchEvent(new Event('change',{bubbles:true}))
    if(!s&&!dots.length)continue
    const name=(s?e.firstChild.textContent:e.querySelector('span').textContent).trim()
    e.before(s?put(name,[...s.options].map(o=>o.text),()=>s.selectedIndex,i=>{s.selectedIndex=i;heard(s)},s.name)
      :put(name,dots.map(d=>d.title||d.getAttribute('aria-label')),()=>dots.findIndex(d=>d.checked),i=>{dots[i].checked=true;heard(dots[i])},dots[0].name))
    e.hidden=true
  }
  const show=()=>{for(const [e,at,field] of all){e.set(at());const c=tint(field,at());e.control.classList.toggle('dyed',!!c);if(c)e.control.style.setProperty('--c',c)}}
  form.addEventListener('change',show);show();return all.map(a=>a[0])
}
// On or off. The word says it too, so it is not told by colour alone.
export function toggle(name,on,pick,o={}){
  const said=el('b',''),b=button('win-switch',()=>turn(),el('i',''),said),off=!!o.off
  const show=()=>{b.setAttribute('aria-checked',String(on));said.textContent=on?'Sees':'Väljas'}
  const turn=by=>{const to=by?by>0:!on;if(off||to===on)return;on=to;show();pick(on)}
  b.setAttribute('role','switch');b.turnBy=turn
  const e=line(name,b,el('div','win-val',b),o);e.set=v=>{on=!!v;show()};Object.defineProperty(e,'value',{get:()=>on})
  show();return e
}
// A number between two ends. o: {min,max,step,unit}
export function slider(name,value,pick,{min=0,max=100,step:by=1,unit=' %',...o}={}){
  const i=el('input','win-slider'),out=el('output','')
  Object.assign(i,{type:'range',min,max,step:by});i.value=value;i.disabled=!!o.off
  const show=()=>{out.textContent=i.value+unit;i.style.setProperty('--k',(i.value-min)/(max-min||1)*100+'%');i.setAttribute('aria-valuetext',out.textContent)}
  i.oninput=()=>{show();pick(+i.value)}
  const e=line(name,i,el('div','win-val',i,out),o);e.set=v=>{i.value=v;show()};Object.defineProperty(e,'value',{get:()=>+i.value})
  show();return e
}
// A line that does or opens something; value: what stands there now (a key, a price). whole: a press anywhere on it does it.
export function entry(name,value,fn,o={}){
  const said=el('b','',value),b=button('win-value',()=>{if(!o.off)fn(e)},said),e=line(name,b,el('div','win-val',b),o)
  if(o.whole){e.classList.add('whole');e.addEventListener('click',ev=>{if(!b.contains(ev.target))b.click()})}
  e.set=v=>{said.textContent=v};Object.defineProperty(e,'value',{get:()=>said.textContent})
  return e
}
// A line that only tells.
export function fact(name,value,help=''){const e=el('div','win-row still',el('span','win-name',name),el('b','win-said',value));e.dataset.help=help;return e}
// A line that shows how much there is of something now (B2205: how loud the microphone is): set(0 to 1, the word beside the bar).
export function meter(name,word=''){
  const i=el('i',''),said=el('b','',word),e=el('div','win-row still',el('span','win-name',name),el('div','win-val win-meter',i,said))
  i.append(el('i',''));e.set=(v,word)=>{i.firstChild.style.transform='scaleX('+Math.max(0,Math.min(1,v)).toFixed(2)+')';if(said.textContent!==word)said.textContent=word}
  e.set(0,word);return e
}

// A colour of one's own (B2068): the line opens the computer's or the phone's own choice of colours.
export function colour(name,value,pick,o={}){
  const i=el('input','win-colour');i.type='color';i.value=value
  i.oninput=()=>pick(i.value,false);i.onchange=()=>pick(i.value,true)
  const e=line(name,i,el('div','win-val',i),o);e.set=v=>{i.value=v};Object.defineProperty(e,'value',{get:()=>i.value})
  return e
}

// ---- Between and under the lines.
// B2068: a list too long for lines: a search, the kinds as one row of words, and what is found as pictures with their names.
export function search(words,value,type){
  const i=el('input','win-search');Object.assign(i,{type:'search',placeholder:words,value,autocomplete:'off',enterKeyHint:'search'});i.setAttribute('aria-label',words)
  i.oninput=()=>type(i.value)
  // The arrow down leaves the field for what was found; Esc empties it first.
  i.addEventListener('keydown',e=>{
    if(e.code==='ArrowDown'||e.code==='Enter'){const b=i.closest('.win-body')?.querySelector('.win-tile,.win-row .win-value');if(b){b.focus();e.preventDefault();e.stopPropagation()}}
    else if(e.code==='Escape'&&i.value){i.value='';type('');e.preventDefault();e.stopPropagation()}
  })
  return i
}
export function words(items,value,pick){
  const row=el('div','win-words')
  row.append(...items.map(([v,text])=>{const b=button('',()=>{for(const c of row.children)c.setAttribute('aria-pressed',String(c===b));pick(v)},text);b.setAttribute('aria-pressed',String(v===value));return b}))
  // In a low or narrow window the row is one line that scrolls sideways: a wheel moves it, and the word chosen is in sight.
  row.addEventListener('wheel',e=>{if(row.scrollWidth<=row.clientWidth||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;const was=row.scrollLeft;row.scrollLeft+=e.deltaY;if(row.scrollLeft!==was)e.preventDefault()},{passive:false})
  requestAnimationFrame(()=>{const b=row.querySelector('[aria-pressed=true]');if(b&&b.offsetLeft+b.offsetWidth>row.offsetLeft+row.clientWidth)row.scrollLeft=b.offsetLeft-row.offsetLeft-20})
  return row
}
// Words of one's own: placeholder, type(text); long: how many signs, rows: how high.
export function writing(words,type,{long=200,rows=4}={}){
  const t=el('textarea','win-search win-text');Object.assign(t,{placeholder:words,maxLength:long,rows});t.oninput=()=>type(t.value);return t
}
// list: [{name, image (an address or a canvas), note, on, fn}…]; on: the one there is now; wide: photographs, larger and 8:5
export function tiles(list,{wide=false}={}){
  const grid=el('div','win-tiles'+(wide?' wide':''))
  grid.append(...list.map(({name,image,note:said,on,fn})=>{
    const i=typeof image==='string'?Object.assign(el('img',''),{src:image,alt:'',width:96,height:96,loading:'lazy',decoding:'async'}):image
    const b=button('win-tile',fn,i,el('span','',name),said?el('small','',said):'');if(on!==undefined)b.setAttribute('aria-pressed',String(on));return b
  }))
  return grid
}
export const heading=text=>el('h3','win-h',text)
export const note=text=>el('p','win-note',whole(text))
// kind: 'go' (the one main button of a window), '' and 'bad' (takes something away).
export const action=(text,fn,kind='')=>button('win-btn '+kind,fn,text)
export const actions=(...kids)=>el('div','win-actions',...kids)

// ---- The frame. {title, tabs:[[id,name]…], tab, draw(id): the kids of that tab, onTab(id), onShut(), small, id}
// small: as high as what is in it (a question, a short list); else from the top to the bottom. The city stays in sight beside it.
// stay: a window that cannot be shut (the welcome screen, B2164): no ×, the page beside it can be used, and Esc calls stay().
// locked: one that does not shut and lies over a game that stands still. key: the key that presses what has the focus, where
// it is the one that opened the window.
// Returns the dialog with win {body, title(text), open(), shut(), tab(by), go(id), row(by), draw(), help(text), at}.
export function windowFrame({title,tabs=[],tab=tabs[0]?.[0],draw,onTab,onShut,small=false,stay=null,locked=false,key='',id}){
  const d=el('dialog','win'+(small?' small':'')),body=el('div','win-body'),help=el('p','win-help'),bar=el('div','win-tabs'),h=el('h2','',title)
  if(id)d.id=id
  h.id='win-t'+ids++;d.setAttribute('aria-labelledby',h.id);d.lang='et';bar.setAttribute('role','tablist');help.setAttribute('aria-live','polite')
  const close=button('win-close',()=>d.close(),'×');close.setAttribute('aria-label','Sulge')
  const heads=tabs.map(([k,name])=>{const b=button('',()=>win.go(k),name);b.setAttribute('role','tab');b.dataset.tab=k;return b});bar.append(...heads)
  const slab=el('div','win-slab',h,tabs.length>1&&bar,body,help)
  const held=!!stay||locked;d.append(slab);if(!held)d.append(close)
  const rows=()=>[...body.querySelectorAll('.win-row:not(.still)')].map(r=>r.control).filter(c=>c&&c.getClientRects().length)
  const area=stay?slab:body // the welcome screen has its buttons under the lines (join-booth.js)
  const others=()=>[...area.querySelectorAll('button,input,select,textarea,a[href],summary')].some(e=>!e.closest('.win-row')&&!e.disabled&&e.getClientRects().length)
  const win=d.win={body,at:tab,pages:tabs.length>1,
    title(text){h.textContent=text},
    help(text=''){help.textContent=whole(text)},
    // Made anew with the focus in it, the focus stays on the same place.
    draw(){
      const spot=()=>[...body.querySelectorAll('button,input,select,textarea,a[href]')],at=d.open?spot().indexOf(document.activeElement):-1
      body.replaceChildren(...(draw?draw(win.at):[]).filter(Boolean));for(const b of heads){const on=b.dataset.tab===win.at;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1}
      win.help();if(at>=0)(spot()[at]||spot().at(-1))?.focus({preventScroll:true})
    },
    go(k){if(k===win.at||!tabs.some(t=>t[0]===k))return;win.at=k;win.draw();body.scrollTop=0;onTab?.(k);if(d.open)win.first()},
    tab(by){if(tabs.length<2)return false;win.go(tabs[next(tabs.findIndex(t=>t[0]===win.at),by,tabs.length)][0]);return true},
    // A finger or a controller starts at the first picture: in a search the phone would put up its keys.
    first(){(rows()[0]||document.body.matches('.touch,.padmenu')&&body.querySelector('.win-tile')||body.querySelector('button,input,select,a[href]')||close).focus({preventScroll:true})},
    // One line up or down, round at the ends; false when the focus is on something else, or leaves the lines for it.
    row(by){
      const list=rows(),i=list.indexOf(document.activeElement);if(i<0)return false
      const to=step(i,by,list.length,others());if(to<0)return false
      list[to].focus();list[to].closest('.win-row').scrollIntoView?.({block:'nearest'});return true
    },
    open(){if(d.open)return;if(!d.isConnected)document.body.append(d);win.draw();stay?d.show():d.showModal();win.first()},
    shut(){if(d.open)d.close()}}
  body.addEventListener('focusin',e=>win.help(e.target.closest('.win-row')?.dataset.help))
  // Beside the slab is the city: a press there shuts the window.
  d.addEventListener('pointerdown',e=>{if(e.target===d&&!held)d.close()})
  if(held)d.addEventListener('cancel',e=>e.preventDefault())
  d.addEventListener('close',()=>onShut?.())
  d.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const a=document.activeElement,types=a?.matches?.('input:not([type=range]),textarea,select')
    if(types)return e.stopPropagation()
    const way={ArrowUp:-1,ArrowDown:1}[e.code],side={ArrowLeft:-1,ArrowRight:1}[e.code],page={KeyQ:-1,KeyE:1}[e.code]
    let done=false
    if(held&&e.code==='Escape'){stay?.();done=true}
    if(key&&e.code===key){if(!e.repeat&&area.contains(a)&&a.matches('button'))a.click();done=true}
    if(way)done=win.row(way)
    if((way&&!done||side&&a?.matches('.win-btn,.win-tile,.win-words button,section button')&&!a.closest('.win-row'))&&area.contains(a)){ // buttons under the lines, and between them
      const all=[...area.querySelectorAll('button,input,select,textarea,a[href],summary')].filter(e=>!e.disabled&&e.getClientRects().length)
      // Among pictures up and down go by rows.
      const row=way&&a.matches('.win-tile')?[...a.parentNode.children].filter(q=>q.offsetTop===a.parentNode.firstChild.offsetTop).length:1,i=all.indexOf(a)
      const to=row>1?all[i+way*row]||(way>0?all.at(-1):all[i-1]):all[next(i,way||side,all.length)];to?.focus();done=!!to
    }
    if(!done){
      if(side&&a?.getAttribute('role')==='tab')done=win.tab(side)
      else if(side&&a?.turnBy){a.turnBy(side);done=true}
      else if(page)done=!e.repeat&&win.tab(page)
    }
    if(done)e.preventDefault()
    if(done||side||way||['Enter','Space'].includes(e.code))e.stopPropagation() // the game does not hear it
  })
  return d
}
