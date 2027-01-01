// B915: the player's statistics and reputation. Deeds arrive on w.events
// (deed() in game.js); the book is kept per identity on the server (B1622, name-store.js) and
// the score travels in the snapshot as p.rep, so others see the label. The page that shows it is mina.js (B2412).
import {fresh,revive,saved,travel,record,rank} from './stats-rules.js'
import {cover as rules} from './cover-rules.js'
import {toast} from './hud.js'
import {G,onSetup,onUi,testApi,p,w,net,cover} from './game.js'
import * as named from './name-store.js'
import {said} from './fame-rules.js' // B2118: what the server says of the reputation (net.maine)

const store='tulemused'
let book=fresh(),owner
// Loads the book of the current name once it is known (join sets p.name late).
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return
  owner=name
  const now=book.now
  book=named.load(store,name,revive,fresh) // B1622: the server's copy per identity (progress.js)
  book.now=now // B2222: the way gone since the page was opened stays, whoever wrote the book last
  p.rep=book.score
}
function save(){
  named.save(store,owner,saved(book))
}
export function note(kind,o){
  load()
  const r=record(book,kind,o,net.now())
  if(Object.hasOwn(said,kind))net.send?.({maine:{did:kind}})
  p.rep=book.score;save()
  // B878 tie-in: the same attacker's third knockout gives the longer protection.
  if(r.repeat&&kind==='down'){cover.repeated=true;toast(o.name+' ründab korduvalt · pikem kaitse '+rules.repeat/1000+' s')}
  if(r.repeat&&kind==='floored')toast('Korduv rünnak · maine langeb')
  if(r.first)toast(r.first+' · sinust räägitakse') // B1782
  draw()
  return r
}
// B2222: adds the way gone (travel.js); what is left in gone is less than a metre.
export function travelled(gone){
  load()
  if(!travel(book,gone))return
  save()
  draw()
}
// B2412: who shows the book (mina.js) is told when it has changed.
const shown=[]
export const onBook=fn=>{shown.push(fn)}
const draw=()=>{for(const f of shown)f()}
const current=()=>book
export {current as book,load}
onSetup(()=>{
  w.events.addEventListener('deed',e=>{const {kind,...o}=e.detail;note(kind,o)})
})
onUi(450,()=>load())
// wake(): the ambulance leaves on the next frame, so a slow test browser need not wait 5 s of frames.
testApi({stats:{get book(){return book},note,rank,wake(){if(G.rescue)G.rescue.since=-1e9}}})
