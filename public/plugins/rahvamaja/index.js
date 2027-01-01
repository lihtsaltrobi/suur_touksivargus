import {way} from '../../room-door.js'
import {along} from '../../venues.js'
import {group,sign,dispose} from '../../art.js'
import {rhythmAudio} from '../../rhythm-audio.js'
import {run as begin,press,letGo,pass,percent} from '../../rhythm.js'
import {speak} from '../../voice-rules.js'
import * as sound from '../../sound.js'
import {hush} from '../../music.js'
import {songs,songOf} from './songs.js'
import * as R from './rules.js'
import * as L from './talk.js'
import * as H from './hall.js'
import {show as onScreen,over as overGame} from '../../screen.js'
import {pad} from '../../rumble.js'
import {roomMark} from '../../pad-rules.js'
// B1928: "Kõik koos ja mööda": the whole hall sings along, the words run on the screen and one taps each syllable in time.
// The server keeps the evening and judges (server/singalong.mjs); this draws the hall, plays the songs and sends the taps.
export const manifest={name:R.show,at:along(R.marker.x,R.marker.z),icon:'🎙',color:0xd9366f,peaceful:true}
export const scenery=H.porch
let w,h,round,song,mine,buffer,sent,held,voices,best,top,want,hud,pads,shelf,said,bubble,heard,crowdAt,last,card,free,ended,who,applause,howl,asked
const now=()=>w.now(),into=()=>round?(now()-round.start)/1000:-99
const leading=()=>!!round&&round.lead?.id===w.net.id
const send=o=>w.net.send({sing:o})
const singing=(t=into())=>!!round&&t>-.3&&t<song.seconds
const audio=rhythmAudio()

// ---- What the server says.
function told(m){
  if(!w)return
  if('best' in m)best=m.best
  if(m.board)top=m.board
  if(m.want!==undefined)want=m.want
  if(m.no)w.toast(m.no)
  if('round' in m)onRound(m.round)
  if(m.hall&&round?.id===m.hall.id){voices=m.hall.voices;who=new Map(m.hall.who)}
  if(m.over)over(m.over)
}
function onRound(r){
  const same=r&&round?.id===r.id,was=leading();round=r||null
  if(!r){song=mine=null;return}
  song=songOf(r.song);if(!same){mine=null;buffer=[];card=null;heard=into();voices=R.from;who=new Map();ended=0;said=new Set();howl=0;ready=null}
  if(h.guest&&(r.lead.npc==null||h.guest.n!==r.lead.npc)){dispose(h.guest.g);h.guest=null}
  if(r.lead.npc!=null&&!h.guest)h.guest=H.guest(w.root,r.lead.npc)
  if(leading()&&!was){
    if(into()<0){w.warp(H.mic.x,H.mic.z-.55,Math.PI);w.p.y=H.stage.high}
    w.toast('Sina juhid ühe salmi! · mikrofon on sinu')
  }else if(was&&!leading())down()
}
function down(){w.warp(0,-6.6,0);w.p.y=0}
let ready=null
// The run begins with the first tap, by the same reckoning as on the server; a leader's is the whole song.
function start(ms){mine=begin(R.chart(round.song,leading()),leading()?0:ms/1000-.2);mine.said=-9}
function tap(what){
  const t=into();if(!round||t<-1||t>song.seconds+.3)return
  const ms=Math.round(now()-round.start)
  if(what===1){
    if(!mine)return
    buffer.push([ms,1]);const r=letGo(mine,ms/1000);if(r)word(r.kept?'KAUNIS!':'liiga lühike',r.kept)
    return
  }
  if(!mine)start(ms)
  buffer.push([ms,what])
  const r=press(mine,what===2?1:0,ms/1000);free=0
  last.set(w.net.id,{t:now(),ok:!!r,what})
  if(what===2)audio.ring('drums','snare',0,.1,.1)
  if(!r){word('mööda',false);if(what!==2)audio.ring('choir',61+Math.random()*3,0,.16,.07);return}
  word(r.mark==='perfect'?'TÄPNE!':'hea',true)
  if(what!==2){
    const q=song.items[r.c.item],n=q?.notes||[]
    if(q)for(const x of n)audio.ring('choir',x.n,Math.max(0,x.at-t),x.len,.13);else audio.ring('choir',chord(t)?.tones[0]||60,0,.9,.1)
  }
}
const word=(text,ok)=>{mine.word=text;mine.ok=ok;mine.said=now()}
function flush(){
  if(!buffer.length||now()-sent<280||!round)return
  sent=now();send({id:round.id,ev:buffer.splice(0,36)})
}

// ---- The sound: the band plays, the hall sings as many voices as it has; out of tune they wander off the note.
const chord=t=>song.chords.findLast(c=>c.at<=t+.01)
const wander=()=>[.55,.13,.04,.02][R.mood(voices)]*(Math.random()*2-1)
function third(n,c){let k=99;for(const x of c.tones)for(const o of [0,12,24]){const d=x+o-n;if(d>=3&&d<k)k=d}return k<10?n+k:null}
function play(t){
  const to=t+.22,m=R.mood(voices),full=voices/R.seats
  if(t<heard-.5||t>heard+1)heard=t
  const due=q=>q.at>=heard&&q.at<to,late=()=>m?Math.random()*.015:Math.random()*.09
  for(const b of song.beats)if(due(b)){
    audio.ring('drums',b.count||!b.strong?'hat':'kick',b.at-t,.05,b.count?.16:b.strong?.12:.06)
    if(b.lead&&b.off&&song.back==='clap')claps(b.at-t,3+full*9,.035)
  }
  for(const c of song.chords)if(due(c)){
    audio.ring('bass',c.root+(m?0:wander()),c.at-t,c.beat*.9,.17)
    const n=Math.round(c.len/c.beat);for(let i=0;i<n;i++)if(song.meter===3?i>0:i%2||n===1)for(const x of c.tones)audio.ring('accordion',x+(m?0:wander()*.6),c.at-t+i*c.beat,c.beat*.42,.028)
  }
  for(const q of song.items)if(due(q)){
    if(q.kind==='clap'){claps(q.at-t,4+full*14,.045);continue}
    const c=chord(q.at),lone=q.lead,share=lone?.35:1
    for(const x of q.notes){
      const at=x.at-t
      // A guest from the hall leads as well as they can.
      if(lone&&!round.lead.id)audio.ring('violin',x.n+(L.guests[round.lead.npc]?.good?.03:.5)*(Math.random()*2-1),at,x.len*.95,.07)
      audio.ring('choir',x.n+wander(),at+late(),x.len,(.025+.05*full)*share)
      if(voices>55)audio.ring('choir',x.n-12+wander(),at+late(),x.len,.05*full*share)
      if(voices>95&&c){const k=third(x.n,c);if(k)audio.ring('choir',k+wander(),at+late(),x.len,.042*full*share)}
      if(voices>140)audio.ring('choir',x.n+12+wander(),at+late(),x.len,.018*share)
    }
  }
  heard=Math.max(heard,to)
  // The dog from the yard helps when nobody else is in tune.
  if(m===0&&t>6&&now()-howl>5200){howl=now();sound.bark(Math.random()<.4)}
}
function claps(at,n,level){for(let i=0;i<Math.round(Math.min(12,n)/2);i++)audio.ring('drums','snare',Math.max(0,at+Math.random()*.05),.08,level*(.6+Math.random()*.6))}

// ---- Litri-Leopold's words, the same for everybody as they go by the round's id.
function speech(kind,seed,seconds){
  if(said.has(kind))return
  said.add(kind);const text=L.of(kind,seed);if(bubble)dispose(bubble.o)
  const rows=[''];for(const x of text.split(' ')){if((rows.at(-1)+' '+x).length>32&&rows.at(-1))rows.push('');rows[rows.length-1]=(rows.at(-1)+' '+x).trim()}
  const o=group(w.root,h.host.g.position.x+(leading()?-.9:.9),H.stage.high+2,h.host.g.position.z);rows.forEach((r,i)=>{sign(o,r,0,(rows.length-1-i)*.3,0,.35+r.length*.09,.28,'#ffffff','#2a1030',true).renderOrder=5})
  bubble={o,text,until:now()+(seconds||2.5+text.length*.065)*1000};speak(text,h.host.g)
}
function talk(t){
  const s=L.seedOf(round.id)
  if(t<-1){
    if(!round.show){if(t<-4.6)speech('alone',s);else speech(round.lead.id!=null?(round.lead.asked?'asked':'up'):round.song,s,4)}
    else{
      const open=round.first,at=t+(open?R.talk.hello:R.talk.between),a=open?5:0
      if(open&&at<5)speech('hello',s,4.8);else if(at<a+5)speech(round.song,s,4.8);else speech(round.lead.id==null?'guest':round.lead.asked?'asked':'up',s,4.5)
    }
  }else if(singing(t)&&t>9){
    const m=R.mood(voices);if(m===0&&!said.has('crash')){speech('crash',s,3);H.confetti(h,w.root,performance.now()/1000,[0xff4fa0,0xe24ab8])} // his sequins;if(m===3)speech('roar',s,3)
  }
}
function over(o){
  const s=L.seedOf(o.id);if(!round||round.id===o.id){round=null;song=null}
  mine=null;ended=now();applause=now()+(o.voices>=85?5200:2600);voices=o.voices;who=new Map();said??=new Set();said.delete('best')
  if(h.guest){const g=h.guest;setTimeout(()=>{if(h?.guest===g&&(!round||round.lead.npc==null)){dispose(g.g);h.guest=null}},4500)}
  speech(o.record&&o.voices>=85?'best':o.voices>=130?'great':o.voices>=85?'fine':'bad',s+(o.voices|0),6)
  if(o.voices>=130||o.record&&o.voices>=85)H.confetti(h,w.root,performance.now()/1000)
  for(let i=0;i<(o.voices>=85?60:22);i++)audio.ring('drums','snare',.1+Math.random()*(o.voices>=85?3.4:1.8),.08,.03+Math.random()*.035)
  if(o.mine?.paid)sound.ping()
  card={...o,until:now()+9000}
  if(w.p.y>.5)down()
}

// ---- The words on the panel. Syllables light up as they are sung; the ball lands on each when it is due.
const W=()=>innerWidth<760&&innerHeight>innerWidth?900:1500
function panel(){
  const c=document.createElement('canvas');c.id='sing';c.lang='et';c.height=290;c.width=W();c.style.display='none';onScreen(c,'panel');return c
}
const face=(weight,size)=>weight+' '+size+'px DM, system-ui, sans-serif'
let laid=null
// Where the syllables of a line stand, and the taps of this singer in it: [{x,w,text,at,len,i (chart index)}].
function layout(x,line,no,chart,wide){
  const key=round.id+no+wide+chart.length;if(laid?.key===key)return laid
  const items=song.lines[no].items.map(i=>({...song.items[i],i})),index=new Map();chart.forEach((c,i)=>{if(c.item!=null)index.set(c.item,i)})
  const own=items.length&&items.every(q=>index.has(q.i));let size=84,parts
  for(;;size-=4){
    x.font=face(800,size);let at=0;parts=[]
    for(const q of items){const text=q.kind==='clap'?'':q.text,b=q.kind==='clap'?size*1.5:x.measureText(text).width;parts.push({...q,x:at,w:b,n:index.get(q.i)});at+=b+(q.glue?0:size*.3)}
    parts.wide=at-size*.3
    if(parts.wide<wide-90||size<30)break
  }
  const left=(wide-parts.wide)/2;for(const q of parts)q.x+=left
  let taps=own?parts.map(q=>({x:q.x+q.w/2,w:q.w,at:q.at,n:q.n,clap:q.kind==='clap',hold:chart[q.n].hold})):[]
  if(!own){const l=[];chart.forEach((c,n)=>{if(c.at>=line.from-.01&&c.at<line.to-.01)l.push({at:c.at,n,clap:c.lane===1,hold:c.hold})});taps=l.map((q,i)=>({...q,x:wide*(i+1)/(l.length+1),w:80}))}
  return laid={key,size,parts,taps,own}
}
const shade={perfect:'#72f6ad',good:'#72f6ad',short:'#ffca28',miss:'#ee5f69'},moodInk=['#ee5f69','#ffca28','#72f6ad','#ffffff'] // how the hall sings
function clapMark(x,cx,cy,r,colour){
  x.strokeStyle=colour;x.fillStyle=colour;x.lineWidth=5;x.beginPath();x.arc(cx,cy,r,0,7);x.stroke()
  x.font=face(900,r*1.05);x.textAlign='center';x.fillText('J',cx,cy+2)
}
function drawPanel(t){
  const c=hud;let on=!!round&&t>-6.5||card&&now()<card.until;c.style.display=on?'block':'none';if(!on)return
  const wide=W();if(c.width!==wide)c.width=wide
  const x=c.getContext('2d'),mid=wide/2,small=wide<1000;x.clearRect(0,0,wide,290);x.textBaseline='middle';x.textAlign='center'
  if(!round){
    const q=card,m=q.mine;x.fillStyle='#ffca28';x.font=face(900,66);x.fillText('Saal laulis '+q.voices+' häälega',mid,58,wide-40)
    x.fillStyle='#fff';x.font=face(700,46);x.fillText(m?'Sinu osa '+m.percent+' %'+(small?'':' · pikim jada '+m.row)+(m.paid?' · +€'+m.paid:''):'Järgmine kord laula kaasa · F iga silbi peal',mid,134,wide-40)
    x.fillStyle=q.record?'#72f6ad':'#c3cede';x.font=face(700,40);x.fillText(q.record?'Õhtu parim!'+(m?.own?' · ja sinu enda rekord':''):m?.own?'Sinu uus rekord':q.best?'Õhtu parim '+q.best.voices+' häält · '+q.best.names.join(', '):'Õhtu parim on veel tegemata',mid,206,wide-40)
    x.fillStyle='#c3cede';x.font=face(600,32);x.fillText(songOf(q.song).title+' · laulis '+q.singers+(q.singers===1?' mängija':' mängijat')+' ja kogu saal',mid,260,wide-40);return
  }
  if(t<-.05){
    x.fillStyle='#ffca28';x.font=face(900,64);x.fillText(song.title,mid,56,wide-40)
    x.fillStyle='#fff';x.font=face(600,40);x.fillText(leading()?'Sina juhid keskmist salmi':'Eeslaulja: '+leader(),mid,126,wide-40)
    x.fillStyle='#c3cede';x.fillText(document.body.classList.contains('touch')?'LAULA iga silbi peal, pikal noodil hoia':'F iga silbi peal, pikal noodil hoia all · J plaksuta',mid,186,wide-40)
    x.fillStyle='#fff';x.font=face(900,62);x.fillText(Math.ceil(-t),mid,250);return
  }
  const no=Math.max(0,song.lines.findIndex(l=>t<l.to-.06)),line=song.lines[no];if(t>=song.seconds)return
  ready??=R.chart(round.song,leading());const chart=mine&&mine.chart.length?mine.chart:ready,q=layout(x,line,no,chart,wide),base=q.own?150:112
  // The band over it: how many sing, and the leader's name in the verse.
  x.textAlign='left';x.font=face(800,32);x.fillStyle=moodInk[R.mood(voices)];x.fillText(voices+' häält',28,30)
  x.fillStyle='#43506a';x.fillRect(small?190:200,22,small?200:300,16);x.fillStyle=moodInk[R.mood(voices)];x.fillRect(small?190:200,22,(small?200:300)*voices/R.seats,16)
  x.textAlign='right';x.fillStyle='#c3cede';if(mine)x.fillText('jada '+mine.streak,wide-28,30)
  x.textAlign='center';if(line.lead){x.fillStyle='#ffca28';x.fillText(leading()?(small?'SINU SALM':'SINU SALM · saal kuulab'):(small?'':'laulab ')+leader(),small?wide*.62:mid+60,30,wide*.3)}
  x.textAlign='left';x.font=face(800,q.own?q.size:q.size*.7)
  for(const s of q.parts){
    if(s.kind==='clap')continue
    const m=q.own?mine?.marks[s.n]:null,k=Math.max(0,Math.min(1,(t-s.at)/s.len)),px=q.own?s.x:mid+(s.x-mid)*.7,pw=q.own?s.w:s.w*.7,y=q.own?base:92
    x.fillStyle=m?shade[m]:t>s.at?'#ffca28':q.own?'#fff':'#c3cede';x.fillText(s.text,px,y)
    if(s.len>=.9){x.fillStyle='#43506a';x.fillRect(px,y+q.size*.52,pw,9);if(k>0){x.fillStyle=m==='short'||m==='miss'?'#ee5f69':'#ffca28';x.fillRect(px,y+q.size*.52,pw*k,9)}}
  }
  for(const s of q.taps){
    const m=mine?.marks[s.n]
    if(s.clap)clapMark(x,s.x,q.own?base:204,32,m?shade[m]:'#fff')
    else if(!q.own){x.fillStyle=m?shade[m]:'#fff';x.font=face(800,44);x.textAlign='center';x.fillText('mmm',s.x,196);x.fillStyle='#43506a';x.fillRect(s.x-45,224,90,8);const k=Math.max(0,Math.min(1,(t-s.at)/s.hold));if(k){x.fillStyle='#ffca28';x.fillRect(s.x-45,224,90*k,8)}}
  }
  // The ball.
  const i=q.taps.findLastIndex(s=>s.at<=t),a=q.taps[i],b=q.taps[i+1],next=song.lines[no+1],y0=q.own?base-q.size*.62:160
  let bx,by=y0
  if(a&&b){const k=(t-a.at)/(b.at-a.at);bx=a.x+(b.x-a.x)*k;by=y0-Math.sin(Math.PI*k)*(q.own?Math.min(38,16+(b.at-a.at)*30):12)}
  else if(b){const k=Math.max(0,1-(b.at-t)/.5);bx=b.x-60*(1-k);by=y0-(q.own?34:12)*(1-k)}
  else if(a)bx=a.x
  if(bx!=null){x.fillStyle='#ee5f69';x.beginPath();x.arc(bx,by-8,15,0,7);x.fill();x.fillStyle='#ffffff';x.beginPath();x.arc(bx-4,by-13,5,0,7);x.fill()}
  x.textAlign='center'
  if(mine&&now()-mine.said<450){x.fillStyle=mine.ok?'#72f6ad':'#ee5f69';x.font=face(900,38);x.fillText(mine.word,Math.max(120,Math.min(wide-120,bx??mid)),q.own?base+q.size*.95:264)}
  else if(!mine&&t<song.seconds-6){x.fillStyle='#ffca28';x.font=face(700,34);x.fillText(document.body.classList.contains('touch')?'Puuduta LAULA, kui pall maandub':'Vajuta F, kui pall maandub silbile',mid,q.own?base+q.size*.95:264)}
  else if(next&&q.own){x.fillStyle='#c3cede';x.font=face(600,38);x.fillText((next.text||'plaks, plaks, plaks'),mid,258,wide-60)}
}
const leader=()=>!round?'':round.lead.id==null?L.guests[round.lead.npc]?.name||'':w.name(round.lead.id)
function bigScreen(t){
  const s=round&&t>=0&&t<song.seconds,no=s?Math.max(0,song.lines.findIndex(l=>t<l.to-.06)):-1,mood=R.mood(voices)
  if(s)H.paint(h.screen,{top:song.title+(song.lines[no].lead?' · '+leader():''),line:song.lines[no].text||'PLAKS PLAKS PLAKS',next:song.lines[no+1]?.text||'',voices,mood})
  else if(round)H.paint(h.screen,{top:'Nüüd laulame',line:song.title,next:t<0&&t>-6?String(Math.ceil(-t)):song.mood})
  else H.paint(h.screen,{top:R.show,line:best?'Õhtu parim '+best.voices+' häält':'Järgmine õhtu '+R.clock((R.nextShow(now())-now())/60e3*60).replace(/:\d\d$/,'')+' min pärast',next:best?best.names.join(', '):'lauliku juurest saab ka kohe laulda'})
}

// ---- The song book: which song to start alone, by its number or a touch.
function shelfOf(){
  const d=document.createElement('div');d.id='singBook';d.lang='et';d.hidden=true
  d.append(Object.assign(document.createElement('p'),{textContent:'Vali laul · saal laulab kaasa'}))
  songs.forEach((s,i)=>{
    const b=document.createElement('button'),n=document.createElement('i'),m=document.createElement('small');n.textContent=i+1;m.textContent=s.mood+' · '+R.clock(s.seconds);m.title=s.source
    b.type='button';b.append(n,s.title,m);b.title=s.source;b.onclick=()=>choose(i);d.append(b)
  })
  onScreen(d,'window');return d
}
// The key before each song: on a controller its own button (B2361).
const keys=()=>{for(const [i,b] of [...shelf.querySelectorAll('button')].entries()){const to=pad.on&&roomMark('rahvamaja',String(i+1),pad.xbox)||String(i+1);if(b.firstChild.textContent!==to)b.firstChild.textContent=to}}
function choose(i){if(songs[i]&&!round&&w)send({start:songs[i].id})}
function touchPads(){
  const d=document.createElement('div');d.id='singPads';d.lang='et';d.hidden=true
  d.innerHTML='<button data-key="KeyJ">PLAKS</button><button data-key="KeyF">LAULA</button>'
  for(const b of d.children){
    const code=b.dataset.key,up=()=>{if(b.classList.contains('on')){b.classList.remove('on');release(code)}}
    b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{};b.classList.add('on');key(code)})
    b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('contextmenu',e=>e.preventDefault())
  }
  overGame(d);return d
}
export function enter(world){
  w=world;round=song=mine=card=best=top=bubble=null;buffer=[];sent=0;held=new Set();voices=R.alone;want=false;said=new Set();heard=-99;crowdAt=0;last=new Map();who=new Map();free=0;ended=0;applause=0;howl=0;laid=ready=null
  h=H.build(w);way(w,0,H.far+.12,Math.PI,{half:1.2,draw:false});const place=(w.net.id||0)%9;w.warp(-3.7+place%3*1.25,-4.5-Math.floor(place/3)*1.1,0);hud=panel();pads=touchPads();shelf=shelfOf();hush(true)
  w.net.onSing=told;asked=0
}
export function key(c){
  const n=/^(?:Digit|Numpad)([1-5])$/.exec(c);if(n)return choose(+n[1]-1)
  const what={KeyF:0,KeyJ:2}[c];if(what===undefined||held.has(c))return
  held.add(c);tap(what)
}
export function release(c){if(held.delete(c)&&c==='KeyF')tap(1)}
// Everybody hears who sings well; a stranger's page sends nothing here, the server tells how each does.
export function pose(body,id,q,t){
  const j=body.userData.joints,on=singing(),b=on?beatAt():0,lead=round?.lead?.id===id,l=last.get(id),mineToo=id===w.net.id
  body.rotation.z=0
  const active=on&&!q.moving&&(lead||(mineToo?!!mine:who.has(id)))
  if(!active&&!(lead&&round))return
  const clap=song&&song.lines.find(x=>into()<x.to)?.lead&&!lead&&song.back==='clap'
  if(on)body.rotation.z=.07*Math.sin(b*Math.PI/2)
  if(lead){j.arms[0].rotation.x=1.35;j.forearms[0].rotation.x=1.5;j.arms[1].rotation.x=on?.7+.7*Math.sin(b*Math.PI/2):.1;j.arms[1].rotation.z=on?.5:.1;j.forearms[1].rotation.x=.4;return}
  const shut=clap?Math.cos(b*Math.PI)<0:false,hit=mineToo&&l?Math.max(0,1-(now()-l.t)/260):0
  j.arms.forEach((a,i)=>{const d=i?1:-1;if(clap){a.rotation.x=1;a.rotation.z=-d*(shut?.34:-.05);j.forearms[i].rotation.x=.75}else{a.rotation.x=.25+.5*hit;a.rotation.z=d*(1.1-.2*hit);j.forearms[i].rotation.x=.5+.4*hit}})
}
// The beat of the song now, counted through its changes of pace.
function beatAt(){
  const t=into(),l=song.beats;let i=l.findLastIndex(b=>b.at<=t);if(i<0)return 0
  const a=l[i],b=l[i+1];return i+(b?(t-a.at)/(b.at-a.at):Math.min(1,(t-a.at)*2))
}
// From the edge of the stage one sees oneself and the hall behind; who leads is seen from the hall in the verse, else over the shoulder.
export function view(camera){
  const t=into(),p=w.p
  if(!round||t<-2.6||t>song.seconds+1.5)return false
  const tall=camera.aspect<1
  if(leading()){
    const own=song.lines.find(l=>t<l.to)?.lead
    if(own){camera.position.set(tall?.6:2.6,2.5,tall?-3.4:-4.9);camera.lookAt(tall?.4:.5,2.45,-11)}
    else{camera.position.set(tall?1:2.4,3.6,tall?-15:-14.3);camera.lookAt(0,1.7,-3)}
    return true
  }
  if(p.moving){free=now();return false}
  if(!mine||now()-free<2500)return false
  const x=Math.max(-5,Math.min(5,p.x));camera.position.set(tall?x:x*.6+1.2,tall?3.2:2.7,-8.5);camera.lookAt(tall?x:x*.8,1.75,-1);return true
}
export function tick(dt=.016){
  const time=performance.now()/1000;if(!asked){asked=1;send({look:1})}
  const t=into(),on=singing(t),lead=leading()
  if(round&&t>song.seconds+8){round=song=mine=null} // the word of the end was lost
  if(round){
    if(lead&&!mine&&t>-1)start(0)
    if(mine&&pass(mine,t)){word('mööda',false)}
    if(t>-.4&&t<song.seconds)play(t)
    talk(t);flush()
    // Two on one spot stand side by side, or their arms would grow out of each other.
    if(on&&!lead&&!w.p.moving&&w.p.y<.5)for(const q of w.others)if(Math.hypot(q.x-w.p.x,q.z-w.p.z)<1.1)w.p.x=Math.max(-7.5,Math.min(7.5,w.p.x+(w.p.x===q.x?w.net.id>q.id:w.p.x>q.x)*2*dt-dt))
    // Whoever sings steps back to the first row, out of the way of the stage.
    if(mine&&!lead&&on&&!w.p.moving&&w.p.y<.5&&w.p.z<-4.5)w.p.z=Math.min(-4.5,w.p.z+dt*2.5)
    if(lead)Object.assign(w.p,{x:H.mic.x,y:H.stage.high,z:H.mic.z-.55,a:Math.PI,moving:false})
  }
  const beat=on?beatAt():null,line=on?song.lines.find(l=>t<l.to):null,mood=R.mood(voices),step=Math.min(.1,dt)
  H.moveCrowd(h.crowd,{t:time,dt:step,beat,share:on?voices/R.seats:now()<applause?.7:.05,mood:on?mood:2,clap:!!line&&(line.lead||!line.text)&&song.back==='clap',humming:song?.back==='hum',applause:now()<applause&&!on})
  H.moveStage(h,{t:time,dt:step,beat,mood:on?mood:2,talking:!!bubble,leader:line?.lead})
  if(bubble){if(now()>bubble.until){dispose(bubble.o);bubble=null}}
  drawPanel(t);bigScreen(t)
  const touch=document.body.classList.contains('touch'),show=!!round&&t>-2.5&&t<song.seconds;pads.hidden=!(touch&&show);document.body.classList.toggle('sing-on',touch&&show)
  const evening=R.showAt(now()),ask=!round&&!(card&&now()<card.until)&&!evening&&Math.hypot(w.p.x-H.book.x,w.p.z-H.book.z)<4.8;if(ask&&shelf.hidden)keys();shelf.hidden=!ask
  if(!round||t<-1){
    if(lead)w.prompt('E','Jään saali',()=>send({no:1}))
    else w.prompt('E',want?'Võta käsi alla':'Käsi püsti · tahan lavale',()=>send({want:want?0:1}))
  }
  if(on)return 'Laula: '+(line?.text||'plaks, plaks, plaks')+(mine||touch?'':' · F iga silbi peal')
  if(round)return 'Valmistu laulma: '+song.title+' · '+Math.ceil(-t)+' s · eeslaulja '+leader()
  if(evening)return 'Oota, kohe tuleb järgmine laul'+(want?' · käsi on püsti':'')
  const left=(R.nextShow(now())-now())/1000
  return 'Oota, lauluõhtu algab '+R.clock(left)+' pärast'+(touch?'':' · 1–5 alusta laulu kohe')+(want?' · käsi on püsti':'')+(touch?'':' · X lahku')
}
// For the browser check (dev/singalong-check.mjs).
export const state=()=>w&&{round,song,mine,voices,best,top,want,card,t:into(),leading:leading(),held:[...held],who:[...who],drawn:H.drawn(h.crowd),chart:round?mine?.chart||R.chart(round.song,leading()):null,said:bubble?.text||'',now:now()}
export const busy=()=>!!round&&(mine||leading())&&into()>-1
export function exit(){
  if(w.net.onSing===told)w.net.onSing=null
  audio.close();hush(false);hud?.remove();pads?.remove();shelf?.remove();document.body.classList.remove('sing-on')
  w=h=hud=pads=shelf=round=song=mine=bubble=null
}
