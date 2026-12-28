import {way} from '../../room-door.js'
import {G} from '../../game.js'
import {T,box,cyl,sign,person,group,dispose,ink,batch} from '../../art.js'
import {solid,aside} from '../../city.js'
import {SB,BB,BUY,BOT,LONE,pause as rest,empty,seatList,free,sit,act,leave,timeout,deal as dealNext,legal,hole,board,rank,shuffle,botMove,blinds,handName,validTable} from './rules.js'
import {mount,render,label,esc,num,netResult,handResult} from './panel.js'
import {along,spot as marker} from '../../venues.js'
import {earn} from '../../earn.js'
// The Olympic casino on Vana-Viru, a block from Viru väljak.
export const manifest={name:'Pokker',at:along(1021,125),icon:'♠',color:0x1fa35a,peaceful:true}
// Seats ring the table. A seated player stands at the ring facing the centre, so p.a is the seat angle.
const RING=2.65,BOTS=['Mati','Kati','Juku','Liisa','Peeter','Malle'],SUIT={s:'♠',h:'♥',d:'♦',c:'♣'},STREETS=['','','','Esimesed kolm kaarti','Neljas kaart','Viies kaart']
const angle=s=>s*Math.PI/3
const spot=(s,r=RING)=>[Math.sin(angle(s))*r,Math.cos(angle(s))*r]
let leaving=0,rising=0
let w,view,shown,bots,seated,busy,pending,size,turnKey,seen,lastSeen,nextDrive,auto,myId,ui,log,prev,intro,buy
let buyIns
// B1631: with POKER_SERVER=on (net.js pokerOn) the server deals and runs the table (server/poker.mjs): this page asks it to
// seat, act and cash out ({poker:{seq,…}}, answered {poker:{ack,ok,…}}), sees only its own cards, and moves no money itself.
let askSeq=0
const asks=new Map()
const server=()=>!!w?.net.pokerOn
function ask(o,cb){
  const seq=++askSeq
  asks.set(seq,cb);w.net.send({poker:{seq,...o}})
  setTimeout(()=>{if(asks.delete(seq))cb({ok:false,why:'late'})},6000)
}
function answer(m){const cb=asks.get(m?.ack);if(cb){asks.delete(m.ack);cb(m)}}
const refusal={short:'Lauda istumiseks on vaja '+BB+' €',full:'Laud on täis',seated:'Istud juba lauas',turn:'Pole sinu kord',late:'Laud ei vasta'}
const mySeat=g=>seatList(g).find(s=>g.seats[s].id===w.net.id)??-1
const nameOf=(g,s)=>{const id=g.seats[s]?.id??g.h?.p[s]?.id;return typeof id==='string'?BOTS[s]:id==null?(s+1)+'. koht':w.name(id)}
// "Sina" for this player in the HUD, the name otherwise.
const you=(g,s)=>s===mySeat(g)||g.h?.p[s]?.id===w.net.id?'Sina':nameOf(g,s)
// verb: how the word ends for „sina“ and for the others, the stem first (tõsta, d, b).
const say=(g,s,verb,more='')=>{const n=you(g,s);return '<b>'+esc(n)+'</b> '+verb+(n==='Sina'?'d':'b')+more}
function note(t){log.push(t);if(log.length>8)log.shift()}
// The log line for each change between two tables: actions, new streets, results. Missed in-between states are skipped.
function events(a,b){
  const x=a?.h,y=b.h
  if(!y)return
  if(!x||x.n!==y.n){
    if(y.st<4){const [sb,bb]=blinds(y.order,y.btn);note('<span class="gold">Jagu '+num(y.n)+'</span> · pimepanused '+esc(you(b,sb))+' '+SB+' €, '+esc(you(b,bb))+' '+BB+' €')}
    if(y.st<4||!x)return
  }
  for(const s of y.order){
    const p=x.p[s],q=y.p[s]
    if(!p||!q||x.st>3)continue
    if(q.f&&!p.f)note(say(b,s,a.seats[s]&&!b.seats[s]?'lahku':'loobu'))
    else if(s===x.turn&&!q.f&&(y.turn!==x.turn||y.st!==x.st)){
      const d=num(q.in-p.in),to=num(p.bet+d),all=q.a&&!p.a?' · kõik sisse':''
      note(!d?say(b,s,'koputa'):to>x.cur?x.cur?say(b,s,'tõsta',' '+to+' €'+all):say(b,s,'panusta',' '+to+' €'+all):say(b,s,'maksa',' '+d+' €'+all))
    }
  }
  if(y.b>x.b)note('<span class="gold">'+(y.b-x.b>1&&y.b>3?'Kõik kaardid lauale':STREETS[y.b])+'</span> '+board(y).slice(x.b).map(label).join(' '))
  if(y.st===4&&x.st<4){
    const net=handResult(y,w.net.id)
    if(net)note(net)
    for(const [s,n] of Object.entries(y.end.win))note(say(b,+s,'võida',' <span class="gold">'+num(n)+' €</span>'+(y.end.show.length?' · '+handName([...hole(y,+s),...board(y)]).toLowerCase():'')))
  }
}
export function enter(world){
  w=world;way(w,0,8,Math.PI,{leaf:0x5a3323,glass:null,bg:'#123a2b',fg:'#ffd76a'})
  leaving=rising=0;shown='';bots=new Map();seated=busy=false;pending=0;size=0;turnKey='';seen=w.state.g?.h?.n;lastSeen=new Map();nextDrive=0;auto=4
  log=[];prev=w.state.g;intro=true;buy=buyIns=0;ui=mount(command)
  w.net.onPoker=answer
  box(w.root,0x4b3328,0,-.12,0,17,.24,17)
  cyl(w.root,0x7b2a36,0,.01,0,9.6,.02,9.6)
  for(const d of [-1,1]){w.wall(0,d*8.25,17,.5,4.5,0x2b4a3d);w.wall(d*8.25,0,.5,17,4.5,0x2b4a3d)}
  sign(w.root,'POKKER',0,3.2,-7.99,4.6,1,'#123a2b','#ffd76a')
  sign(w.root,'Pimepanused 5 ja 10 € · lauda 100 €',0,2.3,-7.99,4.6,.42,'#123a2b','#fff6dc')
  const table=group(w.root)
  cyl(table,0x4a2c1c,0,.42,0,.8,.84,.8)
  cyl(table,0xba873d,0,.783,0,4,.059,4)
  cyl(table,0x492c27,0,.88,0,4.1,.135,4.1)
  cyl(table,0xd9b363,0,.941,0,3.814,.021,3.814)
  cyl(table,0x1d7a46,0,.945,0,3.7,.03,3.7)
  cyl(table,ink,0,4.2,0,.05,.6,.05)
  cyl(table,0x235849,0,3.902,0,1.52,.244,1.52)
  cyl(table,0xffd98a,0,3.764,0,1.398,.057,1.398)
  for(let s=0;s<6;s++){
    const [x,z]=spot(s)
    cyl(table,0x2f6b4b,x,.03,z,1,.02,1)
    const edge=group(table,0,0,0,angle(s))
    for(const d of [-1,1])box(edge,0xc79955,d*.298,.948,1.903,.156,.013,.047)
    cyl(edge,ink,0,.953,1.91,.125,.02,.125)
    cyl(edge,0x94613a,0,.965,1.91,.079,.011,.079)
  }
  batch(table)
  // Square footprint inside the round table: half-diagonal 2.4 m, clear of the 2.65 m seat ring.
  w.solids.push(solid(0,0,3.4,3.4,.95))
  view=group(w.root)
  w.warp(0,6.4,0)
}
function done(){busy=false;pending=0}
function sitDown(quiet){
  const g=w.state.g||empty(),chips=Math.floor(Math.min(BUY,w.stats.money)),seat=free(g)[0]
  if(busy||seated||mySeat(g)>=0)return
  if(chips<BB||seat==null){auto=0;return quiet||w.toast(chips<BB?refusal.short:refusal.full)}
  busy=true
  if(server())return ask({sit:true},r=>{
    done()
    if(!w)return
    if(!r.ok){auto=0;if(!quiet||r.why!=='seated')w.toast(refusal[r.why]||'Praegu ei saa lauda istuda');return}
    seated=true;auto=0;myId=w.net.id
    const [x,z]=spot(r.seat);w.warp(x,z,angle(r.seat))
    buy=r.chips;buyIns+=r.chips;note('<b>Sina</b> istud lauda · '+num(r.chips)+' €')
  })
  w.change({g:sit(g,seat,w.net.id,chips,w.now())},()=>{
    done();seated=true;auto=0;myId=w.net.id;w.stats.money-=chips
    const [x,z]=spot(seat);w.warp(x,z,angle(seat))
    buy=chips;buyIns+=chips;note('<b>Sina</b> istud lauda · '+num(chips)+' €')
  },done)
}
// Retry against the newest table after a revision conflict, as long as it is still this player's turn.
function play(kind,tries=4){
  const g=w.state.g,h=g?.h,mine=g?mySeat(g):-1
  if(busy||!h||h.st>3||h.turn!==mine)return
  const L=legal(g,mine)
  if(kind==='raise'&&!L.sizes.length)return w.toast('Tõsta ei saa')
  const to=L.sizes[Math.min(size,L.sizes.length-1)]
  if(server()){
    intro=false;busy=true
    return ask({act:kind,...kind==='raise'&&{to}},r=>{done();if(w&&!r.ok&&r.why!=='turn')w.toast(refusal[r.why]||'Praegu ei saa')})
  }
  const next=act(g,mine,kind,to,w.now())
  if(!next)return
  intro=false;busy=true;pending=Math.max(0,g.seats[mine].s-(next.seats[mine]?.s||0))
  w.change({g:next},done,()=>{done();if(tries)setTimeout(()=>w&&play(kind,tries-1),60)})
}
// The lowest-id member deals, runs bots and timeouts and frees seats of players who left.
// The others do the same work once it is overdue by their grace, so a closed or frozen tab never stalls the table.
function drive(g,now,grace){
  const h=g.h
  let next=null
  for(const s of seatList(g)){
    const id=g.seats[s].id
    if(typeof id!=='number'||w.members.includes(id))continue
    if(!lastSeen.has(id))lastSeen.set(id,now)
    // Gone for three seconds: fold, forfeit the chips in the pot and free the seat. Their client already cashed out.
    if(now-lastSeen.get(id)>3000+grace){next=leave(g,s,now);break}
  }
  if(!next&&h&&h.st<4){
    if(typeof g.seats[h.turn]?.id==='string'){if(now>h.at+BOT+grace)next=act(g,h.turn,...botMove(g,h.turn),now)}
    else if(timeout(g,now-grace))next=timeout(g,now)
  }
  if(!next&&(!h||h.st===4&&now>h.end.t+grace+rest(h)))next=dealNext(g,now,shuffle())
  if(!next)return
  busy=true;nextDrive=now+150
  w.change({g:next},done,done)
}
// HUD buttons run the same actions as the keys. Leaving goes through the game's own X handler.
function command(c){
  if(c==='leave'){for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code:'KeyX',key:'x'}));return}
  if(c.startsWith('size')){size=+c.slice(4);return}
  ({call:()=>play('call'),fold:()=>play('fold'),raise:()=>play('raise'),sit:()=>sitDown()})[c]?.()
}
export function key(k){
  if(k==='KeyF')play('call')
  if(k==='KeyQ')play('fold')
  if(k==='KeyE'){if(seated)play('raise');else sitDown()}
  if(k==='KeyT'){
    const g=w.state.g,mine=g?mySeat(g):-1
    if(g?.h?.turn===mine&&g.h.st<4){const n=legal(g,mine).sizes.length;size=n?(size+1)%n:0}
  }
}
function canvas(width,height,paint){
  const c=document.createElement('canvas');c.width=width;c.height=height
  paint(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
// Card faces are drawn on canvas: rank and suit in the corner, a large suit in the middle. No card is a back.
function card(ctx,c,x,y,width,height){
  ctx.fillStyle=c?'#fffdf6':'#b8323c';ctx.strokeStyle='#1b2230';ctx.lineWidth=height*.03
  ctx.beginPath();ctx.roundRect(x,y,width,height,height*.08);ctx.fill();ctx.stroke()
  if(!c){
    ctx.strokeStyle='#f1d38a';ctx.lineWidth=height*.025
    ctx.beginPath();ctx.roundRect(x+width*.12,y+height*.09,width*.76,height*.82,height*.05);ctx.stroke()
    return
  }
  ctx.fillStyle='hd'.includes(c[1])?'#d0243a':'#111a28';ctx.textBaseline='top';ctx.textAlign='left'
  ctx.font='900 '+height*(c[0]==='T'?.33:.4)+'px DM, Arial';ctx.fillText(c[0]==='T'?'10':c[0],x+width*.09,y+height*.06)
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=height*.48+'px Arial'
  ctx.fillText(SUIT[c[1]],x+width*.6,y+height*.66)
}
// Sprites face every seat. On-top sprites skip the depth test so the player's own cards never hide behind a body.
function sprite(map,x,y,z,width,height,top=false){
  const m=new T.Sprite(new T.SpriteMaterial({map,depthTest:!top}))
  m.userData.own=true;m.position.set(x,y,z);m.scale.set(width,height,1)
  if(top)m.renderOrder=9
  view.add(m);return m
}
function cards(list,text,{slots=list.length,bg='#00000000',fg='#fff'}={}){
  return canvas(150*slots+30,text?300:220,ctx=>{
    if(text){ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(0,0,ctx.canvas.width,300,30);ctx.fill()}
    for(let i=0;i<slots;i++){
      if(i<list.length)card(ctx,list[i],18+i*150,12,138,196)
      else{ctx.strokeStyle='#ffffff55';ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(18+i*150,12,138,196,14);ctx.stroke()}
    }
    if(text){ctx.fillStyle=fg;ctx.font='900 58px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,ctx.canvas.width/2,258,ctx.canvas.width-30)}
  })
}
function flat(c,x,z,a,width=.26){
  const m=new T.Mesh(new T.PlaneGeometry(width,width*1.42),new T.MeshBasicMaterial({map:canvas(138,196,ctx=>card(ctx,c,0,0,138,196))}))
  m.userData.own=true;m.position.set(x,.965,z);m.rotation.set(-Math.PI/2,0,a);view.add(m)
}
function draw(g,mine){
  const h=g.h,key=JSON.stringify([g,mine])
  if(key===shown)return
  shown=key;dispose(view);view=group(w.root)
  // The board lies on the felt, upright for this player. The HUD shows it large, so it no longer floats over the table.
  const a=angle(Math.max(0,mine))
  if(h)board(h).forEach((c,i)=>flat(c,(i-2)*.5*Math.cos(a),-(i-2)*.5*Math.sin(a),a,.44))
  for(let s=0;s<6;s++){
    const st=g.seats[s],p=h?.p[s],[x,z]=spot(s,1.45)
    if(!st&&!p)continue
    const status=p&&h.st<4?p.f?'loobus':p.a?'kõik sees':p.bet?'panus '+p.bet+' €':'':h?.end?.win[s]?'võitis '+h.end.win[s]+' €':''
    if(s!==mine&&st)sprite(canvas(512,128,ctx=>{
      ctx.fillStyle=h?.turn===s?'#ffd24b':'#132233e6';ctx.beginPath();ctx.roundRect(0,0,512,128,64);ctx.fill()
      ctx.fillStyle=h?.turn===s?'#132233':'#fff';ctx.font='900 50px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillText(st.s+' €'+(status?' · '+status:''),256,68,470)
    }),x,1.12,z,1.1,.275)
    if(h&&s===h.btn){
      const [bx,bz]=spot(s+.4,1.25)
      sign(view,'D',bx,.97,bz,.26,.26,'#ffffff','#111a28').rotation.x=-Math.PI/2
    }
    if(!p||p.f)continue
    if(h.st===4&&h.end.show.includes(s)&&s!==mine){
      const [cx,cz]=spot(s,1.2)
      sprite(cards(hole(h,s),rank([...hole(h,s),...board(h)]).name,{bg:'#132233e6'}),cx,1.75,cz,.95,.86)
    }else for(const d of [-1,1]){
      // Other players' cards stay face down on the felt until showdown. This player's lie face up in front of them.
      const [cx,cz]=spot(s+d*.07,1.25)
      flat(s===mine?hole(h,s)[(d+1)/2]:null,cx,cz,angle(s))
    }
  }
}
function syncBots(g){
  const want=new Set(seatList(g).filter(s=>typeof g.seats[s].id==='string'))
  for(const [s,o] of bots)if(!want.has(s)){dispose(o);bots.delete(s)}
  for(const s of want){
    if(!bots.has(s)){
      const o=person(w.root,(s+1)%4),[x,z]=spot(s)
      o.position.set(x,0,z);o.rotation.y=angle(s);o.userData.outline()
      sign(o,BOTS[s]+' · arvuti',0,2.62,0,1.7,.5,'#122c43','#75ffec',true)
      bots.set(s,o)
    }
    bots.get(s).userData.animate(w.now()/1000,false)
  }
}
export function tick(dt=.016){
  // A table the server would refuse is never drawn (it validates the same shape before sharing it).
  const now=w.now(),on=server(),g=validTable(w.state.g,on)?w.state.g:empty(),h=g.h,mine=mySeat(g)
  for(const id of w.members)lastSeen.set(id,now)
  // A server-run table keeps a returning player's seat (and moves it to a new connection) itself.
  if(mine<0)rising=0
  const up=now<rising // stood up; the table has not said so yet
  if(on&&mine>=0&&!seated&&!up){seated=true;myId=w.net.id}
  // A seat left over from an earlier visit was paid out when that visit ended, so it is freed without paying again.
  if(!on&&mine>=0&&!seated&&!busy&&!up){busy=true;w.change({g:leave(g,mine,now)},done,done)}
  const old=!on&&seated&&myId!==w.net.id?seatList(g).find(s=>g.seats[s].id===myId):undefined
  if(old!=null&&!busy){
    // A reconnect brings a new player ID: move the seat over before the dealer frees it.
    const next=JSON.parse(JSON.stringify(g)),id=w.net.id
    next.seats[old].id=id
    if(next.h?.p[old]?.id===myId)next.h.p[old].id=id
    busy=true;w.change({g:next},()=>{done();myId=id},done)
  }else if(mine<0&&seated&&!busy){seated=false;w.toast('Žetoonid otsas · E istu uuesti lauda')}
  if(auto&&mine<0&&!busy){auto--;sitDown(true)}
  if(seated&&mine>=0){const [x,z]=spot(mine);w.p.x=x;w.p.z=z;rise(dt,g,mine)}
  if(!on&&w.net.online&&!busy&&now>nextDrive)drive(g,now,w.members.indexOf(w.net.id)*2500)
  if(g!==prev){if(JSON.stringify(g)!==JSON.stringify(prev))events(prev,g);prev=g}
  if(h?.end&&h.n!==seen){seen=h.n;if(h.order.includes(mine))intro=false}
  syncBots(g);draw(g,mine)
  const p=h?.p[mine],live=h&&h.st<4,st=g.seats[mine]
  if(live&&h.turn===mine){const tk=[h.n,h.st,h.cur].join();if(tk!==turnKey){turnKey=tk;size=0}}
  // When the next deal is due: after the result pause, or when bots join a lone player.
  const humans=seatList(g).filter(s=>typeof g.seats[s].id==='number'),robots=seatList(g).length-humans.length,pause=rest(h)
  const lone=st&&humans.length===1&&robots<2,wait=h?.end?Math.max(h.end.t+pause,lone?st.t+LONE:0):!h&&lone?st.t+LONE:0
  render(ui,{g,mine,playerId:w.net.id,now,size,name:s=>you(g,s),you:s=>you(g,s),money:w.stats.money,locked:!!document.pointerLockElement,intro,log,buy,wait,span:pause,bots:lone})
  ui.tick(now)
  if(live&&h.turn===mine)return 'Sinu kord · '+(legal(g,mine).toCall?'maksa, tõsta või loobu':'koputa, panusta või loobu')
  if(live&&p)return p.f?'Loobusid · oota jao lõppu':'Mõtleb '+nameOf(g,h.turn)
  if(live)return 'Jagu käib · mõtleb '+nameOf(g,h.turn)
  if(st)return h?.end?'Jagu on läbi':'Ootan mängijaid'
  return mine<0&&w.stats.money>=BB?'Pokker · E istu lauda · uks viib välja':'Pokker · uks viib välja'
}
// Leaving cashes out the chips behind. Chips already bet stay in the pot. Pending action chips are held back in case it lands.
// A server-run table (B1631) pays the stack it holds into the purse itself; this page only asks it to.
function cashOut(){
  const g=w.state.g,mine=g?mySeat(g):-1
  let cash=0
  if(server()){
    if(mine>=0){cash=g.seats[mine].s;w.net.send({poker:{seq:++askSeq,leave:true}})}
  }else if(seated&&mine>=0){
    cash=Math.max(0,g.seats[mine].s-pending)
    earn(w.stats,cash,'poker')
    w.change({g:leave(g,mine,w.now())})
  }
  if(buyIns)w.toast('Pokker · tulemus '+netResult(cash,buyIns)+' · lauda '+buyIns+' € · laualt '+cash+' €')
  buyIns=0
}
// B2063: walking away from the table stands one up, so that one can go to the door: not in the middle of a hand one is in.
function rise(dt,g,mine){
  const [x,z]=spot(mine),away=(G.goX*x+G.goZ*z)/Math.hypot(x,z)
  if(!(away>.5)){leaving=0;return}
  const was=leaving;leaving+=dt
  if(was<.35&&leaving>=.35){
    const h=g.h,q=h&&h.st<4&&h.p[mine]
    if(q&&!q.f){w.toast('Mängi jagu lõpuni või loobu · siis saad lauast tõusta');return}
    if(busy){leaving=0;return}
    cashOut();seated=false;auto=0;rising=w.now()+3000;w.p.x=x*1.3;w.p.z=z*1.3
  }
}
export function exit(){
  if(!(w.now()<rising))cashOut()
  if(w.net.onPoker===answer)w.net.onPoker=null
  asks.clear()
  ui?.remove();w=view=bots=lastSeen=ui=prev=null
}

// B925: a green card table with two stools and a spade sign beside the marker.
export function scenery(t){
  const g=aside(t,marker(manifest.at))
  cyl(g,0x5a3a22,0,.4,0,.16,.8,.16);cyl(g,0x1d7a45,0,.82,0,1.3,.06,1.3)
  for(const d of [-1,1])cyl(g,ink,d*.95,.25,0,.36,.5,.36)
  sign(g,'♠ ♥ ♣ ♦',0,1.6,-.45,1.3,.42,'#0f5a32','#fff')
}
