// B2082: the hall's 28 machines: what turns on their screens for everybody (stage: screen.js), what somebody hears and sees when another one wins a lot, and
// what the player at a machine sees and does (keys, buttons, finger, camera). The server draws and pays (server/casino-slots.mjs); this page asks and shows.
// The machines the house's guests sit at play for themselves by the shared clock.
import {T} from '../../../art.js'
import {camera,net,p,testApi,touch,ui as windows} from '../../../game.js'
import {toast} from '../../../hud.js'
import {layer} from '../../../pad-extras.js'
import {betOf,chipsOf,words} from '../../../casino-rules.js'
import {themes,resultOf,SPIN,STEP,REST,STOPS,THINK,VOICES,TRAM,GUEST,guestStops,signed,worth,over,choices,stepsOf,timesOf,big} from '../../../slots-rules.js'
import {addTable,rise,crowd} from '../seat.js'
import {till} from '../till.js'
import {fit} from '../table-view.js'
import {mount,esc} from '../rulett/panel.js'
import {over as above} from '../../../screen.js'
import {screens,spotOn,choiceAt,OPENS} from './screen.js'
import {SCREEN} from './signs.js'
import * as sound from './sound.js'

const FAR=13,MINUTES=10
const near=q=>Math.hypot(camera.position.x-q.x,camera.position.z-q.z)
// ---- All screens.
let stage=null // one for both floors (B2234): the machines of the floor one is on
const first=()=>stage.felts.find(f=>f.g?.visible)
const felts=new Map()
function open(root){return stage={art:screens(root,{phone:!!touch.on}),felts:[],was:false,dirty:true,shown:'',pick:0,list:[]}}
function shut(){stage.art.free();stage=null}
function draw(now){
  const s=stage;if(!s.ready){if(s.art.step())s.ready=s.dirty=true;return}
  // Which machines are shown: played, near enough to see, the nearest first. Looked at a few times a second.
  if(now>s.pick||now<s.pick-1000){s.pick=now+300;s.list=s.felts.filter(f=>f.g.visible&&f.plays(now)&&(f.own||near(f.place)<FAR)).sort((a,b)=>(b.own||0)-(a.own||0)||near(a.place)-near(b.place)).slice(0,touch.on?6:14);const key=s.list.map(f=>f.place.id).join();if(key!==s.shown){s.shown=key;s.dirty=true}}
  let moving=false;for(const f of s.list)if(f.step(now))moving=true
  if(!moving&&!s.was&&!s.dirty)return
  s.was=moving;s.dirty=false;s.art.begin();for(const f of s.list)f.lay(now);s.art.end()
}
const LEVEL=f=>f.own?1:.5/(1+(Math.hypot(p.x-f.place.x,p.z-f.place.z)/1.8)**2)

// ---- One machine.
function felt(place,root,common){
  const s=stage||open(common),theme=place.theme,index=+place.id.split('-')[1]
  let t=null,guest=false,asked=0,heard={spin:0,stops:0,won:false,opened:false,step:0},busy=0,go=-1
  // m: what screen.js draws. chair: whether one of the guests sits here now.
  const m={place,theme,from:[0,0,0],to:guestStops(theme,index,0),t0:-1e9,bet:1,r:null,stepAt:-1e9,was:null,may:false,sel:0,pays:false,guest:false,bigAt:0},chair=place.seats[0]
  const real=()=>!!t&&(Object.keys(t.seats).length>0||t.g.st!=='open')
  function begin(stops,at,bet,r,n){m.from=m.to;m.to=stops;m.t0=at;m.bet=bet;m.r=r;m.stepAt=-1e9;m.was=null;m.bigAt=0;heard={spin:n,stops:0,won:false,opened:false,step:0}}
  const f={
    place,m,own:false,get state(){return t?.g},
    plays:now=>{if(real())return true;if(now>asked){asked=now+700;guest=!!crowd.list?.some(q=>q.kind==='guest'&&q.how==='play'&&Math.hypot(q.x-chair.x,q.z-chair.z)<.2)}return guest},
    // When the reels stand, when a step of the bonus has been seen, when the last word is said.
    spun:now=>now>=m.t0+SPIN,opened:now=>!!m.r?.bonus&&now>=m.t0+SPIN+OPENS,
    told:now=>!!m.r&&now>=m.t0+SPIN&&(!m.r.bonus||over(theme,m.r.bonus)&&now>=m.stepAt+STEP),
    update(q){
      const old=t;t=q;const {g}=q,now=net.now();stage.dirty=true;m.guest=false
      if(g.r&&m.n!==g.n){
        // A round that is new to this page: from its beginning, or as far as it has come for who comes in later.
        const steps=g.r.bonus?stepsOf(theme,g.r.bonus):0,at=!steps&&g.st==='play'?g.until-THINK:g.st==='show'&&!g.r.bonus?g.until-SPIN-REST:-1e9
        begin(g.r.stops,old||!steps?Math.min(now,Math.max(at,now-60000)):-1e9,g.bets[0]?.n||1,g.r,g.n);m.n=g.n;if(steps){heard.step=steps;m.t0=now-1e5}
        if(now-m.t0>SPIN+1500)Object.assign(heard,{stops:3,won:true,opened:true})
      }else if(g.r?.bonus&&m.r?.bonus&&stepsOf(theme,g.r.bonus)!==stepsOf(theme,m.r.bonus)){m.was=m.r.bonus;m.r=g.r;m.stepAt=now}
      else if(g.r){if(m.r)m.r=g.r}
      else if(m.n!==g.n)m.r=null
      m.who=Object.values(q.seats)[0]?.name||m.who
    },
    step(now){
      if(!real()){
        // The guests' go: the same for everybody, small bets.
        m.guest=true;const k=Math.floor((now+index*1371)/GUEST);if(k!==go){const at=k*GUEST-index*1371;m.to=guestStops(theme,index,k-1);begin(guestStops(theme,index,k),at,1+(k*7+index)%3*2,null,k);m.r={theme,stops:m.to,...resultOf(theme,m.to),bonus:null};m.n=-k;go=k;if(now-at>SPIN)Object.assign(heard,{stops:3,won:true})}
      }else if(go>=0){go=-1;if(!t.g.r){m.r=null;m.t0=-1e9}}
      const l=LEVEL(f)*(m.guest?.35:1),at=now-m.t0
      if(heard.stops<3&&at>=0){if(!heard.rang){heard.rang=true;if(at<400)sound.spin(theme,l)}while(heard.stops<3&&at>=STOPS[heard.stops])sound.stop(theme,heard.stops++,l)}
      if(!heard.opened&&f.spun(now)&&m.r?.bonus){heard.opened=true;sound.opens(theme,l)}
      const b=m.r?.bonus;if(b){const n=stepsOf(theme,b);if(n!==heard.step){heard.step=n;const good=theme===0?b.run.at(-1).lane!==b.run.at(-1).hole:theme===1?b.tins[b.open.at(-1)]==='x'?'x':true:theme===2?b.end!=='late':true;sound.step(theme,good,n,l)}}
      if(!heard.won&&f.told(now)){
        heard.won=true;const times=timesOf(m.r),won=times*m.bet
        if(won){sound.win(theme,times>=25?3:times>=8?2:times>=4?1:0,l);if(!m.guest&&big(m.bet,won)){m.bigAt=now;sound.bell(Math.max(.25,l));if(!f.own)toast(m.who+' võitis: '+place.name+', '+won+' €')}}
      }
      m.may=f.own&&f.opened(now)&&t.g.st==='play'&&now>=m.stepAt+STEP*.85
      busy=Math.max(m.t0+SPIN+400,m.stepAt+STEP+400)
      // What shines or waits moves on; a machine that lost stands still.
      return at<0||now<busy||m.may||!!b&&f.opened(now)&&!over(theme,b)||!!m.r&&!b&&m.r.pay>0&&now<m.t0+SPIN+(f.own?60000:5000)||!!b&&at<SPIN+OPENS+400||m.bigAt&&now<m.bigAt+9200
    },
    lay:now=>stage.art.lay(m,now),
    free(){felts.delete(place.id);stage.felts.splice(stage.felts.indexOf(f),1);if(!stage.felts.length)shut()}
  }
  s.felts.push(f);felts.set(place.id,f)
  f.tick=(dt,now)=>{if(first()===f)draw(now)}
  return f
}

// ---- One's own machine.
const CSS=`
#rl.am :is(.last,.who,.marks,.chips){display:none}
body.rl-on #objective{visibility:hidden}
#rl.am .cloth{cursor:default}#rl.am .cloth.choose{cursor:pointer}
#rl.am .dock{width:min(620px,calc(100vw - 2*clamp(120px,13vw,190px) - 2*var(--pad)))}
#rl.am .say{min-width:min(340px,100%)}
@media(max-width:760px) and (min-height:421px){#rl.am .dock{width:auto}#rl.am .do{flex-wrap:wrap}#rl.am .do button{min-height:48px;flex:1 1 28%}}
@media(max-height:420px){#rl.am .dock{width:auto}#rl.am .do button{min-height:44px}}`
let seat=null
const memory={bet:5},played={ms:0,told:0}
// The bet: the nearest this machine takes.
const bet=()=>seat.bets.findLast(n=>n<=memory.bet)||seat.bets[0]
const note=text=>{seat.note=text;seat.noteTo=net.now()+2600}
function begin(t){
  const f=felts.get(t.id);f.own=true;f.m.sel=0;f.m.pays=false;stage.pick=0
  const ui=mount({command,point,kind:'am'}),style=document.createElement('style');style.textContent=CSS;above(style,ui.root)
  seat={f,t,ui,bets:chipsOf('automaat',f.place),busy:false,box:null,boxAt:0,had:null,choice:''};ui.cloth.setAttribute('aria-hidden','true')
}
function end(t){
  if(!seat)return
  const left=t?.g.st==='play';seat.ui.remove();seat.f.own=false;seat.f.m.may=seat.f.m.pays=false;if(stage)stage.dirty=true;seat=null;till.veil=null
  if(left)toast('Boonusmäng käib ise lõpuni · võit tuleb su žetoonide hulka')
}
// The next round may begin: nothing of the last one is still turning or being told.
const free=(t,now)=>t.g.st==='open'||t.g.st==='show'&&now>=t.g.until-REST
async function spin(){
  const {t,f}=seat,me=seat,now=net.now(),n=bet();if(seat.busy)return
  if(!free(t,now))return note(t.g.st==='play'?'Enne boonusmäng lõpuni':words('soon'))
  if(till.n<n)return note(till.n?'Nii palju žetoone sul ei ole · vähenda panust':words('chips',till))
  f.m.pays=false;seat.busy=true;sound.press(1);const had=till.n
  const r=await t.ask({bet:{on:'s',n},for:t.g.n+(t.g.st==='show'?1:0)});if(me!==seat)return
  seat.busy=false;if(r.ok)seat.had={n:had-n,round:null}
}
async function decide(i){
  const {t,f}=seat,me=seat,b=t.g.r?.bonus;if(seat.busy||!f.m.may||!choices(f.m.theme,b).includes(i))return
  seat.busy=true;f.m.sel=i;sound.press(1);await t.ask({act:{i,k:stepsOf(f.m.theme,b)}});if(me===seat)seat.busy=false
}
function more(d){if(!free(seat.t,net.now()))return;const {bets}=seat,i=bets.indexOf(bet())+d;if(i<0||i>=bets.length)return note(d>0?'Panus on kuni '+betOf('automaat',seat.f.place).max+' €':'Panus on vähemalt '+bets[0]+' €');memory.bet=bets[i];sound.press(.7);Object.assign(seat.f.m,{r:null,bet:bet()});stage.dirty=true} // the last result goes from the screen with its bet
// The arrows go from one choice to the next that is still there.
function move(dx,dy){
  const {m}=seat.f,b=m.r?.bonus;if(!m.may)return
  const l=choices(m.theme,b);if(m.theme===1){let x=m.sel%3,y=m.sel/3|0;for(let i=0;i<3;i++){x=(x+dx+3)%3;y=(y+dy+3)%3;if(l.includes(y*3+x)){m.sel=y*3+x;return}}
    const d=dx+dy,i=l.findIndex(q=>q>m.sel);m.sel=d>0?l[i<0?0:i]:l[(i<0?l.length:i)-1]??l.at(-1);return}
  const d=m.theme===2?dy||dx:dx||dy,i=l.indexOf(m.sel);m.sel=l[(i+d+l.length)%l.length]
}
const command=c=>{
  if(!seat)return;seat.t=till.tables.get(seat.f.place.id)||seat.t
  if(c==='spin')spin();else if(c==='more')more(1);else if(c==='less')more(-1);else if(c==='leave')rise()
  else if(c==='pays'){if(free(seat.t,net.now())||seat.f.m.pays){const {m}=seat.f;m.pays=!m.pays;if(m.pays)Object.assign(m,{r:null,bet:bet()});stage.dirty=true}}
  else if(c==='take')decide(seat.f.m.sel);else if(c.startsWith('pick'))decide(+c.slice(4))
}
const ARROWS={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]}
function key(t,code){
  if(!seat)return
  const play=t.g.st==='play'
  if(ARROWS[code]){if(play)move(...ARROWS[code]);else if(ARROWS[code][1])command(ARROWS[code][1]<0?'more':'less');return true}
  if(/^Digit[1-9]$/.test(code)&&play){decide(+code[5]-1);return true}
  const c={KeyE:play?'take':'spin',KeyT:'more',KeyQ:'less',KeyF:'pays'}[code];if(!c)return
  if(!play||c==='take')command(c);return true
}
// A finger or the mouse on the screen of the machine chooses in the bonus round.
const v=new T.Vector3()
const px=(place,X,Y)=>{v.set(...spotOn(place,X,Y)).project(camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}
function point(what,x,y){
  if(!seat||what!=='lay'&&what!=='over'||!seat.f.m.may)return
  const {place,m}=seat.f,[x0,y0]=px(place,0,0),[x1]=px(place,SCREEN.w,0),[,y1]=px(place,0,SCREEN.h),i=choiceAt(m.theme,m.r.bonus,(x-x0)/(x1-x0)*SCREEN.w,(y-y0)/(y1-y0)*SCREEN.h)
  if(i<0)return;if(what==='lay')decide(i);else m.sel=i
}
layer('automaat',{on:()=>!!seat&&!windows.modal})

const LANES=['Vasak rada','Keskmine','Parem rada'],NTH=['Esimene','Teine','Kolmas']
function asks(m,b,left){
  const s=' · <b>'+Math.max(0,Math.ceil(left))+' s</b>'
  return [()=>'Vali rada: ühel on auk'+s,()=>NTH[b.open.length]+' karp kolmest'+s,()=>'Edasi joostes jääd pooltel kordadel maha: '+TRAM.late*m.bet+' €'+s,()=>'Kutsu koori üks hääl: tuleb 1 kuni 6 lauljat'+s][m.theme]()
}
// What to do in the bonus round, as buttons: the choices themselves where there are few.
function answers(m,b){
  const l=choices(m.theme,b),but=(i,text,main)=>['pick'+i,main?'E':String(i+1),text,!m.may||!l.includes(i),main]
  if(m.theme===0)return LANES.map((n,i)=>but(i,n,m.sel===i))
  if(m.theme===1)return [['take','E','Ava karp',!m.may||!l.includes(m.sel),true]]
  if(m.theme===2)return [but(0,'Astu peale · '+TRAM.stops[b.at]*m.bet+' €',m.sel===0),but(1,'Jookse edasi',m.sel===1)]
  return VOICES.map((n,i)=>but(i,n,m.sel===i))
}
function tick(t,dt){
  if(!seat)return
  seat.t=t;const {f,ui}=seat,{m}=f,{g}=t,now=net.now(),b=m.r?.bonus,told=f.told(now),can=free(t,now)&&!seat.busy,open=f.opened(now),n=bet()
  // A pause now and then: how long one has played, and what may still be lost today.
  played.ms+=dt*1000;const min=Math.floor(played.ms/60000/MINUTES)*MINUTES;if(min>played.told){played.told=min;seat.rest='Oled automaatidel mänginud '+min+' minutit · täna võid veel kaotada '+till.left+' €';seat.restTo=now+9000}
  if(g.st==='play'&&open&&!choices(m.theme,b).includes(m.sel)&&!over(m.theme,b))m.sel=choices(m.theme,b)[0]
  if(!m.r)m.bet=n
  // One's chips do not tell the result before the reels do.
  if(seat.had&&m.n===g.n&&m.r){if(told)seat.had=null,till.veil=null;else till.veil={n:seat.had.n,until:now+900}}
  const won=m.r?timesOf(m.r)*m.bet:0
  let say
  if(seat.rest&&now<seat.restTo)say=seat.rest
  else if(seat.note&&now<seat.noteTo)say=esc(seat.note)
  else if(m.pays)say='Tabel panusega '+m.bet+' € · kolm ühesugust joonel'
  else if(m.r&&!f.spun(now))say='Rullid käivad'
  else if(b&&!open)say='Boonus! Kolm pilti: '+themes[m.theme].signs.x.toLowerCase()
  else if(g.st==='play'&&b&&!over(m.theme,b))say=m.may?asks(m,b,(g.until-now)/1000):'Vaatame'
  else if(m.r&&told)say=won?'<span class="won">Võit '+won+' €</span>':'Seekord ei tulnud midagi'
  else if(m.r)say='Vaatame'
  else say=signed(m.theme)+' · viis joont'
  ui.put('.say span',say);const wait=g.st==='play'&&m.may;ui.bar(wait?Math.max(0,Math.min(1,(g.until-now)/THINK)):0,wait&&g.until-now<8000);ui.cloth.classList.toggle('choose',m.may)
  const have=till.veil&&now<till.veil.until?till.veil.n:till.n
  ui.put('.spot b','Panus '+(g.st==='play'?m.bet:n)+' €');ui.put('.spot span',b&&open&&g.st==='play'?'Boonus seni <b>'+worth(m.theme,now<m.stepAt+STEP*.55&&m.was?m.was:b)*m.bet+' €</b>':'Žetoone '+have+' €'+(have?'':' · kassa on fuajees'))
  const out=['leave','X','Tõuse']
  ui.buttons(g.st==='play'&&open?[...answers(m,b),out]:[['less','Q','Vähem',!can||n===seat.bets[0]],['spin','E','Keeruta',!can,true],['more','T','Rohkem',!can||n===seat.bets.at(-1)],['pays','F',m.pays?'Sulge tabel':'Tabel',!can&&!m.pays],out])
  if((seat.boxAt-=dt)<0||seat.w!==innerWidth||seat.h!==innerHeight){seat.boxAt=.4;seat.w=innerWidth;seat.h=innerHeight;const q=ui.free();if(!seat.box||Math.abs(q.t-seat.box.t)>3||Math.abs(q.b-seat.box.b)>3||q.r!==seat.box.r)seat.box=q}
  return 'Keeruta rulle või tõuse püsti'
}
// ---- The camera: the machine's screen in the free part of the page.
const pose={pos:new T.Vector3(),q:new T.Quaternion()},corners=[[-.36,.76,.17],[.36,.76,.17],[-.36,1.63,.06],[.36,1.63,.06]]
function view(t,camera,k){
  if(!seat?.box)return false
  fit(pose,seat.f.place,corners,0,.12,seat.box);camera.position.lerp(pose.pos,k);camera.quaternion.slerp(pose.q,k);return k>.45?'close':true
}
addTable('automaat',{label:q=>'Istu · '+q.name,begin,end,tick,key,hands:true,always:true,felt,view})
testApi({automaat:{felts,get seat(){return seat},get stage(){return stage},played,xy:(X,Y)=>px(seat.f.place,X,Y)}})
