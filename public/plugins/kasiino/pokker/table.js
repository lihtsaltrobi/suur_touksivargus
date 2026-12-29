// B2070: poker at the casino's three tables (before it a room of its own on Vana-Viru): what lies on the felt, the bots in their chairs, the table's
// panel (panel.js) and keys. The server deals and plays (server/casino-poker.mjs); this page only asks and shows (seat.js).
import {T,sign,group,dispose} from '../../../art.js'
import {walkerSteps} from '../../../person-art.js'
import {camera,stats} from '../../../game.js'
import {toast} from '../../../hud.js'
import {SB,BB,BUY,LONE,pause as rest,empty,seatList,legal,hole,board,blinds,handName,validTable} from './rules.js'
import {mount,render,label,esc,num,netResult,handResult} from './panel.js'
import {addTable,rise} from '../seat.js'
import {chipPiles,click} from '../chip-art.js'
import {guestLook,poses} from '../people.js'

const BOTS=['Mati','Kati','Juku','Liisa','Peeter','Malle'],SUIT={s:'♠',h:'♥',d:'♦',c:'♣'},STREETS=['','','','Esimesed kolm kaarti','Neljas kaart','Viies kaart'],TOP=.937
let ui=null,busy=false,size=0,turnKey='',seen,intro=true,buy=0,log=[],prev=null
// A table the page cannot read is drawn empty.
const good=g=>validTable(g,true)?g:empty()
let my=null // the own number at the table; names: of every number seen
const names=new Map()
const known=t=>{for(const n in t.seats)names.set(t.seats[n].key,t.seats[n].name);my=t.seats[t.mine]?.key??null}
const nameOf=(g,s)=>{const id=g.seats[s]?.id??g.h?.p[s]?.id;return typeof id==='string'?BOTS[s]:names.get(id)||(s+1)+'. koht'}
// "Sina" for this player in the panel, the name otherwise.
const you=(g,s)=>my!=null&&(g.seats[s]?.id===my||g.h?.p[s]?.id===my)?'Sina':nameOf(g,s)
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
    const result=handResult(y,my)
    if(result)note(result)
    for(const [s,n] of Object.entries(y.end.win))note(say(b,+s,'võida',' <span class="gold">'+num(n)+' €</span>'+(y.end.show.length?' · '+handName([...hole(y,+s),...board(y)]).toLowerCase():'')))
  }
}

// ---- One's own seat.
const begin=t=>{known(t);ui=mount(command);busy=false;size=0;turnKey='';log=[];prev=t.g=good(t.g);seen=prev.h?.n;intro=true;buy=num(prev.seats[t.mine]?.s);note('<b>Sina</b> istud lauda · '+buy+' €')}
function end(t,answer){
  ui?.remove();ui=null
  const back=answer?.left?num(answer.back):0
  toast(!answer&&t.mine>=0&&!back?'Žetoonid otsas · E istu uuesti lauda':'Pokker · tulemus '+netResult(back,buy)+' · lauda '+buy+' € · laualt '+back+' €')
}
let own=null
async function play(kind){
  const t=own,g=t&&good(t.g),h=g?.h,mine=t?.mine
  if(busy||!h||h.st>3||h.turn!==mine)return
  const {sizes}=legal(g,mine)
  if(kind==='raise'&&!sizes.length)return toast('Tõsta ei saa')
  intro=false;busy=true;await t.ask({act:kind,...kind==='raise'&&{to:sizes[Math.min(size,sizes.length-1)]}});busy=false
}
// The panel's buttons run the same actions as the keys.
function command(c){
  if(c.startsWith('size')){size=+c.slice(4);return}
  ({leave:()=>rise(),call:()=>play('call'),fold:()=>play('fold'),raise:()=>play('raise')})[c]?.()
}
function key(t,k){
  own=t
  if(k==='KeyF')play('call')
  if(k==='KeyQ')play('fold')
  if(k==='KeyE')play('raise')
  if(k==='KeyT'){const g=good(t.g);if(g.h?.turn===t.mine&&g.h.st<4){const n=legal(g,t.mine).sizes.length;size=n?(size+1)%n:0}}
}
function tick(t,dt,now){
  own=t;known(t);const g=good(t.g),h=g.h,{mine}=t
  if(g!==prev){if(JSON.stringify(g)!==JSON.stringify(prev))events(prev,g);prev=g}
  if(h?.end&&h.n!==seen){seen=h.n;if(h.order.includes(mine))intro=false}
  const p=h?.p[mine],live=h&&h.st<4,st=g.seats[mine]
  if(live&&h.turn===mine){const tk=[h.n,h.st,h.cur].join();if(tk!==turnKey){turnKey=tk;size=0}}
  // When the next deal is due: after the result pause, or when bots join a lone player.
  const humans=seatList(g).filter(s=>typeof g.seats[s].id==='number'),robots=seatList(g).length-humans.length,pause=rest(h)
  const lone=st&&humans.length===1&&robots<2,wait=h?.end?Math.max(h.end.t+pause,lone?st.t+LONE:0):!h&&lone?st.t+LONE:0
  render(ui,{g,mine,playerId:my,now,size,name:s=>you(g,s),you:s=>you(g,s),money:stats.money,locked:!!document.pointerLockElement,intro,log,buy,wait,span:pause,bots:lone})
  ui.tick(now)
  if(live&&h.turn===mine)return 'Sinu kord · '+(legal(g,mine).toCall?'maksa, tõsta või loobu':'koputa, panusta või loobu')
  if(live&&p)return p.f?'Loobusid · oota jao lõppu':'Mõtleb '+nameOf(g,h.turn)
  if(live)return 'Jagu käib · mõtleb '+nameOf(g,h.turn)
  return h?.end?'Jagu on läbi':'Ootan mängijaid'
}
// One does not walk away from a hand one is still in; X does leave, and what is in the pot stays there.
const stay=t=>{const h=good(t.g).h,q=h&&h.st<4&&h.p[t.mine];return q&&!q.f?'Mängi jagu lõpuni või loobu · siis saad lauast tõusta':''}

// ---- What lies on one table, for everybody in the room.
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
// Sprites face every seat.
function sprite(view,map,x,y,z,width,height){
  const m=new T.Sprite(new T.SpriteMaterial({map}))
  m.userData.own=true;m.position.set(x,y,z);m.scale.set(width,height,1)
  view.add(m);return m
}
function flat(view,c,x,z,a,width=.26){
  const m=new T.Mesh(new T.PlaneGeometry(width,width*1.42),new T.MeshBasicMaterial({map:canvas(138,196,ctx=>card(ctx,c,0,0,138,196))}))
  m.userData.own=true;m.position.set(x,TOP,z);m.rotation.set(-Math.PI/2,0,a);view.add(m)
}

// B2080: a name plate that would lie behind a part of the panel is not drawn: the list of the players says the same.
const V=new T.Vector3()
let parts=[],measured=0
function behind(m){
  V.setFromMatrixPosition(m.matrixWorld).project(camera);const x=(V.x+1)/2*innerWidth,y=(1-V.y)/2*innerHeight
  const h=m.scale.y/Math.tan(camera.fov*Math.PI/360)/camera.position.distanceTo(m.position)*innerHeight/4,w=h*m.scale.x/m.scale.y
  return parts.some(r=>x+w>r.left&&x-w<r.right&&y+h>r.top&&y-h<r.bottom)
}
function plates(view,mine){
  if(mine&&performance.now()-measured>300){measured=performance.now();parts=[...document.querySelectorAll('#pk .panel,#pk .seats,.session,.logo')].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height)}
  for(const m of view.children)if(m.isSprite)m.visible=!mine||!behind(m)
}
function felt(place,root){
  const piles=chipPiles(root,150),bots=new Map();let view=group(root),shown='',jobs=[]
  // On the way from the middle of the table (0) to seat s (1).
  const at=(s,k,side=0)=>{const q=place.seats[s],x=q.x-place.x,z=q.z-place.z;return [place.x+x*k+Math.cos(q.a)*side,place.z+z*k-Math.sin(q.a)*side]}
  function draw(t,g){
    const h=g.h,{mine}=t,key=JSON.stringify([g,mine]);if(key===shown)return
    const money=h?.order.reduce((n,s)=>n+h.p[s].in,0)||0,had=view.userData.money;if(had!==undefined&&had!==money&&money)click(3)
    shown=key;dispose(view);view=group(root);view.userData.money=money;piles.begin()
    // The board lies in the five places drawn on the cloth (sheet.js), upright for the front seats.
    const a=place.a,cx=Math.cos(a),cz=-Math.sin(a)
    if(h)board(h).forEach((c,i)=>flat(view,c,place.x+(i-2)*.364*cx,place.z+(i-2)*.364*cz,a,.27))
    if(h&&h.st<4){const pot=h.order.reduce((n,s)=>n+h.p[s].in-h.p[s].bet,0);if(pot)piles.stack(place.x-Math.sin(a)*.36,.925,place.z-Math.cos(a)*.36,pot,{a,split:12})}
    for(let s=0;s<6;s++){
      const st=g.seats[s],q=h?.p[s],turn=place.seats[s].a;if(!st&&!q)continue
      if(st?.s){const [x,z]=at(s,.56,-.24);piles.stack(x,.925,z,st.s,{a:turn})}
      if(h?.st<4&&q?.bet){const [x,z]=at(s,.38);piles.stack(x,.925,z,q.bet,{a:turn,split:3})}
      const status=q&&h.st<4?q.f?'loobus':q.a?'kõik sees':q.bet?'panus '+q.bet+' €':'':h?.end?.win[s]?'võitis '+h.end.win[s]+' €':'',[x,z]=at(s,.74)
      if(s!==mine&&st)sprite(view,canvas(512,128,ctx=>{
        ctx.fillStyle=h?.turn===s&&h.st<4?'#ffca28':'#172233';ctx.fillRect(0,0,512,128)
        ctx.fillStyle=h?.turn===s&&h.st<4?'#172233':'#fff';ctx.font='900 46px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText((typeof st.id==='string'?BOTS[s]+' · ':'')+st.s+' €'+(status?' · '+status:''),256,68,480)
      }),x,1.13,z,.5,.125)
      if(h&&s===h.btn){const [bx,bz]=at(s,.6,.27);sign(view,'D',bx,.94,bz,.1,.1,'#ffffff','#172233').rotation.x=-Math.PI/2}
      if(!q||q.f)continue
      // Shown at the end, one's own always; the panel says whose hand is what.
      const open=s===mine||h.st===4&&h.end.show.includes(s);for(const d of [-1,1]){const [cx,cz]=at(s,.6,d*(open?.085:.07));flat(view,open?hole(h,s)[(d+1)/2]:null,cx,cz,turn-d*.06,open?.16:.125)}
    }
    piles.end()
  }
  // The bots are figures in the chairs, made a little in each picture.
  function sync(g){
    const want=new Set(seatList(g).filter(s=>typeof g.seats[s].id==='string'))
    for(const [s,b] of bots)if(!want.has(s)){dispose(b.root);b.root.removeFromParent();bots.delete(s)}
    for(const s of want)if(!bots.has(s)){
      const q=place.seats[s],b={root:group(root,q.x,-.12,q.z,q.a),f:null,s};bots.set(s,b)
      jobs.push((function*(){const f=yield* walkerSteps(b.root,s%4,guestLook(s*3+2));if(bots.get(s)!==b)return;f.traverse(e=>{if(e.isMesh)e.castShadow=e.receiveShadow=false});b.f=f})())
    }
  }
  let mine=false
  return {
    update(t){const g=good(t.g);mine=t.mine>=0;sync(g);draw(t,g)},
    tick(dt,now){plates(view,mine);const until=performance.now()+3;while(jobs.length&&performance.now()<until)if(jobs[0].next().done)jobs.shift();for(const b of bots.values())if(b.f)poses.sit(b.f.userData.joints,now/1000%10000,b.s*1.7)},
    free(){dispose(view);view.removeFromParent();piles.free();for(const b of bots.values()){dispose(b.root);b.root.removeFromParent()}bots.clear();jobs=[]}
  }
}
addTable('pokker',{alone:true,label:()=>'Istu pokkerilauda · '+BUY+' €',begin,end,tick,key,stay,felt,bots:t=>seatList(good(t.g)).filter(s=>typeof t.g.seats[s].id==='string')})
