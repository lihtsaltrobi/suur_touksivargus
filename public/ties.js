// B2121: the page "Suhted" of the app Maine (fame-app.js): how one stands with every party and gang, why it last changed and what it does,
// one's own gang, and the pacts between players' gangs, which the leaders make. The numbers are the server's (net.ties, crew.js view).
import {groups,keys,isParty,levelOf,acts,effect,pacts} from './ties-rules.js'
import {partyOf} from './parody-names.js'
import {policy} from './policy.js'
import {view as crew,book,mine,send,show,heard,changed} from './crew.js'
import {signIcon} from './crew-art.js'
import {districts} from './crew-rules.js'
import {el,card,text,note,heading,list,row,keyed,button,actions} from './phone-ui.js'
import {net,onSetup} from './game.js'

const signed=n=>(n>0?'+':n<0?'−':'')+Math.abs(n),hears=[]
export const onTies=f=>{hears.push(f)}
const tell=()=>{for(const f of hears)f()}
policy.tie=k=>net.ties?.[k]?.n||0
const dot=c=>{const o=el('span','ph-lead');o.style.setProperty('--app',c);o.style.background=c;return o}
const sentence=t=>t[0].toUpperCase()+t.slice(1)
// One group: its name, the word for how one stands, the number, why it last moved and what it does.
function group(k){
  const e=net.ties?.[k]||{n:0},q=partyOf(k),own=net.election?.me?.party===k,does=effect(k,e.n)
  const why=e.why?sentence(acts[e.why][1])+' ('+signed(e.d)+')':isParty(k)?'Te ei ole veel kokku puutunud':'Sa ei ole neile veel midagi teinud'
  return keyed(row({lead:q?dot(q.color):'jouk',title:groups[k].name,sub:[own&&'sinu erakond',why,does].filter(Boolean).join(' · '),value:levelOf(e.n),under:signed(e.n)}),'g'+k)
}
const lead=c=>{const o=el('span','ph-lead');o.append(signIcon(c.sign,c.colour,34));return o}
let open=0
const words={liit:'Liitlased ei võta üksteise linnaosadest mõjuvõimu.',rahu:'Vaherahu ajal ei võta te üksteise linnaosadest mõjuvõimu.',rivaal:'Tavaline võistlus linnaosade pärast.',soda:'Sõjas kaotab linnaosa hoidja teie tegudest kaks korda rohkem.','':'Kokkulepet ei ole.'}
function pact(c){
  const q=crew.pacts?.find(o=>o.id===c.id)||{kind:'',why:''},lead_=crew.leader,say=how=>()=>{open=0;send({pact:{id:c.id,how}})}
  const asks=q.ask&&(q.mine?'pakkusite: '+pacts[q.ask]:'pakub: '+pacts[q.ask]),r=keyed(row({lead:lead(c),title:c.name,sub:[asks,q.why].filter(Boolean).join(' · ')||'Kokkulepet ei ole',value:q.kind?pacts[q.kind]:'',fn:()=>{open=open===c.id?0:c.id;tell()}}),'c'+c.id)
  if(open!==c.id)return [r]
  const b=lead_?[q.ask&&!q.mine&&button('Nõus: '+pacts[q.ask],say(q.ask),'go'),q.ask&&button(q.mine?'Võta pakkumine tagasi':'Ei ole nõus',say('ei')),q.kind!=='liit'&&q.ask!=='liit'&&button('Paku liitu',say('liit')),
    q.kind!=='rahu'&&q.ask!=='rahu'&&button('Paku vaherahu',say('rahu')),(q.kind==='liit'||q.kind==='rahu')&&button('Lõpeta kokkulepe',say('lopp')),q.kind!=='soda'&&button('Kuuluta sõda',say('soda'),'bad')].filter(Boolean):[]
  return [r,keyed(card(text(words[q.kind]),b.length?actions(...b):note('Kokkuleppeid teevad jõukude juhid.')),'p'+c.id)]
}
function gang(){
  if(!crew)return [card(text('Sul ei ole jõuku. Tee oma või liitu teistega.'),actions(button('Ava Jõuk',()=>show('crew'),'go')))]
  const c=mine()||crew,held=Object.keys(crew.infl||{}).filter(k=>crew.infl[k].mine),others=[...book.values()].filter(o=>o.id!==crew.id)
  const near=o=>{const q=crew.pacts?.find(q=>q.id===o.id);return (q?.ask?4:0)+(q?.kind?2:0)}
  return [list(keyed(row({lead:lead(c),title:c.name,sub:(crew.leader?'sina oled juht':'oled liige')+' · '+crew.members.length+' '+(crew.members.length===1?'liige':'liiget')+(held.length?' · '+held.map(k=>districts[k].name).join(', '):''),value:'€'+crew.till,under:'kassas',fn:()=>show('crew')}),'own')),
    heading('Teised jõugud'),others.length?list(...others.sort((a,b)=>near(b)-near(a)||a.name.localeCompare(b.name)).slice(0,12).flatMap(pact)):note('Teisi jõuke praegu ei ole.')]
}
export function ties(){
  return [text('Maine on see, mida kõik sinust arvavad. Suhe on ühe rühma oma ja ununeb ajapikku.'),
    heading('Erakonnad'),list(...keys.filter(isParty).map(group)),note('Tõukside Liit ja Rattarahva Ühendus ei salli teineteist, Seapraadi Erakond ja Vanalinna Kasside Partei samuti. Ühe aitamine pahandab teist.'),
    heading('Minu jõuk'),...gang(),heading('Teised kambad'),list(...keys.filter(k=>!isParty(k)).map(group))]
}
onSetup(143,()=>{net.onTies=tell;heard.push(tell);changed.push(tell)})
