// B2280: the snow plough's night round (night-plough-rules.js): who gives it stands at one end of each street, the city's tractor with the wide
// blade beside them. What lies on the street is the server's (server/night-plough.mjs), one for everybody; the page moves the snow at once and
// says how the blade went. The driving, the blade and its snow are those of the clearing firm (plough-street.js, lent), the cars under the
// snow are the shoveller's (lumi.js). By day and in summer a street has nothing drawn on it, and far from them nothing runs.
import {quits} from './pad-extras.js'
import {track} from './job-registry.js'
import {share} from './map-guides.js'
import {earned} from './earn.js'
import {toast,mapMarks} from './hud.js'
import {speak} from './voice-rules.js'
import {releaseMouse} from './input.js'
import {cityMinutes,dayMs} from './clock.js'
import {now as today,onSeason} from './season.js'
import {setExtras} from './props-rules.js'
import {looks,person,drop as gone,live} from './vargamae-people.js'
import {vest} from './business-people.js'
import {isDown} from './folk.js'
import {unseat,getIn} from './rides.js'
import * as sound from './sound.js'
import {ground} from './plough-art.js'
import {lent} from './plough-street.js'
import {far,local,world,opened,whole,sweep,EDGE,C} from './plough-ground-rules.js'
import * as R from './night-plough-rules.js'
import {posts,guide} from './night-plough-art.js'
import {G,w,p,ui,net,town,down,onSetup,onFrame,onKey,onPrompt,ask,testApi,distance,floor,seldom,deed} from './game.js'

const {routes,byId,reach}=R,PIECE=64,SEE=135 // rows of cells in one piece of a street, and how far pieces are drawn
// The foremen: a reflecting vest and a woolly hat, made up.
routes.forEach((s,i)=>{const she=i%2===1;looks['tee'+s.id]={look:(i+1)%4,name:s.who,at:she?{model:1,hair:[2,7][i>>1],hairColor:i,skin:0,gear:1,bag:3,jewel:0,fit:[6,11,1,2,2,10]}:{model:0,hair:i%3,hairColor:5-i,skin:0,gear:1,bag:3,tall:4+i,mass:7+i,fit:[6,11,1,2,2,10]},dress(){return {}}}})

const near=new Map() // street's id -> {s, g, l, rec, n, line, flight, pieces, stand: posts, boss, known}
let mine=null,asked=0,looked=0,scan=9,line={at:0,text:''},arrows=null,share_=null,shareAt=0,hinted='',last='',solidsDue=false,spoken=false
const winter=()=>today.season==='winter',minutes=()=>cityMinutes(net.now(),net.epoch??undefined)
const site=()=>mine&&byId[mine.id],spot=()=>mine&&near.get(mine.id)
const atWheel=()=>!!mine&&p.ride==='Tractor'&&G.rideId===mine.ride
const onFoot=()=>p.room==='city'&&!w.game&&!down()&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!G.boat&&!G.heli
function send(o){if(!net.online)return toast('Levi pole');net.send({tanav:o})}
const once=o=>{if(performance.now()-asked>400){asked=performance.now();send(o)}}
const pick=a=>a[Math.floor(Math.random()*a.length)]

// ---- What the server says.
function receive(m){
  const q=m.id&&near.get(m.id)
  if(q)lies(q,m)
  if('you' in m){const was=mine;mine=m.you||null;if(!mine){if(was){share('oosahk');line={at:0,text:''};arrows?.hide()}}else if(was?.ride!==mine.ride){share_=null;hinted=''}}
  if(m.error){last=m.error;toast(m.error)}
  if(m.talk)offer(m.id,m.why)
  if(m.did==='take'){last='take';sound.thud(.5);toast('Traktor on sinu · istu sisse')}
  if(m.over)over(m.over)
}
// What lies on a street: the whole of it, one layer from the sky, or how somebody else's blade went.
function lies(q,m){
  const {s}=q
  if(m.s){
    if(!q.known||q.rec?.mine)return
    q.rec={mine:false,by:m.by};const was=hits(q.g);for(let i=1;i<m.s.length;i++)sweep(s,q.g,m.s[i-1],m.s[i],R.WIDE)
    if(hits(q.g)!==was)stand(q);return paint(q)
  }
  if(m.fall||m.thaw){if(!q.known)return;if(m.fall)R.fall(s,q.g);else R.thaw(s,q.g);if('l' in m)q.l=m.l;return paint(q)}
  if(!('l' in m))return
  q.known=true;q.l=m.l;q.blade=typeof m.c==='string'
  if(q.blade){const c=opened(s,m.c);if(!c)return;q.g={cells:c,hit:whole(s),load:m.load||0};for(const i of m.hit||[])if(i in q.g.hit)q.g.hit[i]=1}
  else q.g=R.laid(s,m.l)
  q.by=m.by||0;q.rec=m.by?{mine:m.by===net.id,by:m.by}:null
  if(q.rec?.mine){ // what the server had not had yet when it said so is done again on top of it
    q.n=Math.max(q.n,m.n||0);q.flight=q.flight.filter(f=>f.n>(m.n||0));for(const l of [...q.flight.map(f=>f.line),q.line])for(let i=1;i<l.length;i++)sweep(s,q.g,l[i-1],l[i],R.WIDE)
  }else{q.flight=[];q.line=[]}
  stand(q);paint(q)
}
const hits=g=>g.hit.reduce((a,b)=>a+b,0)
const paint=q=>{for(const a of q.pieces.values())a.show(q.g,'lumi')}
function over(o){
  const s=byId[o.site],q=near.get(o.site);last=o.how
  if(p.ride==='Tractor'&&G.rideId?.startsWith('oosahk-'+o.site+'-')){const x=p.x-Math.cos(p.a)*2,z=p.z+Math.sin(p.a)*2;unseat();p.x=x;p.z=z;p.y=floor(x,z)}
  delete p.blade
  const words=o.how==='valmis'?s.thanks:R.ends[o.how],harm=[o.cars&&(o.cars===1?'1 riivatud auto':o.cars+' riivatud autot'),o.posts&&(o.posts===1?'1 post':o.posts+' posti')].filter(Boolean).join(' ja ')
  if(words&&q?.boss&&o.how==='valmis')speak(words,q.boss.g)
  toast(s.who+': „'+words+'“'+(o.pay?' · +€'+o.pay:''))
  if(harm)setTimeout(()=>toast('Tasust läks maha: '+harm),2600)
  if(!o.full)setTimeout(()=>toast('Selle tunni lumeraha on täis. Puhka natuke.'),2600)
  if(o.pay){earned(o.pay,'nightplough');sound.ping();if(o.how==='valmis')deed('good')}
}

// ---- Near a street: its snow in pieces, its posts, the foreman.
function open(s){near.set(s.id,{s,field:'tanav',g:R.bare(s),l:0,known:false,rec:null,n:0,line:[],flight:[],pieces:new Map(),tiles:new Map(),stand:new Map(),boss:null,k:'lumi',art:{show:()=>paint(near.get(s.id))},struck:()=>struck(near.get(s.id))});if(net.online)net.send({tanav:{look:s.id}})}
function shut(q){for(const a of q.pieces.values())a.drop();for(const a of q.stand.values())a.drop();if(q.boss)gone(q.boss);near.delete(q.s.id);solidsDue=true}
const pieceOf=s=>s.pieces??=Array.from({length:Math.ceil(s.nu/PIECE)},(_,i)=>{const from=i*PIECE,to=Math.min(s.nu,from+PIECE),[x,z]=world(s,((from+to)/2-EDGE)*C,0);return {i,from,to,x,z}})
function snowy(q,o){const c=q.g.cells;for(let k=o.from*q.s.nv,e=o.to*q.s.nv;k<e;k++)if(c[k])return true;return false}
// The posts of the pieces near the player; a struck one makes its piece anew.
function stand(q){
  for(const o of pieceOf(q.s)){
    const list=q.s.things.flatMap((t,i)=>t.kind==='post'&&t.u>=(o.from-EDGE)*C&&t.u<(o.to-EDGE)*C?[{u:t.u,v:t.v,hit:q.g.hit[i]}]:[]),is=q.s.id+'-'+o.i+'-'+list.map(t=>+!!t.hit).join(''),a=q.stand.get(o.i),on=list.length&&winter()&&distance(o)<SEE-20&&town.current?.(o.x,o.z)?.built
    if(a&&(!on||a.is!==is)){a.drop();q.stand.delete(o.i);solidsDue=true}
    if(on&&!q.stand.has(o.i)){q.stand.set(o.i,{...posts(q.s,is,list),is});solidsDue=true}
  }
}
function look(){
  const on=p.room==='city'&&!w.game
  if(!net.online)looked=0 // a server started again counts its connections from 1 again
  else if(near.size&&looked!==net.id)for(const q of near.values()){q.flight=[];net.send({tanav:{look:q.s.id}})} // a new connection
  if(net.online)looked=net.id
  for(const s of routes){
    const q=near.get(s.id),d=distance(s)<s.len/2+reach.see+60?far(s,p.x,p.z):Infinity
    if(!q){if(on&&d<reach.see)open(s);continue}
    if(!on||d>reach.see+30){shut(q);continue}
    // The pieces: the nearest one that is missing is begun, those that are far, bare or whose tile was built again go.
    let next=null
    for(const o of pieceOf(s)){
      const a=q.pieces.get(o.i),d=distance(o),t=town.current?.(o.x,o.z),full=q.known&&(q.l>0||q.blade)&&snowy(q,o)
      if(a&&(d>SEE+25||!full&&!q.blade||q.tiles.get(o.i)!==t)){a.drop();q.pieces.delete(o.i)}
      else if(!a&&d<SEE&&full&&t?.built&&(!next||d<next.d))next={o,d,t}
    }
    if(next){const a=ground(s,next.o);a.at=next.o;q.pieces.set(next.o.i,a);q.tiles.set(next.o.i,next.t);a.show(q.g,'lumi')}
    stand(q)
    const b=R.bossAt(s),people=distance(b)<75&&town.current?.(b.x,b.z)?.built
    if(people&&!q.boss){q.boss=person('tee'+s.id,b,{role:true,talk:false});q.boss.a=b.a;vest(q.boss.body,2)}
    if(!people&&q.boss){gone(q.boss);q.boss=null}
  }
  if(solidsDue){solidsDue=false;setExtras('oosahk',[...near.values()].flatMap(q=>[...q.stand.values()].flatMap(a=>a.solids)))}
}
const marks=routes.map(s=>({...R.bossAt(s),color:0xe2852a,icon:'!',label:'Öine lumesahk · '+s.title}))
function season(){
  for(const m of marks){const i=mapMarks.indexOf(m);if(winter()&&i<0)mapMarks.push(m);if(!winter()&&i>=0)mapMarks.splice(i,1)}
  scan=9
}

// ---- Words with the foreman. Why there is no work now is the server's to say.
const fine=[['Selge',()=>{}]]
function talk(q){
  releaseMouse();const {s}=q
  if(mine&&mine.id!==s.id)return ui.choose(s.who,'„Sul on teine tänav pooleli. Tee see enne valmis.“',fine,{who:q.boss.g})
  if(mine)return ui.choose(s.who,share_?.share>=R.enough?'„Tänav on puhas! Too traktor ka siia, siis maksan kõik välja.“':'„Tänav ootab veel. Või lõpetad siin ja maksan lükatud meetrite eest. Lõpuraha saab ainult puhta tänavaga.“',[[share_?.share>=R.enough?'Toon ära':'Teen lõpuni',()=>{}],['Lõpetan ära',()=>once({quit:true})]],{who:q.boss.g})
  once({ask:s.id})
}
function offer(id,why){
  const q=near.get(id),s=byId[id];if(!q?.boss||mine)return
  const how={who:q.boss.g};last=why||'offer'
  if(why)return ui.choose(s.who,'„'+R.refusals[why]+'“',fine,how)
  ui.choose(s.who,'„'+s.ask+'“ Lükka mõlemad pooled puhtaks. Lumi läheb paremale. Riivatud auto ja post lähevad tasust maha. Terve tänav maksab €'+R.fullPay(s)+', üle poole sellest siis, kui traktor on tagasi.',[['Võtan traktori',()=>once({take:id})],['Teine kord',()=>{}]],how)
}
quits(()=>mine&&!w.game?'Töö: Öine lumesahk':'')
onKey(50.535,e=>{if(e.code==='KeyX'&&mine&&!w.game&&onFoot()){ui.choose('Öine lumesahk','Kas jätad tänava pooleli? Saad lükatud meetrite raha, lõpuraha jääb saamata.',[['Teen lõpuni',()=>{}],['Jätan pooleli',()=>once({quit:true})]]);return true}})
onPrompt(76.365,()=>{
  if(!atWheel()||w.game||Math.abs(p.speed||0)>2||!share_||share_.share<R.enough)return false
  if(distance(R.bossAt(site()))>reach.take)return false
  return ask('E','Anna traktor tagasi · puhas '+Math.floor(share_.share*100)+'%',()=>{p.speed=0;once({back:true})})
})
onPrompt(77.95,()=>{
  if(!near.size||!onFoot())return false
  // One's own tractor comes before the traffic that waits beside it: E there would steal a car.
  const v=mine&&net.state['ride:'+mine.ride];if(v&&!v.owner&&v.wear!==3&&!v.fell&&!v.sank&&distance(v)<3.4)return ask('E','Istu traktorisse',()=>(G.board||getIn)(v))
  for(const q of near.values())if(q.boss&&!isDown(q.boss.g)&&distance(q.boss.g.position)<reach.talk)return ask('E','Räägi · '+q.s.who,()=>talk(q))
  return false
})

// ---- At the wheel: plough-street.js moves the blade, this says on which street.
function struck(q){
  const t=q.s.things,was=q.marked||[],i=q.g.hit.findIndex((h,i)=>h&&!was[i]);q.marked=q.g.hit.slice();if(i<0)return
  toast(pick(R.scraped[t[i].kind])+' · −€'+(t[i].kind==='auto'?R.pay.car:R.pay.post));if(t[i].kind==='post')stand(q)
}
lent.own=()=>atWheel()?{ride:mine.ride,type:'traktor',wide:R.WIDE,lent:true}:null
lent.place=()=>{const q=spot();return q?.known&&atWheel()&&far(q.s,p.x,p.z)<7?q:null}
lent.all=()=>near.values()
lent.wide=id=>{for(const q of near.values())if(q.rec?.by===id)return R.WIDE;return 0}

// What comes next, in one line; the small map shows the end one drives to.
function status(){
  const q=spot(),s=site();if(!q?.known)return 'Sõida lund lükkama: '+s.title
  const t=performance.now();if(!share_||t-shareAt>900){shareAt=t;share_=R.done(s,q.g);guideTo(q)}
  const ends_=(R.NIGHT.to-minutes()+1440)%1440*dayMs/1440/1000,late=ends_<150?' · aega '+Math.ceil(ends_)+' s':'',d=far(s,p.x,p.z)
  if(!atWheel())return (share_.share>=R.enough?'Too traktor teemeistri juurde: '+s.who:'Istu linna traktorisse: '+s.title+' · puhas '+Math.floor(share_.share*100)+'%')+late
  if(d>reach.warn)return 'Pööra tagasi, muidu viiakse traktor ära: '+s.title
  return R.next(s,share_,local(s,p.x,p.z)[0],p.blade===2).text+late
}
function guideTo(q){
  const {s}=q,n=R.next(s,share_,atWheel()?local(s,p.x,p.z)[0]:0,true).k,b=R.bossAt(s),[x,z]=world(s,n==='yles'?s.len:0,0)
  share('oosahk',{name:'Öine lumesahk',color:'#e2852a',points:[n==='tagasi'?{x:b.x,z:b.z,name:s.who}:{x,z,name:s.title}]})
}
onFrame(302.89,()=>{if(!mine)return seldom;if(w.game||p.room!=='city')return;if(G.elapsed-line.at>.3||!line.text)line={at:G.elapsed,text:status()};if(!G.objective)G.goal('nightplough',line.text)})
// The owner of a walled-in car waves once to who ploughs by.
function wave(q){
  for(const d of q.s.digs)if(distance(d)<26&&!hinted.includes(d.id)){hinted+=d.id+' ';toast(d.who+' lehvitab lumehange taga · peatu, kui tahad ta auto välja kaevata');return}
}

onSetup(()=>{net.onNight=receive;season();onSeason(season)})
const plan={see:null,pose:'hips',talk:false}
onFrame(304.63,dt=>{
  if((scan+=dt)>.5){scan=0;look();const q=spot();if(q&&atWheel()){if(!spoken){spoken=true;toast('G langetab ja tõstab saha · lumi läheb paremale')}else wave(q)}}
  if(!near.size)return mine?undefined:seldom
  // One piece at a time: the one under the blade, else one that is not there yet, else one that changed.
  let a=null,best=Infinity
  for(const q of near.values()){
    for(const o of q.pieces.values())if(!o.ready||o.waiting){const d=distance(o.at)+(o.ready?0:40);if(d<best){best=d;a=o}}
    if(q.boss&&!isDown(q.boss.g)){const d=distance(q.boss.g.position);plan.see=d<16?p:null;plan.talk=d<4;plan.pose=winter()?'hips':'fold';live(q.boss,dt,plan)}
  }
  a?.step()
  const q=atWheel()&&spot()
  if(q?.known&&far(q.s,p.x,p.z)<9&&!(share_?.share>=R.enough)){const [u]=local(q.s,p.x,p.z),[x1,z1]=world(q.s,u+1,0),[x0,z0]=world(q.s,u-1,0);arrows??=guide();arrows.show(q.s,q.g,u,-Math.sin(p.a)*(x1-x0)-Math.cos(p.a)*(z1-z0)>=0?1:-1)}
  else arrows?.hide()
})

const nearest=()=>winter()?routes.map(s=>({...R.bossAt(s),label:s.title})).sort((a,b)=>distance(a)-distance(b))[0]:null
track('nightplough',{
  at:nearest,note:()=>mine||R.offers(minutes())?'':'Tööd antakse kella 22 ja 3 vahel',
  step(){
    if(!mine){const at=nearest();return at&&{i:0,at}}
    const s=site();return share_?.share>=R.enough?{i:2,at:{...R.bossAt(s),label:s.who}}:{i:1,at:null,text:line.text||undefined}
  },
  stop(){if(mine)once({quit:true})}
})
testApi({night:{R,near,receive,send,look,status,talk:id=>talk(near.get(id)),get mine(){return mine},get last(){return last},get share(){return share_},get atWheel(){return atWheel()},prompt:()=>G.action?.label}})
