// B2113: the app "Veod": the offers of the forwarding firm, the haul under way and how the last one went. The numbers are the server's
// (server/haul.mjs view), the work is haul.js.
import {firm,loads,stateWord,levelWord} from './haul-rules.js'
import {byId} from './haul-places.js'
import {mount,el,card,text,note,facts,bar,heading,actions,button,redraw,keyed,empty} from './phone-ui.js'
import {me,send,status,result,guideTo,canSkip,skip,onHaul} from './haul.js'
import {thanks} from './haul-lines.js'
import {toast} from './hud.js'
import {onSetup,phoneApp,p,distance} from './game.js'

let box=null,on=false,sure=0
const km=m=>Math.round(m/1000)+' km',mins=s=>Math.max(1,Math.ceil(s/60))+' min'
const far=()=>!!me?.lorry&&distance(me.lorry)>60&&!p.ride
const fetch=()=>button('Vii mind rekka juurde',()=>{if(p.ride||p.seat)return toast('Tule enne sõidukist välja');phoneApp.close?.(false);send({fetch:true})},'','route')
const offer=(o,i)=>{
  const q=loads[o.load],to=byId[o.to]
  return keyed(card(el('b','ph-big',q.name+' '+to.town),text(o.first?'Esimene ots: lühike ja rahulik.':q.note),
    facts(['Kuhu',to.name],['Tasu','umbes €'+o.pay],['Tee',km(o.m)+(o.ferry?' ja praam':'')],['Aega',o.min+' min']),
    actions(button('Võta vedu',()=>send({take:i}),i?'':'go'))),'veod'+i)
}
function under(j){
  const q=loads[j.load],to=byId[j.to],left=j.limit-j.used
  return [card(el('b','ph-big',q.name+' '+to.town),text(status()||q.note),bar(j.state/100),
      facts(['Koorem',j.state+'% · '+stateWord(j.state)],['Kuhu',to.name+', sild '+(j.bay+1)],['Aega',left>0?mins(left):'läbi, tasu väheneb']),
      actions(j.step==='road'&&button('Juhata kohale',()=>{guideTo();toast('Kaardil: '+to.name)},'','route'),canSkip()&&button('Kiirkeri linna lähedale',()=>{phoneApp.close?.(false);skip()},'go'),far()&&fetch())),
    note('Kell käib ainult siis, kui oled rooli taga või haagise juures. Paus ei maksa midagi.'),
    actions(button(Date.now()<sure?'Jah, loobu':'Loobu veost',()=>{if(Date.now()<sure){sure=0;return send({quit:true})}sure=Date.now()+4000;draw();setTimeout(draw,4100)},'bad'))]
}
function rest(){
  const r=result(),out=[]
  if(r)out.push(card(el('b','ph-big',r.how==='done'?'Kohal · +€'+r.pay:'Vedu katkes'),text('Malle: „'+(r.how==='hop'?'Haagis jäi maha, sina mitte. Nii ei saa.':r.how==='quit'?'Juhtub. Keegi teine viib.':thanks(r))+'“'),
    r.how==='done'&&facts(['Koorem',r.state+'% · '+stateWord(r.state)],['Sillani jäi',r.cm+' cm'+(r.clean?', puhas töö':'')])))
  out.push(heading('Veod '+byId[me.at].at,levelWord(me.n)),...me.offers.map(offer));if(far())out.push(actions(fetch()))
  if(me.n)out.push(note('Kohale viidud '+me.n+' · puhtalt pargitud '+me.clean+' · rooli taga '+me.km+' km'))
  return out
}
function draw(){
  if(!on||!box)return
  redraw(box,...!me?[empty('work','Malle otsib pabereid','Kohe tuleb.')]:me.job?under(me.job):rest())
}
onHaul(draw)
onSetup(()=>{({box}=mount('veod','Veod'));phoneApp.addApp('veod',{title:firm.name,el:box,show:v=>{on=v;if(v){send({look:true});draw()}}})})
