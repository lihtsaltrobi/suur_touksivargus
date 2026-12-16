import {T,box,cyl,sign,person,group,dispose,ink} from '../../art.js'
import {solid} from '../../city.js'
import {BB,BUY,TURN,empty,seatList,free,sit,start,act,leave,timeout,legal,hole,board,rank,shuffle,botMove} from './rules.js'
export const manifest={name:'Pokker',at:[10.5,-22],color:0x1fa35a,peaceful:true}
// Seats ring the table. A seated player stands at the ring facing the centre, so p.a is the seat angle.
const RING=2.65,BOTS=['Mati','Kati','Juku','Liisa','Peeter','Malle'],SUIT={s:'♠',h:'♥',d:'♦',c:'♣'}
const angle=s=>s*Math.PI/3
const spot=(s,r=RING)=>[Math.sin(angle(s))*r,Math.cos(angle(s))*r]
const label=c=>(c[0]==='T'?'10':c[0])+SUIT[c[1]]
let w,view,shown,bots,seated,busy,pending,size,turnKey,seen,lastSeen,nextDrive,auto,myId
const mySeat=g=>seatList(g).find(s=>g.seats[s].id===w.net.id)??-1
const nameOf=(g,s)=>{const id=g.seats[s]?.id??g.h?.p[s]?.id;return typeof id==='string'?BOTS[s]+' (bot)':id==null?'Seat '+(s+1):w.name(id)}
export function enter(world){
  w=world;shown='';bots=new Map();seated=busy=false;pending=0;size=0;turnKey='';seen=w.state.g?.h?.n;lastSeen=new Map();nextDrive=0;auto=4
  box(w.root,0x4b3328,0,-.12,0,17,.24,17)
  cyl(w.root,0x7b2a36,0,.01,0,9.6,.02,9.6)
  for(const d of [-1,1]){w.wall(0,d*8.25,17,.5,4.5,0x2b4a3d);w.wall(d*8.25,0,.5,17,4.5,0x2b4a3d)}
  sign(w.root,'POKKER',0,3.2,-7.99,4.6,1,'#123a2b','#ffd76a')
  sign(w.root,'Blinds €5 / €10 · buy-in €100',0,2.3,-7.99,4.6,.42,'#123a2b','#fff6dc')
  cyl(w.root,0x4a2c1c,0,.42,0,.8,.84,.8)
  cyl(w.root,0x6b3d22,0,.88,0,4.1,.12,4.1)
  cyl(w.root,0x1d7a46,0,.945,0,3.7,.03,3.7)
  cyl(w.root,ink,0,4.2,0,.05,.6,.05)
  cyl(w.root,0xffd98a,0,3.85,0,1.3,.22,1.3)
  for(let s=0;s<6;s++){const [x,z]=spot(s);cyl(w.root,0x2f6b4b,x,.03,z,1,.02,1)}
  // Square footprint inside the round table: half-diagonal 2.4 m, clear of the 2.65 m seat ring.
  w.solids.push(solid(0,0,3.4,3.4,.95))
  view=group(w.root)
  w.warp(0,6.4,0)
}
function done(){busy=false;pending=0}
function sitDown(quiet){
  const g=w.state.g||empty(),chips=Math.min(BUY,w.stats.money),seat=free(g)[0]
  if(busy||seated||mySeat(g)>=0)return
  if(chips<BB||seat==null){auto=0;return quiet||w.toast(chips<BB?'Need €'+BB+' to sit down':'The table is full')}
  busy=true
  w.change({g:sit(g,seat,w.net.id,chips,w.now())},()=>{
    done();seated=true;auto=0;myId=w.net.id;w.stats.money-=chips
    const [x,z]=spot(seat);w.warp(x,z,angle(seat))
    w.toast('Bought in · €'+chips)
  },done)
}
// Retry against the newest table after a revision conflict, as long as it is still this player's turn.
function play(kind,tries=4){
  const g=w.state.g,h=g?.h,mine=g?mySeat(g):-1
  if(busy||!h||h.st>3||h.turn!==mine)return
  const L=legal(g,mine)
  if(kind==='raise'&&!L.sizes.length)return w.toast('Cannot raise')
  const next=act(g,mine,kind,L.sizes[Math.min(size,L.sizes.length-1)],w.now())
  if(!next)return
  busy=true;pending=Math.max(0,g.seats[mine].s-(next.seats[mine]?.s||0))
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
    if(typeof g.seats[h.turn]?.id==='string'){if(now>h.at+1200+grace)next=act(g,h.turn,...botMove(g,h.turn),now)}
    else if(timeout(g,now-grace))next=timeout(g,now)
  }
  if(!next&&(!h||h.st===4&&now>h.end.t+grace+(h.end.show.length?6000:3500)))next=deal(g,now)
  if(!next)return
  busy=true;nextDrive=now+150
  w.change({g:next},done,done)
}
// Between hands: busted seats stand up, bots join a lone player after 4 s and leave when a second human sits.
function deal(g,now){
  const t=JSON.parse(JSON.stringify(g))
  for(const s of seatList(t))if(t.seats[s].s<=0)delete t.seats[s]
  const humans=seatList(t).filter(s=>typeof t.seats[s].id==='number'),robots=seatList(t).filter(s=>typeof t.seats[s].id==='string')
  if(humans.length!==1)for(const s of robots)delete t.seats[s]
  else if(robots.length<2&&now-t.seats[humans[0]].t>4000){
    for(const s of free(t).slice(0,2-robots.length))t.seats[s]={id:'b'+s,s:BUY,t:now}
  }
  return start(t,shuffle(),now)||(JSON.stringify(t)===JSON.stringify(g)?null:t)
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
function draw(g,mine){
  const h=g.h,key=JSON.stringify([g,mine])
  if(key===shown)return
  shown=key;dispose(view);view=group(w.root)
  const pot=h&&h.st<4?h.order.reduce((n,s)=>n+h.p[s].in,0):0
  // The board floats above head height so the player's own character never hides it.
  if(h)sprite(cards(board(h),h.st<4?'Pot €'+pot:'Hand '+h.n,{slots:5,bg:'#0d2a1fdd'}),0,2.75,0,2.5,.93)
  for(let s=0;s<6;s++){
    const st=g.seats[s],p=h?.p[s],[x,z]=spot(s,1.45)
    if(!st&&!p)continue
    const status=p&&h.st<4?p.f?'Fold':p.a?'All-in':p.bet?'Bet €'+p.bet:'':h?.end?.win[s]?'Won €'+h.end.win[s]:''
    if(s!==mine&&st)sprite(canvas(512,128,ctx=>{
      ctx.fillStyle=h?.turn===s?'#ffd24b':'#132233e6';ctx.beginPath();ctx.roundRect(0,0,512,128,64);ctx.fill()
      ctx.fillStyle=h?.turn===s?'#132233':'#fff';ctx.font='900 50px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillText('€'+st.s+(status?' · '+status:''),256,68,470)
    }),x,1.12,z,1.1,.275)
    if(h&&s===h.btn){
      const [bx,bz]=spot(s+.4,1.25)
      sign(view,'D',bx,.97,bz,.26,.26,'#ffffff','#111a28').rotation.x=-Math.PI/2
    }
    if(!p||p.f)continue
    if(h.st===4&&h.end.show.includes(s)){
      const [cx,cz]=spot(s,s===mine?1.7:1.2)
      sprite(cards(hole(h,s),rank([...hole(h,s),...board(h)]).name,{bg:'#132233e6'}),cx,s===mine?1.3:1.75,cz,.95,.86,s===mine)
    }else if(s===mine){
      const [cx,cz]=spot(s,1.7)
      sprite(cards(hole(h,s)),cx,1.3,cz,.95,.66,true)
    }else for(const d of [-1,1]){
      // Other players' cards stay face down on the felt until showdown.
      const [cx,cz]=spot(s+d*.07,1.25)
      const m=new T.Mesh(new T.PlaneGeometry(.26,.37),new T.MeshBasicMaterial({map:canvas(138,196,ctx=>card(ctx,null,0,0,138,196))}))
      m.userData.own=true;m.position.set(cx,.965,cz);m.rotation.set(-Math.PI/2,0,angle(s));view.add(m)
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
      sign(o,BOTS[s]+' · bot',0,2.62,0,1.7,.5,'#122c43','#75ffec',true)
      bots.set(s,o)
    }
    bots.get(s).userData.animate(w.now()/1000,false)
  }
}
export function tick(){
  const now=w.now(),g=w.state.g||empty(),h=g.h,mine=mySeat(g)
  for(const id of w.members)lastSeen.set(id,now)
  // A seat left over from an earlier visit was paid out when that visit ended, so it is freed without paying again.
  if(mine>=0&&!seated&&!busy){busy=true;w.change({g:leave(g,mine,now)},done,done)}
  const old=seated&&myId!==w.net.id?seatList(g).find(s=>g.seats[s].id===myId):undefined
  if(old!=null&&!busy){
    // A reconnect brings a new player ID: move the seat over before the dealer frees it.
    const next=JSON.parse(JSON.stringify(g)),id=w.net.id
    next.seats[old].id=id
    if(next.h?.p[old]?.id===myId)next.h.p[old].id=id
    busy=true;w.change({g:next},()=>{done();myId=id},done)
  }else if(mine<0&&seated&&!busy){seated=false;w.toast('Out of chips · E to buy in again')}
  if(auto&&mine<0&&!busy){auto--;sitDown(true)}
  if(seated&&mine>=0){const [x,z]=spot(mine);w.p.x=x;w.p.z=z}
  if(w.net.online&&!busy&&now>nextDrive)drive(g,now,w.members.indexOf(w.net.id)*2500)
  if(h?.end&&h.n!==seen){
    seen=h.n
    w.toast(Object.entries(h.end.win).map(([s,x])=>nameOf(g,+s)+' wins €'+x+(h.end.show.length?' · '+rank([...hole(h,+s),...board(h)]).name:'')).join(' · ')||'Hand over')
  }
  syncBots(g);draw(g,mine)
  const parts=[],p=h?.p[mine],live=h&&h.st<4
  if(live){
    const left=Math.max(0,Math.ceil((h.at+TURN-now)/1000))
    parts.push((h.turn===mine?'Your turn':nameOf(g,h.turn)+' to act')+' '+left+'s','Pot €'+h.order.reduce((n,s)=>n+h.p[s].in,0))
  }else parts.push(mine>=0?'Next hand soon':'Pokker')
  if(mine>=0){
    parts.push('Stack €'+g.seats[mine].s)
    if(p&&h.st<4&&!p.f)parts.push('Cards '+hole(h,mine).map(label).join(' '))
  }
  if(live&&h.turn===mine){
    const L=legal(g,mine),tk=[h.n,h.st,h.cur].join()
    if(tk!==turnKey){turnKey=tk;size=0}
    const raise=L.sizes[Math.min(size,L.sizes.length-1)]
    parts.push(L.toCall?'To call €'+L.toCall:'Nothing to call')
    w.prompt('F',L.toCall?'Call €'+L.toCall:'Check',()=>play('call'))
    parts.push('F '+(L.toCall?'call':'check'),...L.sizes.length?['E raise to €'+raise+(L.sizes.length>1?' (T size)':'')]:[],'Q fold')
  }else if(mine>=0&&live&&!h.order.includes(mine))parts.push('Waiting for the next hand')
  else if(mine<0&&!busy){
    w.prompt('E','Sit down · €'+Math.min(BUY,w.stats.money),sitDown)
  }
  parts.push('X leave')
  return parts.join(' · ')
}
// Leaving cashes out the chips behind. Chips already bet stay in the pot. Pending action chips are held back in case it lands.
export function exit(){
  const g=w.state.g,mine=g?mySeat(g):-1
  if(seated&&mine>=0){
    w.stats.money+=Math.max(0,g.seats[mine].s-pending)
    w.change({g:leave(g,mine,w.now())})
  }
  w=view=bots=lastSeen=null
}
