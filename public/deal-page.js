// B2317: the page "Tehingud" of the phone's Pank (bankapp.js): today's firms with what they need and what may go wrong, and one's own deal.
import {R,ids,firms,people,terms,sums,euro,whom,dayOf} from './deal-rules.js'
import {view,open,send,look,changed,busy} from './deal-state.js'
import {card,heading,note,text,facts,chip,button,actions,sheet,keyed,empty} from './phone-ui.js'
import {distance,w,net} from './game.js'

let ask=''
export const onDealsDrawn=f=>{changed.push(f)}
const far=q=>{const d=distance(q);return d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1).replace('.',',')+' km'}
const until=t=>new Date(t).toLocaleString('et-EE',{weekday:'long',hour:'2-digit',minute:'2-digit'})
const way=q=>{w.destination={x:q.x,z:q.z}}
const odds=n=>n+' korda 100-st'
export const dealsLine=()=>{const s=open();return s?firms[s.firm].name+' · pooleli':view?view.had.length>=ids.length?'Täna kõik tehtud':'Rahasta väikest firmat':'Rahasta väikest firmat'}
function mine(s){
  const f=firms[s.firm],o=people[f.owner],to=whom(s).map(k=>people[k]).sort((a,b)=>distance(a)-distance(b))[0]
  return card(heading(f.name,s.cap?terms[s.how].name:'uus'),text(s.goal+'.'),s.note&&note(s.note),
    s.cap?facts(['Sinu raha sees',euro(s.cap)],['Läheb hästi','+ '+euro(s.win)],['Läheb halvasti','− '+euro(s.lose)],['Halva lõpu oht',odds(s.bad)],['Tähtaeg',until(s.until)]):facts(['Omanik',o.name+' · '+far(o)],['Milleks',s.need]),
    s.cap?note('Pärast tähtaega saad raha tagasi, aga pank võtab tasu '+euro(s.fee)+'.'):null,
    actions(to&&button('Näita teed',()=>way(to),'go','route'),keyed(button('Loobu',()=>{ask='quit';for(const g of changed)g()}),'quit')))
}
function offer(o,had,blocked,top){
  const f=firms[o.id],p=people[f.owner],s=sums(o.id,'bold',R.caps.at(-1))
  return card(heading(f.name,had?chip('Täna tehtud'):far(p)),text(o.need+' '+f.line),
    facts(['Omanik',p.name+' · '+f.place],['Raha',euro(R.caps[0])+' kuni '+euro(R.caps.at(-1))],['Võid kaotada','kuni '+euro(s.lose)]),note(f.risk),
    had||blocked?null:keyed(button('Lähen kohale',()=>{send('take',{firm:o.id},m=>{if(m.ok){way(p);top()}})}),'take-'+o.id))
}
// top: draws the page from its beginning, where one's own deal stands.
export function dealsPage(a,top){
  look()
  if(!view)return [empty('clock','Küsin pangast pakkumisi','Oota hetk.')]
  const s=open();if(ask&&!s)ask=''
  if(view.day!==dayOf(net.now?.()||Date.now()))look()
  const shut=()=>{ask='';for(const f of changed)f()}
  return [a.bank?null:note('Tehinguks on vaja pangakontot. Ava see sularahaautomaadis.','bad'),
    s?mine(s):note('Vali firma, räägi omanikuga ja aita üks mure lahendada. Raha paned sisse alles kohapeal.'),
    ...s?[heading('Täna veel')]:[heading('Tänased firmad','kuni kolm tehingut päevas')],
    ...view.offers.filter(o=>o.id!==s?.firm).map(o=>offer(o,view.had.includes(o.id),!!s||!a.bank||busy(),top)),
    ...ask?[sheet('Loobud tehingust?',shut,s.cap?facts(['Saad tagasi',euro(s.cap-s.fee)],['Panga tasu',euro(s.fee)]):note('Raha sa veel ei pannud, nii et see ei maksa midagi.'),
      keyed(button('Loobun',()=>{send('quit');shut()},'go'),'main'))]:[]].filter(Boolean)
}
