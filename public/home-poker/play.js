// B2184: a poker evening at home as one sees and plays it (docs/home-poker.md): what lies on every table in the room, the figures round it, one's own seat with
// the panel, the keys and the camera. The evening is rules.js, kept by the server for a home with company (server/home-poker.mjs), here for a home of one's own.
// plugins/home/use.js makes one of these with the home and asks it for the prompt, each picture, the view and the poses.
import {T,group,dispose} from '../art.js'
import {camera,G,onKey,touch,ui as windows} from '../game.js'
import {layer} from '../pad-extras.js'
import {releaseMouse} from '../input.js'
import {walkerSteps} from '../person-art.js'
import {bubble,clearBubbles} from '../chats-bubble.js'
import {inside} from '../city.js'
import * as sound from '../sound.js'
import {windowFrame,heading,note,fact,action,actions,choice} from '../window-ui.js'
import {bell} from '../billiards/sound.js'
import {under,world} from '../plugins/kasiino/table-view.js'
import {cardMesh} from '../plugins/kasiino/card-art.js'
import {chipPiles,click} from '../plugins/kasiino/chip-art.js'
import {mount,render,esc,num} from '../plugins/kasiino/pokker/panel.js'
import {hole,board,pause} from '../plugins/kasiino/pokker/rules.js'
import {angle,lift} from '../plugins/home/layout.js'
import {keyOf,useOf,poses,hip,rise} from '../plugins/home/use-rules.js'
import {empty,act,tick as step,view as seenBy,lengths,text as rules,can,blindsOf} from './rules.js'
import {folk,lines} from './folk.js'
import {TOP,SIT,chairs,spot,heldCards} from './art.js'

const {sin,cos,min,max,abs,PI,hypot}=Math,LIFT=SIT+rise-hip,smooth=k=>{k=max(0,min(1,k));return k*k*(3-2*k)},SMALL=.56
const looks={leida:{model:1,fit:[2,2,4,2,3,2],hair:4,hairColor:6,skin:0,gear:0,bag:3,jewel:1},arvo:{model:0,fit:[1,4,1,3,0,0],hair:2,hairColor:3,skin:0,gear:4,bag:3},helve:{model:1,fit:[8,6,3,2,3,2],hair:3,hairColor:1,skin:1,gear:4,bag:3,jewel:3},
  uno:{model:0,fit:[5,7,1,10,1,10],hair:0,hairColor:2,skin:2,gear:0,bag:3},triin:{model:1,fit:[8,3,3,2,3,4],hair:1,hairColor:4,skin:0,gear:0,bag:3,jewel:0}}
const CSS=`body.hp-on :is(#prompt,#mouseHint){display:none}body.hp-on.touch #pad{visibility:hidden}
body.hp-on #pk .act .row button{min-width:0;white-space:normal;line-height:1.15}
body.tv #pk :is(.top,.dock){zoom:var(--z);--pad:calc(5vw / var(--z))}body.tv #pk :is(small,kbd,.tag,.street,.street *,.s,.log,.dim,.shown div,.foot button,.sizes *,.hold .money){font-size:15px}body.tv.hp-on #pk .board{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 14px}body.tv.hp-on #pk .street{width:100%;justify-content:center}
@media(max-width:760px){.hp-on #pk .street{gap:9px;white-space:nowrap}.hp-on #pk .street>span:nth-of-type(1){display:none}}
@media(max-height:420px){
  body.hp-on.touch :is(#state,#menuButton){visibility:hidden}
  .hp-on #pk .top{top:4px;width:auto;left:150px;right:150px;gap:4px;--cw:26px}
  .hp-on #pk .board{padding:4px 10px;gap:3px 10px;flex-direction:row;flex-wrap:wrap;justify-content:center}.hp-on #pk .street{width:100%;justify-content:center;font-size:12px}.hp-on #pk .street b{font-size:13px}.hp-on #pk .pot{font-size:15px}.hp-on #pk .pot small{display:none}
  .hp-on #pk .note{font-size:13px;line-height:1.2;padding:4px 10px}.hp-on #pk .note h3{font-size:15px}.hp-on #pk .log{display:none}
  .hp-on #pk .seats{position:fixed;left:6px;top:4px;width:140px;flex-direction:column;flex-wrap:nowrap;gap:3px}.hp-on #pk .seat{width:auto;padding:2px 7px 4px;font-size:12px;line-height:1.2}.hp-on #pk .seat .s{font-size:12px}.hp-on #pk .seat .bet i{display:none}
  .hp-on #pk .dock{bottom:4px;left:6px;right:6px;width:auto;flex-direction:row;align-items:flex-end;gap:4px}
  .hp-on #pk .own{width:auto;flex:none;gap:0}.hp-on #pk .hold{flex:none;width:188px;box-sizing:border-box;--cw:36px;padding:5px 8px 5px 6px;gap:8px}.hp-on #pk .hold .hand{font-size:13px}.hp-on #pk .hold :is(small,.money){font-size:12px;margin:0}
  .hp-on #pk .foot{position:fixed;right:6px;top:4px}.hp-on #pk .foot button{width:auto;min-height:44px}
  .hp-on #pk .act{flex:1;width:auto;padding:4px 6px 6px;display:flex;flex-wrap:wrap;gap:3px 6px}.hp-on #pk .act .wait{width:100%;padding:0!important;font-size:13px}.hp-on #pk .act .row{flex:1.6;gap:4px}.hp-on #pk .act button{font-size:13px;padding:2px 4px}
  .hp-on #pk .sizes{flex:1;margin:0;gap:3px}@media(max-width:700px){.hp-on #pk .sizes{flex:none;width:100%}.hp-on #pk .hold{width:150px;gap:5px;--cw:30px}}.hp-on #pk .sizes span{display:none}.hp-on #pk .sizes button{flex:1;font-size:12px;padding:2px 3px;white-space:normal;line-height:1.1}
}`
const memory={len:'short',bots:3}

let now_=null // the one that runs, for the keys
onKey(19.6,e=>now_?.key(e))
layer('kodupokker',{on:()=>!!now_?.me&&!windows.modal})

export function pokers(on,{alone,now,myId}){
  const {w}=on,net=w.net,felts=new Map(),mineBefore=[]
  let wins=0,ui=null,style=null,win=null,seat=null,known=false,tries=0,asked=0,netId=null,wasAlone=alone(),said='',saidTo=0
  const P={u:0,v:0}
  // ---- A table in the room.
  function felt(o,k){
    const place={x:o.x,z:o.z,a:angle(o)},y=lift(o),npcs=new Map()
    let t=null,root=null,piles=null,cards=null,held=null,plates=null,jobs=[],dirty=true,shown=new Map(),ended=0,opened=0,openedN=0,wonAt=0,sayAt=0,moving=0
    const f={o,k,place,y,
      get t(){return t},get plates(){return plates},get wonAt(){return wonAt},
      seat(n){const q=chairs[n],[x,z]=world(place,q.u,q.v);return {x,z,a:q.a+place.a}},
      take(q){
        const was=t;t=q&&q.seats.length?q:null
        if(!t){strip();return}
        if(!root){root=group(w.root,o.x,y,o.z,place.a);piles=chipPiles(root,170);cards=cardMesh(root,20);held=heldCards(root);plates=group(root)}
        const h=t.g.h,x=was?.g.h;dirty=true
        if(h&&(!x||x.n!==h.n)){opened=openedN=0;sound.rustle(.35)}
        if(h&&h.b>openedN){openedN=h.b;opened=performance.now()}else if(!h)openedN=0
        if(h?.end&&!x?.end)ended=performance.now()
        const pot=h?h.order.reduce((n,s)=>n+h.p[s].in,0):0,old=x?x.order.reduce((n,s)=>n+x.p[s].in,0):0;if(pot>old&&x?.n===h?.n||h?.end&&!x?.end)click(4)
        if(t.st==='over'&&was?.st!=='over'){wonAt=performance.now();if(was)fanfare()}
        const want=new Set(t.seats.filter(q=>q.bot!==undefined).map(q=>q.n+':'+q.bot));for(const [key,b] of npcs)if(!want.has(key)){gone(b);npcs.delete(key)}
        for(const q of t.seats)if(q.bot!==undefined&&!npcs.has(q.n+':'+q.bot))come(q)
        if(t.say&&t.say.at!==sayAt){const first=sayAt===0&&now()-t.say.at>4000;sayAt=t.say.at;if(!first)talk(t.say)}
      },
      tick(dt){
        if(!t)return
        const until=performance.now()+3;while(jobs.length&&performance.now()<until)if(jobs[0].next().done){jobs.shift();dirty=true}
        if(!cards.count&&!cards.step())dirty=true;else if(cards.step()===false)dirty=true
        const time=performance.now();moving=time-ended<1100||time-opened<900||time-wonAt<1200;if(dirty||moving){dirty=false;lay()}
        for(const b of npcs.values())if(b.o)limbs(b.o.userData.joints,b.n,b.n*1.7)
        hold();names()
      },
      // How the one on chair n holds their arms.
      limbs,free(){strip()}
    }
    function strip(){if(!root)return;for(const b of npcs.values())gone(b);npcs.clear();piles.free();cards.free();held.free();dispose(plates);root.removeFromParent();root=null;shown.clear();jobs=[];t=null;sayAt=0}
    function gone(b){clearBubbles(b.root);dispose(b.root);b.root.removeFromParent()}
    function come(q){
      const s=f.seat(q.n),b={n:q.n,root:group(w.root,s.x,y+LIFT,s.z,s.a),o:null};b.root.userData.over=1.68;npcs.set(q.n+':'+q.bot,b)
      jobs.push((function*(){const o=yield* walkerSteps(b.root,q.n%4,looks[folk[q.bot].id]);if(!b.root.parent)return;o.traverse(e=>{if(e.isMesh)e.castShadow=e.receiveShadow=false});b.o=o})())
    }
    function talk(s){const b=[...npcs.values()].find(b=>b.n===s.n),text=lines[folk[s.who]?.id]?.[s.e]?.[s.i];if(b&&text)bubble(b.root,text,3.4,b.root,true,true)}
    const mineHere=()=>seat?.f===f?seat.n:-1
    // The counters and the cards on the cloth, in the places of the table.
    function lay(){
      const {g}=t,h=g.h,time=performance.now(),me=mineHere();piles.begin();cards.begin()
      const flown=h?.end?smooth((time-ended-250)/750):0,y0=TOP+.002,wonAll=t.st==='over'&&t.won!==null
      if(h){
        board(h).forEach((c,i)=>{const from=h.b>3&&i<3?-9e9:opened+(i<3?i*130:0),turnOf=h.b===openedN&&(i>=h.b-1||h.b===3)?smooth((time-from)/330):1;cards.put((i-2)*.122,y0,.005,0,.112,c,turnOf)})
        if(!h.end){const pot=h.order.reduce((n,s)=>n+h.p[s].in-h.p[s].bet,0);if(pot)piles.stack(0,TOP,-.17,pot,{size:SMALL,split:10})}
        else for(const [s,n] of Object.entries(h.end.win)){spot(+s,.41,-.15,P);piles.stack(P.u*flown,TOP,-.17+(P.v+.17)*flown,n,{size:SMALL,split:10,a:chairs[s].a*flown})}
      }
      for(const q of t.seats){
        const s=q.n,st=g.seats[s],p=h?.p[s],a=chairs[s].a,win_=h?.end?.win[s]||0,left=(st?.s||0)-(flown<1?win_:win_)
        if(left>0||wonAll&&s===t.won){spot(s,.41,-.15,P);if(!(win_&&flown>=1))piles.stack(P.u,TOP,P.v,left,{size:SMALL,a,split:3});else if(left>0){spot(s,.41,-.27,P);piles.stack(P.u,TOP,P.v,left,{size:SMALL,a,split:3})}}
        if(h&&!h.end&&p?.bet){spot(s,.57,0,P);piles.stack(P.u,TOP,P.v,p.bet,{size:SMALL,a,split:3})}
        if(!p||p.f)continue
        const open=s===me||h.st===4&&h.end.show.includes(s);if(open)for(const d of [-1,1]){spot(s,.4,.1+d*.044,P);cards.put(P.u,y0,P.v,a-d*.07,.08,hole(h,s)[(d+1)/2],1)}
      }
      if(h&&!h.end&&g.seats[h.btn]){spot(h.btn,.47,.17,P);piles.pile(P.u,TOP,P.v,1,0xffffff,0x172233,.62)}
      piles.end();cards.end()
    }
    // Cards up in the hands of who is in the hand; one's own lie open before one.
    function hold(){
      const h=t.g.h;held.begin()
      if(h&&!h.end)for(const s of h.order){const p=h.p[s];if(p.f||s===mineHere()||!t.seats.some(q=>q.n===s))continue;spot(s,.4,0,P);held.put(P.u,TOP+.2+.006*sin(performance.now()/900+s),P.v,chairs[s].a,.35)}
      held.end()
    }
    function limbs(j,n,seed,mine=false){
      const h=t?.g.h,p=h?.p[n],T_=performance.now()/1000+seed,q=poses.sit,won=t?.st==='over'?t.won===n:!!h?.end?.win[n],since=(performance.now()-(t?.st==='over'?wonAt:ended))/1000,holds=h&&!h.end&&p&&!p.f&&!mine
      for(const i of [0,1]){j.legs[i].rotation.set(q.thigh,0,(i?1:-1)*.07);j.shins[i].rotation.set(q.shin,0,0)}
      j.body.rotation.set(0,0,0);j.body.position.set(0,0,0)
      const arm=(i,x,z,e)=>{j.arms[i].rotation.set(x,0,z);j.forearms[i].rotation.set(e,0,0)}
      if(won&&since>.2&&since<(t.st==='over'?7:2.4)){const u=.12*sin(T_*9);arm(0,2.55+u,-.3,.35);arm(1,2.55-u,.3,.35)}
      else if(t?.st==='over'&&since<5){const u=.13*sin(T_*13);arm(0,.95,.12+u,.85);arm(1,.95,-.12-u,.85)}
      else if(holds){const u=.03*sin(T_*.9),thinks=h.turn===n?.16*max(0,sin(T_*1.7)):0;arm(0,.62+u,.3,1.2);arm(1,.62+u+thinks,-.3+thinks,1.2-thinks)}
      else{const u=max(0,sin(T_*.45));arm(0,.62,.1,.95);arm(1,.6+.2*u,-.1,.97-.2*u)}
    }
    // Over each player their name and counters; new only when the words are.
    function names(){
      const h=t.g.h,me=mineHere(),keep=new Set()
      for(const q of t.seats){
        if(q.n===me)continue
        const p=h?.p[q.n],turn=h&&!h.end&&h.turn===q.n,st=t.g.seats[q.n],more=t.st==='lobby'?'':t.st==='over'?t.won===q.n?'võitja':q.out+'. koht':q.out?'väljas':q.gone?'ühendus katkes':p&&!h.end?p.f?'loobus':p.a?'kõik sees':p.bet?'panus '+p.bet:'':h?.end?.win[q.n]?'+'+h.end.win[q.n]:'',row=(st&&t.st!=='over'?st.s:'')+(st&&more&&t.st!=='over'?' · ':'')+more,key=q.n+'|'+q.name+'|'+row+'|'+turn
        keep.add(key);if(!shown.has(key)){const m=plate(q.name,row,turn);spot(q.n,.05,0,P);m.position.set(P.u,1.62,P.v);plates.add(m);shown.set(key,m)}
      }
      for(const [key,m] of shown)if(!keep.has(key)){m.material.map.dispose();m.material.dispose();m.removeFromParent();shown.delete(key)}
      const far=hypot(w.p.x-o.x,w.p.z-o.z);for(const m of shown.values())m.visible=far<6&&(me<0||!behind(m))
    }
    return f
  }
  function plate(name,row,turn){
    const c=document.createElement('canvas'),W=384,H=row?112:60;c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle=turn?'#ffca28':'#172233';x.fillRect(0,0,W,H);x.fillStyle=turn?'#172233':'#fff';x.textAlign='center';x.textBaseline='middle';x.font='900 40px DM, Arial';x.fillText(name,W/2,32,W-20)
    if(row){x.font='800 38px DM, Arial';if(!turn)x.fillStyle='#ffca28';x.fillText(row,W/2,82,W-20)}
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const m=new T.Sprite(new T.SpriteMaterial({map,fog:false}));m.name='Nimi laua taga';m.userData.own=true;m.scale.set(.42,.42*H/W,1);return m
  }
  // A plate that would lie behind a part of the panel is not drawn: the list of the players says the same.
  const V=new T.Vector3(),V2=new T.Vector3();let parts=[],measured=0
  function behind(m){
    if(performance.now()-measured>300){measured=performance.now();parts=[...document.querySelectorAll('#pk .panel,#pk .seats')].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height)}
    V.setFromMatrixPosition(m.matrixWorld).project(camera);const x=(V.x+1)/2*innerWidth,y=(1-V.y)/2*innerHeight;const h=m.scale.y/Math.tan(camera.fov*PI/360)/max(.3,camera.position.distanceTo(V2.setFromMatrixPosition(m.matrixWorld)))*innerHeight/4,q=h*m.scale.x/m.scale.y;return parts.some(r=>x+q>r.left&&x-q<r.right&&y+h>r.top&&y-h<r.bottom)
  }
  function fanfare(){for(const [i,m] of [0,0,0,1].entries())setTimeout(()=>sound.ping(),i*170+m*120);setTimeout(()=>click(9),300)}
  // ---- What the server (or the page itself) says.
  const local=(o,k)=>{const f=felts.get(k);if(!f)return;f.game??=empty();const r=act(f.game,{key:'me',id:myId(),name:w.p.name||'Mängija'},o,now());if(r.why)tell(r.why);if(r.ok)localShow(f)}
  const localShow=f=>{const t=f.game;if(t.done){t.done=false;if(t.seats.some(q=>q.key==='me'&&q.n===t.won))wins++}if(!t.seats.length)f.game=null;got(f.k,seenBy(t,'me'))}
  function ask(o,k=seat?.f.k){if(!k)return;if(alone())return local(o,k);net.send({homepoker:{k,o}})}
  function got(k,t){
    const f=felts.get(k);if(!f)return
    const was=f.t;f.take(t);const mine=t.seats.find(q=>q.id===myId())
    if(mine&&!seat)sit(f,mine.n);else if(!mine&&seat?.f===f)up_()
    if(seat?.f===f)heardAt(was,f.t)
  }
  function hears(m){
    if(m.wins!==undefined)wins=num(m.wins)
    if(m.all){known=true;const all=new Map(m.all);for(const [k,f] of felts)if(all.has(k))got(k,all.get(k));else if(f.t){if(seat?.f===f)up_();f.take(null)}}
    if(m.t)got(m.k,m.t)
    if(m.no)tell(m.no)
  }
  net.onHomePoker=hears
  function hello(){if(netId!==net.id){if(netId!=null)mineBefore.push(netId);if(mineBefore.length>6)mineBefore.shift();netId=net.id}tries++;asked=performance.now();if(!alone())net.send({homepoker:{hello:true,was:mineBefore}})}
  const tell=s=>{if(seat){said=s;saidTo=performance.now()+2600}else w.toast(s)}
  // ---- One's own seat.
  function sit(f,n){
    win?.win.shut();releaseMouse();G.atTable=true;document.activeElement?.blur?.()
    seat={f,n,at:f.seat(n),size:0,busy:0,turn:'',log:[],since:performance.now(),cam:{pos:new T.Vector3(),q:new T.Quaternion()},k:0,box:null,boxAt:0,from:{x:w.p.x,z:w.p.z}}
    style=document.createElement('style');style.textContent=CSS;document.body.append(style);document.body.classList.add('hp-on');ui=mount(command);framed='';place();net.update?.()
  }
  function place(){w.p.x=seat.at.x;w.p.z=seat.at.z;w.p.a=seat.at.a;w.homelock?.held?.(seat.f.y+SIT)}
  function up_(){
    if(!seat)return
    const {f,at,from}=seat;seat=null;G.atTable=false;ui.remove();ui=null;style.remove();document.body.classList.remove('hp-on')
    const out=[1,1.4].flatMap(r=>[0,.8,-.8,1.6,-1.6].map(d=>({x:at.x+sin(at.a+d)*r,z:at.z+cos(at.a+d)*r}))).find(q=>on.free(q.x,q.z))||from
    w.p.x=out.x;w.p.z=out.z;w.homelock?.held?.(f.y);net.update?.()
  }
  function leave(){if(seat)ask({leave:true})}
  const nameOf=(t,n)=>t.seats.find(q=>q.n===n)?.name||(n+1)+'. koht',you=(t,n)=>n===seat?.n?'Sina':nameOf(t,n)
  // The last things that happened, beside the table.
  function heardAt(a,b){
    if(b.st==='lobby')seat.log=[]
    const x=a?.g.h,y=b?.g.h;if(!y)return
    const say=(n,verb,more='')=>{const s=you(b,n);seat.log.push('<b>'+esc(s)+'</b> '+verb+(s==='Sina'?'d':'b')+more);if(seat.log.length>8)seat.log.shift()}
    if(a&&a.k!==b.k)seat.log.push('<span class="gold">Pimepanused '+blindsOf(b.k).join('/')+'</span>')
    if(x&&x.n===y.n)for(const s of y.order){
      const p=x.p[s],q=y.p[s];if(!p||!q||x.st>3)continue
      if(q.f&&!p.f)say(s,'loobu');else if(s===x.turn&&(y.turn!==x.turn||y.st!==x.st)){const d=q.in-p.in,to=p.bet+d;say(s,!d?'koputa':to>x.cur?'tõsta':'maksa',d?' '+(to>x.cur?to:d)+(q.a&&!p.a?' · kõik sisse':''):'')}
    }
    if(y.end&&!x?.end)for(const [s,n] of Object.entries(y.end.win))say(+s,'võida',' <span class="gold">'+num(n)+'</span>')
    const turn=y.end?'':[y.n,y.st,y.cur,y.turn].join();if(turn!==seat.turn){seat.turn=turn;seat.size=0;seat.busy=0;if(y.turn===seat.n&&!y.end)bell()}
  }
  const myTurn=()=>{const h=seat?.f.t?.g.h;return !!h&&!h.end&&h.turn===seat.n}
  function play(kind){
    if(!myTurn()||performance.now()-seat.busy<900)return
    const L=can(seat.f.t,seat.n);if(kind==='raise'&&!L.sizes.length)return tell('Tõsta ei saa');seat.busy=performance.now();ask({act:kind,...kind==='raise'&&{to:L.sizes[min(seat.size,L.sizes.length-1)]}})
  }
  function command(c){
    if(!seat)return
    const {t}=seat.f,h=t.host===seat.n
    if(c==='leave')return leave()
    if(c.startsWith('size')){seat.size=+c.slice(4);return}
    if(t.st==='lobby'&&h){if(c==='raise')ask({start:true});else if(c==='len')ask({len:t.len==='short'?'long':'short'});else if(c==='call'){const n=t.seats.filter(q=>q.bot!==undefined).length,room=min(5,6-(t.seats.length-n));ask({bots:(n+1)%(room+1)})}}
    else if(t.st==='over'&&h){if(c==='raise')ask({again:true})}
    else if(t.st==='play'&&['call','fold','raise'].includes(c))play(c)
  }
  const does={KeyF:'call',KeyQ:'fold',KeyE:'raise',KeyX:'leave',Enter:'raise'}
  function key(e){
    if(!seat||windows.modal||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='KeyT'){if(!e.repeat){if(seat.f.t.st==='lobby')command('len');else if(myTurn()){const n=can(seat.f.t,seat.n).sizes.length;seat.size=n?(seat.size+1)%n:0}}return true}
    if(does[e.code]){if(!e.repeat)command(does[e.code]);e.preventDefault?.();return true}
    if(/^(Key[WASD]|Arrow|Space)/.test(e.code)){e.preventDefault?.();return true}
  }
  // ---- The panel: the casino's own, with this table's words.
  const kb=(k,s)=>'<kbd>'+k+'</kbd>'+s
  function panel(){
    const {f,n}=seat,{t}=f,h=t.g.h,me=t.seats.find(q=>q.n===n),host=t.host===n,wait=t.wait||0,npcs=t.seats.filter(q=>q.bot!==undefined).length,q=lengths[t.len],heard=said&&performance.now()<saidTo?'<div class="wait"><b>'+esc(said)+'</b></div>':''
    let act=null,noteHtml=null
    if(heard)act=heard
    else if(t.st==='lobby'){
      noteHtml='<h3>Pokkeriõhtu</h3>Igaüks saab 1000 nuppu. Nupud ei ole raha.'+(host?' Külalised istuvad ise lauda.':'')
      act=host?'<div class="row"><button data-do="len" class="call">'+kb('T',(t.len==='short'?'Lühike':'Pikk')+' · '+q.about+' min')+'</button><button data-do="call" class="call">'+kb('F','Naabreid · '+npcs)+'</button><button data-do="raise" class="raise">'+kb('E','Alusta')+'</button></div>':'<div class="wait">'+q.name+' · umbes '+q.about+' min · alustab <b>'+esc(nameOf(t,t.host))+'</b></div>'
    }else if(t.st==='over'){
      const rows=[...t.seats].sort((a,b)=>(a.out||9)-(b.out||9)).map(s=>num(s.out)+'. '+esc(you(t,s.n))).join(' · ');noteHtml='<h3>'+(t.won===n?'Võitsid õhtu!':t.won===null?'Õhtu on läbi':esc(nameOf(t,t.won))+' võitis õhtu')+'</h3><div class="dim">'+rows+'</div>'
      act=host?'<div class="row"><button data-do="raise" class="raise">'+kb('E','Uus õhtu')+'</button></div>':'<div class="wait">Uue õhtu alustab <b>'+esc(nameOf(t,t.host))+'</b></div>'
    }else if(me.out)act='<div class="wait">Oled väljas · '+me.out+'. koht · vaata või lahku</div>'
    render(ui,{g:t.g,mine:n,playerId:n+1,now:now(),size:seat.size,name:s=>you(t,s),you:s=>you(t,s),money:0,locked:!!document.pointerLockElement,intro:t.st==='play'&&t.g.h===null,buy:0,log:seat.log,wait,span:h?.end?pause(h):2500,
      unit:'',blinds:blindsOf(t.k).join('/'),rise:t.rise,bot:'',own:'Sinu nupud',up:'Tõuse lauast',gone:'Väljas',can:myTurn()?can(t,n):null,act,noteHtml:noteHtml??(t.g.h===null?'':null),win:t.st==='over'&&t.won===n})
    if(t.st==='lobby'&&!h)ui.set('seats',t.seats.map(s=>'<li class="seat'+(s.n===n?' me':'')+'"><div class="n"><b>'+esc(you(t,s.n))+'</b></div><div class="s"><span>'+(s.bot!==undefined?folk[s.bot].say:s.n===t.host?'alustab õhtut':'külaline')+'</span></div></li>').join(''))
    ui.tick(now())
  }
  // ---- The start.
  function frameWindow(o){win?.remove();win=windowFrame({small:true,...o,onShut:()=>{const q=win;win=null;setTimeout(()=>q?.remove())}});win.win.open()}
  function startWindow(k){
    const go=solo=>()=>{win?.win.shut();ask({open:{len:memory.len,bots:memory.bots,solo}},k)}
    frameWindow({title:'Pokkeriõhtu',id:'homePokerStart',draw:()=>[choice('Pikkus',Object.entries(lengths).map(([id,q])=>[id,q.name.split(' ')[0]+' · '+q.about+' min']),memory.len,v=>{memory.len=v}),choice('Naabreid lauda',[0,1,2,3,4,5].map(n=>[n,String(n)]),memory.bots,v=>{memory.bots=v}),
      actions(action('Mängi naabritega',()=>{if(!memory.bots)memory.bots=1;go(true)()},'go'),...alone()?[]:[action('Kutsu sõbrad lauda',go(false))]),fact('Võidetud õhtuid',String(wins)),heading('Reeglid'),...rules.map(note)]})
  }
  function offer(o){
    const k=keyOf(o),t=felts.get(k)?.t
    if(!t)return on.guest&&!alone()?['Pokkerilaud',()=>w.toast('Pokkeriõhtu avab pererahvas')]:['Mängi pokkerit',()=>startWindow(k)]
    if(t.st==='lobby')return ['Istu lauda · Pokker',()=>ask({join:null},k)]
    return ['Vaata pealt · Pokker',()=>w.toast(t.st==='over'?'Oota, kuni pererahvas alustab uut õhtut':'Õhtu käib · järgmisel õhtul saad lauda istuda')]
  }
  // ---- The camera: over one's own head to the table, the faces across it in the picture.
  const want={pos:new T.Vector3(),q:new T.Quaternion()},points=[],lamps=[[-.8,TOP,-.5],[.8,TOP,-.5],[.8,TOP,.5],[-.8,TOP,.5]]
  function box(){
    const m=innerWidth<760?6:16,r=s=>{const q=document.querySelector('#pk '+s)?.getBoundingClientRect();return q?.height?q:null},b=r('.board'),d=r('.own'),a=r('.act'),n=r('.seats'),l=r('.log'),narrow=innerWidth<=760
    let top=b?.bottom||0;if(narrow)for(const q of [n,l,r('.note')])if(q)top=max(top,q.bottom)
    return {l:narrow||!n?m:n.right+m,r:narrow||!l?innerWidth-m:min(innerWidth-m,l.left-m),t:top+m,b:min(d?.top??innerHeight,a?.top??innerHeight)-m}
  }
  // The nearest eye that looks along a, down so steeply, and has all points in the free part of the screen. frame() asks only when something changes.
  const FW=new T.Vector3(),RI=new T.Vector3(),UW=new T.Vector3(),B3=new T.Matrix4(),mid=new T.Vector3();let framed=''
  function aim(f,a,down,b){
    const yaw=a+f.place.a,th=Math.tan(camera.fov*PI/360),tw=th*innerWidth/innerHeight,x0=(b.l/innerWidth*2-1)*tw,x1=(b.r/innerWidth*2-1)*tw,y0=(1-b.b/innerHeight*2)*th,y1=(1-b.t/innerHeight*2)*th
    FW.set(-sin(yaw)*cos(down),-sin(down),-cos(yaw)*cos(down));RI.set(cos(yaw),0,-sin(yaw));UW.crossVectors(RI,FW);B3.makeBasis(RI,UW,V.copy(FW).negate());want.q.setFromRotationMatrix(B3)
    // Along the look, to the right and up, from the middle of the cloth.
    const list=points.map(([u,y,v])=>{const [x,z]=world(f.place,u,v);V.set(x-f.place.x,y-f.y-TOP,z-f.place.z);return [V.dot(FW),V.dot(RI),V.dot(UW)]})
    // At distance d each point leaves a range for the eye's place beside and over the line; near enough is where all ranges still meet.
    const room=d=>{let l=-9e9,r=9e9,t=9e9,o=-9e9;for(const [n,x,y] of list){const q=d+n;if(q<.2)return null;l=max(l,x-x1*q);r=min(r,x-x0*q);o=max(o,y-y1*q);t=min(t,y-y0*q)}return l<=r&&o<=t?[(l+r)/2,(o+t)/2]:null}
    let near=.5,far=9;for(let i=0;i<18;i++){const d=(near+far)/2;if(room(d))far=d;else near=d}
    const [x,y]=room(far)||[0,0];mid.set(f.place.x,f.y+TOP,f.place.z);want.pos.copy(mid).addScaledVector(FW,-far).addScaledVector(RI,x).addScaledVector(UW,y)
  }
  // As steep as it can be with the eye still in the room, for then no wall is cut away; else from over the ceiling, which is (under).
  const inRoom=y=>{const r=on.room(),{x,z}=want.pos;return want.pos.y<y+2.36&&abs(x)<r.width/2-.15&&abs(z)<r.depth/2-.15&&(!on.stands||on.stands(x,z))&&!w.solids.some(b=>b.h>1.4&&inside(b,x,z,.1))}
  function frame(f,a,down,b){
    const key=[f.k,a,down,b.l,b.r,b.t,b.b,innerWidth,innerHeight,camera.fov,points.length].map(x=>x.toFixed?.(2)??x).join();if(key===framed)return;framed=key;seat.out=false
    for(let d=down;d>.4;d-=.06){aim(f,a,d,b);if(inRoom(f.y))return}
    // Large panels (a TV) in a small room: rather a little of the table under them than an eye outside.
    for(const more of [.03,.06,.09,.12]){const c={...b,t:b.t-innerHeight*more*.25,b:b.b+innerHeight*more};for(let d=down;d>.4;d-=.06){aim(f,a,d,c);if(inRoom(f.y))return}}
    seat.out=true;aim(f,a,down,b)
  }
  function view(cam){
    if(!seat)return false
    const {f}=seat,dt=min(.1,(performance.now()-(seat.saw||performance.now()))/1000),tall=camera.aspect<1;seat.saw=performance.now()
    // The winner of the evening, seen from across the table for a moment.
    const {t}=f,cheer=t.st==='over'&&t.won!==null&&performance.now()-f.wonAt<6000,n=cheer?t.won:seat.n,turned=cheer?PI:0
    if((seat.boxAt-=dt)<0||seat.w!==innerWidth||seat.cheer!==cheer){seat.cheer=cheer
      // The panel's parts come and go: the picture leaves room for the largest, and does not move with them.
      const q=box(),key=innerWidth+f.t.st+cheer,o=seat.key===key?seat.box:q;seat.boxAt=.5;seat.w=innerWidth;seat.key=key;seat.box={l:max(q.l,o.l),r:min(q.r,o.r),t:max(q.t,o.t),b:min(q.b,o.b)}
      points.length=0;const a=chairs[n].a+turned,s=sin(a),c=cos(a);if(cheer)points.push([chairs[n].u,f.y+1.95,chairs[n].v]);for(const [u,v] of [[-.74,-.42],[.74,-.42],[.74,.42],[-.74,.42]])points.push([u,f.y+TOP,v])
      for(const q of f.t.seats)if((cheer||q.n!==n)&&chairs[q.n].u*s+chairs[q.n].v*c<.2)points.push([chairs[q.n].u*.92,f.y+1.36,chairs[q.n].v*.92]);spot(n,.3,0,P);points.push([P.u,f.y+TOP,P.v])}
    const b=seat.box,bad=b.b-b.t<110;frame(f,chairs[n].a+turned,cheer?.55:tall?1.02:.78,bad?{l:b.l,r:b.r,t:innerHeight*.3,b:innerHeight*.68}:b)
    seat.k=min(1,seat.k+dt*1.3);const c=seat.cam,k=seat.seen?1-Math.exp(-dt*4):1;seat.seen=true;c.pos.lerp(want.pos,k);c.q.slerp(want.q,k)
    const e=on.turn?1:smooth(seat.k);cam.position.lerp(c.pos,e);cam.quaternion.slerp(c.q,e);under(cam,f.place,lamps.map(q=>[q[0],f.y+q[1],q[2]]),seat.out?e:0,f.y+2.3)
    return cheer?true:'close'
  }
  function pose(body,id){
    for(const f of felts.values()){
      const q=f.t?.seats.find(q=>q.id===id);if(!q)continue
      return {yaw:f.seat(q.n).a,after(){f.limbs(body.userData.joints,q.n,q.n*1.7);body.position.y=rise-hip}}
    }
    return null
  }
  const api={
    get me(){return seat},get wins(){return wins},felts,key,view,pose,offer,hears,
    built(){
      const there=new Map();for(const o of on.layout().items)if(useOf(o.t)==='poker')there.set(keyOf(o),o)
      for(const [k,f] of felts)if(!there.has(k)){if(seat?.f===f)up_();f.free();felts.delete(k)}
      let more=false;for(const [k,o] of there)if(!felts.has(k)){felts.set(k,felt(o,k));more=true}
      if(more&&!alone())hello()
    },
    stand(){if(seat){leave();up_()}},
    tick(dt){
      if(net.id!==netId||alone()!==wasAlone){wasAlone=alone();known=false;tries=0;if(felts.size)hello()}
      else if(!known&&felts.size&&tries<8&&!wasAlone&&performance.now()-asked>900)hello()
      if(wasAlone)for(const f of felts.values())if(f.game&&step(f.game,now()))localShow(f)
      for(const f of felts.values())f.tick(dt)
      if(!seat)return ''
      place();panel();return 'Pokker'
    },
    exit(){if(seat){leave();up_()}win?.win.shut();win?.remove();win=null;for(const f of felts.values())f.free();felts.clear();if(net.onHomePoker===hears)net.onHomePoker=null;if(now_===api)now_=null}
  }
  now_=api;return api
}
