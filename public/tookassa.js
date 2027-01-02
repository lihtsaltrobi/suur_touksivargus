// B1698: work and health insurance on the page. The server keeps the record (server/tookassa.mjs, rules in
// tookassa-rules.js) and sends what to show: the panel at the top of the phone's Tööd app (work.js) with the
// insurance line and the last messages, a toast and the app's mark when a new one comes, and the job itself for
// employ.js. The Töötukassa is a place of the map like the shops (server/geo.mjs): its door, room and adviser come from
// places.js, interiors.js and staff.js; here are the menu at the counter and what makes the room an office.
import {clerk} from './staff.js' // B1967: the adviser at the counter
import {group,box,sign,batch} from './art.js'
import {place as stand} from './furniture-model.js'
import {extras} from './places.js'
import {plans} from './staff-rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {releaseMouse} from './input.js'
import {el,card,row,facts,heading,list,chip,button,actions} from './phone-ui.js'
import {pick} from './job-book.js'
import {opened} from './work.js'
import {payText} from './work-rules.js'
import {knockoutFee} from './knockout-rules.js'
import {bindJob,served,refused,onJob} from './employ.js'
import {offices,kind,line,coverText,from,message,adviser,talk,RULES,jobName} from './tookassa-rules.js'
import {G,p,w,net,ui,phoneApp,distance,onSetup,testApi} from './game.js'

let view=null,part=null,news=0,sent=0
const reading=()=>phoneApp?.open&&phoneApp.app==='work'
// ---- The phone.
function read(){news=0;phoneApp?.mark('work',0)}
function draw(){
  if(!part)return
  if(!view){part.replaceChildren();return}
  const v=view,runs=Object.entries(v.runs)
  part.replaceChildren(
    card(row({lead:'heart',title:line(v),sub:v.cover?'Kiirabi on tasuta.':'Kiirabi on tasuline. Leia töö või tule Töötukassas arvele.',value:v.cover?null:chip('€'+knockoutFee,'warn')}),
      facts(v.job?['Töökoht',v.job==='industry62'?'Industry62':jobName(v.job)]:['Töökoht','puudub'],
        v.job&&v.idle&&['Päevi tööta',v.idle+', kolmas on viimane'],
        ...v.job?[]:runs.map(([id,n])=>['Leping: '+jobName(id),n+'/'+RULES.runs+' tööd tehtud'])),
      !v.job&&actions(button('Juhata Töötukassasse',guide,'','route'))),
    ...v.mail.length?[heading('Sõnumid'),list(...v.mail.slice().reverse().map(m=>row({lead:'messages',title:from(m),sub:message(m)})))]:[],
    heading('Tööd'))
}
const nearest=()=>offices.reduce((a,b)=>distance(a)<=distance(b)?a:b)
function guide(){
  const o=nearest()
  if(w.trip?.choose)w.trip.choose({kind:'place',name:o.name,x:o.x,z:o.z});else w.destination={x:o.x,z:o.z,label:o.name}
  toast('Kaardil: '+o.name+', '+o.address)
}

// ---- The server's word.
function receive(m){
  if(m.view){view=m.view;served(m.view);draw()}
  if(m.error){refused();toast(m.error)}
  for(const q of m.mail||[]){
    // The boss's car has its own toast (bosscar.js); the message stays in the phone.
    if(q.k!=='car')toast(from(q)+': '+message(q))
    sound.ping();if(!reading())phoneApp?.mark('work',++news)
  }
  if(m.did==='registered')reply(talk.registered)
  if(m.did==='visited'){sound.ping();reply(talk.visited(m.paid))}
}
const ask=o=>{
  if(!net.online)return toast('Levi pole')
  const now=performance.now();if(now-sent<400)return
  sent=now;net.send({tookassa:o})
}

// ---- The counter.
const reply=text=>inside()?ui.choose(adviser.title,text,[['Tööpakkumised',offers],['Head aega',()=>{}]],{who:clerk()}):toast(text)
const inside=()=>G.indoor?.where==='room'?G.indoor.place?.kind===kind:offices.some(o=>p.room==='place-'+o.id)
const open=['windows','leaflets','taxi','desk']
function offers(){
  const text={windows:'Aknapesija, '+payText('windows'),leaflets:'Flaierijagaja, '+payText('leaflets'),taxi:'Taksojuht, '+payText('taxi'),desk:'Programmeerija, Industry62'}
  ui.choose('Tööpakkumised','Kolm tehtud tööd samas kohas annab lepingu. Valige, kuhu juhatada.',
    [...open.filter(id=>id!=='desk'||!onJob()).map(id=>[text[id],()=>pick(id)]),['Täna mitte',()=>{}]],{who:clerk()})
}
function menu(){
  releaseMouse();sound.blip()
  const v=view
  if(!v)return toast('Süsteem ei vasta · proovi hiljem uuesti')
  const say=v.job?talk.job(v):v.cover==='reg'?talk.reg(v):talk.none
  const chat=left=>ui.choose(adviser.title,adviser.hello,[...left.map(q=>[q.q,()=>ui.choose(adviser.title,q.a,[['Selge',()=>chat(left.filter(o=>o!==q))]],{who:clerk()})]),['Tagasi',menu]],{who:clerk()})
  ui.choose(adviser.title,say,[
    ...!v.job&&!v.cover?[['Tule töötuna arvele',()=>ask({register:true})]]:[],
    ...v.cover==='reg'&&v.due<2?[['Allkirjasta visiit',()=>ask({visit:true})]]:[],
    ['Tööpakkumised',offers],['Küsi midagi',()=>chat(adviser.topics)],['Head aega',()=>{}]],{who:clerk()})
}

// ---- The room: a number screen, a ticket machine by the door, a stand of forms and two plants by the wall.
extras.push((v,place)=>{
  if(place.kind!==kind)return null
  const g=group(v.root),blue=0x23475c,pale=0xf4f5f2,at=plans.counter.talk
  box(g,0x1b2229,-3.9,2.62,-7.06,2.5,.86,.08)
  sign(g,'NUMBER 062',-3.9,2.78,-7,2.2,.4,'#1b2229','#ffd35a');sign(g,'LETT 1',-3.9,2.4,-7,1.2,.28,'#1b2229','#ffffff')
  // The ticket machine.
  v.wall(2.1,5.9,.44,.4,1.25,null)
  box(g,blue,2.1,.55,5.9,.36,1.1,.32);box(g,pale,2.1,1.2,5.9,.44,.26,.38);box(g,0x7fd8e8,2.1,1.23,5.7,.28,.14,.02);box(g,0xffffff,2.1,1.02,5.72,.1,.1,.02)
  box(g,blue,2.1,1.5,5.95,1,.24,.06);sign(g,'VÕTA NUMBER',2.1,1.5,5.915,.96,.2,'#23475c','#ffffff').rotation.y=Math.PI
  // Forms in a rack on the wall.
  v.wall(-6.5,-3.1,.34,1.5,1.7,null)
  box(g,0xb58a5a,-6.62,.9,-3.1,.1,1.7,1.5)
  for(let i=0;i<3;i++)for(let k=0;k<4;k++)box(g,[pale,0xcfe3ec,0xf3e2b8,0xd8e8cf][(i+k)%4],-6.5,.55+i*.45,-3.65+k*.36,.05,.32,.24)
  for(const z of [5.9,-6.6])stand(g,'bigplant',{x:-6.2,z,colours:{pot:blue}})
  batch(g)
  return {tick(){
    const {x,z}=v.p
    if(x>at.x0&&x<at.x1&&z>at.z0&&z<at.z1)w.prompt('E','Räägi · '+adviser.title.toLowerCase(),menu)
    return view?line(view):''
  }}
})
for(const o of offices)mapMarks.push({x:o.x,z:o.z,color:0x23475c,icon:'T',label:o.name+' · '+o.address})

onSetup(()=>{
  part=el('div','app-part');part.id='coverLine';document.getElementById('workApp').prepend(part);opened.push(read)
  bindJob({online:()=>!!net.online,send:o=>net.send(o)});net.onTookassa=receive
})
testApi({tookassa:{offices,get view(){return view},menu,offers,ask,guide,text:()=>view&&coverText(view),
  set:o=>net.send({tookassa:{test:o}})}}) // a DEBUG or test server only
