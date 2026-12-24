// B1740: the player's own gang (rules: crew-rules.js, kept by server/crew.mjs): what the server tells about it, the phone's
// "Jõuk" app, the gang's chat (/j in the chat box or the app), its members and districts on the map and its colour by the
// name over a member's head. The hideout is crew-hideout.js, the job crew-job.js. In the code a players' gang is a crew.
import {R,districts,deeds,hideouts,hideoutBy,atHideout,colours,signs,signKeys,crewName,nextStep,mayPut,heaps,words,perks,hasPerk,blind,districtBy} from './crew-rules.js'
import {drawSign,drawDistricts,signIcon,colourOf} from './crew-art.js'
import {el,mount,button,actions,segmented,swatches,input,field,euros,inline,card,heading,text,note,chip,figure,bar,row,list,empty} from './phone-ui.js'
import {toast,mapMarks} from './hud.js'
import {mapPaint,mates} from './map-view.js'
import {crewLines} from './chat.js'
import {purse} from './purse.js'
import {gear as kit} from './gear.js'
import {grenade} from './weapons.js'
import {bag} from './bag-rules.js'
import {policy} from './policy.js'
import {labelsAt} from './areas.js'
import {distanceText} from './distance-rules.js'
import * as sound from './sound.js'
import {G,onSetup,onUi,testApi,p,w,net,town,stats,phoneApp,distance} from './game.js'

export const book=new Map(),holds={} // every crew by id: {id,name,colour,sign,hideout}; district -> the crew that holds it
export let view=null,outlines=null
export const heard=[] // B1740: crew-job.js and crew-hideout.js listen: fn(message) after the state is in place
export const changed=[] // fn() when a crew, a hideout or a holder changed
export const send=o=>net.online?net.send({crew:o}):toast('Pole ühendust')
export const mine=()=>view&&book.get(view.id)||null
export const ownerOf=place=>{for(const c of book.values())if(c.hideout===place)return c;return null}
export const atHome=()=>!!view?.hideout&&(G.indoor?.where==='room'&&G.indoor.place?.id===view.hideout||atHideout(p,view.hideout))
// B913: what the held districts give (crew-rules.js perks), for the prices and the police.
export const perk=k=>hasPerk(holds,view?.id,k)
policy.perk=perk
const here=()=>{const t=town.current?.(p.x,p.z);return t?.areas?districtBy(labelsAt(t.areas,p.x,p.z)):''}
policy.notice=()=>perk('police')&&here()==='pohja'?blind:1
let box=null,tab='crew',asks=[],lines=[],sure='',said=[],drawn='',asked=new Map()
const say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
const open=()=>phoneApp?.open&&phoneApp.app==='jouk'
export function show(t){tab=t||tab;if(!phoneApp.open)phoneApp.toggle?.();phoneApp.use('jouk')}

// ---- What the server says.
function known(m){
  const was=JSON.stringify(holds)
  book.clear()
  for(const [id,name,colour,sign,hideout] of m.list||[])book.set(id,{id,name,colour,sign,hideout})
  for(const k in holds)delete holds[k]
  Object.assign(holds,m.hold||{})
  if(was!==JSON.stringify(holds)&&known.once)for(const k in districts){
    const c=book.get(holds[k])
    if(c&&JSON.parse(was)[k]!==c.id)say(districts[k].name+' on nüüd jõugu '+c.name+' käes')
  }
  known.once=true
  marks();for(const fn of changed)fn()
  draw(true)
}
function got(m){
  if('view' in m){
    const had=view
    view=m.view;if(m.ask||m.view!==undefined)asks=m.ask||[]
    if(!view){lines=[];if(had)for(const fn of changed)fn()}
    else if(!had||had.id!==view.id||had.hideout!==view.hideout)for(const fn of changed)fn()
    marks()
  }
  if(m.job!==undefined&&view)view.job=m.job
  if(m.lines)lines=m.lines.map(l=>({...l}))
  if(m.line){
    lines.push(m.line);lines=lines.slice(-R.lines)
    if(m.line.by!==net.id)sound.blip()
    crewLines(m.line,colourOf(mine()?.colour??0))
    if(m.line.by!==net.id&&!(open()&&tab==='chat'))phoneApp?.mark('jouk',1)
  }
  if(m.asked){sound.ping();say(m.asked.by+' kutsub sind jõuku '+m.asked.name+'. Vasta telefonis, äpp Jõuk.')}
  if(m.error)say(m.error)
  if(m.text)say(m.text)
  if(m.gain)say('Mõjuvõim '+districts[m.gain.d].in+' +'+m.gain.n)
  if(m.gear){stats.ammo+=m.gear.rounds;stats.grenades+=m.gear.grenades;kit.report(true)}
  if(m.did==='buy'||m.did==='make'||m.did==='join')sound.ping()
  if(asks.length&&!open())phoneApp?.mark('jouk',asks.length)
  for(const fn of heard)fn(m)
  draw(true)
}

// ---- On the map: members in the gang's colour, its hideout, the held districts.
const home={x:0,z:0,color:0xffffff,icon:'⌂',label:''}
function marks(){
  const h=hideoutBy(view?.hideout),i=mapMarks.indexOf(home)
  if(h){Object.assign(home,{x:h.x,z:h.z,color:parseInt(colourOf(mine()?.colour??0).slice(1),16),label:'Peidik · '+h.name});if(i<0)mapMarks.push(home)}
  else if(i>=0)mapMarks.splice(i,1)
}
export const holderColour=k=>{const c=book.get(holds[k]);return c?colourOf(c.colour):''}
mates.of=q=>view&&q.crew===view.id?colourOf(mine()?.colour??0):''
mates.tag=q=>{const c=q.crew&&book.get(q.crew);return c?colourOf(c.colour):''}
mapPaint.push((c,X,Y,scale)=>{
  if(!outlines||!Object.keys(holds).length)return
  drawDistricts(c,outlines,X,Y,holderColour,{line:3,alpha:'48'})
  if(scale<.012)return
  c.save();c.textAlign='center';c.lineWidth=4;c.strokeStyle='#152033'
  for(const k in holds){
    const o=book.get(holds[k]),[x,z]=districts[k]?.at||[]
    if(!o||x===undefined)continue
    const u=X(x,z),v=Y(x,z);drawSign(c,o.sign,o.colour,u,v,16)
    c.font='900 15px DM';c.fillStyle='#fff';c.strokeText(o.name,u,v+34);c.fillText(o.name,u,v+34)
  }
  c.restore()
})
async function fetchOutlines(){
  if(outlines)return
  try{outlines=await (await fetch('districts')).json();for(const fn of changed)fn()}catch{setTimeout(fetchOutlines,20000)}
}

// ---- The app.
const online=()=>net.players.filter(q=>q.id!==net.id&&q.name)
const far=q=>q.venue||q.room!=='city'?'siseruumis':distanceText(distance(q))
const way=(name,o)=>w.trip?.choose({kind:'place',name,x:o.x,z:o.z})
// A dangerous button asks once more on itself.
const twice=(key,name,fn,again='Vajuta uuesti')=>button(sure===key?again:name,()=>{if(sure===key){sure='';fn()}else{sure=key;draw(true);setTimeout(()=>{if(sure===key){sure='';draw(true)}},4000)}},'bad sm')
const keep={} // fields live through a redraw
const nameField=()=>keep.name??=input({maxLength:16,placeholder:'Näiteks Kilu Karbid'},'Jõugu nimi')
let pick={colour:0,sign:'kilu'}
function picker(change){
  const c=swatches(colours.map((v,i)=>({id:i,name:'Värv '+(i+1),look:v})),pick.colour,i=>{pick={...pick,colour:i};change()})
  const s=swatches(signKeys.map(k=>({id:k,name:signs[k],look:signIcon(k,pick.colour,34)})),pick.sign,k=>{pick={...pick,sign:k};change()})
  return [field('Värv',c),field('Märk',s)]
}
const redraw=()=>draw(true)
function invites(){
  return asks.length?[heading('Kutsed'),...asks.map(a=>card(el('div','ph-lineup',signIcon(book.get(a.id)?.sign,book.get(a.id)?.colour,40),text(a.by+' kutsub sind jõuku '+a.name)),
    actions(button('Liitu',()=>send({yes:a.id}),'go'),button('Ei taha',()=>send({no:a.id})))))]:[]
}
function start(){
  const n=nameField()
  return [...invites(),card(text('Tee oma jõuk või liitu teiste omaga. Ka üksi saab peidiku, linnaosad ja jõugu tööd.')),
    heading('Uus jõuk'),card(field('Nimi',n),...picker(redraw),
      button('Tee jõuk · €'+R.fee,()=>{const name=crewName(n.value);if(!name)return say(words.name);send({make:{name,...pick}})},'go')),
    note('Kuni '+R.most+' liiget. Rahulikus režiimis mängija võib olla jõugus nagu iga teine, keegi ei saa talle sellepärast viga teha.')]
}
function people(){
  const v=view,c=mine()||v,lead=v.leader
  const members=v.members.map(m=>{
    const q=m.on&&net.players.find(q=>q.id===m.on),me=m.m===v.m
    const state=me?'sina':q?'mängus · '+far(q):m.on?'mängus':'pole mängus'
    const r=row({lead:signLead(c),title:m.name,sub:(m.lead?'juht · ':'')+state,value:q&&!me&&q.room==='city'&&!q.venue?button('Tee',()=>way(m.name,q),'sm','route'):null})
    if(!lead||me)return [r]
    return [r,sure.startsWith('m'+m.m)?actions(button(m.take?'Ei luba kassast võtta':'Luba kassast võtta',()=>send({allow:{m:m.m,on:!m.take}}),'sm'),button('Anna juhtimine',()=>send({lead:m.m}),'sm'),button('Viska välja',()=>send({kick:m.m}),'bad sm')):
      actions(button('Halda',()=>{sure='m'+m.m;draw(true)},'plain sm'))]
  }).flat()
  const near=online().filter(q=>!q.crew&&!q.venue).map(q=>({q,d:distance(q)})).sort((a,b)=>a.d-b.d).slice(0,8)
  return [card(el('div','ph-lineup',signIcon(c.sign,c.colour,52),el('div','',el('b','ph-big',c.name),el('small','',v.members.length+' '+(v.members.length===1?'liige':'liiget')+' · kassas €'+v.till)))),
    card(heading('Mida teha'),text(nextStep(v)),v.hideout?button('Tee peidikusse',()=>way(hideoutBy(v.hideout).name,hideoutBy(v.hideout)),'','route'):null),
    ...invites(),heading('Liikmed',v.members.length+'/'+R.most),list(...members),
    heading('Kutsu kampa'),near.length?list(...near.map(({q})=>row({lead:'friends',title:q.name,sub:far(q),value:button(asked.get(q.id)>Date.now()?'Kutsutud':'Kutsu',()=>{asked.set(q.id,Date.now()+R.again);send({invite:q.id})},'sm')}))):note('Kedagi pole praegu kutsuda. Kutsuda saab mängijat, kes on mängus ja kellel pole jõuku.'),
    ...(lead?[heading('Välimus'),card(...picker(redraw),button('Salvesta',()=>send({look:pick})))]:[]),
    actions(twice('leave','Lahku jõugust',()=>send({leave:true}),v.members.length===1?'Jõuk lõpeb, kassa tuleb sulle. Vajuta uuesti':'Vajuta uuesti')),
    ...(v.members.length>1?[]:[note('Kui viimane lahkub, jõuk lõpeb ja kassa raha tuleb talle.')])]
}
const signLead=c=>{const o=el('span','ph-lead');o.append(signIcon(c.sign,c.colour,34));return o}
function area(){
  const v=view
  const rows=Object.entries(districts).map(([k,d])=>{
    const f=v.infl[k],by=f.by&&book.get(f.by),n=f.n
    return card(row({title:d.name,sub:f.mine?'teie käes · iga päev €'+R.daily+' kassasse':by?'jõugu '+by.name+' käes · neil '+f.top:'vaba · vaja '+R.hold,value:String(n),under:'/ 100'}),el('small','ph-perk'+(f.mine?' on':''),(f.mine?'Teil: ':'Annab: ')+perks[k].text),bar(n/100,f.mine||n?colourOf(mine()?.colour??0):undefined))
  })
  return [card(text('Mõjuvõim kasvab, kui teete linnaosas neid asju. '+R.hold+' punktiga on vaba linnaosa teie. Iga linnaosa annab kõigile liikmetele ühe väikese eelise.')),
    heading('Mis tõstab'),list(...Object.entries(deeds).map(([k,d])=>row({lead:(v.today[k]||0)>=d.day?'check':'plus',title:d.text,sub:'täna tehtud '+(v.today[k]||0)+'/'+d.day,value:'+'+d.n}))),
    heading('Linnaosad'),...rows,
    note('Kui linnaosas päev läbi midagi ei tee, kaob sealt '+R.decay+' punkti. Päevad, mil keegi teist ei mängi, ei loe.')]
}
function till(){
  const v=view,h=hideoutBy(v.hideout),inside=atHome(),n=keep.sum??=euros('Summa',''),room=mayPut({cash:purse.cash,owed:purse.account?.()?.loan?.owed||0,till:v.till})
  const sum=()=>Math.floor(+n.input.value)||0
  const out=[card(figure('Kassa','€'+v.till,h?h.name:'Peidikut veel pole'),inline(n.box,button('Pane',()=>{send({put:sum()});n.input.value=''},'go'),button('Võta',()=>{send({take:sum()});n.input.value=''})),
    note(room>0?'Panna saad kuni €'+room+'. Rahakotti jääb alati €'+R.keep+'.':'Praegu ei saa panna: rahakotti peab jääma €'+R.keep+' ja laenu ei tohi olla.'),
    note(!v.leader&&!v.members.find(m=>m.m===v.m)?.take?'Võtmiseks peab juht sulle loa andma.':h&&!inside?'Võtta saab ainult peidikus.':'Võtta saad täna veel €'+v.may+'.'))]
  if(h){
    const l=v.locker,spare=Math.max(0,stats.ammo-bag.rounds)
    out.push(heading('Ühine kapp',inside?'':'ainult peidikus'),card(row({lead:'work',title:'Padrunid',sub:'kapis '+l.rounds+', sul '+spare,value:inside&&actions(button('Pane 30',()=>send({store:{rounds:Math.min(30,spare)}}),'sm'),button('Võta 30',()=>send({fetch:{rounds:Math.min(30,l.rounds)}}),'sm'))||null}),
      row({lead:'work',title:'Granaadid',sub:'kapis '+l.grenades+' · sul '+stats.grenades+'/'+grenade.max,value:inside&&actions(button('Pane',()=>send({store:{grenades:1}}),'sm'),button('Võta',()=>send({fetch:{grenades:1}}),'sm'))||null})))
    if(v.leader)out.push(actions(twice('sell','Anna peidik ära',()=>send({sell:true}),'Tagasi tuleb €'+Math.floor(h.price/2)+'. Vajuta uuesti')))
  }else out.push(heading('Peidikud'),list(...hideouts.map(q=>{
    const by=ownerOf(q.id)
    return row({lead:by?signLead(by):'house',title:q.name,sub:q.address+' · '+(by?'jõugu '+by.name+' oma':distanceText(distance(q))),value:by?null:actions(button('Tee',()=>way(q.name,q),'sm'),...(v.leader?[button('€'+q.price,()=>send({buy:q.id}),v.till>=q.price?'go sm':'sm')]:[chip('€'+q.price)]))})
  })))
  const why={put:'pani',take:'võttis',home:'peidik',sell:'peidik tagasi',earn:'teeniti',back:'sai oma raha tagasi'}
  if(v.log.length)out.push(heading('Viimased kanded'),list(...v.log.map(o=>row({lead:o.d>0?'in':'out',title:(o.name||'Jõuk')+(o.why==='earn'?'':' · '+(why[o.why]||o.why)),sub:new Date(o.at).toLocaleString('et',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}),value:(o.d>0?'+':'−')+'€'+Math.abs(o.d)}))))
  return out
}
function chat(){
  const i=keep.say??=Object.assign(input({maxLength:R.say,placeholder:'Kirjuta jõugule'},'Sõnum jõugule'),{onkeydown:e=>{e.stopPropagation();if(e.key==='Enter')talk()}})
  const talk=()=>{const t=i.value.trim();if(t)send({say:t});i.value=''}
  return [lines.length?list(...lines.map(l=>row({title:l.name,sub:l.text,under:new Date(l.at).toLocaleTimeString('et',{hour:'2-digit',minute:'2-digit'}),cls:'ph-said'}))):empty('messages','Jõugu vestlus on tühi','Siin räägivad ainult liikmed. Tänaval kirjuta vestlusesse /j ja siis jutt.'),
    card(inline(i,button('Saada',talk,'go')))]
}
// force: something changed. Otherwise (once a second) only the distances may have; while a field has the focus the page
// stays as it is, or the keyboard of a phone would close.
function draw(force){
  if(!box||!open())return
  if(box.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'&&!(force&&tab==='chat'))return
  const key=force?'':JSON.stringify([tab,view?.members.map(m=>m.on),online().map(q=>[q.id,far(q)]),atHome(),purse.cash,view?.till])
  if(!force&&key===drawn)return
  drawn=key
  const focus=box.contains(document.activeElement)&&document.activeElement
  const seg=view&&segmented([{id:'crew',text:'Jõuk'},{id:'area',text:'Linnaosad'},{id:'till',text:'Kassa'},{id:'chat',text:'Vestlus'}],tab,t=>{tab=t;sure='';draw(true);box.scrollTop=0},{label:'Vaade'})
  box.replaceChildren(...(view?[seg,...{crew:people,area,till,chat}[tab]()]:start()))
  if(focus&&box.contains(focus))focus.focus()
}
onSetup(()=>{
  ({box}=mount('jouk','Jõuk'))
  phoneApp.addApp('jouk',{title:'Jõuk',el:box,show:on=>{if(on){phoneApp.mark('jouk',0);const c=mine();if(c)pick={colour:c.colour,sign:c.sign};draw(true);send({see:true})}}})
  net.onCrews=known;net.onCrew=got
  for(const m of net.crewEarly||[])m.crews?known(m.crews):got(m.crew)
  net.crewEarly=null
  fetchOutlines()
})
let next=0
onUi(620.5,()=>{const t=performance.now();if(t<next)return;next=t+1000;draw(false)})
testApi({crew:{get view(){return view},get asks(){return asks},get lines(){return lines},book,holds,send,show,atHome,said:()=>[...said],heaps:()=>heaps(total()),app:()=>box?.innerText||'',get outlines(){return outlines}}})
export const total=()=>view?Object.values(view.infl).reduce((n,f)=>n+f.n,0):0
