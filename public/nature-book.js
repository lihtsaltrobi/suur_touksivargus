// B2100: the book of what one has seen, in the phone: a picture, words and a tick for each kind; the unseen are dark shapes. It never
// tells an exact place; what the society told for money stays here. Shared by the books of nature-rules.js; the server keeps them.
import * as N from './nature-rules.js'
import {mount,el,card,row,list,heading,note,button,empty,bar} from './phone-ui.js'
import {G,w,net,p,ui,onSetup,onFrame,testApi,phoneApp,seldom} from './game.js'
import {toast} from './hud.js'
import {ping,blip} from './sound.js'
import {releaseMouse} from './input.js'

const views=new Map(),boxes=new Map()
export const view=book=>views.get(book)||null
export const has=(book,kind)=>!!views.get(book)?.seen[kind]
export const askBook=book=>net.send({nature:{o:'book',book}})
export const desk=(book,what)=>net.send({nature:{o:'desk',book,what}})
const listeners=new Set();export const onDesk=fn=>{listeners.add(fn);return ()=>listeners.delete(fn)}
const count=(b,v)=>N.books[b].rules.names.filter(n=>v.seen[n]).length
export function lead(book){const s=N.books[book].seller;w.trip?.load();w.trip?.choose({kind:'place',name:s.name,x:s.x,z:s.z});toast('📍 '+s.name+' · '+s.town)}
let later=null
function hear(m){
  if(m.view){views.set(m.view.book,m.view);draw(m.view.book)}
  if(m.saw){
    const {book,kind,first,many,of,pay}=m.saw,k=N.books[book].rules.kinds[kind],v=views.get(book)
    if(!v)askBook(book)
    if(first){
      if(v)v.seen[kind]={n:1,at:net.now()}
      ping();toast((m.saw.with?m.saw.with+' näitas: ':'')+N.cap(k.name)+' · esimest korda nähtud · '+many+'/'+of+(pay?' · +€'+pay:''))
      if(m.saw.lead)later={book,at:G.elapsed+2.5}
    }else if(v?.seen[kind])v.seen[kind].n=m.saw.n
    draw(book)
  }
  if(m.error||m.got){if(m.error)toast(m.error);else ping();for(const fn of listeners)fn(m)}
}
// Once: there is a book for this. After the binoculars are down, so that nothing jumps before the bird.
onFrame(493.81,()=>{
  if(!later)return seldom
  if(G.elapsed<later.at||G.bino||w.game||ui.modal||p.ride)return
  const b=N.books[later.book],{book}=later;later=null;releaseMouse();blip()
  ui.choose(b.title,b.found+' Nähtu on juba kirjas.',[['Märgi kaardile',()=>lead(book)],['Hiljem',()=>{}]])
})
function picture(book,kind,seen,big){const i=el('img','nb-pic'+(seen?'':' dark')+(big?' big':''));i.src='./'+(book==='bird'?'birds':book)+'/'+kind+'.webp';i.alt=seen?N.books[book].rules.kinds[kind].name:'nägemata';i.loading='lazy';return i}
function draw(book){
  const box=boxes.get(book),b=N.books[book],v=views.get(book);if(!box||!(phoneApp.open&&phoneApp.app===book))return
  if(!v)return box.replaceChildren(empty('star','Laen…'))
  const r=b.rules,n=count(book,v),all=N.total(book),next=N.nextStep(book,n),due=N.steps(book).filter(([m])=>n>=m&&!v.steps.includes(m)).length
  const top=card(row({lead:'star',title:n===all?'Kõik nähtud!':'Nähtud '+n+' '+b.of,sub:due?'Auhind ootab: '+b.seller.name:next?'Järgmine auhind, kui nähtud on '+next[0]:b.prize+' on sinu',value:n+'/'+all}),bar(n/all))
  if(!v.own)return box.replaceChildren(top,card(note('Raamatut sul veel pole. Nähtu läheb siiski kirja.'),note(b.title+' · €'+b.price+' · '+b.seller.name+', '+b.seller.town)),button('Juhata mind',()=>lead(book),'go','route'))
  const told=r.names.filter(k=>v.hints.includes(k)&&!v.seen[k])
  box.replaceChildren(top,...told.length?[heading('Ostetud vihjed'),list(...told.map(k=>row({lead:picture(book,k,false),title:N.cap(r.kinds[k].name),sub:r.kinds[k].where+' · '+r.kinds[k].when})))]:[],
    heading('Raamat'),list(...r.names.map(k=>{const s=v.seen[k];return row({lead:picture(book,k,!!s),title:s?N.cap(r.kinds[k].name):'?',sub:s?r.kinds[k].latin:'veel nägemata',value:s?'✓':null,under:s?s.n+'×':null,fn:s?()=>tell(book,k):null})})),
    button('Juhata seltsi juurde',()=>lead(book),'','route'))
}
function tell(book,kind){
  const k=N.books[book].rules.kinds[kind],s=views.get(book)?.seen[kind]
  boxes.get(book).replaceChildren(heading(N.cap(k.name),k.latin),picture(book,kind,true,true),card(note(k.say),note('Liigub '+k.when+'.'),note('Nähtud '+(s?.n||1)+' korda, esimest korda '+new Date(s?.at||Date.now()).toLocaleDateString('et-EE')+'.')),button('Tagasi raamatusse',()=>draw(book)))
}
onSetup(()=>{
  net.onNature=hear
  for(const [book,b] of Object.entries(N.books)){
    const {box}=mount(book,b.title);boxes.set(book,box)
    phoneApp.addApp(book,{title:b.title,el:box,show:on=>{if(on){draw(book);askBook(book)}}})
  }
})
// Asked again until it is told: the server answers once it knows who one is.
let asked=-9
onFrame(493.82,()=>{if(net.online&&G.elapsed-asked>3)for(const b of Object.keys(N.books))if(!views.has(b)){asked=G.elapsed;askBook(b)}return seldom})
testApi({nature:{view,ask:askBook,desk,text:b=>boxes.get(b)?.textContent||'',get later(){return later}}})
