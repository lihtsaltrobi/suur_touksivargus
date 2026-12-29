// B2088: what goes on in the café (index.js is the room). One sees one's own; whoever has none, or has asked for another at the list by the door,
// sees that one ({cafe:{front}}). What stands on the shelves and the slate, the tables, the machines and the staff follow from the server's
// state (cafe.js), the customers from the clock (room-rules.js). E: before the counter buy something to eat, or behind one's own counter
// serve a customer: hear what they want, take it from the shelf, hand it over.
import {T,box,cyl,group,batch,dispose} from '../../art.js'
import {walkerSteps} from '../../person-art.js'
import {sharer,work} from '../../picture-share.js'
import {stepNpc} from '../../npc-motion.js'
import {headingOf,headingTo} from '../../facing.js'
import {wardrobe} from '../../crowd.js'
import {looks as food,lies,serve} from '../../food-art.js'
import {bite} from '../../diners-rules.js'
import {place} from '../../furniture-model.js'
import {give} from '../../snack.js'
import {R as rules,goodKeys,goods,priceOf,guestPrice,stockOf,isOpen,flow,wishOf,todo,dayNumber,regulars,room,list as words} from '../../cafe-rules.js'
import {surprises,chanceLooks,said,wishes,thanks} from '../../cafe-lines.js'
import {who,onDuty,comfyOf,hourOf} from '../../business-staff.js'
import {waiting} from '../../business-parts.js'
import {said as shared,surprises as rental,good,bad} from '../../business-lines.js'
import {rates,dayOf,say} from '../../business-rules.js'
import {vest,staffMenu} from '../../business-people.js'
import {picture,letters} from '../../business-hall.js'
import {view,front,shops,live,of,send,show,load,changed,chanceName} from '../../cafe.js'
import {cardPays} from '../../business.js'
import {drawSign,colourOf} from '../../crew-art.js'
import {releaseMouse} from '../../input.js'
import {toast} from '../../hud.js'
import * as sound from '../../sound.js'
import {G,ui,net,testApi} from '../../game.js'
import {fill,manifest} from './index.js'
import {chair,table} from './room.js'
import {hall,stationAt,staffAt,tablesOf,seatsOf,regularSeat,comers,stateAt,groupOf} from './room-rules.js'

let w=null,b=null,next=0,things=null,thingsKey='',tables=null,tablesKey='',slate=null,slateKey='',line='',share=0,shelf=[]
let turns=0,goodbye=0
const own=()=>!!view&&!front // one's own, not somebody else's one looks at
const day=()=>dayOf(net.now())
const stock=g=>own()?stockOf(b,g):b?.stock?.[g]||0

function look(){
  b=front||live();const now=net.now(),h=hourOf(now),open=!!b&&isOpen(b,now)
  shelf=b?Object.keys(b.menu).filter(g=>stock(g)>0):[]
  share=open?Math.min(.95,.16+flow(b,dayNumber(day()),h)/20):0
  furnish();goodsUp();paint(open);people(now,h,open)
  line=!b?manifest.name+' · otsib omanikku':b.name+(own()?' · '+todo(b,now).text:open?' · lett on lahti':' · praegu kinni')
}
// Tables, two more for each time the owner bought them, with chairs; one cannot walk through a table.
let blocks=[]
function furnish(){
  const more=b?.more||0,k=String(more);if(k===tablesKey)return
  tablesKey=k;if(tables)dispose(tables);tables=group(w.root)
  for(let i=w.solids.length-1;i>=0;i--)if(blocks.includes(w.solids[i]))w.solids.splice(i,1)
  const from=w.solids.length;for(const t of tablesOf(more)){table(tables,t);w.wall(t.x,t.z,.66,.66,.75,null)}blocks=w.solids.slice(from)
  for(const s of seatsOf(more))chair(tables,s);batch(tables)
}
// The shelves: as many of a thing as there are, up to seven; the machines one has bought.
const full=n=>n<=0?0:Math.min(7,Math.ceil(n/6))
function goodsUp(){
  const k=b?goodKeys.map(g=>b.menu[g]?full(stock(g)):'-').join()+b.kit.join():'none';if(k===thingsKey)return
  thingsKey=k;if(things)dispose(things);things=group(w.root)
  const kit=b?.kit||[],top=.95,z=-hall.Z+.36
  goodKeys.forEach((g,i)=>{
    const {x}=stationAt(i),n=b?.menu[g]?full(stock(g)):0
    if(g==='kohv'){place(things,'coffee',{x:x-.12,y:top,z:z-.02,scale:kit.includes('masin')?[1.35,1.3,1.1]:.9,colours:{body:kit.includes('masin')?0xc9633f:0x8d969c,trim:0xc99a4b}});for(let j=0;j<n;j++)cyl(things,0xf4efe2,x+.36,top+.05+j*.075,z+.12,.12,.07,.12);return}
    if(g==='supp'){cyl(things,0x2f3a3f,x,top+.17,z-.04,.5,.34,.46);cyl(things,n?0xd98a3a:0x20262b,x,top+.345,z-.04,.44,.01,.4);for(let j=0;j<n;j++)cyl(things,0xf4efe2,x+.36,top+.03+j*.05,z+.12,.2,.05,.2);return}
    if(b?.menu[g])cyl(things,0xf4efe2,x,top+.015,z,.86,.03,.54)
    for(let j=0;j<n;j++){
      const s=group(things,x-.28+(j%4)*.19,top+.1,z+(j>3?-.13:.12));food[goods[g].look](s,1);s.scale.setScalar(.62);s.rotation.y=j*.9;if(lies(goods[g].look)){s.rotation.x=Math.PI/2;s.position.y=top+.06}
    }
  })
  if(kit.includes('kylm')){place(things,'cooler',{x:-6.8,z:-hall.Z+.36});for(let i=0;i<4;i++)for(let j=0;j<3;j++)cyl(things,[0xc9304a,0xf2c14e,0xe2b36a][(i+j)%3],-7.15+j*.34,.5+i*.4,-hall.Z+.42,.2,.12,.2)}
  if(kit.includes('corner')){place(things,'armchair',{x:-6.9,z:-3,a:Math.PI/2,colours:{frame:0x1f5a5e,soft:0xc9633f}});cyl(things,0xb07a48,-6.7,.5,-2.15,.5,.05,.5);cyl(things,0x3a2a20,-6.7,.25,-2.15,.07,.5,.07);place(things,'mug',{x:-6.7,y:.53,z:-2.15})}
  batch(things)
}
// The slate over the shelves: what there is and at what price.
function paint(open){
  const k=b?JSON.stringify([b.name,b.colour,b.sign,open,Object.entries(b.menu).map(([g,l])=>[g,l,stock(g)>0])]):'none';if(k===slateKey)return
  slateKey=k;const {c,map,W,H}=slate
  c.fillStyle='#22302f';c.fillRect(0,0,W,H);c.strokeStyle='#b07a48';c.lineWidth=16;c.strokeRect(8,8,W-16,H-16)
  if(!b){letters(c,'KOHVIK KÕRVETIS',W/2,H*.36,W*.84,74,'#f8efdc','center');letters(c,'Siin võiks olla sinu nimi ja sinu kook',W/2,H*.72,W*.8,42,'#f2c14e','center')}
  else{
    drawSign(c,b.sign,b.colour,62,50,32);letters(c,b.name,108,50,W-420,50,'#f8efdc');letters(c,open?'lahti 7–20':'praegu kinni',W-40,50,260,34,open?'#7ff0b0':'#ffb0a0','right');c.fillStyle=colourOf(b.colour);c.fillRect(36,84,W-72,4)
    Object.keys(b.menu).forEach((g,i)=>{const x=36+(i%3)*388,y=118+(i>2?54:0),on=stock(g)>0;letters(c,goods[g].name,x,y,240,36,on?'#ffffff':'#8fa3a0');letters(c,on?say(priceOf(b,g)):'otsas',x+356,y,110,36,on?'#f2c14e':'#8fa3a0','right')})
  }
  map.needsUpdate=true
}

// ---- Figures: the customers' are used again and again, the others are made for who they are; one is made at a time, in small steps.
const POOL=13,turn=sharer(2),pool=[],cast=new Map(),want=new Map();let making=null
const parked={x:0,z:hall.Z+6}
const seedOf=i=>i*i*7+i*101+3
function* make(profile,colour,look=1){const g=new T.Group(),o=yield* walkerSteps(g,look,profile);if(colour!==null)vest(o,colour);return o}
function people(now,h,open){
  want.clear();if(!b)return prune()
  const c=own()&&waiting(b,now);let i=0
  for(const q of b.people){if(c?.n===q.n||!onDuty(b,q,now,day()))continue;const p=who(b,q);want.set('s'+q.n,{n:q.n,how:'staff',i:i++,name:p.name,profile:p.profile,colour:b.colour})}
  if(c){const q=b.people.find(q=>q.n===c.n);want.set('c'+c.id+c.until,{n:c.n,how:'guest',at:hall.guest,name:chanceName(b),profile:q?who(b,q).profile:chanceLooks[c.id]||wardrobe(7),colour:q?b.colour:null})}
  const r=open?regulars.findIndex((r,i)=>r.hour===h&&(b.regs?.[i]||0)>0):-1
  if(r>=0)want.set('r'+r,{n:r,how:'regular',at:regularSeat,name:regulars[r].name,profile:regulars[r].profile,colour:null})
  prune()
}
function prune(){if(goodbye<performance.now())for(const [k,c] of cast)if(!want.has(k)){dispose(c.o);cast.delete(k)}for(const [k,q] of want){const c=cast.get(k);if(c)c.i=q.i}seen.length=0;seen.push(...cast.values())}
const seen=[]
function build(){
  if(!making){
    for(const [k,q] of want)if(!cast.has(k)){making={k,q,steps:make(q.profile,q.colour)};break}
    if(!making&&pool.length<POOL)making={steps:make(wardrobe(seedOf(pool.length)),null,pool.length%4)}
    if(!making)return
  }
  const r=work(turn,making.steps,2);if(!r)return
  const {k,q}=making,o=r.value;making=null;w.root.add(o)
  if(q){if(!want.has(k)||cast.has(k))return dispose(o);const at=q.how==='staff'?staffAt(q.i,false):q.at;o.position.set(at.x,q.how==='regular'?-.36:0,at.z);o.rotation.y=at.a;cast.set(k,{...q,k,o,t:q.n*1.7||0});prune()}
  else{o.visible=false;o.position.set(parked.x,0,parked.z);pool.push({o,model:wardrobe(seedOf(pool.length)).model,id:-1,food:null,dish:null,plate:null,seed:pool.length*7+3})}
}

// ---- The customers.
const st={x:0,z:0,a:0,dx:0,dz:1,how:'',holds:false,end:false},groups=[];let groupsKey=''
function plan(t){
  const g=groupOf(t),on=share>0,k=g+'|'+b?.seed+'|'+on;if(k===groupsKey)return
  // The one before goes on as it was, so that nobody at a table vanishes.
  const was=groups.find(q=>q.g===g-1&&q.of===b?.seed&&q.on);groups.length=0
  if(!b){groupsKey=k;return}
  groupsKey=k;groups.push({g:g-1,of:b.seed,on,l:was?.l||comers(b.seed,g-1,share,shelf,b.more)},{g,of:b.seed,on,l:comers(b.seed,g,share,shelf,b.more)})
}
function figureOf(q){
  for(const f of pool)if(f.id===q.id)return f
  const n=pool.length;for(let i=0;i<n;i++){const f=pool[(q.look+i)%n];if(f.id<0)return take(f,q)}
  return null
}
function take(f,q){
  f.id=q.id;f.fresh=true;if(f.dish){dispose(f.dish);f.dish=null}if(f.plate){dispose(f.plate);f.plate=null}
  if(q.food){const k=goods[q.food].look;f.dish=serve(f.o.userData.joints,k,.7,0,1.1)||null;if(q.seat){const g=f.plate=group(w.root,q.seat.table.x+Math.sign(q.seat.x-q.seat.table.x)*.17,.77,q.seat.table.z);cyl(g,0xf4f1ea,0,.012,0,.26,.02,.26);const s=group(g,0,.1,0);food[k](s,.8);s.scale.setScalar(.7);if(lies(k)){s.rotation.x=Math.PI/2;s.position.y=.05}batch(g)}}
  return f
}
const free=f=>{f.id=-1;f.o.visible=false;f.o.position.set(parked.x,0,parked.z);if(f.plate)f.plate.visible=false}
const swing=(o,a,k)=>{o.rotation.y+=Math.atan2(Math.sin(a-o.rotation.y),Math.cos(a-o.rotation.y))*Math.min(1,k)}
function seated(j,seed,t){
  for(let i=0;i<2;i++){j.legs[i].rotation.set(1.5,0,(i?1:-1)*.08);j.shins[i].rotation.set(-1.5,0,0)}
  const k=bite(seed,t),nod=Math.sin(t*.7+seed)>.2?.05*Math.sin(t*4+seed):0
  j.arms[0].rotation.set(.38,0,-.1);j.forearms[0].rotation.set(.85,0,0);j.arms[1].rotation.set(.38+.72*k,0,.1-.12*k);j.forearms[1].rotation.set(.85+1.15*k,0,0);j.body.rotation.set(-.04+nod,0,0)
}
function customers(t,dt){
  for(const f of pool)f.on=false
  for(let i=0;i<groups.length;i++){const l=groups[i].l;for(let j=0;j<l.length;j++){
    const q=l[j];if(!stateAt(q,t,st))continue
    const f=figureOf(q);if(!f)continue
    f.on=true;const o=f.o,pos=o.position,dx=st.x-pos.x,dz=st.z-pos.z,d=Math.hypot(dx,dz)
    if(f.fresh||d>2.5){pos.x=st.x;pos.z=st.z;f.fresh=false;o.visible=true;o.rotation.y=st.how==='walk'?headingOf(st.dx,st.dz):st.a}
    else if(d>.002){const v=Math.min(d,2.3*dt);pos.x+=dx/d*v;pos.z+=dz/d*v;if(d>.03)swing(o,headingOf(dx,dz),dt*8)}
    const still=d<.05&&st.how!=='walk',sits=still&&st.how==='sit';if(still)swing(o,st.a,dt*7)
    pos.y=sits?-.36:0
    if(f.dish)f.dish.visible=st.holds;if(f.plate)f.plate.visible=sits
    if(!stepNpc(o,G.elapsed))continue
    o.userData.eyes?.blink(G.elapsed)
    const n=o.userData.joints;if(sits)seated(n,f.seed,t);else if(st.holds){n.arms[1].rotation.set(.5,0,0);n.forearms[1].rotation.set(1,0,0)}
    else if(st.how==='ask'&&still&&Math.sin(t*1.3+f.seed)>0){n.arms[1].rotation.set(.9,0,-.1);n.forearms[1].rotation.set(.5+.2*Math.sin(t*4),0,0)}
  }}
  let ask=false;for(const f of pool)if(!f.on&&f.id>=0)free(f);else if(f.on&&f.o.position.z<-1.3)ask=true
  return ask
}
function workers(t,dt,busy){
  for(let i=0;i<seen.length;i++){
    const c=seen[i],o=c.o,pos=o.position,near=Math.hypot(w.p.x-pos.x,w.p.z-pos.z)<2.4
    if(c.how==='staff'){
      // The one at the till also goes for the coffee and the plates now and then.
      const at=staffAt(c.i,!!job),trip=busy&&c.i<2&&(t+c.i*5)%11<3.4,s=trip?stationAt((Math.floor((t+c.i*5)/11)*5+c.i*3)%goodKeys.length):null
      const x=s?s.x+(s.x>at.x?-.1:.1):at.x,z=s?-3.95:at.z,dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz)
      if(d>.08){const v=Math.min(d,2.1*dt);pos.x+=dx/d*v;pos.z+=dz/d*v;swing(o,headingOf(dx,dz),dt*8)}
      else swing(o,near&&!trip?headingTo(pos,w.p):trip?0:at.a,dt*6)
      if(!stepNpc(o,G.elapsed))continue
      o.userData.eyes?.blink(G.elapsed);if(d>.08||near&&!trip||!busy&&!trip)continue
      const j=o.userData.joints,k=Math.sin(t*4+i*2)*.14;j.arms[0].rotation.set(.75+k,0,.12);j.forearms[0].rotation.set(.7-k,0,0);j.arms[1].rotation.set(.75-k,0,-.12);j.forearms[1].rotation.set(.7+k,0,0)
    }else{
      if(c.how==='guest')swing(o,near?headingTo(pos,w.p):c.at.a,dt*5)
      if(!stepNpc(o,G.elapsed))continue
      o.userData.eyes?.blink(G.elapsed);if(c.how==='regular')seated(o.userData.joints,c.n+4,t)
    }
  }
}

// ---- The owner behind the counter. job: {wish, got: [things picked], who: the customer's figure or null, how: 'come' | 'wait' | 'go'}.
let job=null,tray=null,trayKey=''
const leftToday=()=>rules.counter.day-(b.shifts||0)
function begin(){
  part()
  const wish=wishOf(b);if(!wish)return toast('Riiul on tühi')
  // The customer comes from those who are not in the room just now.
  let f=null;for(const q of pool)if(q.id<0&&!q.busy&&(!f||q.model===wish.model&&f.model!==wish.model))f=q
  if(f){f.busy=true;f.id=-2;f.o.visible=true;f.o.position.set(hall.ask.x+.5,0,hall.ask.z+1.6);f.o.rotation.y=0;if(f.dish)f.dish.visible=false}
  job={wish,got:[],f};w.p.a=Math.PI;releaseMouse()
  const g=wish.model?'w':'m';ui.choose('Klient',wishes[wish.turn][g],[[words(wish.goods.map(g=>goods[g].name.toLowerCase())).replace(/^./,c=>c.toUpperCase())+'. Kohe tuleb!',()=>{}]],{who:f?.o})
}
let bye=null // the customer just served: says thanks and stays a moment
function part(){if(!bye)return;const {f}=bye;bye=null;f.busy=false;free(f)}
function stop(){if(!job)return;const {f}=job;job=null;if(f){f.busy=false;free(f)}}
function hand(){
  const {wish,got}=job;if(got.length!==wish.goods.length||wish.goods.some(g=>!got.includes(g)))return toast('Klient ootab: '+words(wish.goods.map(g=>goods[g].name.toLowerCase())))
  if(net.now()-(b.lastShift||0)<rules.counter.gap+300)return toast('Oota hetk') // the server would say so too: the customer stays
  const f=job.f,g=wish.model?'w':'m'
  send('serve',{n:wish.n,goods:wish.goods},m=>{if(!w)return;bye=f&&{f,till:performance.now()+6000};if(job)job.f=null;stop();sound.munch(true);const line=thanks[wish.n%thanks.length][g];toast('+'+say(m.got)+(m.left?' · täna veel '+m.left:' · tänaseks aitab'));if(wish.n%3===0){releaseMouse();ui.choose('Klient',line,[['Head isu!',()=>{}]],{who:f?.o})}},stop)
}
function carry(t,dt){
  const k=job?job.got.join():'';if(k!==trayKey){
    trayKey=k;if(tray){dispose(tray);tray=null}
    if(k){tray=group(w.root);box(tray,0xb07a48,0,0,0,.5,.025,.34);job.got.forEach((g,i)=>{const s=group(tray,i?.12:-.12,.09,0),l=goods[g].look;food[l](s,1);s.scale.setScalar(.7);if(lies(l)){s.rotation.x=Math.PI/2;s.position.y=.05}});batch(tray)}
  }
  if(tray){const p=w.p;tray.position.set(p.x-Math.sin(p.a)*.46,p.y+1.03,p.z-Math.cos(p.a)*.46);tray.rotation.y=p.a}
  if(bye&&performance.now()>bye.till)part()
  if(!job)return
  if(Math.hypot(w.p.x-hall.own.x,w.p.z-hall.own.z)>11||w.p.z>-2.1&&w.p.x<3){stop();return}
  const o=job.f?.o;if(!o)return
  const dx=hall.ask.x-o.position.x,dz=hall.ask.z-o.position.z,d=Math.hypot(dx,dz);if(d>.04){const v=Math.min(d,1.5*dt);o.position.x+=dx/d*v;o.position.z+=dz/d*v}
  swing(o,0,dt*6);if(stepNpc(o,G.elapsed))o.userData.eyes?.blink(G.elapsed)
}
function pose(body,id){
  if(!tray||id!==w?.net.id)return
  const j=body.userData?.joints;if(!j)return
  for(let i=0;i<2;i++){j.arms[i].rotation.set(.55,0,i?-.08:.08);j.forearms[i].rotation.set(1.05,0,0)}
}

// ---- E.
const near=(o,r)=>Math.hypot(w.p.x-o.x,w.p.z-o.z)<r
const waits=[];for(let i=0;i<goodKeys.length;i++)waits.push(stationAt(i))
function prompts(){
  const p=w.p,behind=p.z<-2.85&&p.x<4.6
  if(job){
    if(near(hall.own,1)&&job.got.length)return w.prompt('E','Anna kliendile',hand)
    let at=-1,d=.75;if(p.z<-3.3)for(let i=0;i<waits.length;i++){const n=Math.abs(p.x-waits[i].x);if(n<d){d=n;at=i}}
    if(at<0)return
    const g=goodKeys[at],had=job.got.includes(g);if(!b.menu[g]||!had&&!stock(g))return
    return w.prompt('E',(had?'Pane tagasi · ':'Võta · ')+goods[g].name.toLowerCase(),()=>{if(!job)return;if(had)job.got.splice(job.got.indexOf(g),1);else if(job.got.length<2)job.got.push(g);else return toast('Kandik on täis');sound.munch(true)})
  }
  if(own()&&behind&&near(hall.own,.85)&&isOpen(b,net.now())){const n=leftToday();if(n>0)return w.prompt('E','Teeninda klienti · täna veel '+n,begin)}
  let best=null,d=1.9;for(let i=0;i<seen.length;i++){const c=seen[i],q=c.o.position,n=Math.hypot(p.x-q.x,p.z-q.z)+(c.how==='staff'&&!behind?.9:0);if(n<d){d=n;best=c}}
  if(best&&!(best.how==='guest'&&goodbye>performance.now()))return w.prompt('E','Räägi · '+best.name,()=>talk(best))
  if(shops.length>(view?1:0)&&near(hall.list,1.3))return w.prompt('E',view?'Vaata teisi kohvikuid':'Kelle kohvik see on?',others)
  if(!b){if(p.z<-.9)return w.prompt('E','Osta kohvik',()=>{load(true);show('now')});return}
  if(own()?p.z<-.7:Math.abs(p.z+1.6)<1&&p.x<3.4)return own()?w.prompt('E','Juhi kohvikut',()=>{load(true);show(todo(b,net.now()).k==='empty'?'counter':'now')}):w.prompt('E','Osta midagi süüa',shop)
}
function shop(){
  releaseMouse();const l=Object.keys(b.menu).filter(g=>stock(g)>0)
  if(!isOpen(b,net.now()))return toast('Kohvik on praegu kinni')
  if(!l.length)return toast('Riiul on tühi')
  ui.choose(b.name,'Mida soovid?',[...l.map(g=>[goods[g].name+' · €'+guestPrice(b,g),()=>buy(g)]),['Vaatan veel',()=>{}]],{who:seen.find(c=>c.how==='staff')?.o})
}
function buy(g){const price=guestPrice(b,g);send('eat',{of,g,price,card:cardPays(price)||undefined},()=>{give('kohvik:'+g);toast(goods[g].name+(goods[g].drink?' · joo F-iga':' · söö F-iga'))})}
function others(){releaseMouse();ui.choose('Kohvikud','Kelle juurde astume?',[...shops.slice(0,8).map(q=>[q.name+(q.mine?' · sinu oma':''),()=>load(true,q.mine?null:q.k)]),...view?[]:[['Tahan oma kohvikut · €'+rules.price.toLocaleString('et-EE'),()=>show('now')]],['Jään siia',()=>{}]])}
const reply=c=>k=>()=>{if(w){const q=b.people.find(q=>q.n===c.n),g=q&&who(b,q).model?'w':'m';ui.choose(c.name,shared[k][g],[['Selge',()=>{}]],{who:c.o})}}
function talk(c){
  releaseMouse();const how={who:c.o}
  if(c.how==='regular'){const r=regulars[c.n];return ui.choose(c.name,b.menu[r.wants]&&stock(r.wants)?r.line:r.cross,[['Head isu!',()=>{}]],how)}
  if(c.how==='guest')return guest(c,how)
  const q=b.people.find(q=>q.n===c.n);if(!q)return
  const o=who(b,q),g=o.model?'w':'m',mood=!shelf.length?'empty':share>.4?'serve':'idle'
  if(!own())return ui.choose(c.name,said[mood][g],[['Jõudu tööle!',()=>{}]],how)
  const text=q.short===day()?shared.unpaid[g]:q.mood<rates.warn?shared.angry[g]:q.day===day()&&q.count>comfyOf(b)?shared.tired[g]:[said[mood][g],good[o.good][g],bad[o.bad][g]][turns++%3]
  ui.choose(c.name,text,staffMenu(q,send,reply(c)),how)
}
function guest(c,how){
  const k=own()&&waiting(b,net.now());if(!k)return
  const s=surprises[k.id]||rental[k.id],q=b.people.find(q=>q.n===k.n),g=q&&(who(b,q).model?'w':'m')
  ui.choose(c.name,s.line||s.lines[g],s.near.map(([label,does,line],i)=>[label+(does.till?' · +'+say(does.till*100):does.bonus?' · '+say(rates.bonus):''),()=>send('meet',{id:k.id,way:i},()=>{
    goodbye=performance.now()+8000;if(w)ui.choose(c.name,typeof line==='string'?line:line[g],[['Nägemist!',()=>{}]],how)
  })]),how)
}

function enter(world){
  w=world;load(true);slate=picture(1216,216);things=tables=tray=null;thingsKey=tablesKey=slateKey=trayKey=groupsKey='';blocks=[];groups.length=0;next=0;goodbye=0
  const s=hall.menu,m=new T.Mesh(new T.PlaneGeometry(s.w,s.h),new T.MeshBasicMaterial({map:slate.map,fog:false}));m.userData.own=true;m.position.set(s.x,s.y,-hall.Z+.05);w.root.add(m)
  const l=group(w.root,hall.list.x,0,hall.list.z);box(l,0x3a2a20,0,.62,0,.72,1.2,.06).rotation.x=-.12;box(l,0x22302f,0,.68,-.05,.6,.92,.04).rotation.x=-.12;for(let i=0;i<4;i++)box(l,[0xf2c14e,0xf8efdc,0xc9633f,0xf8efdc][i],-.04,.98-i*.17,-.1+i*.02,.4-(i%2)*.1,.05,.02);batch(l);w.wall(hall.list.x,hall.list.z,.7,.3,1.2,null)
  look();changed.push(changed_)
}
const changed_=()=>{next=0}
function tick(dt){
  const t=net.now()/1000,ms=performance.now()
  if(ms>next){next=ms+500;look()}
  build();plan(t);const busy=customers(t,dt);workers(t,dt,busy||!!job);carry(t,dt);prompts()
  if(job)return 'Klient ootab: '+orderText()
  return line
}
let orderOf=null,order='';const orderText=()=>{if(orderOf!==job.wish){orderOf=job.wish;order=words(job.wish.goods.map(g=>goods[g].name.toLowerCase()))+' · võta riiulist'}return order}
function exit(){
  const i=changed.indexOf(changed_);if(i>=0)changed.splice(i,1)
  job=bye=null;for(const f of pool){f.busy=false;dispose(f.o)}for(const c of cast.values())dispose(c.o);if(making)making=null
  if(front&&view)load(true,null)
  pool.length=0;cast.clear();want.clear();seen.length=0;w=b=things=tables=slate=tray=null
}
fill({enter,tick,exit,pose,minutes:()=>G.minutes})
testApi({kohvik:{get cast(){return seen.map(c=>({k:c.k,how:c.how,name:c.name,x:c.o.position.x,z:c.o.position.z}))},get customers(){return pool.filter(f=>f.on).map(f=>({id:f.id,x:f.o.position.x,z:f.o.position.z,y:f.o.position.y}))},get job(){return job&&{wish:job.wish,got:[...job.got]}},get made(){return pool.length},get b(){return b},talk:i=>talk(seen[i]),room,hall}})
