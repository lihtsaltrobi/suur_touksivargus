// B2099: work as a snow-shoveller in winter (lumi-rules.js: the places and the rules, lumi-art.js: how it looks,
// server/lumi.mjs: the snow everybody shares). Who asks stands by the path; with their shovel one pushes the snow by
// walking, throws it aside, chops the ice and spreads sand. The page does each move at once and tells the server, which
// does the same and pays. Nothing runs while no path is near.
import {quits} from './pad-extras.js'
import {T,box,orb} from './art.js'
import {puff} from './puffs.js'
import * as sound from './sound.js'
import {toast,mapMarks} from './hud.js'
import {speak} from './voice-rules.js'
import {releaseMouse} from './input.js'
import {earned} from './earn.js'
import {track} from './job-registry.js'
import {isDown} from './folk.js'
import {now as today,onSeason} from './season.js'
import {today as sky} from './weather.js'
import {lay} from './hand-place-rules.js'
import {G,w,p,net,town,outside,down,onSetup,onFrame,onKey,onPrompt,ask,testApi,distance,seldom,ui,playerOf,deed} from './game.js'
import {looks,person,drop as gone,live,say} from './vargamae-people.js'
import * as L from './lumi-rules.js'
import {patch,make,hands,drop} from './lumi-art.js'
import {cap} from './night-plough-art.js'
import {firm as plough} from './plough.js'
import {skillWord} from './plough-rules.js'

// ---- Who asks (a yellow jacket and a woolly hat) and the neighbour (a headscarf and a long coat), made up.
L.sites.forEach((s,i)=>{
  const she=/esimees|Haldur/.test(s.who)
  looks['lumi'+s.id]={look:(i*2+1)%4,name:s.who,at:she?{model:1,hair:2,hairColor:i%5,skin:0,gear:1,bag:3,jewel:0,fit:[6,11,1,2,2,10]}:{model:0,hair:i%3,hairColor:i%5,skin:0,gear:1,bag:3,tall:4+i%3,mass:6+i,fit:[6,11,1,2,2,10]},
    dress(){return {}}}
  looks['muti'+s.id]={look:i%4,name:s.by,at:{model:1,hair:3,hairColor:4,skin:0,gear:0,bag:3,jewel:0,tall:2,mass:6,fit:[9,[8,3,10,5,6][i],4,2,2,10]},
    dress({head}){const c=[0xb84a4a,0x4f7a8c,0xc9a24a,0x6a8a4f][i%4];orb(head,c,0,1.815,.045,.4,.37,.4);box(head,c,0,1.55,-.12,.14,.1,.05);return {}}}
})

// B2280: the owners of the cars that the night plough walled in (L.digs): they stand by, and it is they who watch where the snow goes.
L.digs.forEach((s,i)=>{const she=/Triin|Leelo|Galina/.test(s.who);looks['lumi'+s.id]={look:i%4,name:s.who,at:she?{model:1,hair:[2,7,3][i%3],hairColor:i%6,skin:0,gear:1,bag:3,jewel:0,fit:[9,[8,3,10,5][i%4],4,2,2,10]}:{model:0,hair:i%3,hairColor:(i+2)%5,skin:0,gear:i%2,bag:3,tall:3+i%5,mass:4+i,fit:[4+i%3,5,1,2,2,10]},dress(){return {}}}})
const watcher=q=>q.s.car?q.who:q.by,tipsOf=q=>q.s.car?L.digTips:L.tips

const near=new Map() // path's id -> {s, st, known, art, tile, who, by, p: ids of who works there, half, ice, cap: the snow on a car}
let mine=null,load=0,sentAt=0,asked=0,looked=0,said=0,scan=9,sent='',told='',goods=0,wasSnowing=false,last=''
const pending=new Set(),acts=new Map(),tools=new Map()
const winter=()=>today.season==='winter'
const site=()=>mine&&L.byId[mine.id],spot=()=>mine&&near.get(mine.id)
const free=()=>p.room==='city'&&!w.game&&!down()&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!G.boat&&!G.heli
function send(o){if(!net.online)return toast('Levi pole');net.send({lumi:o})}
const once=o=>{if(performance.now()-asked>400){asked=performance.now();send(o)}}
const pick=a=>a[Math.floor(Math.random()*a.length)]

// ---- What the server says.
function receive(m){
  const q=m.id&&near.get(m.id)
  if(q){
    if(typeof m.c==='string'){
      if(L.read(q.s,q.st,m)){q.known=true;q.art?.all()}
      if(mine?.id===m.id)for(const k of pending)q.st.cells[k]=Math.min(q.st.cells[k],q.kept?.get(k)??9)
    }else if(m.c)for(let i=0;i<m.c.length;i+=2){if(pending.has(m.c[i]))continue;q.st.cells[m.c[i]]=m.c[i+1];mark(q,m.c[i])}
    if(Array.isArray(m.i))for(let i=0;i<m.i.length;i+=2){q.st.ice[m.i[i]]=m.i[i+1];mark(q,m.i[i])}
    if(Array.isArray(m.s))for(const k of m.s){q.st.sand[k]=1;mark(q,k)}
    if(m.b&&typeof m.c!=='string'){const b=q.st.bank[m.b[0]],was=b.slice();L.unpack(m.b[1],b,L.MOST);for(let i=0;i<b.length;i++)if(b[i]!==was[i])q.art?.touch(i)}
    if(m.p)q.p=m.p
    if(m.act&&m.act[0]!==net.id)show(q,...m.act)
  }
  if(m.error){last=m.error;toast(m.error)}
  if('you' in m){
    const was=mine;mine=m.you||null
    if(!mine){load=0;pending.clear()}
    else if(!was||!pending.size&&performance.now()-sentAt>350)load=mine.load
  }
  if(m.did==='take'){
    last='take';told='';goods=0;sound.thud(.5);toast('Labidas käes · lükka lund kõndides, E viskab kõrvale')
    const o=near.get(m.id);if(o?.st.wish&&watcher(o))say(watcher(o),tipsOf(o).begin,6)
  }
  if(m.over)over(m.over)
}
function over(o){
  const s=L.byId[o.site],q=near.get(o.site);last=o.how
  const words=o.how==='done'?s.thanks:o.how==='melted'?s.melted:o.how==='part'?'Pool tööd, pool tasu. Ausalt mõõdetud.':''
  if(words&&q?.who)speak(words,q.who.g) // B2308: from where they stand; the toast shows the same words
  toast((words?s.who+': „'+words+'“':'Labidas jäi maha')+(o.pay?' · +€'+o.pay:''))
  if(o.pay){earned(o.pay,'lumi');sound.ping();deed('good')}
  if(o.happy&&q&&watcher(q))say(watcher(q),tipsOf(q).happy,7)
  // B2106: how far one is from a firm of one's own, and once, that it is time.
  if(o.skill){
    plough.receive({skill:o.skill})
    if(o.opens)setTimeout(()=>ui.choose(s.who,'„Sind teavad juba kõik majad. Tee oma lumefirma! Masinat saad rentida päevaks, kliendid ootavad.“',[['Vaatan kohe',()=>plough.show()],['Mõtlen veel',()=>toast('Lumefirma leiad telefonist: äpp „Äri“')]],{who:near.get(o.site)?.who?.g}),1500)
    else setTimeout(()=>toast('Oma firmani · '+skillWord(o.skill)),3200)
  }
}
const mark=(q,k)=>q.art?.touch(Math.floor(k/q.s.nv))

// ---- The moves: what one sees of them, one's own and the others'.
function show(q,id,what,arg){
  const u=id===net.id?p:w.others.find(v=>v.id===id);if(!u)return
  acts.set(id,{what,arg,at:G.elapsed});const loud=distance(u)
  if(loud>40)return
  if(what==='toss'){
    const [vx,vz]=[-Math.sin(q.s.a),Math.cos(q.s.a)].map(v=>v*(arg?1:-1)),x=u.x-Math.sin(u.a)*.7,z=u.z-Math.cos(u.a)*.7
    for(let i=0;i<7;i++)puff('snow',x+vx*.3,u.y+.5,z+vz*.3,vx*(1.6+Math.random()),vz*(1.6+Math.random()),.8)
    if(loud<20)sound.thud(.35)
  }
  if(what==='chop'){const [a,b]=L.middleOf(q.s,arg),[x,z]=L.world(q.s,a,b);for(let i=0;i<4;i++)puff('snow',x,u.y+.05,z,0,0,.4);if(loud<25)sound.clang(loud+8)}
  if(what==='sand'&&loud<15)sound.rustle(.25)
}
// Walking with the shovel moves the snow before it.
const found=[]
function shove(){
  const q=spot(),s=q.s,st=q.st
  if(load>0){const side=L.over(s,p.x,p.z,p.a);if(side>=0)return toss(side)}
  if(!p.moving)return
  L.under(s,st,p.x,p.z,p.a,found);if(!found.length)return
  if(load>=L.blade.load){if(told!=='full'){told='full';toast('Labidas on täis · E viskab kõrvale')}return}
  const got=L.scoop(st,found,load);if(!got)return
  load+=got;q.kept??=new Map()
  for(const k of found){pending.add(k);q.kept.set(k,st.cells[k]);mark(q,k)}
  const x=p.x-Math.sin(p.a)*.9,z=p.z-Math.cos(p.a)*.9
  if(Math.random()<.25)puff('snow',x,p.y+.12,z,0,0,.35)
  if(performance.now()-said>420){said=performance.now();sound.rustle(.35)}
}
function flush(){
  if(!pending.size||performance.now()-sentAt<200)return
  sentAt=performance.now();const list=[...pending];pending.clear();spot()?.kept?.clear();send({push:list.slice(0,60)})
}
function toss(side=L.sideOf(site(),p.x,p.z,p.a)){
  const q=spot();if(!q||!load)return
  sentAt=0;flush();L.heap(q.st,side,L.rowOf(q.s,p.x,p.z,p.a),load);for(let i=0;i<q.s.nu;i++)if(q.st.bank[side][i])q.art?.touch(i)
  load=0;told='';send({toss:side});sentAt=performance.now();show(q,net.id,'toss',side)
  const by=watcher(q);if(q.st.wish&&by){
    if(side===q.s.house){if(G.elapsed>(q.scold||0)){q.scold=G.elapsed+9;say(by,pick(tipsOf(q).bad),4)}}
    else if(++goods%(q.s.car?3:6)===(q.s.car?2:3))say(by,pick(tipsOf(q).good),5)
  }
}
let struck=0
function blow(k){
  if(performance.now()-struck<L.chop.every)return
  const q=spot();struck=performance.now();send({chop:k});show(q,net.id,'chop',k) // the ice goes when the server says so
}
function strew(){
  if(performance.now()-struck<L.sand.every)return
  const q=spot();struck=performance.now()
  if(!L.strew(q.s,q.st,p.x,p.z,p.a).length)return toast('Siin on juba liiva')
  send({sand:true})
  show(q,net.id,'sand',0)
}

// ---- Near a path: its snow, who asks and the neighbour come; far from it they go.
function open(s){const q={s,st:L.empty(s),known:false,art:null,tile:null,who:null,by:null,p:[]};near.set(s.id,q);if(net.online)net.send({lumi:{look:s.id}})}
function shut(q){q.art?.drop();q.cap?.drop();if(q.who)gone(q.who);if(q.by)gone(q.by);near.delete(q.s.id)}
function look(){
  const on=winter()&&p.room==='city'&&!w.game
  if(near.size&&looked!==net.id&&net.online)for(const q of near.values())net.send({lumi:{look:q.s.id}}) // a new connection
  looked=net.id
  for(const s of L.all){
    const q=near.get(s.id),d=distance(s)
    if(!q){if(on&&d<L.reach.see)open(s);continue}
    if(!on||d>L.reach.see+30){shut(q);continue}
    // The tile it lies on may be built again (another season, another sharpness).
    const t=town.current?.(s.x,s.z)
    if(q.tile&&q.tile!==t){q.art?.drop();q.art=null;q.cap?.drop();q.cap=null;q.tile=null}
    if(!q.art&&q.known&&t?.built){q.tile=t;q.art=patch(s,q.st);if(s.car)q.cap=cap(s.car)}
    if(q.cap)q.cap.set(1-L.progress(q.st))
    const people=d<70&&q.art
    if(people&&!q.who){const o=L.askAt(s);q.who=person('lumi'+s.id,o,{role:true,talk:false});q.who.a=o.a}
    if(!people&&q.who){gone(q.who);q.who=null}
    if(people&&q.st.wish&&!s.car&&!q.by){const o=L.byAt(s);q.by=person('muti'+s.id,o,{role:true,talk:false});q.by.a=o.a}
    if(q.by&&(!people||!q.st.wish)){gone(q.by);q.by=null}
  }
}
const marks=L.sites.map(s=>({...L.askAt(s),color:0x4f8fc4,icon:'!',label:'Lumelükkaja · '+s.name}))
function season(){
  for(const m of marks){const i=mapMarks.indexOf(m);if(winter()&&i<0)mapMarks.push(m);if(!winter()&&i>=0)mapMarks.splice(i,1)}
  if(!winter())for(const q of [...near.values()])shut(q)
}
onSetup(()=>{net.onLumi=receive;season();onSeason(season)})

// ---- Words with who asks.
function talk(q){
  const s=q.s;releaseMouse()
  if(mine){
    const f=L.phase(q.st),done=f==='valmis'
    if(done)return once({back:true})
    return ui.choose(s.who,'„Veel on teha: '+L.phases[f].toLowerCase()+'. Või annad labida tagasi ja maksan selle eest, mis tehtud.“',[['Teen lõpuni',()=>{}],['Annan labida tagasi',()=>once({back:true})]],{who:q.who.g})
  }
  if(!L.offered(q.st)&&!q.p.length)return ui.choose(s.who,'„Siin on praegu puhas. Aga vaata taevasse: uus töö on juba teel.“',[['Selge',()=>{}]],{who:q.who.g})
  ui.choose(s.who,'„'+s.ask+'“ Tasu käib lükatud lume järgi, '+L.payText(s)+'.',[['Anna labidas',()=>once({take:s.id})],['Teine kord',()=>{}]],{who:q.who.g})
}
quits(()=>mine&&!w.game?'Töö: Lumelükkaja':'')
onKey(50.53,e=>{if(e.code==='KeyX'&&mine&&!w.game&&!p.ride){once({quit:true});return true}})
onPrompt(77.9,()=>{
  if(!near.size||!free())return false
  for(const q of near.values()){
    if(q.who&&!isDown(q.who.g)&&(!mine||mine.id===q.s.id)&&distance(q.who.g.position)<L.reach.talk&&!(load>8))return ask('E',mine?L.phase(q.st)==='valmis'?'Anna labidas tagasi':'Räägi · '+q.s.who:'Räägi · '+q.s.who,()=>talk(q))
  }
  const q=spot();if(!q?.known)return false
  const [u,v]=L.local(q.s,p.x,p.z),by=u>-2&&u<q.s.len+2&&Math.abs(v)<q.s.wide/2+1.6
  if(!by)return false
  if(load>0)return ask('E','Viska lumi kõrvale',()=>toss())
  const k=L.iceNear(q.s,q.st,p.x,p.z);if(k>=0)return ask('E','Raiu jääd',()=>blow(k))
  if(L.phase(q.st)==='liiv')return ask('E','Puista liiva',strew)
  return false
})

// ---- Frames.
onFrame(229.4,()=>{
  if(!mine)return seldom
  const q=spot();if(!free()||!q?.known||L.phase(q.st)!=='lumi')return
  const [a,b]=L.blade.pace;G.pace=(G.pace??1)*(a+(b-a)*load/L.blade.load)
})
const plan={see:null,pose:'hips',talk:false}
onFrame(343.4,dt=>{
  if((scan+=dt)>.5){scan=0;look();if(mine)advise()}
  if(!near.size)return mine?undefined:seldom
  for(const q of near.values()){
    q.art?.step()
    for(const o of [q.who,q.by])if(o&&!isDown(o.g)){const d=distance(o.g.position);plan.see=d<16?p:null;plan.talk=d<4;plan.pose=o===q.by?'fold':'hips';live(o,dt,plan)}
  }
  if(!mine)return
  if(spot()?.known&&free())shove()
  flush()
})
// A word at each turn of the work.
function advise(){
  const q=spot();if(!q?.known)return
  const l=L.left(q.st),f=L.phase(q.st,l),falls=sky.snow&&sky.rain>.25
  if(falls&&!wasSnowing&&q.who&&f!=='valmis')say(q.who,L.chat.snowing,6)
  wasSnowing=falls
  if(sent!==mine.id+f){const first=!sent.startsWith(mine.id);sent=mine.id+f;if(!first&&q.who&&f==='jaa')say(q.who,L.chat.ice,5);if(!first&&f==='liiv'){if(q.who)say(q.who,L.chat.sand,6);toast('Jää on läinud · puista liiva')}if(!first&&f==='valmis'){sound.ping();toast('Puhas! Vii labidas tagasi · '+q.s.who)}}
  if(!q.half&&l.snow<.5&&q.who){q.half=true;say(q.who,L.chat.half,5)}
}
const status=()=>{
  const q=spot(),s=site();if(!q?.known)return (s.car?'Kaeva auto lumest välja: ':'Lükka kõnnitee puhtaks: ')+s.name
  const l=L.left(q.st),f=L.phase(q.st,l),part=Math.floor(100*L.progress(q.st,l))
  return (s.car&&f==='lumi'?'Kaeva auto lumest välja':L.phases[f])+(f==='lumi'?' · puhas '+part+'% · labidas täis '+Math.round(100*load/L.blade.load)+'%':f==='jaa'?' · jääd veel '+l.ice:f==='liiv'?' · '+part+'%':', '+s.who+' ootab')+(q.st.wish&&f==='lumi'?s.car?' · viska kõnniteele':' · ära lükka akna alla':'')
}
// Before the letter that waits in the phone (kutse.js 303).
onFrame(302.9,()=>{if(!mine)return seldom;if(!w.game&&!G.objective)G.goal('lumi',status())})

// The tool in the hands of all who work here, over the walk (470) and the hands (475).
const at=new T.Vector3()
function held(id,q){
  const o=G.actors.get(id===net.id?'me':id),u=playerOf(id===net.id?'me':id);let t=tools.get(id)
  const seen=o?.body&&u&&u.room==='city'&&!w.game&&!u.ride&&!u.seat&&!o.pose&&!o.act&&o.visible!==false&&distance(u)<90
  if(!seen){if(t)t.g.visible=false;return}
  const act=acts.get(id),kind=act?.what==='chop'&&G.elapsed-act.at<1.1?'kang':L.toolOf(q.phase)
  if(t?.kind!==kind){if(t)drop(t.g);tools.set(id,t={kind,g:make[kind](outside)})}
  const k=act&&act.what===(kind==='labidas'?'toss':kind==='kang'?'chop':'sand')?Math.min(1,(G.elapsed-act.at)/(kind==='labidas'?.5:.36)):1,swing=Math.sin(Math.PI*k),a=o.rotation.y,g=t.g
  g.visible=true;g.position.copy(o.position);g.rotation.set(0,a,0)
  if(kind==='labidas'){
    const s=q.s,f=L.facing(s,a),right=(act?.arg?1:-1)*(f[0]>=0?1:-1) // which hand the bank is at
    g.position.y+=.42*swing;g.rotation.y=a-right*1.05*swing
    g.userData.snow.visible=id===net.id?load>6||k<.45:k<.45||u.moving;g.userData.snow.scale.setScalar(id===net.id&&k>=.45?.45+.55*load/L.blade.load:.9)
  }else if(kind==='kang')g.position.y+=.38*swing-.04
  g.updateMatrixWorld(true)
  const {arms,forearms}=o.body.userData.joints;if(!arms||!forearms)return
  o.updateMatrixWorld(true)
  for(const i of [0,1]){
    const h=hands[kind][i?0:1];at.set(...h);if(kind==='liiv'&&i){at.x+=.28*swing;at.y+=.16*swing;at.z-=.3*swing}
    g.localToWorld(at);arms[i].parent.worldToLocal(at).sub(arms[i].position);lay(arms[i],forearms[i],at)
  }
}
onFrame(476.2,()=>{
  let any=false
  for(const q of near.values()){if(!q.p.length||!q.known)continue;any=true;q.phase=L.phase(q.st);for(const id of q.p)held(id,q)}
  if(tools.size)for(const [id,t] of tools)if(![...near.values()].some(q=>q.p.includes(id))){drop(t.g);tools.delete(id);acts.delete(id)}
  if(!any)return seldom
})

const nearest=()=>winter()?L.sites.filter(s=>{const q=near.get(s.id);return !q?.known||L.offered(q.st)}).sort((a,b)=>distance(a)-distance(b))[0]:null
track('lumi',{
  at:()=>{const s=nearest();return s?{...L.askAt(s),label:s.name}:null},
  step(){
    if(mine){const q=spot(),done=q?.known&&L.phase(q.st)==='valmis',o=L.askAt(site());return done?{i:2,at:{...o,label:site().who}}:{i:1,at:null,text:status()}}
    const s=nearest();return s?{i:0,at:{...L.askAt(s),label:s.name}}:null
  },
  stop(){if(mine)once({quit:true})}
})
testApi({lumi:{L,near,receive,send:o=>net.send({lumi:o}),take:id=>send({take:id}),toss:()=>toss(),get mine(){return mine},get load(){return load},get last(){return last},status:()=>mine&&status(),prompt:()=>G.action?.label,talk:id=>talk(near.get(id))}})
