// B2081: blackjack at the casino's four tables: the cards the dealer deals from the shoe, the bets in the circles (felt, for everybody in the room) and what a
// player at the table sees and does (panel.js, keys, camera). The server deals and decides (server/casino-blackjack.mjs); this page asks and shows. The
// dealer's second card comes as '??' and is known here only when it is turned over. All tables together are three draws: the cards one, the chips two.
import {T} from '../../../art.js'
import {camera,net,p,testApi,touch,ui as windows} from '../../../game.js'
import {toast} from '../../../hud.js'
import {layer} from '../../../pad-extras.js'
import {betOf,chipsOf,stackOf,words} from '../../../casino-rules.js'
import {HIDDEN,GAP,FLY,TURN,OWN,LOOK,BETS,THINK,current,canDouble,canSplit,result,backOf,total,sumOf} from '../../../blackjack-rules.js'
import {addTable,rise,guestsAt} from '../seat.js'
import {till} from '../till.js'
import {chipPiles,click} from '../chip-art.js'
import {cardMesh} from '../card-art.js'
import {fit,under,world} from '../table-view.js'
import {chime} from '../rulett/sound.js'
import {slide} from './sound.js'
import {mount,esc} from './panel.js'
import {round,roundAt} from './idle.js'

const TOP=.927,WIDE=.17
const SHOE={u:-.94,v:-.34,a:.4},TRAY={u:1.02,v:-.4,a:-.3},RACK=[0,-.42],AWAY=520,TILT=.55 // TILT: how much of a card's way it lies on its face
const smooth=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)}
// Where things of seat j lie (sheet.js draws the circles there): r metres from the middle of the dealer's side, side metres to the player's right.
const turnOf=j=>Math.PI/2-Math.PI*(.86-.18*j)
const at=(j,r,side=0)=>{const t=turnOf(j);return [Math.sin(t)*r+Math.cos(t)*side,-.544+Math.cos(t)*r-Math.sin(t)*side]}
const HAND=.94,RING=1.255
// The middle of a hand: a split one is two, the first on the player's left.
const sideOf=h=>h.split?h.i?.17:-.17:0

// ---- All tables' cards and chips: of those on the floor one is on (B2234), the others' group is not drawn.
let stage=null
const first=()=>{for(const f of stage.felts)if(f.g?.visible)return f}
function open(root){return stage={cards:cardMesh(root),piles:chipPiles(root,touch.on?200:320),felts:new Set(),clock:0,dirty:true,was:false}}
function shut(){stage.cards.free();stage.piles.free();stage=null}
function draw(dt,now){
  const s=stage;if(Math.abs(now-s.clock)>400)s.clock=now;else{s.clock+=dt*1000;s.clock+=(now-s.clock)*Math.min(1,dt*2)}
  if(!s.ready&&s.cards.step())s.ready=s.dirty=true
  const lead=first();if(s.lead!==lead){s.lead=lead;s.dirty=true}
  let moving=false;for(const f of s.felts)if(f.g.visible&&f.step(s.clock))moving=true
  if(!moving&&!s.was&&!s.dirty)return
  s.was=moving;s.dirty=false;s.cards.begin();s.piles.begin();for(const f of s.felts)if(f.g.visible)f.lay(s.clock);s.cards.end();s.piles.end()
}

// ---- What lies on one table.
const felts=new Map() // place id -> its felt
function felt(place,root,common){
  const s=stage||open(common),index=+place.id.slice(-1)||1
  // on: the cards by name ('d.0' the dealer's first, '3.0.1' player 3's first hand, second card); gone: on their way off the table.
  // A card: {card, u, v, a (where it belongs), from: where it came from, start, land (it lies and is seen), turn (it begins to open), order}.
  let t=null,g=null,on=new Map(),gone=[],tail=0,busy=0,guests=[],asked=0,plan=null,k=null,laid=''
  const real=()=>t&&(Object.keys(t.seats).length||t.g.st!=='open'||t.g.bets.length)
  const now=()=>stage.clock||net.now()
  const where=(c,n)=>{const q=smooth((n-c.start)/c.time),b=c.from;return {u:b.u+(c.u-b.u)*q,v:b.v+(c.v-b.v)*q,a:b.a+(c.a-b.a)*q,q}}
  // g is new: which cards lie there now, and how the new ones come.
  function take(next,sudden=false){
    const n=now(),fresh=!g||g.n!==next.n,list=[],r=next.r;g=next;stage.dirty=true
    if(r){
      const hands=r.hands.filter(h=>real()||guests.includes(h.seat))
      for(const h of hands){
        // A pair is split: the second card moves over and is the first of the other hand.
        const a=h.key+'.0.1',b=h.key+'.1.0';if(h.i&&on.has(a)&&!on.has(b)){on.set(b,on.get(a));on.delete(a)}
        const count=h.cards.length,step=Math.min(.104,((h.split?.32:.56)-WIDE)/Math.max(1,count-1)),turn=turnOf(h.seat)
        h.cards.forEach((c,j)=>{const [u,v]=at(h.seat,HAND,sideOf(h)+(j-(count-1)/2)*step);list.push({id:h.key+'.'+h.i+'.'+j,card:c,u,v,a:turn,order:j,first:j*100+(j<2?hands.indexOf(h):0)})})
      }
      if(hands.length)r.dealer.forEach((c,j,l)=>list.push({id:'d.'+j,card:c,u:(j-(l.length-1)/2)*Math.min(WIDE+.015,(.95-WIDE)/Math.max(1,l.length-1)),v:-.17,a:0,order:j,first:j*100+50}))
    }
    const want=new Set(list.map(c=>c.id));let swept=false
    for(const [id,c] of on)if(fresh||!want.has(id)){on.delete(id);gone.push({...c,from:where(c,n),u:TRAY.u,v:TRAY.v,a:TRAY.a,start:n,time:AWAY,shut:n});swept=true}
    if(sudden)gone=[]
    tail=Math.max(tail,n+(swept?AWAY*.6:0))
    // The end of the round has its hours from the server: the same for all, and for who comes in the middle.
    const over=next.st==='show'?next.until-LOOK-300-(r.dealer.length-2)*OWN-TURN:0
    for(const c of list.sort((a,b)=>a.first-b.first)){
      const old=on.get(c.id),dealers=c.id[0]==='d'
      if(old){
        if(Math.hypot(old.u-c.u,old.v-c.v)>.001){if(n>old.start+old.time){old.from=where(old,n);old.start=n;old.time=260}Object.assign(old,{u:c.u,v:c.v,a:c.a});busy=Math.max(busy,n+300)}
        old.order=c.order;if(old.card===HIDDEN&&c.card!==HIDDEN){old.card=c.card;old.turn=over;old.land=over+TURN*.8}
        continue
      }
      const late=dealers&&c.order>1,q={...c,from:SHOE,time:FLY,start:late?over+TURN+(c.order-2)*OWN:sudden?-1e6:tail,sound:!sudden}
      q.turn=c.card===HIDDEN?Infinity:q.start+FLY*TILT;q.land=q.start+FLY;if(!late&&!sudden)tail+=GAP
      if(dealers&&c.order===1&&next.st==='show'){q.turn=over;q.land=over+TURN*.8}
      on.set(c.id,q);busy=Math.max(busy,q.land+300)
    }
    busy=Math.max(busy,tail+FLY+300,n+AWAY,over?next.until-LOOK+2600:0)
  }
  const f={
    place,index,near:false,get state(){return g},get on(){return on},
    // Every card that was dealt so far lies there: decisions may be made. told: the result may be said.
    still:n=>n>tail+FLY,told:n=>g?.st==='show'&&n>g.until-LOOK,
    // The cards of a hand (or 'd', the dealer's) one can see by now.
    seen(id,n){const out=[];for(let j=0;;j++){const c=on.get(id+'.'+j);if(!c)return out;if(c.card!==HIDDEN&&n>=c.land)out.push(c.card)}},
    update(q){t=q;if(real()&&q.g!==g)take(q.g,!g||typeof g.n!=='number'&&q.g.st!=='open')},
    step(n){
      if(!real()){
        // Nobody plays: the guests who sit there do.
        if(n>asked){asked=n+500;const sit=guestsAt(place),i=roundAt(index,n);if(i!==k){k=i;plan=round(index,i);guests=sit}else{const left=guests.filter(j=>sit.includes(j));if(left.length!==guests.length){guests=left;if(g&&g===last(n))take(g)}}}
        const q=last(n);if(q&&q!==g)take(q,!g||typeof g.n==='number')
      }
      for(const c of on.values())if(c.sound&&n>=c.start){c.sound=false;if(n<c.start+400)slide(f.near?1:.6/(1+(Math.hypot(p.x-place.x,p.z-place.z)/2.2)**2))}
      if(gone.length&&n>gone[0].start+AWAY)gone=gone.filter(c=>n<=c.start+AWAY)
      return n<busy||gone.length>0
    },
    lay(n){
      const put=(c,y)=>{const q=where(c,n);if(n<c.start&&c.from===SHOE)return;const [x,z]=world(place,q.u,q.v),open=c.shut?1-smooth((n-c.shut)/220):smooth((n-c.turn)/(c.id==='d.1'?TURN*.8:FLY*(1-TILT)));stage.cards.put(x,TOP+y+Math.sin(q.q*Math.PI)*.07,z,place.a+q.a,WIDE,c.card,open)}
      for(const c of on.values())put(c,c.order*.0014+(c.id[0]==='d'?0:.0004))
      gone.forEach((c,i)=>put(c,.012+i*.0014));chips(n)
    },
    free(){felts.delete(place.id);stage.felts.delete(f);if(!stage.felts.size)shut()}
  }
  const last=n=>{let q=null;for(const s of plan||[])if(s.at<=n)q=s;return q?.g||null}
  // The bets in their circles; after the result the lost ones go to the dealer, the won ones are paid from there.
  function chips(n){
    if(!g)return
    const after=f.told(n)?(n-(g.until-LOOK))/1000:-1,away=smooth(after/.7),paid=smooth((after-.6)/.55),{piles}=stage,key=JSON.stringify(g.bets)
    if(key!==laid){if(key.length>laid.length&&laid&&f.near)click(2);laid=key}
    const put=(j,side,n,o=1,to=RACK)=>{const [u,v]=at(j,RING,side),[x,z]=world(place,to[0]+(u-to[0])*o,to[1]+(v-to[1])*o);if(n>0)piles.stack(x,TOP,z,n,{a:place.a+turnOf(j),split:1,most:10,size:1.25})}
    const all=g.r?g.r.hands.map(h=>({h,seat:h.seat,n:h.n*(h.double?2:1),side:h.split?h.i?.17:-.17:0})):g.bets.map(b=>({seat:b.seat,n:b.n,side:0}))
    for(const b of all){
      if(!real()&&!guests.includes(b.seat))continue
      const what=after>0?result(g.r,b.h):''
      if(what==='lose'){if(away<1)put(b.seat,b.side,b.n,1-away);continue}
      put(b.seat,b.side,b.n);if(paid>0&&(what==='win'||what==='bj')){const n=backOf(what,b.n)-b.n,out=b.h.split&&!b.h.i?-1:1;put(b.seat,b.side+out*(.13+(stackOf(n).length>>1)*.12),n,paid)} // beside the bet, however many columns it has
    }
  }
  s.felts.add(f);felts.set(place.id,f)
  f.tick=(dt,time)=>{if(first()===f)draw(dt,time)}
  return f
}

// ---- One's own seat.
let seat=null
const memory={n:0,value:25} // the last bet, for the next round and the next table
const mineIn=t=>{const key=t.seats[t.mine]?.key;return t.g.bets.filter(b=>b.key===key)}
const sum=l=>l.reduce((n,b)=>n+b.n,0),betting=t=>t.g.st==='open'&&(!t.g.until||net.now()<t.g.until)
function begin(t){
  const f=felts.get(t.id),values=chipsOf('blackjack',f.place),{min,max}=betOf('blackjack',f.place);if(!values.includes(memory.value))memory.value=values[0]
  seat={f,t,values,min,max,ui:mount({command,point,worth:values}),laid:[],n:t.g.n,had:null,box:null,boxAt:0,rang:0,turn:'',since:0,busy:false}
  f.near=true
}
function end(){
  if(!seat)return
  const left=seat.t.g.st==='play'&&mineIn(seat.t).length;seat.ui.remove();seat.f.near=false;seat=null;till.veil=null
  if(left)toast('Su käsi jäi lauale seisma · võit tuleb ise su žetoonide hulka')
}
// A short word in the line at the top, where nothing is covered.
const note=text=>{seat.note=text;seat.noteTo=net.now()+2600}
async function lay(v){
  const {t}=seat,me=seat;memory.value=v;if(!betting(t))return note(t.g.st==='open'?words('shut'):'Jagu käib · uued panused pärast tulemust')
  const n=Math.min(v,me.max-sum(mineIn(t)));if(n<=0)return note('Panus on kuni '+me.max+' €')
  const r=await t.ask({bet:{on:'k0',n}});if(r.ok&&me===seat)seat.laid.push(n)
}
// The last chip laid, or all of it when this page does not know them.
async function takeBack(){const {t}=seat,all=sum(mineIn(t));if(!all||!betting(t))return;const n=seat.laid.pop()||all;await t.ask({back:{on:'k0',n:all-n<seat.min?all:n}})}
// The hand of this player whose turn it is, when the cards lie and a moment has gone by, so that a key pressed for the hand before does not count here.
function mayAct(t,now){
  const h=t.g.st==='play'&&current(t.g.r),mine=h&&h.key===t.seats[t.mine]?.key&&seat.f.still(now)?h:null,key=mine?t.g.n+'.'+h.i+'.'+h.cards.length:''
  if(key!==seat.turn){seat.turn=key;seat.since=now;if(key)chime(false)}
  return mine&&now-seat.since>260&&!seat.busy?mine:null
}
const again=()=>memory.n>=seat.min&&memory.n<=seat.max // the last bet, where this table takes it
const affords=h=>till.n>=h.n&&till.left>=h.n
async function act(what){
  const {t}=seat,h=mayAct(t,net.now()),me=seat;if(!h)return
  if((what==='double'&&!canDouble(h)||what==='split'&&!canSplit(h)))return
  if((what==='double'||what==='split')&&!affords(h))return note(words(till.left<h.n?'day':'chips',till))
  seat.busy=true;await t.ask({act:what});if(me===seat)seat.busy=false
}
const command=c=>{
  if(!seat)return
  const t=seat.t=till.tables.get(seat.f.place.id)||seat.t // the newest word of the server, also between two pictures
  if(c.startsWith('chip'))lay(seat.values[+c[4]])
  else if(c==='next')memory.value=seat.values[(seat.values.indexOf(memory.value)+1)%seat.values.length]
  else if(c==='lay')lay(memory.value)
  else if(c==='back')takeBack()
  else if(c==='main'){
    if(!betting(t)||seat.busy)return
    if(mineIn(t).length)t.ask({ready:true})
    else if(again()){const me=seat,n=memory.n;me.busy=true;t.ask({bet:{on:'k0',n}}).then(r=>{me.busy=false;if(r.ok&&me===seat)seat.laid=[n]})}
    else note('Pane enne žetoon lauale')
  }
  else if(c==='leave')rise()
  else act(c)
}
// A click or a finger on one's own circle lays a chip, the right button takes it back.
const hit=new T.Vector3()
const screen=(place,u,v,y=TOP)=>{const [x,z]=world(place,u,v);hit.set(x,y,z).project(camera);return {x:(hit.x+1)/2*innerWidth,y:(1-hit.y)/2*innerHeight}}
function point(what,x,y){
  if(!seat||what!=='lay'&&what!=='back'||seat.t.g.st!=='open')return
  const {place}=seat.f,j=seat.t.mine,c=screen(place,...at(j,RING)),e=screen(place,...at(j,RING,.24));if(Math.hypot(x-c.x,y-c.y)>Math.max(30,Math.hypot(e.x-c.x,e.y-c.y)))return
  if(what==='lay')lay(memory.value);else takeBack()
}
// The same keys twice: with the chips, with the cards.
const does={KeyE:['lay','hit'],KeyF:['main','stand'],KeyT:['next','double'],KeyQ:['back','split'],Digit1:['chip0'],Digit2:['chip1'],Digit3:['chip2']}
function key(t,code){const d=seat&&does[code];if(!d)return;const c=d[t.g.st==='open'?0:1];if(c)command(c);return true}
layer('blackjack',{on:()=>!!seat&&!windows.modal})

const said={win:'võit',bj:'võit',push:'viik',lose:'kaotus'}
function tick(t,dt){
  if(!seat)return
  seat.t=t;const {f,ui}=seat,{g}=t,now=net.now(),key=t.seats[t.mine]?.key,mine=mineIn(t),bet=sum(mine),{r}=g,left=g.until?(g.until-now)/1000:0,told=f.told(now),can=betting(t),hand=mayAct(t,now),others=Object.keys(t.seats).length>1
  if(g.n!==seat.n){seat.n=g.n;seat.laid=[]}
  // What one has won is shown when the dealer's cards lie.
  if(g.st!=='show')seat.had={n:till.n,bet}
  else if(!told&&mine.length&&seat.had)till.veil={n:seat.had.n-(bet-seat.had.bet),until:g.until-LOOK}
  if(g.st!=='open'&&mine.length)memory.n=mine.find(b=>b.on==='k0').n
  if(g.st==='open'&&bet&&left>0&&left<4&&seat.rang!==Math.ceil(left)){seat.rang=Math.ceil(left);chime(false)}
  const won=g.won?.[key]||0,secs=' · <b>'+Math.max(0,Math.ceil(left))+' s</b>',owns=r?.hands.filter(h=>h.key===key)||[],his=f.seen('d',now),turn=g.st==='play'&&current(r),name=k=>esc(Object.values(t.seats).find(q=>q.key===k)?.name||'lahkunu')
  let say
  if(told){
    const n=total(r.dealer).n;say='Diiler: <b>'+(sumOf(r.dealer)==='Blackjack'?'Blackjack':n>21?n+', läks üle':n)+'</b>'
    if(bet)say+=' · '+(won>bet?(owns.some(h=>h.end==='bj')?'Blackjack! ':'')+'<span class="won">Võitsid '+(won-bet)+' €</span>':won===bet?'Viik, panus tuli tagasi':'Kaotasid '+(bet-won)+' €')
  }else if(g.st==='show')say='Diiler avab kaardid'
  else if(turn&&!f.still(now))say='Kaardid lauale'
  else if(turn?.key===key)say='Sinu kord'+(turn.split?' · '+(turn.i+1)+'. käsi':'')+' · sul <b>'+sumOf(turn.cards,turn)+'</b>, diileril <b>'+sumOf(his)+'</b>'+secs
  else if(turn)say='Mõtleb '+name(turn.key)+secs+(owns.length?'':' · sina mängid järgmises jaos')
  else if(!g.until)say='Pane panus'+(others?'':' · <b>diiler ootab sind</b>')
  else say=(left<=5?'<span class="hot">Viimased panused</span>':'Panused avatud')+secs
  if(seat.note&&now<seat.noteTo)say=esc(seat.note)
  ui.put('.say span',say);const span=g.st==='open'?BETS:THINK;ui.bar(g.st!=='show'&&g.until?Math.max(0,Math.min(1,left*1000/span)):0,left<5);ui.cloth.classList.toggle('shut',!can)
  const chipsNow=till.veil&&now<till.veil.until?till.veil.n:till.n
  ui.put('.spot b',bet?'Panus '+bet+' €':'Panus '+seat.min+'–'+seat.max+' €');ui.put('.spot span','Žetoone '+chipsNow+' €'+(chipsNow||bet?'':' · kassa on fuajees'))
  const out=['leave','X','Tõuse']
  if(g.st==='open'){
    ui.chips(memory.value,Math.max(1,till.n))
    ui.buttons([['back','Q','Võta tagasi',!can||!bet],['main','F',!bet&&again()?'Korda panust':g.ready.includes(key)?'Ootan teisi':'Alusta',!can||g.ready.includes(key)||!bet&&!again(),true],out])
  }else{
    ui.put('.chips','')
    const h=turn?.key===key&&f.still(now)?turn:null,ok=h&&affords(h)
    ui.buttons(h?[['hit','E','Võta',!hand,true],['stand','F','Jää',!hand],...ok&&canDouble(h)?[['double','T','Topelda',!hand]]:[],...ok&&canSplit(h)?[['split','Q','Jaga paar',!hand]]:[],out]:[out])
  }
  if((seat.boxAt-=dt)<0||seat.w!==innerWidth||seat.h!==innerHeight){seat.boxAt=.4;seat.w=innerWidth;seat.h=innerHeight;const b=ui.free();if(!seat.box||Math.abs(b.t-seat.box.t)>3||Math.abs(b.b-seat.box.b)>3||b.r!==seat.box.r)seat.box=b}
  words3d(t,f,now,told,turn)
  return 'Panusta ja saa lähemale 21-le kui diiler'
}
// What each hand counts by the cards that lie there, who bet how much; one's own larger.
function words3d(t,f,now,told,turn){
  const {g}=t,list=[],put=([u,v],text,kind)=>{const q=screen(f.place,u,v);list.push({...q,text,kind})},{r}=g,own=t.seats[t.mine]?.key
  if(r){
    const his=f.seen('d',now);if(his.length)put([0,.02],'Diiler '+sumOf(his,{end:told&&sumOf(his)!=='Blackjack'?'stand':''}),'')
    for(const h of r.hands){
      const cards=f.seen(h.key+'.'+h.i,now);if(!cards.length)continue
      const whole=cards.length===h.cards.length,what=told?result(r,h):'',text=sumOf(cards,whole?h:{split:h.split,end:cards.length<2?'':'-'})
      put(at(h.seat,HAND-.185,sideOf(h)),text+(what?' · '+said[what]:''),(h.key===own?'own ':'')+(what==='win'||what==='bj'?'won':what==='lose'||h.end==='bust'&&whole?'lost':turn===h&&f.still(now)?'turn':''))
    }
  }
  for(const n in t.seats){
    const q=t.seats[n],bet=sum(g.bets.filter(b=>b.key===q.key)),mine=+n===t.mine;if(mine&&!bet&&g.st!=='open')continue
    put(at(+n,RING+.15),mine?bet?'Sina · '+bet+' €':'Sinu ring':q.name+(bet?' · '+bet+' €':''),'bet')
  }
  seat.ui.words(list)
}

// ---- The camera: the whole table on a wide screen; on an upright phone from behind the own hand to the dealer's cards.
const pose={pos:new T.Vector3(),q:new T.Quaternion()}
const whole=[...[0,1,2,3,4].map(j=>at(j,RING+.2)),[-.6,-.31],[.6,-.31]].map(([u,v])=>[u,TOP,v])
const narrow=[0,1,2,3,4].map(j=>[at(j,RING+.2,-.3),at(j,RING+.2,.3),at(j,.8,-.36),at(j,.8,.36),[-.3,-.31],[.3,-.31]].map(([u,v])=>[u,TOP,v]))
function view(t,camera,k){
  if(!seat?.box)return false
  const tall=camera.aspect<1,points=tall?narrow[t.mine]:whole;fit(pose,seat.f.place,points,tall?turnOf(t.mine)*.8:0,tall?1.2:1.1,seat.box)
  camera.position.lerp(pose.pos,k);camera.quaternion.slerp(pose.q,k);under(camera,seat.f.place,points,k);return true
}
addTable('blackjack',{label:()=>'Istu · Blackjack',begin,end,tick,key,hands:true,always:true,alone:true,felt,view})
testApi({blackjack:{felts,get seat(){return seat},get stage(){return stage},xy:()=>{const q=screen(seat.f.place,...at(seat.t.mine,RING));return [q.x,q.y]}}})
