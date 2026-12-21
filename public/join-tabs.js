import {groups,stepped,firstTab,kindOf,swatches,hex,iconOf} from './join-tabs-rules.js'

// B1649: puts the join screen's look choices on tabs (join-tabs-rules.js), one group at a time. B1655: each list is
// shown as what it is: colours as swatches, two or three choices as a switch, height and weight as a slider, the
// rest as a row of picture cards. The selects stay in the form, hidden, and keep their names, so join.js reads,
// changes and saves them as before; a pick sets the select and sends change, and every change redraws the pickers
// (join.js and hair.js set some selects without an event: the man/woman defaults, the outfit presets).
export function joinTabs(form){
  const grid=form.querySelector('#appearance')
  if(!grid||grid.querySelector('[role=tablist]'))return
  const holder=name=>name==='character'?form.querySelector('fieldset')
    :name==='hairColor'?grid.querySelector('.dyes'):form.elements[name]?.closest('label')
  const bar=document.createElement('div')
  bar.className='tabs';bar.setAttribute('role','tablist');bar.setAttribute('aria-label','Välimus')
  const tabs=[],panels=[],pickers=[]
  for(const g of groups){
    const tab=document.createElement('button'),panel=document.createElement('div')
    tab.type='button';tab.id='tab-'+g.id;tab.dataset.tab=g.id
    tab.innerHTML='<i aria-hidden="true"></i><span></span>';tab.firstChild.textContent=g.icon;tab.lastChild.textContent=g.name
    tab.setAttribute('role','tab');tab.setAttribute('aria-controls','look-'+g.id)
    panel.id='look-'+g.id;panel.className='panel';panel.dataset.tab=g.id
    panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id)
    for(const name of g.fields){
      const el=holder(name)
      if(!el)continue
      if(el.tagName==='LABEL'){const p=picker(form,el);if(p)pickers.push(p)}
      panel.append(el)
    }
    tabs.push(tab);panels.push(panel);bar.append(tab)
  }
  grid.replaceChildren(bar,...panels)
  const show=id=>{
    for(const t of tabs){const on=t.dataset.tab===id;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1}
    for(const p of panels)p.hidden=p.dataset.tab!==id
    try{localStorage.setItem('joinTab',id)}catch{}
  }
  let kept=null
  try{kept=localStorage.getItem('joinTab')}catch{}
  show(firstTab(kept))
  bar.addEventListener('click',e=>{const t=e.target.closest('[role=tab]');if(t)show(t.dataset.tab)})
  bar.addEventListener('keydown',e=>{
    const by=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
    if(!by)return
    const at=tabs.findIndex(t=>t.getAttribute('aria-selected')==='true'),next=tabs[stepped(at,tabs.length,by)]
    show(next.dataset.tab);next.focus();e.preventDefault()
  })
  const redraw=()=>{for(const p of pickers)p()}
  form.addEventListener('change',()=>setTimeout(redraw))
  redraw()
}
// The jacket colour chosen now, for the clothes swatch that means "as the jacket".
const jacket=form=>form.querySelector('fieldset :checked')?.parentElement.style.getPropertyValue('--swatch')||'#ffbc18'
function pick(select,i){
  if(select.selectedIndex===i)return
  select.selectedIndex=i;select.dispatchEvent(new Event('change',{bubbles:true}))
}
// The control for one select's label; returns its redraw.
function picker(form,label){
  const select=label.querySelector('select'),name=select.name,kind=kindOf(name),title=label.firstChild.textContent.trim()
  label.classList.add('pick',kind);select.hidden=true;select.tabIndex=-1
  const head=document.createElement('span');head.className='head'
  const text=document.createElement('b');text.textContent=title
  const now=document.createElement('span');now.className='val'
  head.append(text,now);label.firstChild.replaceWith(head)
  if(kind==='slider'){
    const range=document.createElement('input')
    range.type='range';range.min=0;range.max=select.options.length-1;range.step=1;range.setAttribute('aria-label',title)
    range.oninput=()=>{pick(select,+range.value);now.textContent=select.options[select.selectedIndex].text}
    label.append(range)
    return ()=>{range.value=select.selectedIndex;now.textContent=select.options[select.selectedIndex]?.text||''}
  }
  // A row of buttons, one per option: cards, a switch or swatches.
  const row=document.createElement('span');row.className='row';row.setAttribute('role','radiogroup');row.setAttribute('aria-label',title)
  const colors=kind==='swatch'?swatches(name):[]
  const buttons=[...select.options].map((o,i)=>{
    const b=document.createElement('button')
    b.type='button';b.setAttribute('role','radio');b.title=o.text
    if(kind==='swatch'){b.setAttribute('aria-label',o.text);if(colors[i]!=null)b.style.background=hex(colors[i]);else b.classList.add('own')}
    else{b.innerHTML='<i aria-hidden="true"></i><span></span>';b.firstChild.textContent=iconOf(o.text);b.lastChild.textContent=o.text}
    b.onclick=()=>pick(select,i)
    row.append(b);return b
  })
  // Arrow keys move along the row, as a radio group does.
  row.addEventListener('keydown',e=>{
    const by=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
    if(!by)return
    const i=stepped(select.selectedIndex,buttons.length,by);pick(select,i);buttons[i].focus();e.preventDefault()
  })
  label.append(row)
  return ()=>{
    const at=select.selectedIndex
    for(const [i,b] of buttons.entries()){b.setAttribute('aria-checked',i===at);b.tabIndex=i===at?0:-1}
    if(kind==='swatch')for(const b of buttons)if(b.classList.contains('own'))b.style.background=jacket(form)
    now.textContent=kind==='swatch'||kind==='cards'?select.options[at]?.text||'':''
    // The chosen card in view along its row (not scrollIntoView, which would scroll the form too).
    const c=buttons[at];if(kind==='cards'&&c&&row.clientWidth)row.scrollLeft=c.offsetLeft-(row.clientWidth-c.offsetWidth)/2
  }
}
