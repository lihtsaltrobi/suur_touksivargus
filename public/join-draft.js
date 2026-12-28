// B2040: what is typed and chosen on the welcome screen, kept over the reload that a change of the renderer needs (the
// settings are open to a player who has not joined yet). Kept in the tab, read once, and only for some minutes.
const KEY='joinDraft',FRESH=10*60e3
const store=()=>{try{return sessionStorage}catch{return null}}
const mine=form=>[...form.elements].filter(e=>e.name&&(e.type==='radio'||e.type==='text'||e.tagName==='SELECT')&&!e.closest?.('#start'))
// {name of the field: the text, the chosen option's number, or that of the radio button}
export function taken(form){
  const out={},radios={}
  for(const e of mine(form)){
    if(e.type==='radio'){const i=radios[e.name]=(radios[e.name]??-1)+1;if(e.checked)out[e.name]=i}
    else out[e.name]=e.tagName==='SELECT'?e.selectedIndex:e.value
  }
  return out
}
// Puts them back; what is no longer there, or out of its list, is left as it is.
export function filled(form,fields){
  const radios={}
  for(const e of mine(form)){
    const v=fields?.[e.name]
    if(e.type==='radio'){const i=radios[e.name]=(radios[e.name]??-1)+1;if(Number.isInteger(v))e.checked=i===v}
    else if(e.tagName==='SELECT'){if(Number.isInteger(v)&&v>=0&&v<e.options.length)e.selectedIndex=v}
    else if(typeof v==='string')e.value=v.slice(0,e.maxLength>0?e.maxLength:99)
  }
}
export const read=(text,now)=>{try{const d=JSON.parse(text);return d&&typeof d.fields==='object'&&d.fields&&now-d.at>=0&&now-d.at<FRESH?d:null}catch{return null}}
export const keepDraft=form=>{try{store()?.setItem(KEY,JSON.stringify({at:Date.now(),scene:form.dataset.scene||'',fields:taken(form)}))}catch{}}
export function takeDraft(){
  const d=read(store()?.getItem(KEY)??null,Date.now())
  try{store()?.removeItem(KEY)}catch{}
  return d
}
