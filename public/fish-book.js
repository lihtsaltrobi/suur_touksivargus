// B1943, B2105: what the Kalaraamat has besides a book of nature-rules.js (nature-book.js draws it): the own biggest of each kind, whose
// is the biggest of all, the sizes and closed days that hold where it lives, and the ten biggest fish. The server keeps it (server/fishing.mjs).
import {kinds,signs,spots,spotIds,leastAt,closedAt,daysOf,barredAt,weight,long} from './fish-rules.js'
import {row,list,empty,heading,note} from './phone-ui.js'
import {testApi,net} from './game.js'
import {extend,redraw} from './nature-book.js'

export const cap=s=>s[0].toUpperCase()+s.slice(1)
let book=null
export const mine=()=>book?.mine||null
export const askBook=()=>net.send({fish:{o:'book'}})
export function gotBook(b){book=b;redraw('fish')}
// One more of one's own, without asking again.
export function caught(g){
  if(!book||!g.kg||g.back)return
  book.mine[g.name]={n:g.n,kg:g.best,cm:g.best===g.kg?g.cm:book.mine[g.name]?.cm};askBook()
}
// The law of a kind in a line or two: {text: [waters]} joined where it is the same.
function law(n){
  const by=new Map(),say=id=>barredAt(n,id)?'püük keelatud':[leastAt(n,id)?'alammõõt '+leastAt(n,id)+' cm':'',closedAt(n,id)?'püügikeeld '+daysOf(closedAt(n,id)):''].filter(Boolean).join(', ')
  if(kinds[n].barred===true)return ['Kaitsealune liik, läheb alati tagasi vette.']
  for(const id of spotIds)if(kinds[n].in[id]){const t=say(id);if(t)by.set(t,[...by.get(t)||[],spots[id].name])}
  return [...by].map(([t,where])=>(by.size===1&&where.length===Object.keys(kinds[n].in).length?cap(t):where.join('; ')+': '+t)+'.')
}
// The line is out: city-fishing.js knows.
let out=()=>false
export const whileOut=f=>{out=f}
extend('fish',{
  busy:()=>out(),
  ask:askBook,
  row(n){
    if(!book)return null
    const b=book.mine[n],top=book.lead[n]
    return b?{sub:(top?.you?'sinu oma on kõige suurem':top?'suurim '+weight(top.kg)+' · '+top.name:'')+' · '+b.n+' tk',value:weight(b.kg),under:long(b.cm),cls:top?.you?'on':''}:{sub:'nähtud ja lahti lastud'}
  },
  page(n){
    const b=book?.mine[n]
    return [note(signs[kinds[n].sign]+' vee peal on tema märk.'),...law(n).map(t=>note(t)),...b?[note('Sinu suurim: '+weight(b.kg)+', '+long(b.cm)+'.')]:[]]
  },
  foot:()=>!book?[]:[heading('Suurimad kalad'),
    book.top.length?list(...book.top.map(r=>row({title:cap(r.kind)+' · '+r.name,sub:r.you?'sina':null,value:weight(r.kg),under:long(r.cm),cls:r.you?'on':''}))):empty('star','Keegi pole veel midagi püüdnud','Ole esimene!')]
})
testApi({fishBook:{get book(){return book},ask:askBook}})
