// B2324: the page of the smugglers' markets in the app "Kohver": at a seller the trading itself, elsewhere what one carries, what one
// remembers of the prices, what is being said and the way to a market.
import * as R from './turg-rules.js'
import {me,send,guideTo,onTurg} from './turg.js'
import {spots} from './turg-places.js'
import * as L from './turg-lines.js'
import {el,card,text,note,facts,heading,actions,button,list,row,keyed,empty} from './phone-ui.js'
import {p,stats,net,distance} from './game.js'

let good='',told='',draw=()=>{}
export const onDraw=f=>{draw=f}
const euro=n=>(n<0?'−€':'€')+Math.abs(Math.round(n)),fill=(s,o)=>s.replace(/\{(\w)\}/g,(_,k)=>o[k]||'')
const {goods,G,M,markets}=R
onTurg(m=>{
  if(m.error)told=m.error
  else if(m.did==='ost')told='Ostsid: '+goods[m.g].name+' ×'+m.n+' · '+euro(m.sum)
  else if(m.did==='muuk')told='Müüsid: '+goods[m.g].name+' ×'+m.n+' · '+euro(m.sum)+(m.gain>=0?', kasum ':', kahjum ')+euro(Math.abs(m.gain))
  else if(m.did==='ruum')told='Nüüd mahub rohkem: '+R.rooms[m.id].name
  else if(m.did==='tagasi')told='Said oma kauba tagasi'
  if(m.did==='maha')good=''
  draw()
})
const many=g=>(me.bag[g]?.n||0)+(me.boot?.near?me.boot.bag[g]?.n||0:0)
const cost=g=>(me.bag[g]?.paid||0)+(me.boot?.near?me.boot.bag[g]?.paid||0:0)
function trade(g){
  const q=goods[g],[buy,sell,mid,push]=me.market[g],have=many(g),can=R.most(mid,push,g,stats.money,me.free)
  const some=(most,verb,b)=>[...new Set([1,5,Math.floor(most/2),most])].filter(n=>n>0&&n<=most).sort((x,y)=>x-y).map(n=>button(n+' · '+euro(R.sum(mid,push,g,n,b)),()=>send({[verb]:[g,n]}),n===most?'go':''))
  return keyed(card(el('b','ph-big',q.name),facts(['Ostad ühe',euro(buy)],['Müüd ühe',euro(sell)],['Tavaline hind',euro(q.base)],have>0&&['Sul on',have+', maksid '+euro(cost(g))],['Võtab ruumi',String(q.size)]),
    can>0&&heading('Osta'),can>0&&actions(...some(can,'buy',true)),!can&&note(me.free<q.size?'Rohkem ei mahu.':'Taskus ei ole nii palju raha.'),have>0&&heading('Müü'),have>0&&actions(...some(have,'sell',false)),
    me.at==='kopli'&&((me.bag[g]?.n||0)>0||me.hid[g])&&actions(me.bag[g]?.n>0&&button('Peida '+me.bag[g].n,()=>send({hide:[g,me.bag[g].n]})),me.hid[g]&&button('Võta peidikust '+me.hid[g].n,()=>send({hide:[g,-me.hid[g].n]}))),
    note('Mida rohkem korraga ostad, seda kallimaks läheb. Müües sama lugu tagurpidi.'),actions(button('Tagasi turule',()=>{good='';draw()}))),'turg'+g)
}
const ago=t=>{const h=(net.now()-t)/36e5;return h<1?'äsja':h<24?Math.round(h)+' h tagasi':Math.round(h/24)+' p tagasi'}
export function page(){
  if(!me){send({look:true});return [empty('coin','Vaatan, mis liigub','Kohe.')]}
  const held=G.filter(g=>me.bag[g]||me.boot?.bag[g]),out=[],room=R.rooms[me.room],next=Object.entries(R.rooms).find(([,q])=>q.room>room.room)
  out.push(card(el('b','ph-big',me.at?'Salaturg · '+markets[me.at].name:'Salaturud'),me.at?text(L.sellers[me.at][0]+': '+L.sellers[me.at][2]):text('Osta seal, kus odav, sõida ise ja müü seal, kus kallis. Kiirreisiga kaup kaasa ei tule.'),
    facts(['Taskus',euro(stats.money)],['Ruumi',R.size(me.bag)+' / '+room.room+' · '+room.name],me.boot&&['Pagasnikus',R.size(me.boot.bag)+' / '+R.trunk+(me.boot.near?'':' · auto on mujal')],me.runs>0&&['Kasum kokku',euro(me.gain)])))
  if(told)out.push(note(told))
  if(me.left)out.push(card(text('Osa kaubast jäi maha ja ootab sind '+markets[me.left.m].at+'.'),actions(me.at===me.left.m?button('Võta kaup tagasi',()=>send({fetch:true}),'go'):button('Juhata sinna',()=>guideTo(me.left.m),'','route'))))
  if(me.at&&me.market){
    if(good)return [...out,trade(good)]
    out.push(heading('Hinnad','ostad / müüd'),list(...G.map(g=>row({title:goods[g].name,sub:many(g)?'sul on '+many(g)+', maksid '+euro(cost(g)):null,value:euro(me.market[g][0])+' / '+euro(me.market[g][1]),fn:()=>{good=g;told='';draw()}}))))
    if(!me.car)out.push(note('Kui auto seisab müüja kõrval, mahub kaupa ka pagasnikku.'))
    if(next)out.push(card(el('b','',next[1].name),text('Mahutab '+next[1].room+' asja.'),actions(button('Osta · €'+next[1].cost,()=>send({room:next[0]}),'go'))))
  }else if(held.length)out.push(heading('Sul on kaasas'),list(...held.map(g=>row({title:goods[g].name,value:String((me.bag[g]?.n||0)+(me.boot?.bag[g]?.n||0)),sub:'maksid '+euro((me.bag[g]?.paid||0)+(me.boot?.bag[g]?.paid||0))}))))
  if(me.said.length)out.push(heading('Kuulujutud','osa neist on valed'),...me.said.map(q=>note(fill(L.said[q.e][(q.g.length+q.m.length)%2],{k:markets[q.m].at,g:goods[q.g].name})+' ('+(q.in<6e4?'praegu':'umbes '+Math.max(1,Math.round(q.in/36e5))+' tunni pärast')+')')))
  out.push(heading('Turud','müügihind, kui viimati käisid'),list(...M.filter(m=>m!==me.at&&spots[m]).map(m=>({m,d:distance(spots[m])})).sort((a,b)=>a.d-b.d).map(({m,d})=>{
    const s=me.seen[m],h=held[0]||'peegel';return row({title:markets[m].name,sub:s?goods[h].name+' '+euro(s.p[h])+' · '+ago(s.t):'pole veel käinud',value:d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(d<1e4?1:0).replace('.',',')+' km',fn:()=>guideTo(m)})})))
  return out
}
export const enter=()=>{good='';told='';send({look:true})}
