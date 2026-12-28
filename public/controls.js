// B1076: the H panel. A keyboard where every bound key shows its word and, on hover or tap,
// everything it does; below it the same table (controls-data.js) as a grouped list. On a phone
// the touch controls come first and the keyboard folds away.
import {groups,bindings,touch,keyName,byKey} from './controls-data.js'
import {guide} from './pad-street-rules.js'
import {pad} from './rumble.js'
import {panel} from './pad-panel.js'
import {scheme,logical,physical} from './key-scheme-rules.js' // B1174: the keys as the player has them

// Main block of a QWERTY keyboard: [code, cap, width in key units]; every row is 15 units.
const rows=[
  [['Escape','Esc',1],['Backquote','ˇ',1],...'1234567890'.split('').map(d=>['Digit'+d,d,1]),['Minus','−',1],['Equal','+',1],['Delete','Del',1]],
  [['Tab','Tab',1.5],...'QWERTYUIOP'.split('').map(c=>['Key'+c,c,1]),['BracketLeft','[',1],['BracketRight',']',1],['Backslash','\\',1.5]],
  [['CapsLock','Caps',1.75],...'ASDFGHJKL'.split('').map(c=>['Key'+c,c,1]),['Semicolon','Ö',1],['Quote','Ä',1],['Enter','Enter',2.25]],
  [['Shift','Shift',2.25],...'ZXCVBNM'.split('').map(c=>['Key'+c,c,1]),['Comma',',',1],['Period','.',1],['Slash','-',1],['Shift','Shift',2.75]],
  [['Control','Ctrl',1.5],['Alt','Alt',1.5],['Space','Space',6.5],['AltRight','AltGr',1.5],['ArrowLeft','←',1],['arrows','',1],['ArrowRight','→',1],['ControlRight','Ctrl',1]]
]
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
const color=name=>groups.find(g=>g.name===name)?.color||'#9fb0c8'
export const isTouch=()=>matchMedia('(hover:none) and (pointer:coarse)').matches||innerWidth<700

function chips(keys){
  const box=el('span','chips')
  // Runs of digits read better as 1–4 than as four chips.
  const out=[]
  for(const k0 of keys){
    const k=physical(scheme.map,k0)||k0,d=/^Digit(\d)$/.exec(k),last=out.at(-1)
    if(d&&last?.d!=null&&+d[1]===last.to+1)last.to=+d[1]
    else out.push(d?{d:+d[1],to:+d[1]}:{k})
  }
  for(const o of out)box.append(el('kbd',null,o.k?keyName(o.k):o.d===o.to?String(o.d):o.d+'–'+o.to))
  return box
}
function row(b){
  const li=el('li')
  li.append(chips(b.keys),el('span','what',b.text))
  if(b.where)li.querySelector('.what').prepend(el('span','where',b.where))
  return li
}
function keyboard(info){
  const map=byKey(),board=el('div','kb'),tip=el('p','kbTip','Vii hiir klahvile või puuduta seda, et näha, mida see teeb.')
  tip.setAttribute('aria-live','polite')
  const say=(code,cap)=>{
    const e=map.get(logical(scheme.map,code));tip.replaceChildren()
    if(!e)return tip.append(el('b',null,cap),' · pole kasutusel')
    tip.append(el('b',null,cap))
    const spots=e.list.filter(b=>b.spot),rest=e.list.filter(b=>!b.spot)
    for(const b of rest){const s=el('span');s.append(el('span','where',b.where),' '+b.text);tip.append(s)}
    if(spots.length)tip.append(el('span',null,'Ja veel '+spots.length+' kohas, vaata „E kohtades”.'))
  }
  for(const r of rows){
    const line=el('div','kbRow')
    for(const [code,cap,wide] of r){
      if(code==='arrows'){
        const col=el('div','kbCol');col.style.flex=wide
        for(const [c,t] of [['ArrowUp','↑'],['ArrowDown','↓']])col.append(cap_(c,t,1,true))
        line.append(col);continue
      }
      line.append(cap_(code,cap,wide))
    }
    board.append(line)
  }
  function cap_(code,cap,wide,half){
    const e=map.get(logical(scheme.map,code)),k=el('button','key'+(e?' on':'')+(half?' half':'')+(scheme.map[code]?' moved':''))
    k.type='button';k.style.flex=wide;k.dataset.code=code
    k.append(el('b',null,cap))
    if(e){k.append(el('small',null,e.short||'…'));k.style.setProperty('--c',color(e.group||e.list[0].group))}
    k.setAttribute('aria-label',cap+(e?': '+(e.short||e.list[0].text):''))
    const show=()=>{for(const o of board.querySelectorAll('.key.sel'))o.classList.remove('sel');k.classList.add('sel');say(code,cap)}
    k.onmouseenter=show;k.onfocus=show;k.onclick=show
    return k
  }
  const legend=el('p','kbLegend')
  for(const g of groups){const s=el('span',null,g.name);s.style.setProperty('--c',g.color);legend.append(s)}
  info.append(board,tip,legend)
}
function touchList(){
  const ul=el('ul','ctlList touchList')
  for(const [k,t] of touch){const li=el('li');li.append(el('b',null,k),el('span','what',t));ul.append(li)}
  return ul
}
// The game controller, by what one is doing (Xbox and PlayStation marks).
function padList(){
  const box=el('div','ctlGroups')
  guide().forEach(([name,rows],i)=>{
    const s=el('section','ctlGroup'),ul=el('ul','ctlList');s.style.setProperty('--c',groups[i%groups.length].color)
    for(const [k,t] of rows){const li=el('li');li.append(el('b',null,k),el('span','what',t));ul.append(li)}
    s.append(el('h3',null,name),ul);box.append(s)
  })
  return box
}
// B2140: the picture with what each button does now, then the list, both by the player's own order.
function padSection(){
  let list=padList()
  return [panel(pad,()=>{const n=padList();list.replaceWith(n);list=n}),list]
}
// Builds the panel into box; the music slider (#musicVolume), #roofSong and #controlsSettings
// are filled by hud.js, rooftops.js and hitfx.js.
export function controls(box){
  box.id='controls'
  const phone=isTouch()
  const settings=el('div');settings.id='controlsSettings'
  settings.innerHTML='<p class="volume"><label>Muusika helitugevus <input type="range" id="musicVolume" min="0" max="100" step="5"> <output></output></label></p><p id="roofSong" lang="et"></p>'
  const sect=(title,open)=>{const d=el('details','ctlSect');d.open=open;d.append(el('summary',null,title));return d}
  const g=sect('Mängupuldiga',pad.on);g.classList.add('ctlPad');g.append(...padSection())
  const kb=sect('Klaviatuur',!phone&&!pad.on);kb.classList.add('ctlKeyboard');keyboard(kb)
  const t=sect('Puuteekraanil',phone);t.append(touchList())
  const list=lists()
  const note=el('p','ctlNote','Sõbrad: avage sama serveri aadress. Minimängud ootavad värviliste markerite juures, need on ka kaardil. Helmi Neoon esineb Ööklubis Madhouse Raplas iga tund :45.')
  box.append(settings,...(pad.on?[g]:[]),...(phone?[t,kb]:[kb]),list,...(phone?[]:[t]),...(pad.on?[]:[g]),note)
}
function lists(){
  const list=el('div','ctlGroups')
  for(const g of groups){
    const items=bindings.filter(b=>b.group===g.name&&!b.spot);if(!items.length)continue
    const s=el('section','ctlGroup');s.style.setProperty('--c',g.color)
    const ul=el('ul','ctlList');for(const b of items)ul.append(row(b))
    s.append(el('h3',null,g.name),ul);list.append(s)
  }
  const spots=el('section','ctlGroup ctlSpots');spots.style.setProperty('--c',color('Sõidukid'))
  const ul=el('ul','ctlList');for(const b of bindings.filter(b=>b.spot))ul.append(row(b))
  spots.append(el('h3',null,'E kohtades'),ul);list.append(spots)
  return list
}
// B1174: after the key scheme changes, the keyboard and the lists of the open panel are drawn again.
export function redraw(){
  const box=document.getElementById('controls'),kb=box?.querySelector('.ctlKeyboard')
  if(!kb)return
  kb.replaceChildren(kb.querySelector('summary'));keyboard(kb)
  box.querySelector('.ctlGroups')?.replaceWith(lists())
}
