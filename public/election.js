// B918: the phone's Valimised app for the weekly city election of made-up game parties.
// Join one party (switch once a week), hand out leaflets at the campaign bus (B903) for support
// points, vote once a week; after Sunday 20:00 the server counts and the winner's platform sets
// some game prices for the next week (policy.js). The server keeps and enforces all of it.
import {parties,partyOf,platforms,rules} from './election-rules.js'
import {busAt} from './canvass-rules.js'
import {policy} from './policy.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {el,mount,button,actions,card,heading,text,note as small,chip,row,bar,lead} from './phone-ui.js'
import {logoCanvas} from './plugins/touksiliit/logo.js'
import {onSetup,onUi,onPrompt,ask,testApi,p,w,net,phoneApp,distance} from './game.js'

const errors={'Pick a name first':'Vali enne nimi','Not signed in':'Ühendus alles loob · proovi uuesti','Unknown party':'Sellist parteid pole','Already a member':'Oled juba selle partei liige',
  'Once a week':'Parteid saab vahetada kord nädalas','Voting closed':'Hääletus on läbi','Already voted':'Sa juba hääletasid sel nädalal',
  'Join a party first':'Liitu enne parteiga','Campaign over':'Kampaania on läbi','Go to the campaign bus':'Mine valimisbussi juurde',
  'Too fast':'Liiga kiiresti · proovi uuesti','Enough for today':'Täna on voldikud jagatud ('+rules.perDay+'/'+rules.perDay+')'}
const phases={campaign:'Kampaania · hääletada saab kuni pühapäeva 20:00',voting:'Valimispäev · hääletus kuni 20:00',result:'Valimised on läbi · tulemus all'}
const say=e=>errors[e]||e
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
  const live=id=>e.live.find(r=>r.id===id)?.acts||0
  const party=(q,...kids)=>{const c=card(...kids);c.classList.add('party');c.style.setProperty('--party',q.color);return c}
  const mark=q=>q.id==='tousk'?logoCanvas(96):el('span','ph-swatch')
  const head=card(row({lead:'clock',title:phases[e.phase].split(' · ')[0],sub:{campaign:'Hääletada saab kuni pühapäeva 20:00',voting:'Hääletus kuni 20:00',result:'Tulemus all'}[e.phase]}),
    small(e.closed&&e.phase!=='result'?'Selle nädala hääled on loetud':'Lõpeb '+left(e.ends-net.now())+' pärast'))
  const rule=partyOf(e.policy),out=[head,heading('Kehtib praegu'),rule?party(rule,row({lead:mark(rule),title:rule.name,sub:platforms[rule.id].text})):card(text(policyText(e.policy)))]
  if(e.last){
    const win=partyOf(e.last.winner)
    out.push(heading('Tulemus',e.last.week),card(row({lead:'scores',title:win?'Võitis '+win.name:'Hääli polnud'}),
      ...[...e.last.rows].sort((a,b)=>b.share-a.share).map(r=>{const q=partyOf(r.id);return el('div','ph-share',row({title:q.name,sub:r.votes+' häält · '+r.acts+' voldikut',value:r.share+'%'}),bar(r.share/100,q.color))})))
  }
  out.push(heading('Parteid',e.week))
  for(const q of parties){
    const mine=me.party===q.id,acts=[]
    if(!mine){const b=button(me.party?'Vaheta siia':'Liitu',()=>join(q.id));b.disabled=!me.canSwitch;acts.push(b)}
    if(!me.voted&&open)acts.push(button('Hääleta',()=>vote(q.id),'go'))
    out.push(party(q,row({lead:mark(q),title:q.name,sub:platforms[q.id].text,value:live(q.id),under:'voldikut'}),
      (mine||me.voted===q.id)&&el('div','ph-chips',mine&&chip('Sinu partei','on'),me.voted===q.id&&chip('Sinu hääl','good')),acts.length>0&&actions(...acts)))
  }
  out.push(small(!me.party?'Liitu parteiga, siis saad valimisbussi juures voldikuid jagada.':
    e.phase==='campaign'&&!e.closed?'Voldikuid täna '+me.today+'/'+rules.perDay+' · valimisbussi juures E (kaardil V)':'Kampaania on läbi.'))
  if(note)out.push(small(note,'warn'))
  box.replaceChildren(...out)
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
  ({box}=mount('election','Valimised'))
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
