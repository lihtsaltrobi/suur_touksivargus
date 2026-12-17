// B918: the phone's Valimised app for the weekly city election of made-up game parties.
// Join one party (switch once a week), hand out leaflets at the campaign bus (B903) for support
// points, vote once a week; after Sunday 20:00 the server counts and the winner's platform sets
// some game prices for the next week (policy.js). The server keeps and enforces all of it.
import {parties,partyOf,platforms,rules} from './election-rules.js'
import {busAt} from './canvass-rules.js'
import {policy} from './policy.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {logoCanvas} from './plugins/touksiliit/logo.js'
import {onSetup,onUi,onPrompt,ask,testApi,p,w,net,phoneApp,distance} from './game.js'

const errors={'Pick a name first':'Vali enne nimi','Not signed in':'Ühendus alles loob · proovi uuesti','Unknown party':'Sellist parteid pole','Already a member':'Oled juba selle partei liige',
  'Once a week':'Parteid saab vahetada kord nädalas','Voting closed':'Hääletus on läbi','Already voted':'Sa juba hääletasid sel nädalal',
  'Join a party first':'Liitu enne parteiga','Campaign over':'Kampaania on läbi','Go to the campaign bus':'Mine valimisbussi juurde',
  'Too fast':'Liiga kiiresti · proovi uuesti','Enough for today':'Täna on voldikud jagatud ('+rules.perDay+'/'+rules.perDay+')'}
const phases={campaign:'Kampaania · hääletada saab kuni pühapäeva 20:00',voting:'Valimispäev · hääletus kuni 20:00',result:'Valimised on läbi · tulemus all'}
const say=e=>errors[e]||e
const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
let box,drawn='',note=null
const v=()=>net.election
const send=o=>{if(!net.online)return toast('Levi pole');net.send({election:o})}
const join=id=>send({join:id}),vote=id=>send({vote:id}),act=()=>send({act:true}),refresh=()=>net.online&&net.send({election:{}})
export const policyText=id=>id?partyOf(id).name+': '+platforms[id].text:'Uut otsust pole · hinnad tavalised'

function left(ms){const m=Math.max(0,Math.round(ms/60000)),d=Math.floor(m/1440),h=Math.floor(m%1440/60);return (d?d+' p ':'')+(d||h?h+' h ':'')+(d?'':m%60+' min')}
function draw(force){
  const e=v()
  if(!box||!e)return
  const key=JSON.stringify(e)+Math.floor(net.now()/60000)
  if(!force&&key===drawn)return
  drawn=key
  const me=e.me,open=e.phase!=='result'&&!e.closed
  const head=tag('div','head')
  head.append(tag('b','',e.week+' · '+phases[e.phase]),tag('small','',e.closed&&e.phase!=='result'?'Selle nädala hääled on loetud':'Lõpeb '+left(e.ends-net.now())+' pärast'))
  const now=tag('div','policy');now.append(tag('small','','Kehtib praegu'),tag('b','',policyText(e.policy)))
  if(e.policy)now.style.borderColor=partyOf(e.policy).color
  const list=tag('ol','parties')
  for(const q of parties){
    const li=tag('li'),mine=me.party===q.id,live=e.live.find(r=>r.id===q.id)?.acts||0
    li.style.borderColor=q.color
    const top=tag('div','row'),name=tag('b','',q.name)
    if(q.id==='tousk'){const c=logoCanvas(64);c.style.cssText='width:26px;height:26px;margin-right:8px;vertical-align:middle';name.prepend(c)}
    top.append(name,tag('small','',live+' voldikut'))
    const buttons=tag('div','row')
    if(mine)buttons.append(tag('span','tag','★ Sinu partei'))
    else{const b=tag('button','',me.party?'Vaheta siia':'Liitu');b.disabled=!me.canSwitch;b.onclick=()=>join(q.id);buttons.append(b)}
    if(me.voted===q.id)buttons.append(tag('span','tag','✓ Sinu hääl'))
    else if(!me.voted&&open){const b=tag('button','go','🗳 Hääleta');b.onclick=()=>vote(q.id);buttons.append(b)}
    li.append(top,tag('p','',platforms[q.id].text),buttons)
    list.append(li)
  }
  const work=tag('small','note',!me.party?'Liitu parteiga, siis saad valimisbussi juures voldikuid jagada.':
    e.phase==='campaign'&&!e.closed?'Voldikuid täna '+me.today+'/'+rules.perDay+' · valimisbussi juures E (kaardil V)':'Kampaania on läbi.')
  const parts=[head,now]
  if(e.last){
    const res=tag('div','result'),win=partyOf(e.last.winner)
    res.append(tag('b','','Tulemus '+e.last.week+(win?' · võitis '+win.name:' · hääli polnud')))
    for(const r of [...e.last.rows].sort((a,b)=>b.share-a.share)){
      const q=partyOf(r.id),bar=tag('div','bar'),fill=tag('i')
      fill.style.width=r.share+'%';fill.style.background=q.color;bar.append(fill)
      res.append(tag('small','',q.name+' · '+r.share+'% · '+r.votes+' häält · '+r.acts+' voldikut'),bar)
    }
    parts.push(res)
  }
  parts.push(list,work)
  if(note)parts.push(tag('small','note',note))
  box.replaceChildren(...parts)
}
function got(e){
  if(e.error){note=say(e.error);toast('🗳 '+note);sound.blip()}else note=null
  const was=policy.party
  policy.party=e.policy
  if(e.fresh&&e.last){const win=partyOf(e.last.winner);toast(win?'🗳 Valimised: võitis '+win.name+' · '+platforms[win.id].text:'🗳 Valimised: hääli polnud, hinnad jäävad samaks')}
  else if(was!==e.policy&&e.policy)toast('🗳 Kehtib: '+policyText(e.policy))
  draw(true)
}
onSetup(()=>{
  const b=tag('button','','🗳 Valimised');b.dataset.app='election';b.setAttribute('aria-pressed','false');b.title='Valimised'
  document.getElementById('phoneApps').append(b)
  box=tag('div','app');box.id='electionApp';box.lang='et';box.hidden=true
  document.getElementById('contacts').before(box)
  phoneApp.addApp('election',{title:'Valimised',el:box,show:on=>{if(on){refresh();draw(true)}}})
  net.onElection=got
  if(net.election)got(net.election)
})
// Ask for my own membership and ballot once a name is in, and again every few minutes.
let asked=0
onUi(459,()=>{
  const t=performance.now()
  if(p.name&&net.online&&(!asked||t-asked>180000)){asked=t;refresh()}
  if(phoneApp.open&&phoneApp.app==='election')draw()
})
// E at the campaign bus: one leaflet for your party, capped per day by the server.
onPrompt(227.5,()=>{
  const e=v()
  if(!e?.me.party||e.phase!=='campaign'||e.closed||p.room!=='city'||w.game||p.ride||e.me.today>=rules.perDay)return false
  if(distance(busAt(net.now()).square)>rules.near-20)return false
  return ask('E','Jaga voldikuid · '+partyOf(e.me.party).name+' ('+e.me.today+'/'+rules.perDay+')',()=>{act();sound.blip()})
})
testApi({election:{get view(){return v()},get policy(){return policy.party},join,vote,act,refresh,
  tally:()=>net.send({election:{test:'tally'}}),at:ms=>net.send({election:{test:{at:ms}}}),open:()=>{phoneApp.toggle();phoneApp.use('election')}}})
