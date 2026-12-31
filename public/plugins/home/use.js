// B2077: using what stands at home, for its owner and the guests alike: sitting, lying, bathing, playing, switching things on. The
// rules and the shared state are in use-rules.js; the server keeps the state for everybody in the home (server/home-use.mjs) and
// sends it whole after each change. A home without company on the server (one built by oneself) keeps its own here. index.js makes
// one of these when the player comes in, asks it for the prompt and the line on the screen, and ends it on the way out.
import {act,gone,prune,keysOf,keyOf,useOf,modelOf,placesOf,seated,poses,hip,rise,saunaOf,saunaPlaces,standAt,dartLines,dartSpot,channels,tunes,stepsOf,valueOf,pokeOf,lineOf,words,takeWord,parse,empty,aim,board,neonText,neonMost} from './use-rules.js'
import {catalog} from './items.js'
import {angle,lift} from './layout.js'
import {useArt} from './use-art.js'
import * as heard from './sounds.js'
import * as sound from '../../sound.js'
import {inside} from '../../city.js'
import {windowFrame,note,heading,fact,action,actions,search} from '../../window-ui.js'
import {games,shown} from '../../scores-rules.js'
import {billiards} from '../../billiards/play.js' // B2184
import {pokers} from '../../home-poker/play.js'

const REACH=1.05,FAR_DARTS=2.8
const noise={toast:()=>sound.tick(true),coffee:()=>sound.pour(1.6),tea:()=>sound.pour(1.6),drink:()=>{sound.pour(.8);setTimeout(()=>sound.munch(true),900)},eat:()=>sound.munch(),harvest:()=>sound.munch(),cook:()=>sound.rustle(.9),feed:()=>sound.blip(),
  clock:()=>{sound.whistle(6);setTimeout(()=>sound.whistle(9),420)},press:()=>sound.beep(false),open:()=>sound.clang(6),wash:()=>sound.rustle(1.4),mirror:()=>sound.blip(),bell:()=>{sound.ping();setTimeout(()=>sound.ping(),180)},leil:()=>sound.pour(1.4)}
// on: {w, layout(), room() (its floor plan), title, guest, clothes(item), write(item, text), calm(): nothing else is going on}.
export function using(on){
  const {w}=on,net=w.net,home=w.homelock
  let known=false,tries=0,helloAt=0,state=empty(),cups=[],me=null,asked=0,netId=null,said=0,win=null,sentAt=0
  const alone=()=>!home?.homeTag?.()||!net.online,drinks=new Map(),line={text:''}
  const now=()=>w.now(),myId=()=>net.id??'me'
  const saunas=(on.room().floors?.flatMap(q=>q.plan.zones)||on.room().plan?.zones||[]).filter(z=>z.kind==='saun').map(saunaOf)
  const level=()=>on.level?.()||0,foot=()=>on.room().floors?.[level()].y||0 // B2074: the floor one is on
  const art=useArt({root:w.root,layout:on.layout,state:()=>state,get cups(){return cups},get now(){return now()},far:o=>Math.hypot(o.x-w.p.x,o.z-w.p.z),phone:()=>!!w.homelock?.vilks?.()})
  const pool=billiards(on,{alone,now,myId}),poker=pokers({...on,free:(x,z)=>stood(x,z)},{alone,now,myId}),tables=[pool,poker] // B2184: the games with a table of their own
  const items=function*(){yield* on.layout().items;yield* saunas}
  const byKey=k=>{for(const o of items())if(keyOf(o)===k)return o;return null}
  function send(o){
    if(!alone()){asked=performance.now();net.send({homeuse:o});return}
    const r=act(state,{id:myId(),name:w.p.name},o,now())
    if(r.poke)poked(r.poke);else if(r.ok)taken(state)
  }
  // The state as it is now.
  function taken(s){
    state=s;foundAt=0
    // Somebody was quicker, or the thing went away: up on one's feet.
    if(me&&!me.wait){const u=state.users[myId()];if(!u||u.k!==me.k||u.n!==me.n)rise_(false)}
    art.sync()
  }
  function hears(m){
    if(m.s)known=true
    if(m.cups)cups=m.cups.filter(q=>Object.hasOwn(games,q?.g))
    if(m.s&&typeof m.s==='object'){
      if(me?.wait&&(m.s.users?.[myId()]?.k===me.k||m.no))me.wait=false
      taken(m.s)
    }
    if(m.no){w.toast(m.no);if(me)rise_(false)}
    if(m.poke)poked(m.poke)
  }
  function poked({k,by,n}){
    const o=byKey(k);if(!o)return
    const kind=pokeOf(o.t),text=lineOf(k,n);noise[kind]?.();art.poke(o,kind)
    if(kind==='drink'||kind==='coffee'||kind==='tea')drinks.set(by,performance.now()+1900)
    if(modelOf(o.t)==='sleepcat')sound.bark(true,1)
    w.toast((by===myId()?'':w.name(by)+' · ')+text)
  }
  net.onHomeUse=hears

  // ---- Places. The free ones of an item that one can get to, the nearest first.
  const spotOf=(o,s)=>o.spots?s:standAt(o,angle(o),lift(o),s)
  const blocked=(x,z,r=.24)=>w.solids.some(b=>b.h>.4&&inside(b,x,z,r))
  function placeOf(o){
    const k=keyOf(o),others=new Set(Object.entries(state.users).filter(([id,u])=>u.k===k&&id!==String(myId())).map(([,u])=>u.n))
    if(modelOf(o.t)==='dartboard'){
      if(others.size)return null
      const v=dartLines.find(v=>{const q=spotOf(o,dartSpot(v));return !blocked(q.x,q.z)&&free(o,q)})
      return v?{n:0,...spotOf(o,dartSpot(v))}:null
    }
    let best=null
    const list=o.spots||placesOf(o.t)
    for(let n=0;n<list.length;n++){
      if(others.has(n))continue
      const q=spotOf(o,list[n]);if(['play','strum'].includes(q.pose)&&blocked(q.x,q.z))continue
      const d=Math.hypot(q.x-w.p.x,q.z-w.p.z);if(!best||d<best.d)best={n,d,...q}
    }
    return best
  }
  // Nothing between the board and the hand.
  function free(o,q){for(let i=1;i<8;i++){const x=q.x+(o.x-q.x)*i/9,z=q.z+(o.z-q.z)*i/9;if(w.solids.some(b=>b.h>1.2&&inside(b,x,z,.05)))return false}return true}
  // A free bit of floor.
  const stood=(x,z)=>{const R=on.room();return Math.abs(x)<R.width/2-.25&&Math.abs(z)<R.depth/2-.25&&!blocked(x,z)&&(!on.stands||on.stands(x,z))}
  function sit(o){
    const q=placeOf(o);if(!q)return w.toast(modelOf(o.t)==='dartboard'?Object.values(state.users).some(u=>u.k===keyOf(o))?'Praegu viskab keegi teine':'Laua ette peab ruumi jääma':'Siin ei ole vaba kohta')
    if(me)rise_(true)
    me={k:keyOf(o),n:q.n,t:o.t,o,x:q.x,z:q.z,y:q.y,a:q.a,pose:q.pose,from:{x:w.p.x,z:w.p.z},since:performance.now(),wait:!alone()}
    w.p.a=q.a;hold();net.update?.();send({take:{k:me.k,n:q.n}})
    if(['sofa','armchair','bed'].includes(modelOf(o.t)))w.stats.health=Math.min(100,w.stats.health+10) // as it has always been
    if(me.pose==='play')home?.arcade?.open()
    else if(me.pose==='bath'||me.pose==='wash')sound.pour(1.2)
  }
  const hold=()=>{w.p.x=me.x;w.p.z=me.z;home?.held?.(me.y)}
  // Up again, onto a free bit of floor beside the thing. tell: the server does not know yet.
  function rise_(tell=true){
    const q=me;if(!q)return
    me=null;art.aim(null);if(q.pose==='play'&&home?.arcade?.on)home.arcade.close()
    const at=[q.from,...[.75,1,1.3].flatMap(r=>[0,.8,-.8,1.6,-1.6,2.4,-2.4,PI].map(a=>({x:q.x-Math.sin(q.a+a)*r,z:q.z-Math.cos(q.a+a)*r})))].find(p=>stood(p.x,p.z))
    if(seated.has(q.pose)||q.y>0){const s=at||on.room().spawn;w.p.x=s.x;w.p.z=s.z}
    home?.held?.(foot());net.update?.()
    if(tell)send({free:true})
  }
  const PI=Math.PI
  // ---- What one looks at: the thing whose edge is nearest, those ahead first.
  function score(o,reach){
    const c=o.spots?{w:o.zone.w,d:o.zone.d}:catalog[o.t],q=o.spots?0:angle(o),x=w.p.x-o.x,z=w.p.z-o.z,cs=Math.cos(q),sn=Math.sin(q),u=x*cs-z*sn,v=x*sn+z*cs
    const du=Math.max(0,Math.abs(u)-c.w/2),dv=Math.max(0,Math.abs(v)-c.d/2),e=Math.hypot(du,dv);if(e>reach)return null
    const d=Math.hypot(x,z)||1,face=(x*Math.sin(w.p.a)+z*Math.cos(w.p.a))/d
    return e-.5*face+(catalog[o.t]?.at==='ceiling'?.3:0)
  }
  function nearest(){
    let best=null,least=9
    for(const o of items()){
      if((o.f||0)!==level())continue
      const use=useOf(o.t);if(!use||use==='cups'&&!cups.length&&on.guest)continue
      if(o.spots&&!(Math.abs(w.p.x-o.x)<o.zone.w/2+.2&&Math.abs(w.p.z-o.z)<o.zone.d/2+.2))continue
      const s=score(o,use==='dart'?FAR_DARTS:catalog[o.t]?.at==='ceiling'?1.6:REACH);if(s===null||s>=least)continue
      least=s;best=o
    }
    return best&&{o:best,s:least}
  }
  const step=(o,v)=>send({set:{k:keyOf(o),v}})
  // [text, what E does] for a thing.
  function offer(o){
    const use=useOf(o.t),k=keyOf(o),name=catalog[o.t]?.name
    if(placesOf(o.t).length||o.spots||use==='dart')return [takeWord(o.t)+(use==='sit'||use==='lie'?'':' · '+(name||'saun')),()=>sit(o)]
    if(use==='billiard')return pool.offer(o)
    if(use==='poker')return poker.offer(o)
    if(use==='neon'&&!on.guest)return ['Muuda silti',()=>signWindow(o)]
    if(use==='cups')return ['Vaata karikaid',()=>cupWindow()]
    const n=stepsOf(o.t)
    if(n){
      const v=use==='music'?state.music?.v||0:valueOf(state,k,o.t),next=(v+1)%n
      if(use==='music')return [next?(v?'Järgmine lugu · ':'Pane mängima · ')+tunes[next]:'Pane muusika kinni',()=>{sound.tick(true);step(o,next)}]
      if(use==='watch')return [next?(v?'Järgmine saade · ':'Pane käima · ')+channels[next]:'Pane teler kinni',()=>{sound.blip();step(o,next)}]
      const say={fire:['Süüta tuli','Kustuta tuli'],pull:['Tõmba ette','Tõmba eest'],light:['Pane põlema','Kustuta'],neon:['Pane põlema','Kustuta']}[use]
      return [say[v?1:0]+(use==='light'?' · '+name:''),()=>{sound.tick(!v);step(o,next)}]
    }
    if(use==='mirror'&&!on.guest)return ['Peegel ja riided',()=>on.clothes(o)]
    return [words[pokeOf(o.t)]+' · '+name,()=>{if(performance.now()-said<900)return;said=performance.now();send({poke:k})}]
  }
  // ---- The sign's words, and the list of cups.
  function frame(o){win?.remove();win=windowFrame({small:true,...o,onShut:()=>{const q=win;win=null;setTimeout(()=>q?.remove())}});win.win.open()}
  function signWindow(o){
    let text=o.s||''
    const k=keyOf(o),lit=valueOf(state,k,o.t),save=()=>{const s=neonText(text);on.write(o,s);win?.win.shut();sound.tick(true)}
    frame({title:'Neoonsilt',id:'neonText',draw:()=>{
      const field=search('Sildi tekst',text,v=>{text=v});field.type='text';field.maxLength=neonMost;field.addEventListener('keydown',e=>{if(e.code==='Enter'){e.preventDefault();e.stopPropagation();save()}})
      return [field,note('Kuni '+neonMost+' märki. Kõik külalised näevad seda. Tühjaks jättes on sildil TERE.'),
        actions(action('Pane seinale',save,'go'),action(lit?'Kustuta tuli':'Pane põlema',()=>{step(o,lit?0:1);win?.win.shut()}))]}})
  }
  function cupWindow(){
    if(!cups.length)return w.toast('Riiul ootab: karika saad iga mängu tulemuse eest edetabelis')
    frame({title:'Karikad',id:'cupList',draw:()=>[note(on.guest?'Koduperemehe kohad mängude edetabelites.':'Sinu kohad mängude edetabelites. Parem koht toob uhkema karika.'),...cups.map(q=>fact(games[q.g].name,q.r+'. koht · '+shown(q.g,q.v)))]})
  }
  function throwDart(){
    if(performance.now()-sentAt<550)return
    sentAt=performance.now();const p=aim((performance.now()-me.since)/1000);sound.thud(.5);send({dart:p})
  }
  // What the player is doing, as a line on the screen; it also keeps the body in its place.
  function busy(){
    const d=me.pose==='dart'?state.darts[me.k]:null
    if(performance.now()-me.since>250&&home?.wish?.()>.5||w.p.jump||me.pose==='play'&&!home?.arcade?.on||me.wait&&performance.now()-asked>4000){rise_();return ''}
    // The thing itself, looked for again when the furniture has changed (built).
    const o=me.o||=byKey(me.k);if(!o){rise_();return ''}
    hold()
    if(d||me.pose==='dart'){
      art.aim(o,aim((performance.now()-me.since)/1000));w.p.a=me.a
      const n=d?.shots.length||0,sum=(d?.shots||[]).reduce((s,q)=>s+q[2],0),top=d?.best[0]
      w.prompt('E','Viska '+(n%3+1)+'. nool',throwDart)
      return 'Nooled · '+(n?d.shots.map(q=>q[2]).join(' + ')+(n>1?' = '+sum:''):'oota, kuni täpp on hea koha peal')+(top?' · parim '+top.name+' '+top.n:'')+' · kõnni eemale, et lõpetada'
    }
    if(o.spots)w.prompt('E','Viska leili',()=>{if(performance.now()-said>1500){said=performance.now();send({poke:me.k})}})
    else w.prompt('E',me.pose==='keys'||me.pose==='strum'?'Lõpeta mäng':'Tõuse',()=>rise_())
    return {sit:'Istud mõnusalt',lie:'Puhkad',lounge:'Puhkad',bath:'Vesi on soe',wash:'Vesi on soe',sauna:'Saun on kuum',keys:'Mängid klaverit',strum:'Mängid kannelt',play:'Mängid',ride:'Kiigud'}[me.pose]+' · kõnni, et tõusta'
  }
  // ---- Sound: the home's music, by how far its player and the speakers are; an instrument goes before it.
  let song=0,at=0,near=0,hot=0,listened=0
  function hear(dt){
    if(performance.now()-listened>160){listened=performance.now();listen()}
    heard.music(near>0&&!home?.arcade?.on?song:0,at,now(),near);heard.crackle(hot,dt)
  }
  function listen(){
    song=at=near=hot=0
    for(const id in state.users){const u=state.users[id],q=parse(u.k);if(q&&(q.t==='piano'||q.t==='kannel')){const o=byKey(u.k);if(o){song=q.t==='piano'?'keys':'strum';at=u.at;near=by(o);break}}}
    if(!song&&state.music){song=state.music.v;at=state.music.at;const layout=on.layout().items;for(let i=0;i<layout.length;i++){const o=layout[i];if(useOf(o.t)==='music'&&!placesOf(o.t).length)near=Math.max(near,by(o)*(o.t==='speaker'?1:.75))}}
    for(const k in state.on)if(state.on[k].v&&k.startsWith('fire')){const o=byKey(k);if(o)hot=Math.max(hot,by(o))}
  }
  const by=o=>1/(1+(Math.hypot(o.x-w.p.x,o.z-w.p.z)/6)**2)
  hello()
  // Asked again while nothing answers: the server may not know yet that one is in the home.
  function hello(){netId=net.id;tries++;helloAt=performance.now();if(!alone())net.send({homeuse:{hello:true}})}
  let wasAlone=alone(),found=null,foundAt=0
  return {
    get me(){return me},get state(){return state},get cups(){return cups},art,
    // The furniture has been built (again).
    built(){foundAt=0;if(me)me.o=null;if(alone()&&prune(state,keysOf(on.layout())))taken(state);art.sync(true);for(const q of tables)q.built()},
    // The nearest thing: {s: how near, text, fn}, or null. index.js weighs it against the wardrobe and the stove.
    // Looked for some ten times a second.
    near(){
      if(performance.now()-foundAt>90){foundAt=performance.now();const q=nearest();found=null;if(q){const [text,fn]=offer(q.o);found={s:q.s,text,fn}}}
      return found
    },
    score,
    // Every frame while in the room; busy: the player sits, so nothing else is offered. Answers the line for the screen.
    tick(dt){
      if(net.id!==netId||alone()!==wasAlone){ // another connection: what was held is not
        if(me)rise_(false)
        wasAlone=alone();state=empty();art.sync();known=false;tries=0;hello()
      }else if(!known&&tries<8&&!wasAlone&&performance.now()-helloAt>900)hello()
      art.tick(dt);hear(dt)
      const game=tables.map(q=>q.tick(dt)).find(Boolean);if(game&&me)rise_()
      line.text=game||(me?busy():'')
      return line.text
    },
    pool,poker,get playing(){return tables.some(q=>q.me)},stand(){if(me)rise_();for(const q of tables)q.stand()},
    company:()=>state.music?'Muusika · '+tunes[state.music.v]:'',
    view(camera){
      const game=pool.view(camera)||poker.view(camera);if(game)return game
      if(me?.pose!=='dart')return false
      const q=angle(me.o),s=Math.sin(q),c=Math.cos(q),y=lift(me.o)+board.y
      camera.position.set(me.o.x+s*1.15+c*.12,y+.1,me.o.z+c*1.15-s*.12);camera.lookAt(me.o.x,y,me.o.z);return true
    },
    // Puts the bodies on their seats (sync.js calls it for everybody in the room, after the walk).
    pose(body,id){
      const own_=id===myId(),u=own_?me:state.users[id],q=u&&(own_?u.pose:poseOf(u)),drink=drinks.get(id)>performance.now()
      const game=!q&&(pool.pose(body,id)||poker.pose(body,id));if(game){turn(body,game.yaw,0);game.after();return}
      if(!q){
        if(body.userData.athome){body.userData.athome=false;body.rotation.set(0,0,0);body.rotation.order='XYZ';body.position.x=body.position.z=0}
        if(drink)sip(body);return
      }
      const {legs,shins,arms,forearms}=body.userData.joints,P=poses[q],yaw=own_?me.a:u.a
      if(!P){ // on their feet: at the machine, at the line, under the shower
        const t=performance.now()/1000
        for(const i of [0,1]){
          if(q==='play'){arms[i].rotation.x=1.05+.06*Math.sin(t*(9+i*4));forearms[i].rotation.x=.35}
          else if(q==='wash'){arms[i].rotation.x=2.5+.2*Math.sin(t*5+i*2);forearms[i].rotation.x=.9}
          else if(q==='strum'){arms[i].rotation.x=1.2;forearms[i].rotation.x=.4+(i?.2*Math.sin(t*8):0)}
          else if(q==='dart'&&i){arms[1].rotation.x=1.5;forearms[1].rotation.x=1.1}
        }
        turn(body,yaw,0);return
      }
      for(const i of [0,1]){
        legs[i].rotation.x=P.thigh-P.lean;legs[i].rotation.y=0;legs[i].rotation.z=q==='bath'?(i?-.1:.1):0;shins[i].rotation.x=P.shin;arms[i].rotation.x=P.arm
        if(q==='keys'){arms[i].rotation.x=P.arm+.08*Math.sin(performance.now()/1000*(6+i*3));forearms[i].rotation.x=.35}
      }
      turn(body,yaw,P.lean)
      body.position.y=rise-hip*Math.cos(P.lean)
      const back=-hip*Math.sin(P.lean),r=body.rotation.y;body.position.x=back*Math.sin(r);body.position.z=back*Math.cos(r)
      if(drink)sip(body)
    },
    exit(){
      if(me){me=null;if(home?.arcade?.on)home.arcade.close()}
      win?.win.shut();win?.remove();win=null
      heard.stop();art.exit();for(const q of tables)q.exit();if(net.onHomeUse===hears)net.onHomeUse=null
    }
  }
  function sip(body){const {arms,forearms}=body.userData.joints;arms[1].rotation.x=1.15;forearms[1].rotation.x=1.75}
  function turn(body,yaw,lean){body.userData.athome=true;body.rotation.order='YXZ';body.rotation.set(lean,yaw+(on.turn||0)-body.parent.rotation.y,0)}
  // How another player sits, from the state; worked out once for each time they sit down.
  function poseOf(u){
    if(u.pose===undefined){
      const o=byKey(u.k);if(!o)return null
      if(modelOf(o.t)==='dartboard'){u.pose='dart';u.a=angle(o)+PI+PI}else{const s=(o.spots||placesOf(o.t))[u.n];if(!s)return null;const q=spotOf(o,s);u.pose=q.pose;u.a=q.a}
    }
    return u.pose
  }
}
