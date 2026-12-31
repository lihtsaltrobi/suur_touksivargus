// B1982: writing with a game controller, for a TV or a console without a keyboard: letters in a window of its own. The pad
// moves over them as over any menu (join-pad.js, gamepad.js); its other buttons have a thing each here (quick).
import {B,mark as name} from './pad-buttons.js'
import {el} from './phone-ui.js'
import {windowFrame,action} from './window-ui.js'
import {ROWS,WRITES,typed,erased,letters} from './pad-write-rules.js'

let box=null,field=null,big=true,end=null,sent=false
const grid=()=>box.querySelector('.keys')
const show=()=>{
  box.querySelector('output').textContent=field.value||' '
  for(const b of grid().children)b.textContent=letters(b.dataset.key,big)
}
function put(value){
  if(value===null)return
  field.value=value;big=letters(value)
  field.dispatchEvent(new Event('input',{bubbles:true}));show()
}
// B2140: a field for a number takes figures only: anything else would empty it.
const figures=()=>field.type==='number'||field.inputMode==='numeric'
const add=c=>figures()&&!/\d/.test(c)?null:put(typed(field.value,c,field.maxLength))
const acts={big(){big=!big;show()},space:()=>add(' '),erase:()=>put(erased(field.value)),done(){sent=true;box.close()},shut(){box.close()}}
const key=(name,text,fn)=>{const b=action(text,fn);b.className='key';b.dataset[name]=name==='key'?text:'';return b}
const act=(text,name)=>{const b=key('act',text,()=>acts[name]());b.dataset.act=name;return b}
function build(){
  const out=el('output',''),keys=el('div','keys',...[...ROWS.join('')].map(c=>{const b=key('key',c,()=>add(b.textContent));return b}))
  const row=el('div','acts',act('Aa','big'),act('Tühik','space'),act('Kustuta','erase'),act('Valmis','done'))
  box=windowFrame({id:'padwrite',title:'',small:true,draw:()=>[out,keys,row]})
  box.addEventListener('close',()=>{
    const f=field,after=end,go=sent;field=end=null;sent=false;if(!f?.isConnected)return
    f.dispatchEvent(new Event('change',{bubbles:true}));f.focus()
    if(after)after(go)
    // B2140: where Enter is what searches or sends, Valmis (☰) is that too.
    else if(go&&(f.type==='search'||/^(send|search|go)$/.test(f.enterKeyHint||'')))f.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true,cancelable:true}))
  })
}
const named=e=>e.getAttribute('aria-label')||e.labels?.[0]?.textContent.trim()||e.placeholder||'Kirjuta'
export const writing=()=>box?.open?box:null
export const writes=e=>!!e?.matches?.(WRITES)&&!e.disabled&&!e.readOnly
// Opens the letters for a field; xbox: the names on the pad's buttons. after(sent): for a field that is in no window (the chat).
export function write(e,xbox=false,after=null){
  if(writing())return
  if(!box)build()
  field=e;end=after;sent=false;big=letters(e.value);box.win.title(named(e))
  box.win.draw()
  const mark={erase:name(B.square,xbox),space:name(B.triangle,xbox),big:name(B.l1,xbox),done:name(B.options,xbox)}
  for(const b of box.querySelectorAll('[data-act]'))b.dataset.padkey=mark[b.dataset.act]
  box.win.open();show();grid().children[ROWS[0].length].focus()
}
// The pad's button i while the letters are open: true when it had a thing to do.
export function quick(i){
  const name={[B.square]:'erase',[B.triangle]:'space',[B.l1]:'big',[B.r1]:'big',[B.options]:'done',[B.circle]:'shut'}[i]
  if(!name||!writing())return false
  acts[name]();return true
}
