import {groups,stepped,firstTab} from './join-tabs-rules.js'

// B1649: puts the join screen's look choices on tabs (join-tabs-rules.js) and gives every list ‹ › buttons, so a
// choice is a tap and the next one shows on the character at once. The selects stay (a tap on the value still opens
// the full list) and keep their names, so join.js reads and saves them as before. Call after the fields are filled.
export function joinTabs(form){
  const grid=form.querySelector('#appearance')
  if(!grid||grid.querySelector('[role=tablist]'))return
  const holder=name=>name==='character'?form.querySelector('fieldset')
    :name==='hairColor'?grid.querySelector('.dyes'):form.elements[name]?.closest('label')
  const bar=document.createElement('div')
  bar.className='tabs';bar.setAttribute('role','tablist');bar.setAttribute('aria-label','Välimus')
  const tabs=[],panels=[]
  for(const g of groups){
    const tab=document.createElement('button'),panel=document.createElement('div')
    tab.type='button';tab.id='tab-'+g.id;tab.textContent=g.name;tab.dataset.tab=g.id
    tab.setAttribute('role','tab');tab.setAttribute('aria-controls','look-'+g.id)
    panel.id='look-'+g.id;panel.className='panel';panel.dataset.tab=g.id
    panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id)
    for(const name of g.fields){
      const el=holder(name)
      if(!el)continue
      if(el.tagName==='LABEL')stepper(el)
      if(name==='preset'||name==='character'||name==='hairColor')el.classList.add('wide')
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
  // Arrow keys move between the tabs, as a tab list does.
  bar.addEventListener('keydown',e=>{
    const by=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
    if(!by)return
    const at=tabs.findIndex(t=>t.getAttribute('aria-selected')==='true'),next=tabs[stepped(at,tabs.length,by)]
    show(next.dataset.tab);next.focus();e.preventDefault()
  })
}
// ‹ select › in place of the bare select; a step sends change like a pick from the list.
function stepper(label){
  const select=label.querySelector('select'),row=document.createElement('span')
  row.className='step'
  const arrow=(by,text,name)=>{
    const b=document.createElement('button')
    b.type='button';b.textContent=text;b.setAttribute('aria-label',name+' '+label.firstChild.textContent.trim())
    b.onclick=()=>{select.selectedIndex=stepped(select.selectedIndex,select.options.length,by);select.dispatchEvent(new Event('change',{bubbles:true}))}
    return b
  }
  select.replaceWith(row)
  row.append(arrow(-1,'‹','Eelmine'),select,arrow(1,'›','Järgmine'))
}
