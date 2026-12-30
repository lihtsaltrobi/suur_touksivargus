// B1943, B2105: what the Kalaraamat has besides a book of nature-rules.js (nature-book.js draws it): the own biggest of each kind, whose
// is the biggest of all, the sizes and closed days that hold where it lives, and the ten biggest fish. The server keeps it (server/fishing.mjs).
import {kinds,signs,weight,long} from './fish-rules.js'
import {law} from './fish-book-rules.js'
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
// The line is out: city-fishing.js knows.
let out=()=>false
export const whileOut=f=>{out=f}
extend('fish',{
  busy:()=>out(),
  ask:askBook,
  row(n){
    if(!book)return null
    const b=book.mine[n],top=book.lead[n]
    return b?{sub:(top?.you?'kõigi suurim':top?'suurim '+weight(top.kg)+' · '+top.name:'')+' · '+b.n+' tk',value:weight(b.kg),under:long(b.cm),cls:top?.you?'on':''}:{sub:'nähtud ja lahti lastud'}
  },
  page(n){
    const b=book?.mine[n]
    return [note(signs[kinds[n].sign]+' vee peal on tema märk.'),...law(n).map(t=>note(t)),...b?[note('Sinu suurim: '+weight(b.kg)+', '+long(b.cm)+'.')]:[]]
  },
  foot:()=>!book?[]:[heading('Suurimad kalad'),
    book.top.length?list(...book.top.map(r=>row({title:cap(r.kind)+' · '+r.name,sub:r.you?'sina':null,value:weight(r.kg),under:long(r.cm),cls:r.you?'on':''}))):empty('star','Keegi pole veel midagi püüdnud','Ole esimene!')]
})
testApi({fishBook:{get book(){return book},ask:askBook}})
