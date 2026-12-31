// B2344: a yard in the open where what flies (and, from B2345, floats) is sold (docs/salon.md): each kind on show in the paint one has chosen, its board
// with the price, pots of paint, the seller. One sits in, tries it out (salon-drive.js) or buys it: the server takes the money and says yes only to who
// stands here (server/msg/autod.mjs). It is built when somebody is near; far from it nothing runs.
// B2345: what floats lies in the water beside the decks one stands on; the yacht is walked through, and is not tried out.
// Y: {kind, kinds, name, site, shows, seller, office, gate, see, near} of sale-yard-rules.js; how: {model(root,type,color), decor(g,Y,tools), cabin(g,type), eye, body(type),
// say (its lines), words (a word may be a function of the type), facts(type), ready() (its models are here), gone() (taken away), foot(x,z) (the floor of a deck
// there, or null), afloat (how high over the site its things float), tries(type)}.
import {box,cyl,group,sign,batch,dispose} from './art.js'
import {crowd,swing} from './venue-people.js'
import {wardrobe} from './crowd.js'
import {slab,setExtras} from './props-rules.js'
import {mapMarks,toast} from './hud.js'
import {craftBy,kindOf,css,mostCrafts,recovery,sellFor} from './autod-rules.js'
import {total,trialOf,emptyStand,wareOf} from './salon-rules.js'
import {shelf,pickCraft} from './salon-state.js'
import {testDrive,driving,yards} from './salon-drive.js'
import {garage} from './garage-state.js'
import {bubble} from './chats-bubble.js'
import {payLabel} from './pay-rules.js'
import {costName,dayCost,euro as cents} from './costs-rules.js' // B2254
import {releaseMouse} from './input.js'
import {layouts} from './seats.js'
import {heading} from './bench-rules.js'
import {windowFrame,entry,choice,fact,note,action,actions} from './window-ui.js'
import {at,world,board,pots,before,byDoor,aim} from './sale-yard-rules.js'
import * as sound from './sound.js'
import {G,w,p,net,town,ui,camera,outside,distance,floor,down,seldom} from './game.js'

const CORNERS=[[-20,-24],[20,-24],[-20,18],[20,18]]
const euro=n=>'€'+Math.round(n).toLocaleString('et-EE')
const named={0xf2a900:'Kollane',0xc8102e:'Punane',0x2e7d32:'Roheline',0xf5f5f7:'Valge',0x0072ce:'Sinine',0x1d1d1f:'Must',0x5b2a86:'Lilla',0x8a8d91:'Hall',0xc0452f:'Roostepunane',0x2e6b57:'Meriroheline',0x1d2b44:'Tumesinine',0x7d1f2b:'Veinipunane',0x2b3038:'Söehall'}
const into={0xf2a900:'kollaseks',0xc8102e:'punaseks',0x2e7d32:'roheliseks',0xf5f5f7:'valgeks',0x0072ce:'siniseks',0x1d1d1f:'mustaks',0x5b2a86:'lillaks',0x8a8d91:'halliks',0xc0452f:'roostepunaseks',0x2e6b57:'meriroheliseks',0x1d2b44:'tumesiniseks',0x7d1f2b:'veinipunaseks',0x2b3038:'söehalliks'}

export function yard(Y,how){
  const {site,kind}=Y,say=how.say,rule=trialOf(kind),S=shelf(kind),off=(u,v)=>world(Y,{u,v}),foot=(x,z)=>how.foot?.(x,z)??floor(x,z)
  const word=k=>typeof how.words[k]==='function'?how.words[k](type()):how.words[k],tries=t=>how.tries?.(t)??true
  let g=null,crew=null,steps=null,tiles=null,grids=null,corners=[],scan=9,shows=[],cast=null,keeper=null,talked=0,greeted=false,sat=null,win=null,slabOf=null,buying=false
  const first=Y.shows[0].type,type=()=>S.type||first,paintOf=t=>S.paint[t]??craftBy[t].paints[0]
  const showOf=t=>shows.find(q=>q.type===t),speak=(text,long=5.5)=>keeper&&bubble(keeper.o,text,long,keeper.o,true,true),one=list=>list[(talked+++(net.id||0))%list.length]
  mapMarks.push({...site.way||{x:site.x,z:site.z},color:0xf2a900,icon:how.icon,label:Y.name})

  // ---- Built.
  const high=(u,v)=>{const q=off(u,v);return foot(q.x,q.z)-site.y}
  function paint(q){
    const color=paintOf(q.type);if(q.color===color&&q.o)return
    if(q.o)dispose(q.o);q.color=color;q.o=group(g,q.u,q.y,q.v,q.a);how.model(q.o,q.type,color,q)
  }
  function* raise(){
    while(how.ready&&!how.ready())yield
    site.y=floor(site.x,site.z);g=group(outside,site.x,site.y,site.z,site.a);g.name=Y.name
    const still=group(g),solids=[],post=(u,v,r,h)=>{const q=off(u,v);solids.push(slab(q.x,q.z,r,r,site.y+high(u,v)+h,site.a))},block=(u,v,wide,deep,h,a=0)=>{const q=off(u,v);solids.push(slab(q.x,q.z,wide,deep,site.y+high(u,v)+h,site.a+a))}
    shows=Y.shows.map(q=>({...q,y:how.afloat??high(q.u,q.v)+.06,o:null}))
    for(const q of shows){
      paint(q);yield
      for(const b of how.body(q.type)){const c=at(q,b.x,b.z);block(c.u,c.v,b.w,b.d,b.top+(how.afloat===undefined?0:how.afloat-high(c.u,c.v)),q.a)}
      const k=craftBy[q.type],b=board(q),y=high(b.u,b.v)
      box(still,0x2b2f38,b.u,y+.04,b.v,1.1,.08,.7);for(const d of [-.62,.62])cyl(still,0x3a3f47,b.u+d,y+.8,b.v-.06,.08,1.6,.08);box(still,0x22262e,b.u,y+1.72,b.v-.06,2.7,1.24,.07)
      const s=group(g,b.u,y,b.v);sign(s,k.make,0,2.08,0,2.5,.38,'#22262e','#ffffff');sign(s,euro(k.price),0,1.66,0,2.5,.44,'#22262e','#f2c94c');sign(s,how.short(q.type),0,1.28,0,2.5,.25,'#22262e','#d7dde2');block(b.u,b.v,1.5,.4,2.3)
      const row=pots(q),m=row[0].u+(row.at(-1).u-row[0].u)/2,pv=row[0].v,py=high(m,pv);box(still,0x8f959c,m,py+.32,pv,row.length*1.15,.08,.7);for(const d of [-1,1])box(still,0x4a4f57,m+d*(row.length*.5),py+.16,pv,.08,.32,.6);block(m,pv,row.length*1.15,.6,.8)
      for(const o of row){cyl(still,0xb9bec4,o.u,py+.53,o.v,.44,.36,.44);cyl(still,o.color,o.u,py+.715,o.v,.38,.02,.38);cyl(still,o.color,o.u,py+.5,o.v,.455,.16,.455)}
      yield
    }
    how.decor(g,still,Y,{high,post,block});yield;batch(still);yield
    setExtras(Y.site.id,solids)
    cast=crowd({x:site.x,z:site.z});crew=group(outside);crew.name=Y.name+' · müüja' // in the world's metres: the bubble over a head asks where it is
    const wear=wardrobe(47);cast.want.set('m',{n:1,how:'staff',profile:{...wear,...how.keeper},at:{...world(Y,Y.seller),y:site.y+high(Y.seller.u,Y.seller.v)}})
  }
  function bare(){
    if(sat)getOut();how.gone?.();cast?.clear();if(crew)dispose(crew);if(g)dispose(g);setExtras(site.id,[]);g=crew=steps=tiles=cast=keeper=null;shows=[];greeted=false
  }
  function look(){
    const d=distance(site),on=p.room==='city'&&!w.game&&d<Y.see+(g?40:0)
    if(!on){if(g||tiles)bare();return}
    const list=CORNERS.map(([u,v])=>{const q=off(u,v);return town.current?.(q.x,q.z)})
    // Another tile there, or its heights have come: built anew only when the ground is another.
    if(tiles&&!list.every((t,i)=>t===tiles[i]&&t?.grid===grids[i])){
      if(!list.every(t=>t?.built))return
      if(steps||list.some((t,i)=>corners[i]!==undefined&&Math.abs(high(...CORNERS[i])+site.y-corners[i])>.03))bare();else{tiles=list;grids=list.map(t=>t.grid)}
    }
    if(!tiles&&list.every(t=>t?.built)){tiles=list;grids=list.map(t=>t.grid);corners=CORNERS.map(([u,v])=>{const q=off(u,v);return floor(q.x,q.z)});steps=raise()}
  }

  // ---- The seat, or the place at the wheel. One's own eyes, others see one sit.
  const pilot=q=>layouts[q.type]?.pilot||[0,0]
  function getIn(q){
    const [x,z]=pilot(q),s=world(Y,at(q,x,z)),a=site.a+q.a
    sat={q,x:s.x,z:s.z,look:world(Y,at(q,x+(how.side?.(q.type)||0),z)),y:site.y+q.y+how.seat,eye:site.y+q.y+how.eye(q.type),cabin:how.cabin(q.o,q.type)}
    Object.assign(p,{x:s.x,z:s.z,y:sat.y,a,...how.afloat===undefined&&{bench:heading(a)},moving:false});G.busyHands=true;G.pitch=.1;G.vy=0;pickCraft(kind,q.type);sound.tick();net.update()
    if(distance(world(Y,Y.seller))<24)speak(one(say.sat))
  }
  function getOut(){
    if(!sat)return
    const {q,cabin}=sat,c=world(Y,byDoor(q,pilot(q)));dispose(cabin);sat=null;G.busyHands=false;delete p.bench
    Object.assign(p,{x:c.x,z:c.z,y:foot(c.x,c.z)});G.vy=0;G.grounded=true;const me=G.actors.get('me');if(me)me.visible=true;net.update()
  }

  // ---- The window: the list, then the one chosen, which is in sight beside it.
  const whole=e=>{e.addEventListener('click',ev=>{if(!e.control.contains(ev.target))e.control.click()});return e}
  const redraw=()=>{if(win?.open)win.win.draw()}
  // Things of others on the pads: then what one buys is brought by the phone.
  const pad=()=>emptyStand(site,Object.entries(net.state).filter(([k,v])=>v&&(k.startsWith('craft:')||k==='heli'||k==='heli2')).map(([,v])=>v),kindOf(type()))
  function draw(tab){
    if(tab==='koik')return Y.shows.map(({type:t})=>craftBy[t]).map(c=>whole(entry(c.make,(c.type===type()?'✓ ':'')+euro(c.price),()=>{if(c.type===type())win.win.go('sinu');else{pickCraft(kind,c.type);sound.tick();redraw()}},{help:c.line+' Teine vajutus samal viib edasi.'})))
    const t=type(),k=craftBy[t],have=garage.view()?.crafts?.length||0
    return [fact(k.make,euro(k.price)),
      choice('Värv',k.paints.map(c=>[c,named[c]||css(c)]),paintOf(t),v=>{pickCraft(kind,t,v)},{help:'Värv on hinna sees.'}),
      actions(action(buying?'Oota…':'Osta · '+euro(total(t)),buy,'go'),tries(t)?action(how.words.trial,drive):''),
      w.wanted>0&&tries(t)?note(how.words.police):'',note(word(pad()?'waits':'full')),
      ...how.facts(t).map(f=>fact(...f)),fact(costName(kind),cents(dayCost(kind,k.price))+' mängupäevas'),fact('Müües saad tagasi',euro(sellFor(k))),fact('Romu tagasi toomine',euro(recovery(k))),fact('Koptereid, paate ja jahte sul',have+' / '+mostCrafts),fact('Makseviis',payLabel()),
      note(!tries(t)?word('harm'):how.words.trial+' on tasuta: '+rule.ms/60000+' minutit, kuni '+String(rule.far/1000).replace('.',',')+' km kaugusele. '+word('harm'))]
  }
  function open(tab='koik'){
    releaseMouse();garage.ask()
    if(!win){win=windowFrame({id:site.id+'Window',title:how.words.pick,tabs:[['koik',how.words.all],['sinu',how.words.yours]],draw,onShut:()=>sound.tick()});slabOf=win.querySelector('.win-slab')}
    if(!S.type)S.type=first
    win.win.at=tab;win.win.open()
  }
  function buy(){if(buying)return;buying=true;redraw();garage.buy({type:type(),color:paintOf(type()),price:total(type())})}
  for(const k of Y.kinds||[kind])garage.shops[k]={
    refused(){buying=false;redraw()},
    bought(m){
      buying=false;if(win?.open)win.win.shut();getOut();speak(m.to?say.later:one(say.sold),7);sound.ping()
      toast(word(m.to?'phone':'stands'))
    }
  }
  function drive(){if(win?.open)win.win.shut();testDrive({type:type(),color:paintOf(type())})}
  yards[site.id]={name:Y.name,words:how.words,
    go(){getOut();toast(say.seller+': „'+say.go+'“')},
    back(why){
      const q=showOf(type())||Y.shows[1],c=world(Y,{u:q.u+(Y.back?-.8:.5),v:Y.back??q.v+11});Object.assign(p,{x:c.x,z:c.z,y:foot(c.x,c.z),a:site.a,fall:undefined,moving:false});G.vy=0;G.air=0;G.grounded=true;G.pitch=.1;greeted=true;net.update()
      const word=say.back[why];if(word){if(keeper)speak(word,6);else toast(say.seller+': „'+word+'“')}
    }}
  function talk(){
    releaseMouse();const tip=say.tips[talked%say.tips.length]
    ui.choose(say.seller,say.ask,[[how.words.show,()=>open()],['Mida sa soovitad?',()=>{talked++;pickCraft(kind,tip[0]);speak(tip[1],7)}],...tries(type())?[[how.words.trial+' · '+craftBy[type()].make,drive]]:[],['Vaatan niisama',()=>{}]],{who:keeper.o})
  }

  // ---- Each frame near by.
  const free=()=>g&&!steps&&!w.game&&p.room==='city'&&!p.ride&&!p.carry&&!p.seat&&!G.heli&&!G.boat&&!G.passenger&&!down()
  let seen=-1
  function live(dt){
    const c=cast.cast.get('m');if(!c)return cast.build(crew,0)
    keeper=c;const o=c.o,t=net.now()/1000,here=world(Y,Y.seller),d=distance(here);if(d>45)return
    o.userData.animate(t,false);const j=o.userData.joints,[l,r]=j.arms,[fl,fr]=j.forearms,u=Math.sin(t*1.5)
    swing(o,d<10?Math.atan2(here.x-p.x,here.z-p.z):here.a,dt*3)
    // Hands behind the back, as pilots stand; near by one of them tells about the machines.
    l.rotation.set(-.42,0,-.12);fl.rotation.set(.15,0,-.7);if(d<4){r.rotation.set(.65+.15*u,0,.12);fr.rotation.set(1+.2*u,0,0)}else{r.rotation.set(-.42,0,.12);fr.rotation.set(.15,0,.7)}
    if(!greeted&&d<11&&free()){greeted=true;speak(one(say.hello))}
    if(d>40)greeted=false
  }
  return {
    frame(dt){
      if((scan+=dt)>.5){scan=0;look()}
      if(!g&&!steps)return seldom
      if(steps){if(steps.next().done)steps=null;return}
      if(seen!==S.rev){seen=S.rev;for(const q of shows)paint(q)}
      live(dt)
      how.sway?.(shows,site.y)
      if(!sat)return
      if(!free()||driving())return getOut()
      Object.assign(p,{x:sat.x,z:sat.z,y:sat.y,moving:false});G.vy=0;G.grounded=true;G.busyHands=true;sat.q.o.rotor&&(sat.q.o.rotor.rotation.y+=dt*.7)
    },
    keys:()=>sat?['F']:null,
    view(){
      if(sat||win?.open){const me=G.actors.get('me');if(me)me.visible=false}
      if(win?.open&&g&&!steps){
        const q=showOf(type()),look=how.eyeAt(q.type),eye=off(q.u+look[0],q.v+look[1]),r=slabOf.getBoundingClientRect(),wide=r.width<innerWidth*.9,x=wide?r.right/innerWidth:0,y=wide?0:1-r.top/innerHeight,s=off(q.u,q.v)
        const from={x:eye.x,y:site.y+q.y+look[2],z:eye.z};camera.position.set(from.x,from.y,from.z);camera.lookAt(...aim(from,{x:s.x,y:site.y+q.y+1.5,z:s.z},Math.min(.8,x),Math.min(.8,y),camera.fov,camera.aspect));return
      }
      if(!sat)return seldom
      camera.position.set(sat.look.x,sat.eye,sat.look.z);camera.rotation.set(-G.pitch+.1,p.a,0,'YXZ')
    },
    prompt(ask){
      if(!free()||driving())return
      if(sat)return ask('E',how.words.leave||'Välju · F proovi või osta',getOut)
      if(distance(site)>Y.near)return
      const by=(q,r)=>distance(world(Y,q))<r
      for(const q of shows){
        if(!by(q,11)&&!by(board(q),6))continue
        const k=craftBy[q.type]
        if(q.door!==null&&by(byDoor(q,pilot(q)),1.7))return ask('E',(how.words.enter||'Istu sisse')+' · '+k.make,()=>getIn(q))
        let best=null,d0=1.25;for(const o of pots(q)){const d=distance(world(Y,before(o)));if(d<d0){d0=d;best=o}}
        if(best)return ask('E','Värvi '+k.make+' '+(into[best.color]||''),()=>{pickCraft(kind,q.type,best.color);sound.tick()})
        if(by(before(board(q)),1.8))return ask('E',k.make+(tries(q.type)?' · proovi või osta':' · hind ja värv'),()=>{pickCraft(kind,q.type);open('sinu')})
      }
      if(keeper&&by(Y.seller,2.6))return ask('E','Räägi müüjaga',talk)
      if(by(Y.ask||before(Y.office,3.4),2.6))return ask('E',how.words.pick,()=>open())
    },
    key(e){if(!sat||e.code!=='KeyF'||ui.modal)return false;e.preventDefault();open('sinu');return true},
    test:{open,buy,drive,getIn:t=>getIn(showOf(t)),getOut,pick:(t,c)=>pickCraft(kind,t,c),shelf:S,type,paintOf,pad,Y,say,
      get built(){return !!g&&!steps&&!!keeper},get sat(){return sat?.q.type||''},get win(){return win},get keeper(){return keeper?.o},get root(){return g}}
  }
}
