// B2113: the app "Veod": the offers of the forwarding firm, the haul under way and how the last one went. B2115: the lorry one drives (the
// firm's or one's own: bought, on a loan, fuelled, mended, painted) and the career. The numbers are the server's (server/haul.mjs view),
// the rules haul-career-rules.js, the work is haul.js.
import {firm,loads,stateWord} from './haul-rules.js'
import * as C from './haul-career-rules.js'
import {places,byId} from './haul-places.js'
import {mount,el,card,text,note,facts,bar,heading,actions,button,redraw,keyed,empty,segmented,swatches,chip,row,list,limit} from './phone-ui.js'
import {me,send,status,result,guideTo,canSkip,skip,onHaul} from './haul.js'
import {thanks} from './haul-lines.js'
import {toast} from './hud.js'
import {onSetup,testApi,phoneApp,p,distance} from './game.js'

let box=null,on=false,tab='veod',sure='',sureTill=0,pick={type:'vana',color:C.paints[0]}
const km=m=>Math.round(m/1000)+' km',mins=s=>Math.max(1,Math.ceil(s/60))+' min',euro=n=>'€'+Math.round(n).toLocaleString('et-EE')
const far=()=>!!me?.lorry&&distance(me.lorry)>60&&!p.ride
const fetch=()=>button('Vii mind rekka juurde',()=>{if(p.ride||p.seat)return toast('Tule enne sõidukist välja');phoneApp.close?.(false);send({fetch:true})},'','route')
// Twice pressed within four seconds: once to be asked, once to mean it.
const twice=(k,name,ask,fn)=>keyed(button(sure===k&&Date.now()<sureTill?ask:name,()=>{if(sure===k&&Date.now()<sureTill){sure='';return fn()}sure=k;sureTill=Date.now()+4000;draw();setTimeout(draw,4100)},'bad'),k)
const deal=(what,o={})=>send({deal:what,...o})
const own=()=>me.own&&me.use==='own'
const offer=(o,i)=>{
  const q=loads[o.load],to=byId[o.to],kind=C.kinds.find(k=>k.id===C.kindOf(o.load)),why=own()?C.ready(me.own,o.m):''
  return keyed(card(el('b','ph-big',q.name+' '+to.town),kind.from>0&&chip(kind.name),text(o.first?'Esimene ots: lühike ja rahulik.':q.note),
    facts(['Kuhu',to.name],['Tasu','umbes €'+o.pay],['Tee',km(o.m)+(o.ferry?' ja praam':'')],['Aega',o.min+' min']),
    why&&note(why+'.','bad'),actions(button('Võta vedu',()=>send({take:i}),i?'':'go'))),'veod'+i)
}
function under(j){
  const q=loads[j.load],to=byId[j.to],left=j.limit-j.used
  return [card(el('b','ph-big',q.name+' '+to.town),text(status()||q.note),bar(j.state/100),
      facts(['Koorem',j.state+'% · '+stateWord(j.state)],['Kuhu',to.name+', sild '+(j.bay+1)],['Aega',left>0?mins(left):'läbi, tasu väheneb'],q.most&&['Kiirus','kuni '+q.most+' km/h'+(j.fast>8?' · ületatud':'')],j.tunnel&&['Tunnel','läbitud, tasu on väiksem']),
      actions(j.step==='road'&&button('Juhata kohale',()=>{guideTo();toast('Kaardil: '+to.name)},'','route'),canSkip()&&button('Kiirkeri linna lähedale',()=>{phoneApp.close?.(false);skip()},'go'),far()&&fetch())),
    note('Kell käib ainult siis, kui oled rooli taga või haagise juures. Paus ei maksa midagi.'),
    actions(twice('loobu','Loobu veost','Jah, loobu',()=>send({quit:true})))]
}
function rest(){
  const r=result(),out=[]
  if(r)out.push(card(el('b','ph-big',r.how==='done'?'Kohal · +€'+r.pay:'Vedu katkes'),text('Malle: „'+(r.how==='hop'?'Haagis jäi maha, sina mitte. Nii ei saa.':r.how==='quit'?'Juhtub. Keegi teine viib.':thanks(r))+'“'),
    r.how==='done'&&facts(['Koorem',r.state+'% · '+stateWord(r.state)],['Sillani jäi',r.cm+' cm'+(r.clean?', puhas töö':'')],r.exp&&['Kogemus','+'+r.exp],r.took&&['Järelmaksu võlg','−€'+r.took])))
  out.push(heading('Veod '+byId[me.at].at,own()?'oma rekkaga':'firma rekkaga'),...me.offers.map(offer));if(far())out.push(actions(fetch()))
  return out
}

// ---- The lorry.
const looks=(now,fn)=>swatches(C.paints.map(c=>({id:c,name:'Värv #'+c.toString(16).padStart(6,'0'),look:'#'+c.toString(16).padStart(6,'0')})),now,fn)
function shop(){
  const q=C.trucks[pick.type],may=C.mayBorrow(me),buy=loan=>deal('buy',{type:pick.type,loan,color:pick.color,price:q.price}),part=C.partOf({type:pick.type,owed:q.price-q.down})
  return [card(text('Sõidad firma rekkaga. Kütuse ja hoolduse maksab Malle, aga tasu on ka väiksem.')),
    heading('Oma rekka'),segmented(Object.entries(C.trucks).map(([id,o])=>({id,text:id==='vana'?'Kasutatud':'Uus',sub:euro(o.price)})),pick.type,t=>{pick.type=t;draw()},{label:'Milline rekka'}),
    card(el('b','ph-big',q.name),text(q.line),facts(['Tasu veo eest',Math.round((q.earns-1)*100)+'% suurem'],['Paak',q.tank+' km'],['Kütus 100 km',euro(q.fuel*100)],['Hooldus 1000 km järel','umbes '+euro(q.wears*1000*q.service)]),looks(pick.color,c=>{pick.color=c;draw()}),
      actions(twice('osta'+pick.type,'Osta · '+euro(q.price),'Jah, maksan '+euro(q.price),()=>buy(false)),may&&twice('laen'+pick.type,'Järelmaksuga · '+euro(q.down),'Jah, võtan järelmaksu',()=>buy(true))),
      note(may?'Järelmaks: kohe '+euro(q.down)+', siis '+q.parts+' osa, esimene '+euro(part)+'. Osa tuleb iga '+C.every+' mängupäeva järel. Päevi, mil sa ei mängi, ei loeta.':'Järelmaksu saab uuesti, kui firma rekkaga on paar vedu tehtud.'),
      may&&note('Kui kaks osa järjest maksmata jääb, läheb rekka tagasi. Võlgu sa ei jää ja firma rekka on alati olemas.')),
    note('Kütus, hooldus ja järelmaks on sinu mure. Müües saad kuni poole hinnast.')]
}
function lorry(){
  const o=me.own;if(!o)return shop()
  const q=C.trucks[o.type],busy=!!me.job,here=me.here,home=here||!own(),fill=C.fillCost(o),fix=C.serviceCost(o),out=[]
  out.push(segmented([{id:'own',text:'Oma rekka'},{id:'firm',text:'Firma rekka'}],me.use,who=>{if(who!==me.use)deal('use',{who})},{label:'Kummaga sõidad'}))
  out.push(card(el('b','ph-big',q.name),text(own()?q.line:'Oma rekka puhkab Malle juures. Kütust ta ei võta.'),
    limit('Paak',Math.floor(o.fuel),q.tank,{fmt:n=>n+' km'}),limit('Kulumine',Math.round(o.wear),100,{fmt:n=>n+'%',sub:o.wear>=C.worn?'Ei sõida enne hooldust':o.wear>=C.tired?'Võtab viiendiku rohkem kütust':''}),
    actions(fill>0&&button('Tangi · '+euro(fill),()=>deal('fuel'),o.fuel<q.tank*.3?'go':''),fix>0&&button('Hooldus · '+euro(fix),()=>deal('service'),o.wear>=C.tired?'go':'')),!home&&note('Pump ja töökoda on laohoovis.')))
  if(o.owed)out.push(heading('Järelmaks'),card(facts(['Veel maksta',euro(o.owed)],['Järgmine osa',euro(o.late||C.partOf(o))],['Millal',o.late?'kohe, muidu läheb rekka ära':C.daysLeft(o)===0?'järgmisel mängupäeval':C.daysLeft(o)+' mängupäeva pärast']),o.late>0&&note('Võlg läheb maha ka järgmise veo tasust.','bad'),actions(twice('maksa','Maksa kõik · '+euro(o.owed),'Jah, maksan '+euro(o.owed),()=>deal('payoff')))))
  out.push(heading('Lisad'),...C.kitKeys.map(k=>{const x=C.kits[k],has=o.kit.includes(k);return keyed(row({title:x.name,sub:x.line,value:has?chip('Olemas','good'):keyed(button(euro(x.price),()=>deal('kit',{id:k}),'sm'),'lisa'+k)}),'rida'+k)}))
  out.push(heading('Värv',euro(C.paintPrice)),card(looks(o.color,c=>{pick.color=c;draw()}),pick.color!==o.color&&actions(button('Värvi üle · '+euro(C.paintPrice),()=>deal('paint',{color:pick.color}),'go'))))
  const got=Math.max(0,C.worthOf(o)-o.owed)
  out.push(actions(!busy&&twice('muu',got||!o.owed?'Müü rekka · '+euro(got):'Anna rekka tagasi','Jah, '+(got?'müün':'annan ära'),()=>deal('sell'))),note(o.owed&&!got?'Rekka katab järelmaksu ja ülejäänu kustutatakse. Raha sa ei saa.':'Hind sõltub kulumisest. Järelmaks läheb kõigepealt maha.'))
  if(busy)out.push(note('Vahetada, värvida ja hooldada saab pärast vedu.'))
  return out
}

// ---- The career.
function career(){
  const next=C.nextKind(me.exp),out=[]
  out.push(card(el('b','ph-big',C.titleOf(me.exp)),next?limit('Kogemus',me.exp,next.from,{sub:'Järgmisena avaneb '+next.name.toLowerCase()}):text('Kõik veoliigid on avatud. Malle ei oska sulle enam midagi õpetada.'),
    note('Kogemust annab iga vedu: pikem tee, terve koorem ja õige aeg annavad rohkem.')))
  out.push(heading('Veoliigid'),list(...C.kinds.map(k=>row({title:k.name,sub:k.line,value:me.exp>=k.from?chip('Avatud','good'):k.from+' kogemust'}))))
  out.push(heading('Arvud'),card(facts(['Kohale viidud',me.n],['Rooli taga',me.km.toLocaleString('et-EE')+' km'],['Linnu',me.towns.length+' / '+places.length],['Terveid vedusid',me.whole],['Tervet järjest',me.row+(me.best>me.row?' · parim '+me.best:'')],['Puhtalt pargitud',me.clean])),
    actions(button('Edetabelid',()=>phoneApp.use?.('scores'),'')))
  return out
}
function draw(){
  if(!on||!box)return
  if(!me)return redraw(box,empty('work','Malle otsib pabereid','Kohe tuleb.'))
  redraw(box,segmented([{id:'veod',text:'Veod'},{id:'rekka',text:'Rekka'},{id:'karjaar',text:'Karjäär'}],tab,t=>{tab=t;if(me.own)pick.color=me.own.color;draw()},{label:'Vaade'}),
    ...tab==='rekka'?lorry():tab==='karjaar'?career():me.job?under(me.job):rest())
}
export const show=t=>{tab=t||tab;draw()}
onHaul(draw)
onSetup(()=>{({box}=mount('veod','Veod'));phoneApp.addApp('veod',{title:firm.name,el:box,show:v=>{on=v;if(v){send({look:true});draw()}}})})
testApi({haulApp:{show,get tab(){return tab},pick}})
