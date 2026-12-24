// B1943: the phone's Kalaraamat: the kinds of fish one has caught, the own biggest of each, whose is the biggest of all,
// and the ten biggest fish. The server keeps it (server/fishing.mjs).
import {kinds,names,spots,signs,weight,long} from './fish-rules.js'
import {mount,card,row,list,empty,heading,note,button} from './phone-ui.js'
import {onSetup,testApi,net,phoneApp} from './game.js'

export const cap=s=>s[0].toUpperCase()+s.slice(1)
const lives=f=>Object.keys(f.in).map(id=>spots[id].water).join(', ')
let box=null,book=null
export const mine=()=>book?.mine||null
const open=()=>phoneApp.open&&phoneApp.app==='fish'
export const askBook=()=>net.send({fish:{o:'book'}})
export function gotBook(b){book=b;if(open())draw()}
// One more of one's own, without asking again.
export function caught(g){
  if(!book||!g.kg||g.under)return
  book.mine[g.name]={n:g.n,kg:g.best,cm:g.best===g.kg?g.cm:book.mine[g.name]?.cm};if(open())askBook()
}
function draw(){
  if(!box)return
  if(!book)return box.replaceChildren(empty('star','Laen…'))
  const have=names.filter(n=>book.mine[n])
  box.replaceChildren(
    card(row({lead:'star',title:'Kalaliike',sub:have.length===names.length?'Kõik käes. Vesi kummardab.':'Vanad kalamehed kai ääres teavad, mis praegu võtab',value:have.length+'/'+names.length})),
    heading('Minu kalad'),
    list(...names.map(n=>{
      const f=kinds[n],b=book.mine[n],top=book.lead[n]
      return row({title:b?cap(n):'?',sub:b?(top?.you?'sinu oma on kõige suurem':top?'suurim '+weight(top.kg)+' · '+top.name:'')+' · '+b.n+' tk':'veel püüdmata · '+lives(f),
        value:b?weight(b.kg):null,under:b?long(b.cm):null,cls:b&&top?.you?'on':'',fn:b?()=>tell(n):null})
    })),
    heading('Suurimad kalad'),
    book.top.length?list(...book.top.map(r=>row({title:cap(r.kind)+' · '+r.name,sub:r.you?'sina':null,value:weight(r.kg),under:long(r.cm),cls:r.you?'on':''}))):empty('star','Keegi pole veel midagi püüdnud','Ole esimene!'))
}
function tell(n){
  const f=kinds[n]
  box.replaceChildren(heading(cap(n),lives(f)),card(note(f.say),note(signs[f.sign]+' vee peal on tema märk.'),...f.least?[note('Alla '+f.least+' cm läheb tagasi vette.')]:[]),button('Tagasi raamatusse',draw))
}
onSetup(()=>{
  ;({box}=mount('fish','Kalaraamat'))
  phoneApp.addApp('fish',{title:'Kalaraamat',el:box,show:on=>{if(on){draw();askBook()}}})
})
testApi({fishBook:{get book(){return book},ask:askBook,text:()=>box?.textContent||''}})
