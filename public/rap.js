// B1654 (Andres): the rap battle in front of Linnahall in play. What is said when, who stands where and what the crowd does
// come from the shared clock (rap-rules.js), so everybody there sees and hears the same battle; the votes, who is on the stage and what
// they chose come from the server (server/rap.mjs). Here the stage and the people are built, one a frame, when the player is near at the
// hour, posed and given their words (chats-bubble.js), and taken away again. E in the crowd cheers, then votes; when the stage
// is free E steps up and answers one of the rappers. Away from the hour or the place it costs a few comparisons a frame.
import {T,group,pedestrian,dispose} from './art.js'
import {stand as bystander} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {poseNpc,stepNpc} from './npc-motion.js'
import {say as mouth,express} from './face-art.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import {headingTo} from './facing.js'
import {daylightAt} from './clock.js'
import {hinge} from './hinge.js'
import {heard as through} from './hush.js'
import {stageBus} from './stage-audio.js'
import {releaseMouse} from './input.js'
import {toast} from './hud.js'
import {earned} from './earn.js'
import * as sound from './sound.js'
import {setHead} from './head-turn-rules.js'
import {people,clips,host} from './rap-lines.js'
import {recorded} from './voice.js'
import {voiceId} from './voice-rules.js'
import * as R from './rap-rules.js'
import {beat,speakOn,quiet,soundState} from './rap-sound.js'
import {stage,deckTop,gather,mics,none,light} from './rap-art.js'
import {G,onSetup,onFrame,onPrompt,testApi,ask,p,w,net,ui,town,outside,floor,down,afar,seldom} from './game.js'

const wears=(model,skin,hair,hairColor,gear,fit,more)=>({model,skin,hair,hairColor,gear,fit,bag:3,jewel:0,...more})
const looks={
  k:wears(0,0,0,0,3,[0,8,0,1,2,10],{tall:7,mass:10}),        // a cap, a green jumper, boots
  t:wears(1,1,2,1,2,[6,11,1,2,0,6],{tall:4,jewel:3}),        // a yellow jacket, sunglasses
  h:wears(0,2,5,1,0,[5,6,1,2,1,2],{tall:3})}                 // a red blazer
const lines={k:['Kruus on elu.','Kas sa Raplas oled käinud?'],t:['Kas sul parkimiskell on?','Riim on makstud.'],h:['Lava on seal, publik on siin!']}
let state={votes:{k:0,t:0},stage:null},shift=0,made=null,held=null,said='',moving=null,asked=-Infinity,card=-1,told=0,mine={},mood=null
const cheering=new Map(),stats={ms:0,frames:0}
const bus=stageBus('rap',.5)
const end=()=>state.end||R.endOf()
// The show now: {id,t,start}. held: a moment kept for pictures.
function time(){
  if(held)return held.t>=-R.early&&held.t<R.endOf(R.lastStep)?held:null
  const now=net.now()+shift,m=R.moment(now,net.epoch,Math.max(end(),R.endOf()))
  return m&&m.t<(state.show===m.id?end():R.endOf())?m:null
}
const votes=m=>state.show===m.id?state.votes:{k:0,t:0}
const onStage=m=>state.show===m.id?state.stage:null
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.carry&&!p.swimming&&!p.seat&&!down()&&!G.boat&&!G.heli
const guestActor=s=>s&&G.actors.get(s.id===net.id?'me':s.id)

// ---- The lines of now: the battle's, then the guest's or the host's call. The winner's line needs the votes.
let lineKey='',all=[]
function script(m){
  const s=onStage(m),v=votes(m),key=[m.id,v.k,v.t,s?.id,s?.from,s?.picks].join('|')
  if(key!==lineKey){
    lineKey=key
    const won=R.winner(m.id,v)
    all=[...R.plan(m.id).lines,{who:'h',text:host.won[won],at:R.times.won,long:3*R.bar,kind:'over',won},...s?R.guestLines(m.id,s):[]]
  }
  return all
}
function lineNow(m){
  const s=onStage(m)
  return R.lineAt(script(m),m.t)||(m.t>=R.times.free&&!s?R.calling(m.id,m.t):null)
}

// ---- Built one thing a frame.
function open(){
  const s=stage(outside,floor);made={...s,tile:town.current(R.site.x,R.site.z),people:{},crowd:null,making:null,mics:null}
}
function build(){
  const who=['h','k','t'].find(k=>!made.people[k])
  if(who){
    const a=bystander(pedestrian(outside,0,looks[who],true));a.name=people[who].name;a.visible=false
    folk(a,{name:people[who].name,lines:lines[who]});made.people[who]=a;return
  }
  made.mics??=mics(outside,4)
  if(made.crowd)return
  made.making??=gather(outside)
  const got=made.making.next().value
  if(got){made.crowd=got;got.list.forEach((a,i)=>{bystander(a);folk(a,{name:'Räpilahingu külaline',minor:true})})}
}
function close(){
  if(!made)return
  clearBubbles(ring);clearBubbles(shouting)
  // Half built: what is there of the crowd is thrown away with it.
  if(made.making&&!made.crowd)for(let q;!(q=made.making.next()).done;)if(q.value){q.value.drop();break}
  made.crowd?.drop();if(made.mics){made.mics.removeFromParent();made.mics.dispose()} // its shape stays
  for(const a of Object.values(made.people))dispose(a)
  dispose(made.g);made=null;said=''
}
const ring={},shouting={}

// ---- Where they stand and how.
const v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),one=new T.Vector3(1,1,1),M=new T.Matrix4()
const deckY=(l,ground)=>{ // up the edge of the deck within half a metre
  const out=Math.max(Math.abs(l.x)-R.deck.w/2,Math.abs(l.z)-R.deck.d/2);return out>.5?ground:Math.max(ground,made.top-(out>0?(made.top-ground)*out*2:0))
}
function place(a,l){const o=R.site.world(l.x,l.z);a.position.set(o.x,deckY(l,floor(o.x,o.z)),o.z)}
const mix=(a,b,u)=>a+(b-a)*u
function put(a,l,t,i,look){
  a.visible=!!l;if(!l||isDown(a))return !!l
  place(a,l)
  const j=a.userData.joints
  if(l.walks){a.rotation.y=l.a+R.site.a;stepNpc(a,t,i);return false}
  a.rotation.y=look;poseNpc(j,0,0,t+i);return true
}
// One of the three with a microphone: bounces with the beat, talks with the other hand, turns to whoever it is about.
function rapper(who,m,t,l,s,i,b){
  const a=made.people[who];if(!a)return
  const spot=R.stand[who],at=R.walk(spot,i,m.t,end())
  const against=s&&who===R.rivalOf(m.id,s.n)?R.stand.g:who==='h'?null:R.stand[who==='k'?'t':'k'],speaks=l?.who===who
  const front=R.site.world(spot.x*.4,9),eye=against?R.site.world(against.x,against.z):front,here=R.site.world(spot.x,spot.z)
  // To the crowd while rapping, half to the other one; when the other one raps, at them.
  const to=headingTo(here,front),d=against?Math.atan2(Math.sin(headingTo(here,eye)-to),Math.cos(headingTo(here,eye)-to)):0
  if(!put(a,at,t,i,to+d*(who==='h'?0:speaks?.35+.2*Math.sin(b*Math.PI/8):.72)))return hand(i,null)
  if(isDown(a))return hand(i,null)
  const j=a.userData.joints,[left,right]=j.arms,verse=speaks&&(l.kind==='rap'||l.kind==='jab'),beatUp=Math.abs(Math.sin(b*Math.PI))
  const dip=verse?.055:.025;j.body.position.y-=dip*beatUp;j.shins.forEach(k=>{k.rotation.x-=dip*4*beatUp});j.legs.forEach(k=>{k.rotation.x+=dip*2.2*beatUp})
  if(speaks||who==='h'){
    right.rotation.set(1.02,0,-.42);j.forearms[1].rotation.set(1.62,0,0)
    if(verse){const w1=Math.sin(b*Math.PI),w2=Math.sin(b*Math.PI/2+1);left.rotation.set(.85+.4*w1,0,-.35-.2*w2);j.forearms[0].rotation.x=.75+.35*w2;j.body.rotation.y+=.12*w2;j.body.rotation.x-=.09+.05*w1}
    else if(speaks){const w1=Math.sin(t*2.6);left.rotation.set(.9+.2*w1,0,-.5);j.forearms[0].rotation.x=.7+.2*w1
      if(l.kind==='count'||l.kind==='over'||l.calls){const side=l.for||l.calls||l.won;left.rotation.set(side==='t'?1.2:2.4,0,side==='t'?-.2:-.55);j.forearms[0].rotation.x=.2}}
  }else{
    // Waiting: arms folded or a hand waved off, the head to the beat.
    right.rotation.set(.12,0,.16);j.forearms[1].rotation.set(.35,0,0)
    const off=Math.max(0,Math.sin(b*Math.PI/6+i*2)-.75)*4;left.rotation.set(.15+off*.9,0,-.16-off*.3);j.forearms[0].rotation.x=.3+off*.7
    if(j.head)setHead(j.head,j.head.rotation.y,-.05-.09*beatUp)
  }
  if(j.head&&speaks)setHead(j.head,j.head.rotation.y,-.04*beatUp)
  hinge(j.body);hand(i,a)
}
function hand(i,a){
  if(!made.mics)return
  if(!a?.visible)return made.mics.setMatrixAt(i,none)
  const f=a.userData.joints.forearms[1];f.updateWorldMatrix(true,false)
  v.set(0,-.4,-.05).applyMatrix4(f.matrixWorld);q.setFromRotationMatrix(f.matrixWorld).multiply(turn)
  made.mics.setMatrixAt(i,M.compose(v,q,one))
}
const turn=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2-.5,0,0))
function spectators(m,t,b){
  const c=made.crowd;if(!c)return
  const o=mood,eye=R.site.world(0,.2),over=end()
  c.list.forEach((a,i)=>{
    const spot=R.crowd[i],l=R.walk(spot,i+3,m.t,over),here=R.site.world(spot.x,spot.z)
    if(!put(a,l,t,i,headingTo(here,eye)+.12*Math.sin(t*.3+i)))return hide(a,l)
    if(isDown(a))return
    const j=a.userData.joints,late=b-(i%5)*.035,down=Math.abs(Math.sin(late*Math.PI)),nod=o.nod*(.6+.4*Math.sin(i*3.1))
    const asks=o.for,yes=asks?(asks.for==='g'?rank(m.id,i)<asks.hands:R.handUp(m.id,i,asks.for)):false
    const up=asks?(yes?Math.min(1,(m.t-asks.at)/.5,(asks.at+asks.long-m.t)/.4):0):Math.max(0,Math.min(1,(o.up-(i*7%17)/17*.9)*6)),both=!asks&&i%3!==1
    if(j.head)setHead(j.head,j.head.rotation.y,-.13*nod*down+.1*up)
    j.body.rotation.x-=.045*nod*down;j.body.rotation.y+=.05*Math.sin(late*Math.PI/2+i);j.body.position.y+=.05*up*down
    j.legs.forEach((k,n)=>{k.rotation.x+=.05*down*(n===i%2?1:0)})
    for(const n of [0,1]){
      const arm=j.arms[n],raise=n===1||both?up:0,s=n?1:-1
      arm.rotation.set(mix(arm.rotation.x,2.75+.18*Math.sin(late*Math.PI*2),raise),0,mix(arm.rotation.z,s*.2,raise))
      j.forearms[n].rotation.x=mix(j.forearms[n].rotation.x+(i%4===2?.9:0),.25,raise)
      if(i%4===2&&!raise){arm.rotation.x=.42;arm.rotation.z=-s*.12;j.forearms[n].rotation.x=1.35} // hands folded before them
    }
    hinge(j.body)
  })
}
const ranks=new Map()
function rank(id,i){if(!ranks.has(id)){ranks.clear();ranks.set(id,R.crowd.map((_,k)=>k).sort((a,b)=>R.luck(id,700+a)-R.luck(id,700+b)))}return ranks.get(id).indexOf(i)}
// The sewn mesh does not know that one of them is not shown: those not come yet lie under the grass.
function hide(a,l){if(!l){a.position.set(R.middle.x,made.top-9,R.middle.z);a.visible=true}}

// ---- One frame near the stage.
function draw(m,d){
  if(!made)open()
  build()
  const t=net.now()/1000,b=m.t/R.bar*4,l=lineNow(m),s=onStage(m);mood=R.mood(script(m),m.t)
  ;['h','k','t'].forEach((who,i)=>rapper(who,m,t,l,s,i,b));spectators(m,t,b)
  const a=s&&guestActor(s),up=s&&m.t<s.from+R.guestSeconds;hand(3,up&&a?.body?.userData.joints?{visible:true,userData:a.body.userData}:null)
  if(made.mics)made.mics.instanceMatrix.needsUpdate=true
  // The lights: only in the dark, in the colour of who has the word, a little on the beat.
  const dark=1-daylightAt(G.minutes),on=m.t>-12&&m.t<end()-R.leaving+3
  made.beams.visible=on&&dark>.2
  if(made.beams.visible){made.beams.material.opacity=.15*dark*(1-.3*(b%1));made.beams.material.color.lerp(light[l?.who]||light.h,.08)}
  if(l&&d<R.near.talk)speakUp(l,m,s)
}
const actorOf=(who,s)=>who==='g'?guestActor(s):who[0]==='c'?made.crowd?.list[+who.slice(1)]:made.people[who]
function speakUp(l,m,s){
  const id=m.id+':'+l.at.toFixed(2)
  if(said===id)return
  const a=actorOf(l.who,s);if(!a?.visible||isDown(a))return
  said=id
  const left=l.at+l.long-m.t;if(left<.5)return
  const me=s?.id===net.id,asks=me&&l.kind==='jab'&&l.pair===1
  // The first line of a pair stays under the eyes while the second is told, so that the rhyme is seen.
  if(!asks)bubble(a,l.both||l.text,left+(l.kind==='jab'&&l.pair?R.bar*2:.05),l.kind==='shout'?shouting:ring,l.who==='h'||l.kind==='shout'||clips&&l.kind==='rap')
  if(l.who!=='g'&&l.kind!=='shout')mouth(a,left-.15)
  if(l.kind==='shout'&&(l.for==='k'||l.for==='t')){const other=made.people[l.for==='k'?'t':'k'];if(other)express(other,'angry');if(made.people[l.for])express(made.people[l.for],'happy')}
}

// ---- The player: cheers, votes, steps up.
const near=()=>{const {x,z}=R.site.local(p.x,p.z);return R.inCrowd(p.x,p.z)||Math.abs(x)<R.deck.w/2+.6&&Math.abs(z)<R.deck.d/2+.6}
function send(o){if(!net.online){toast('Levi pole');return false}asked=performance.now();net.send({rap:o});return true}
function cheer(){cheering.set('me',performance.now());sound.tick();net.send({rap:{cheer:1}})}
function vote(m){
  releaseMouse()
  ui.choose(people.h.name+' · hääletus','Kelle poolt on sinu käed?',['k','t'].map(k=>[people[k].name,()=>{if(send({vote:k}))mine.vote=m.id}]),{who:made?.people.h||R.site.world(0,0)})
}
function receive(o){
  if('shift' in o)shift=o.shift||0
  if(o.votes){state=o;lineKey=''}
  if(o.cheer)cheering.set(o.cheer,performance.now())
  if(o.error)return toast(o.error)
  if(o.up){card=-1;const at=R.site.world(R.stand.g.x,R.stand.g.z);moving={...at,until:performance.now()+4000,eye:R.site.world(state.stage?R.stand[R.rivalOf(state.show,state.stage.n)].x:0,-.9)};toast('Sinu kord! Vali vastus, mis riimub ja vastab kuuldule')}
  if(o.done){
    if(o.done.paid)earned(o.done.paid,'rap')
    toast((o.done.won?'🏆 Lahingu võitja! '+o.done.hands+' kätt '+R.crowd.length+'-st · võite kokku '+o.done.wins:'Seekord '+o.done.hands+' kätt '+R.crowd.length+'-st · proovi uuesti järgmisel lahingul')+(o.done.paid?' · +€'+o.done.paid:''))
  }
}
// The three questions, each while the rapper's second line is told and the four bars after it.
function question(m,s){
  const r=Math.floor((m.t-s.from-R.guest.call*R.bar)/(R.guest.round*R.bar))
  if(r<0||r>2)return
  const f=R.window(r),at=m.t-s.from
  if(card===r){if(at>=f.to-.1||s.picks[r]!=null){card=10+r;if(s.picks[r]==null)ui.hush()}return}
  if(card>=10+r||at<f.from||at>f.to-1.5||s.picks[r]!=null)return
  card=r
  const q=R.duel(m.id,s.n),d=q.rounds[r],i=[0,1,2,3];releaseMouse()
  ui.choose(people[q.rival].name+' · '+(r+1)+'/3',d.lines.join(' '),i.map(k=>[d.picks[k].text,()=>{card=10+r;if(send({pick:k,round:r}))s.picks[r]??=k}]),{who:()=>made?.people[q.rival]||R.site.world(0,0)})
}
// Onto the stage, a few steps, unless the player walks off, turning half to the one who asks: that one is in view, and the crowd sees more than a back.
function settle(dt){
  const dx=moving.x-p.x,dz=moving.z-p.z,m=Math.hypot(dx,dz)
  if(m<.05||performance.now()>moving.until||!free()||p.moving){moving=null;return}
  const to=headingTo(p,moving.eye),turn=Math.atan2(Math.sin(to-p.a),Math.cos(to-p.a));p.a+=turn*Math.min(1,dt*4)
  const f=Math.min(1,2.6*dt/m);p.x+=dx*f;p.z+=dz*f
  if(made&&R.onDeck(R.site.local(p.x,p.z))&&p.y<made.top)p.y=made.top
}
onSetup(()=>{net.onRap=receive;if(net.rap)receive(net.rap)})
// The deck, its step and the boxes are solid and can be stood on.
const flat=(x,z,wide,deep,h)=>{const o=R.site.world(x,z);return {x:o.x,z:o.z,w:wide,d:deep,h,a:R.site.a,c:Math.cos(R.site.a),s:Math.sin(R.site.a),fence:'räpilava'}}
onFrame(202,()=>{
  if(!made||Math.hypot(p.x-R.middle.x,p.z-R.middle.z)>30)return afar(Math.hypot(p.x-R.middle.x,p.z-R.middle.z),30)
  made.solids??=[flat(0,0,R.deck.w,R.deck.d,made.top),(()=>{const f=R.site.world(0,R.deck.step.z+R.deck.step.d);return flat(0,R.deck.step.z+R.deck.step.d/2,R.deck.step.w,R.deck.step.d,mix(floor(f.x,f.z),made.top,.5))})(),
    ...R.speakers.map(q=>{const f=R.site.world(q.x,q.z);return flat(q.x,q.z,.75,.6,floor(f.x,f.z)+1.7)})]
  G.walls.push(...made.solids)
})
onFrame(342.4,dt=>{
  if(moving)settle(dt)
  const d=p.room==='city'&&!w.game?Math.hypot(p.x-R.middle.x,p.z-R.middle.z):Infinity
  if(d>R.near.drop){if(made)close();if(told)told=0;if(bus.level!==0||soundState())still();return moving?undefined:afar(d,R.near.drop)}
  const m=time()
  if(!m||d>(made?R.near.drop:R.near.build)){if(made)close();return still()}
  // The ground first: until its tile is built the floor is 0 and the deck would hang eight metres up (one who comes or
  // joins in the middle of a show). A tile made anew with another height builds it again.
  const tile=town.current(R.site.x,R.site.z)
  if(made&&tile?.built&&made.tile!==tile){if(Math.abs(deckTop(floor)-made.top)>.02)close();else made.tile=tile}
  if(!made&&!tile?.built)return still()
  const from=performance.now();draw(m,d)
  const s=onStage(m);if(s?.id===net.id&&made)question(m,s)
  music(m,d)
  stats.ms+=performance.now()-from;stats.frames++
})
function still(){bus.play(null,0,0);quiet()}
function music(m,d){
  const level=held?0:Math.max(0,1-(d-8)/(R.near.sound-8))**2
  if(level<=0||m.t<-.3||m.t>end()-R.leaving)return still()
  const wall=through('rap',R.site.x,R.site.z),n=R.battleOf(m.id),script_=script(m)
  bus.play({key:'rap'+m.id,from:m.start/1000,step:R.step,events:k=>{const l=R.lineAt(script_,k*R.step);return beat(n,k,!l||l.who==='h')}},Math.min(1,level)*wall.level,(net.now()+shift)/1000)
  // Where the server has a recording the bubble plays it, and the wordless voice is still.
  const l=lineNow(m);if(l&&l.kind!=='shout'&&(l.who==='h'||clips&&l.kind==='rap'))l.clip=recorded.has(voiceId(l.text))
  speakOn(l&&!script_.includes(l)?[...script_,l]:script_,m.t,.55*level*wall.level,wall.hz)
}
// Arms up for whoever cheers, over what sync.js (470) has the figure do; the one on the stage holds the microphone.
onFrame(477.3,()=>{
  if(!made)return seldom
  const now=performance.now()
  for(const [id,at] of cheering){
    const n=(now-at)/1000,j=G.actors.get(id)?.body?.userData.joints
    if(n>1.4){cheering.delete(id);continue}
    if(j)for(const k of [0,1]){const u=Math.min(1,n/.18,(1.4-n)/.3);j.arms[k].rotation.set(mix(j.arms[k].rotation.x,2.8,u),0,mix(j.arms[k].rotation.z,(k?1:-1)*(.2+.15*Math.sin(n*14)),u));if(j.forearms)j.forearms[k].rotation.x=mix(j.forearms[k].rotation.x,.2,u)}
  }
  const m=time(),s=m&&onStage(m),j=s&&m.t<s.from+R.guestSeconds&&guestActor(s)?.body?.userData.joints
  if(j?.forearms){const l=lineNow(m),up=l?.who==='g'?1:.25;j.arms[1].rotation.set(mix(j.arms[1].rotation.x,1.02,up),0,mix(j.arms[1].rotation.z,-.42,up));j.forearms[1].rotation.set(mix(j.forearms[1].rotation.x,1.62,up),0,0)}
})
// Before another player beside one (rob.js, 196) and after the standup.
onPrompt(128.2,()=>{
  if(!made||!free()||!near())return false
  const m=time();if(!m)return false
  if(performance.now()-asked<900)return true
  const s=onStage(m)
  if(s?.id===net.id)return m.t<s.from+R.guestSeconds // the answers come by themselves; E is nothing else on the stage
  if(m.t>=R.times.vote&&m.t<R.times.count-.5&&mine.vote!==m.id)return ask('E','Hääleta võitja poolt',()=>vote(m))
  if(m.t>=R.times.free&&m.t<R.lastStep-1&&!s&&mine.up!==m.id)return ask('E','Astu lavale ja vasta räpparile',()=>{if(send({step:1}))mine.up=m.id})
  if(m.t<-3||m.t>end()-R.leaving)return false
  return ask('E','Ela kaasa',cheer)
})
testApi({rap:{stats,time,R,get state(){return state},get said(){return said},get made(){return made&&{people:Object.keys(made.people).length,crowd:made.crowd?.list.length||0,bones:made.crowd?.bones,top:made.top,all:made}},
  get line(){const m=time();return m&&lineNow(m)},get mood(){return mood},get sound(){return {beat:bus.gain,voice:soundState()}},
  // Second t of show id, held there; hold(null) lets the clock go. go(t): the server's clock (a DEBUG server) puts it to second t of the next show.
  hold(t,id=held?.id??1){held=t==null?null:{id,t,start:net.now()-t*1000}},
  go(t,id){const now=net.now()+shift,start=id===undefined?R.nextStart(now,net.epoch):R.startOf(id,net.epoch)
    net.send({rap:{test:{shift:start+t*1000-net.now()}}})},cheer}})
