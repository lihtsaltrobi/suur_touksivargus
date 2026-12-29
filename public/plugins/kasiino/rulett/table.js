// B2080: roulette at the casino's two tables: the wheel that turns, the ball, the chips on the cloth, the board of the last numbers (felt, for everybody in
// the room) and what a player at the table sees and does (panel.js, keys, camera). The server takes the bets and draws the number
// (server/casino-roulette.mjs); this page asks and shows. How the ball runs is in ball.js, worked out from the clock, so all see the same.
import {T} from '../../../art.js'
import {camera,net,onFrame,p,testApi,touch,ui as windows} from '../../../game.js'
import {layer} from '../../../pad-extras.js'
import {limits,pileOf,words} from '../../../casino-rules.js'
import {spots,spotOf,spotAt,next as onwards,nameOf,odds,back as backOf,calls,colourOf,cloth as C,values,BETS,LANDS,SHOW} from '../../../roulette-rules.js'
import {addTable,rise,guestsAt} from '../seat.js'
import {till} from '../till.js'
import {chipPiles,click} from '../chip-art.js'
import {cloth} from '../sheet.js'
import {tamm} from '../tamm.js'
import {wheel} from './wheel.js'
import {fall,ballAt,resting,wheelAt,idle,idleNumber,guestBets,mixed,TAU,PERIOD} from './ball.js'
import {voice,chime} from './sound.js'
import {mount,esc} from './panel.js'

const TOP=.922,WU=-1.68,ZERO=[34,C.h*1.5],MAX=limits.bet.rulett.max
// The players' colours by seat, and one quiet colour for the house's guests.
export const colours=[[0xe8a020,0xffffff,'kollane'],[0x2f7fd8,0xffffff,'sinine'],[0xd8455a,0xffffff,'roosa'],[0x2fae78,0xffffff,'roheline'],[0x8a55d0,0xffffff,'lilla'],[0xf4ecdc,0x3a5a8a,'valge']],GUEST=[0x8a7a66,0xc9b99c]
const css=s=>'#'+colours[s][0].toString(16).padStart(6,'0')
// From the drawing of the cloth to the table and back (metres; u along the table, v towards the players).
const U=x=>-.92+x/1024*3.04,V=y=>-.78+y/512*1.52,DX=u=>(u+.92)/3.04*1024,DY=v=>(v+.78)/1.52*512
const smooth=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)}
const cellOf=s=>s.kind==='number'?s.n[0]?[C.w,C.h]:[62,C.h*3-20]:s.kind==='column'?[C.w+10,C.h]:s.kind==='dozen'?[C.w*4,C.low]:s.kind==='even'?[C.w*2,C.low]:null
const tables=new Map() // place id -> its felt

// ---- What lies on one table.
function felt(place,root){
  root.position.set(place.x,0,place.z);root.rotation.y=place.a
  const index=+place.id.slice(-1)||1,phone=!!touch.on,wh=wheel(root,phone),piles=chipPiles(root,phone?170:260),sound=voice()
  wh.g.position.set(WU,.92,0)
  // The board of the last numbers beside the wheel.
  const board=document.createElement('canvas');board.width=230;board.height=460
  const picture=new T.CanvasTexture(board);picture.colorSpace=T.SRGBColorSpace;picture.anisotropy=8
  const card=new T.Mesh(new T.PlaneGeometry(.46,.92),new T.MeshBasicMaterial({map:picture,fog:false}));card.position.set(-2.62+Math.sin(.35)*.036,1.78,-.62+Math.cos(.35)*.036);card.rotation.y=.35;card.name='Viimased numbrid';card.userData.own=true;root.add(card)
  // Lit places of the cloth: what the hand is on (white), the number that won (gold).
  const light=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.4,depthWrite:false,fog:false}),44),M=new T.Matrix4(),K=new T.Color()
  light.frustumCulled=false;light.count=0;light.setColorAt(0,K.set(0xffffff));light.renderOrder=2;light.userData.own=true;root.add(light)
  let t=null,g=null,clock=0,run=null,was=0,shownBoard='',shownChips='',shownLight='',landed=null,opened=0,sharp=null,wrote=0
  const f={
    place,index,wh,pending:[],hand:null,run:()=>run,get clock(){return clock},get landed(){return landed},
    update(q){if(q.g.st==='open'&&(!g||g.n!==q.g.n||g.st!=='open'))opened=net.now();t=q;g=q.g;f.t=q},
    // The numbers that have fallen, oldest first; the one the ball still runs for is not among them.
    last(now){
      const real=g?.last||[],list=g?.st==='show'&&now<g.until-SHOW+LANDS?real.slice(0,-1):real,r=idle(index,g?.since||now),upTo=now<r.start+LANDS&&!g?.since?r.k-1:r.k
      return [...Array.from({length:Math.max(0,12-list.length)},(_,i,a)=>i).map((_,i,a)=>idleNumber(index,upTo-(a.length-1-i))),...list]
    },
    sharp(on){
      if(!on===!sharp)return
      if(!on){sharp.geometry.dispose();sharp.material.map.dispose();sharp.material.dispose();sharp.removeFromParent();sharp=null;return}
      const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d');x.scale(2,2);cloth(x,tamm.print.felt,tamm.print.line)
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;sharp=new T.Mesh(new T.PlaneGeometry(3.04,1.52).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map,fog:false,color:0xd8cdb8}));sharp.position.set(U(512),TOP+.0025,V(256));sharp.userData.own=true;sharp.renderOrder=1;root.add(sharp)
    },
    tick(dt,now){
      if(Math.abs(now-clock)>400)clock=now;else{clock+=dt*1000;clock+=(now-clock)*Math.min(1,dt*2)}
      // Which round the ball runs for: the players', else the table's own.
      const real=g?.st==='show'?{start:g.until-SHOW,n:g.r.n,seed:g.n}:null,free=!g||!g.since&&g.st==='open'
      const own=idle(index,free?clock:g.since),want=real||(!g?.last.length?{start:own.start,n:own.n,seed:own.k}:null)
      if(want&&(!run||run.start!==want.start||run.n!==want.n)){run=fall(want.start,want.n,want.seed);run.real=!!real;was=(clock-run.start)/1000}
      if(!want&&run&&!(run.real&&run.n===g.last.at(-1)))run=null // a round this page has not seen, in a tab that slept
      const s=run?(clock-run.start)/1000:99,n=run?.n??g?.last.at(-1),b=run?ballAt(run,clock):resting(n??0,clock)
      wh.rotor.rotation.y=wheelAt(clock);wh.ball.visible=b.on;wh.ball.position.set(Math.sin(b.a)*b.r,b.y,Math.cos(b.a)*b.r)
      wh.ball.rotation.set(b.speed?s*31:0,b.a,0)
      const under=b.r>.41?b.part==='track'?.1085:Math.max(.053,b.y-.02):.0252;wh.shade.visible=b.on;wh.shade.position.set(Math.sin(b.a)*b.r,under+.0012,Math.cos(b.a)*b.r)
      // What one hears of it, by the distance; at the table itself all of it.
      const [wx,wz]=world(place,WU,0),far=Math.hypot(p.x-wx,p.z-wz),loud=(seat?.f===f?1:.75/(1+(far/2.4)**2))*(far<14?1:0)
      if(loud>.02&&b.on&&b.speed&&s<run.t2)sound.roll(loud*(b.part==='down'?.7:1),b.speed);else sound.roll(0,0)
      if(run)for(const m of run.marks)if(m.s>was&&m.s<=s&&s-m.s<.3)sound.hit(m.kind,loud*m.v)
      was=s;landed=run&&s>=run.end?run.n:run?null:n??null
      wh.marker.visible=!!run&&s>run.end+.5&&s<SHOW/1000+(run.real?0:4);if(wh.marker.visible){const q=spotOf('n'+run.n),k=smooth((s-run.end-.5)/.35);wh.marker.position.set(U(q.u)-WU+(run.n?.045:0),TOP-.92+(1-k)*.22,V(q.v)-.06)}
      chips(s);lights(s)
      if((wrote-=dt)<0){wrote=.25;const list=f.last(now);const key=list.join();if(key!==shownBoard){shownBoard=key;writeBoard(list)}}
    },
    free(){tables.delete(place.id);sound.stop();f.sharp(false);piles.free();picture.dispose();card.geometry.dispose();card.material.dispose();light.dispose();light.geometry.dispose();light.material.dispose();wh.g.removeFromParent()}
  }
  // ---- Chips: the players' by their colours, the guests' in one. After the ball lies: the lost ones go to the dealer, the won ones are paid.
  function guests(s){
    const free=!g?.since&&(!g||g.st==='open'),list=[],sitting=guestsAt(place)
    let seed,part;if(free){const r=idle(index,clock),into=clock-r.start;seed=into<SHOW?r.k:r.k+1;part=into<SHOW?1:(into-SHOW)/(PERIOD-SHOW)}
    else{seed=mixed(index,g.n+7);part=g.st!=='open'?1:g.until?.3+.7*(1-(g.until-clock)/BETS):Math.min(.3,(clock-opened)/20000)}
    for(const i of sitting)if(!t?.seats[i])for(const b of guestBets(seed,i,spots))if(b.at<part)list.push({seat:-1-i,on:b.on,k:b.k})
    return list
  }
  function chips(s){
    const done=g?.st==='show'||!g?.since,after=run&&done?s-run.end-1.6:-1,k=smooth(after/.7),pay=smooth((after-.8)/.5),gone=run&&s>SHOW/1000
    const mine=t?.mine??-1,bets=g?g.bets.map(b=>({seat:b.seat,on:b.on,n:b.n})):[]
    if(g?.st==='open')for(const q of f.pending){const b=bets.find(b=>b.seat===mine&&b.on===q.on);if(b)b.n+=q.n;else bets.push({seat:mine,on:q.on,n:q.n})}
    for(const b of bets)b.k=Math.min(7,pileOf(b.n,1).length)
    const all=[...bets,...guests(s)],key=JSON.stringify([all,!gone&&after>0?[k.toFixed(2),pay.toFixed(2)]:0,g?.n,f.hand?.on,f.hand?.value,sharp?1:0]);if(key===shownChips)return
    const more=all.length>(f.laid||0)&&f.near;f.laid=all.length;shownChips=key;if(more&&g?.st==='open')click(1)
    piles.begin()
    const at=new Map();for(const b of all)at.set(b.on,[...(at.get(b.on)||[]),b])
    const size=sharp?1.15:1.35,y=TOP+(sharp?.004:.002)
    for(const [on,list] of at){
      const q=spotOf(on);if(!q)continue
      const won=run&&after>0&&!gone&&(g?.st==='show'||!g?.since)&&q.n.includes(run.n),lost=run&&after>0&&!gone&&!won&&(g?.st==='show'||!g?.since)
      list.sort((a,b)=>(b.seat===mine)-(a.seat===mine)||a.seat-b.seat).forEach((b,i)=>{
        const a=i?i*1.9+.6:0,r=i?.046:0;let u=U(q.u)+Math.cos(a)*r,v=V(q.v)+Math.sin(a)*r
        if(lost){if(k>=1)return;u+=(.1-u)*k;v+=(-.66-v)*k}
        const c=b.seat<0?GUEST:colours[b.seat];piles.pile(u,y,v,b.k,c[0],c[1],size,0)
        if(won&&pay>0){const m=Math.min(10,Math.max(1,Math.round(b.k*Math.min(4,odds(q))))),du=u+.085+(.2-u)*(1-pay),dv=v+(-.66-v)*(1-pay);piles.pile(du,y,dv,m,c[0],c[1],size,0)}
      })
    }
    // The chip in the hand, over the place.
    if(f.hand&&g?.st==='open'){const q=spotOf(f.hand.on),n=(at.get(f.hand.on)||[]).find(b=>b.seat===mine)?.k||0,c=colours[mine]||GUEST;piles.pile(U(q.u),y+.02+n*piles.height*size,V(q.v),1,c[0],c[1],size,3)}
    piles.end()
  }
  function lights(s){
    const list=[],won=run&&s>run.end&&s<SHOW/1000&&(g?.st==='show'||!g?.since)
    if(won)list.push([spotOf('n'+run.n),0xffca28])
    else if(f.hand&&g?.st==='open'){const q=spotOf(f.hand.on);for(const n of q.n)list.push([spotOf('n'+n),0xffffff]);if(cellOf(q)&&q.kind!=='number')list.push([q,0xffffff])}
    const key=list.map(([q])=>q.id).join()+!!won+!!sharp;if(key===shownLight)return;shownLight=key
    list.forEach(([q,c],i)=>{const zero=q.id==='n0',[w,h]=zero?[46,C.h*3-76]:cellOf(q);light.setMatrixAt(i,M.makeScale(w/1024*3.04-.02,1,h/512*1.52-.02).setPosition(U(q.u+(zero?9:0)),TOP+.0036,V(q.v)));light.setColorAt(i,K.set(c))})
    light.count=list.length;light.instanceMatrix.needsUpdate=true;light.instanceColor.needsUpdate=true
  }
  function writeBoard(list){
    const x=board.getContext('2d');x.fillStyle='#120d0a';x.fillRect(0,0,230,460);x.strokeStyle='#e8b050';x.lineWidth=6;x.strokeRect(5,5,220,450);x.textAlign='center';x.textBaseline='middle'
    x.fillStyle='#e8b050';x.font='700 24px Fredoka, Nunito, sans-serif';x.fillText('VIIMASED',115,30)
    list.slice().reverse().slice(0,7).forEach((n,i)=>{
      const c=colourOf(n),px=c==='punane'?62:c==='must'?168:115,big=!i,y=big?88:154+(i-1)*52;if(big){x.fillStyle=c==='punane'?'#c4242c':c==='must'?'#2a2c36':'#17824c';x.fillRect(14,52,202,72)}
      x.fillStyle=big?'#fff':c==='punane'?'#ff5a5f':c==='must'?'#f2ead8':'#4ee08e';x.font='800 '+(big?68:48)+'px Fredoka, Nunito, sans-serif';x.fillText(n,big?115:px,y+2)
    });picture.needsUpdate=true
  }
  tables.set(place.id,f);return f
}
const world=(q,u,v)=>[q.x+u*Math.cos(q.a)+v*Math.sin(q.a),q.z-u*Math.sin(q.a)+v*Math.cos(q.a)]

// ---- One's own seat. seat: {f, t, ui, value (of the chip), at (the place the hand is on), laid: [what was laid, in order]}.
let seat=null
const memory={bets:null,value:5} // the last round's bets, for the next round and the next table
const mineIn=t=>t.g.bets.filter(b=>b.seat===t.mine&&b.key===t.seats[t.mine]?.key)
const sum=l=>l.reduce((n,b)=>n+b.n,0),open=t=>t.g.st==='open'&&(!t.g.until||net.now()<t.g.until)
function begin(t){
  const f=tables.get(t.id);seat={f,t,ui:mount({command,point}),value:memory.value,at:null,laid:[],held:null,wait:0,look:0,n:t.g.n,before:till.n,box:null,boxAt:0,rang:0,told:0}
  f.near=true;f.sharp(true)
}
function end(){if(!seat)return;seat.ui.remove();seat.f.sharp(false);seat.f.near=false;seat.f.hand=null;seat.f.pending=[];seat=null;till.veil=null}
const show=()=>{const {f,at,value}=seat;f.hand=at&&open(seat.t)?{on:at.id,value}:null}
async function lay(){
  const {t,at,f,value}=seat,me=seat;if(!at)return
  if(!open(t))return note(t.g.st==='show'?'Kuul veereb · uued panused pärast tulemust':words('shut'))
  const have=(mineIn(t).find(b=>b.on===at.id)?.n||0)+sum(f.pending.filter(b=>b.on===at.id)),n=Math.min(value,MAX-have)
  if(n<=0)return note('Ühel kohal on kuni '+MAX+' €')
  const q={on:at.id,n};f.pending.push(q);const r=await t.ask({bet:q});f.pending=f.pending.filter(b=>b!==q);if(r.ok&&me===seat)seat.laid.push(q)
}
async function takeBack(on){
  const {t}=seat,mine=mineIn(t);if(!mine.length||!open(t))return
  let q=null;while(!on&&seat.laid.length&&!q){const l=seat.laid.pop(),b=mine.find(b=>b.on===l.on);if(b)q={on:l.on,n:Math.min(l.n,b.n)}}
  if(on){const i=seat.laid.findLastIndex(l=>l.on===on),b=mine.find(b=>b.on===on);if(!b)return;q={on,n:Math.min(b.n,i<0?b.n:seat.laid[i].n)};if(i>=0)seat.laid.splice(i,1)}
  q??={on:mine.at(-1).on,n:mine.at(-1).n};await t.ask({back:q})
}
// A short word in the line at the top, where nothing is covered.
const note=text=>{seat.note=text;seat.noteTo=net.now()+2600}
const command=c=>{
  if(!seat)return
  const {t}=seat
  if(c.startsWith('chip'))seat.value=memory.value=values[+c[4]]
  else if(c==='next')seat.value=memory.value=values[(values.indexOf(seat.value)+1)%values.length]
  else if(c==='lay')lay()
  else if(c==='back')takeBack()
  else if(c==='clear'){if(mineIn(t).length&&open(t)){seat.laid=[];t.ask({clear:true})}}
  else if(c==='main'){
    if(!open(t))return
    if(mineIn(t).length)t.ask({ready:true})
    else if(memory.bets){const me=seat,bets=memory.bets;t.ask({bets}).then(r=>{if(r.ok&&me===seat)seat.laid=bets.slice()})}
    else note('Pane enne žetoon lauale')
  }
  else if(c==='leave')rise()
  show()
}
// The mouse or the finger at x,y of the screen.
const ray=new T.Raycaster(),at2=new T.Vector2(),flat=new T.Plane(new T.Vector3(0,1,0),-TOP),hit=new T.Vector3()
function spotUnder(x,y){
  const q=seat.f.place;ray.setFromCamera(at2.set(x/innerWidth*2-1,1-y/innerHeight*2),camera);if(!ray.ray.intersectPlane(flat,hit))return null
  const dx=hit.x-q.x,dz=hit.z-q.z,c=Math.cos(q.a),s=Math.sin(q.a);return spotAt(DX(dx*c-dz*s),DY(dx*s+dz*c))
}
function point(what,x,y){
  if(!seat)return
  if(what==='off'){seat.at=null;return show()}
  const q=seat.look<.05?spotUnder(x,y):null;seat.at=q;show()
  if(q&&what==='lay')lay();if(q&&what==='back')takeBack(q.id)
}
// Keys: the arrows go from place to place as one sees them.
const ways={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]}
const does={KeyE:'lay',Space:'lay',Enter:'lay',KeyT:'next',KeyQ:'back',KeyC:'clear',KeyF:'main',Digit1:'chip0',Digit2:'chip1',Digit3:'chip2',Digit4:'chip3'}
const upright=()=>camera.aspect<1
function go([x,y]){
  if(upright())[x,y]=[y,-x] // the far end of the cloth is at the bottom
  seat.at=seat.at?onwards(seat.at,x,y):spotOf('n17');show()
}
function key(t,code){
  if(!seat)return
  if(ways[code]){seat.held=code;seat.wait=.36;go(ways[code]);return true}
  if(does[code]){if(does[code]==='lay'&&!seat.at){seat.at=spotOf('n17');show()}else command(does[code]);return true}
}
globalThis.addEventListener?.('keyup',e=>{if(seat?.held===e.code)seat.held=null})
layer('rulett',{on:()=>!!seat&&!windows.modal,walks:true})

function tick(t,dt,now){
  if(!seat)return
  seat.t=t;const {f,ui}=seat,{g}=t,mine=mineIn(t),start=g.st==='show'?g.until-SHOW:0,s=start?(f.clock-start)/1000:-1,falling=s>=0&&s*1000<LANDS,key=t.seats[t.mine]?.key,left=g.until?(g.until-now)/1000:0
  if(seat.held&&(seat.wait-=dt)<0){seat.wait=.1;go(ways[seat.held])}
  if(g.n!==seat.n){seat.n=g.n;seat.laid=[]}
  if(g.st==='open')seat.before=till.n
  else if(seat.told!==g.n){seat.told=g.n;if(mine.length){memory.bets=mine.map(b=>({on:b.on,n:b.n}));if(falling)till.veil={n:seat.before,until:start+LANDS}}if(falling)chime(true);seat.at=null;show()}
  if(g.st==='open'&&left>0&&left<4&&seat.rang!==Math.ceil(left)){seat.rang=Math.ceil(left);chime(false)}
  // The camera goes to the wheel for the ball and comes back for the chips.
  const to=s>=.1&&s*1000<LANDS+1500?1:0;seat.look+=Math.sign(to-seat.look)*Math.min(Math.abs(to-seat.look),dt/1.15);ui.cloth.classList.toggle('shut',!open(t))
  const bet=sum(mine),won=g.won?.[key]||0,ready=g.ready.includes(key),others=Object.entries(t.seats).filter(([n])=>+n!==t.mine)
  let say
  if(falling)say='Panused on kinni · <b>kuul veereb</b>'
  else if(start){say='Krupjee: <b>'+esc(calls(g.r.n))+'</b>';if(bet)say+='<br>'+(won>bet?'<span class="won">Võitsid '+(won-bet)+' €</span> · tagasi '+won+' €':won?'Tagasi '+won+' € · kaotus '+(bet-won)+' €':'Seekord läks majale '+bet+' €')}
  else if(!g.until)say='Pane žetoonid lauale'+(others.length?'':' · <b>kuul ootab sind</b>')
  else{const n=Math.max(0,Math.ceil(left));say=(n<=5?'<span class="hot">Viimased panused</span>':'Panused avatud')+' · <b>'+n+' s</b>'}
  if(seat.note&&now<seat.noteTo&&!falling)say=esc(seat.note)
  ui.put('.say span',say);ui.bar(g.st==='open'&&g.until?Math.max(0,Math.min(1,left*1000/BETS)):0,left<5)
  ui.last(f.last(now))
  ui.put('.who',Object.entries(t.seats).map(([n,q])=>{const b=sum(g.bets.filter(b=>b.key===q.key)),w=!falling&&g.won?.[q.key];return '<span><i style="background:'+css(n)+'"></i>'+(+n===t.mine?'Sina':esc(q.name))+(w?' <b class="won">+'+w+' €</b>':b?' <small>'+b+' €</small>':'')+'</span>'}).join(''))
  const at=seat.at,on=at&&mine.find(b=>b.on===at.id)?.n
  ui.put('.spot b',at?nameOf(at):bet?'Laual '+bet+' €':'Vali koht laual')
  ui.put('.spot span',at?'1 € võidab '+odds(at)+' €'+(on?' · sinu '+on+' € toob <b>'+on*backOf(at)+' €</b>':''):(n=>'Žetoone '+n+' €'+(n||bet?'':' · kassa on fuajees'))(till.veil&&now<till.veil.until?till.veil.n:till.n))
  ui.chips(seat.value,Math.max(1,till.n))
  const can=open(t);ui.buttons([['back','Q','Võta tagasi',!can||!mine.length],['clear','C','Tühjenda',!can||!mine.length],['main','F',!mine.length&&can||start?'Korda panust':ready?'Ootan teisi':'Keeruta',!can||ready||!mine.length&&!memory.bets,true],['leave','X','Tõuse']])
  // The free part of the screen is measured now and then; the amounts of one's own chips lie on them.
  if((seat.boxAt-=dt)<0||seat.w!==innerWidth||seat.h!==innerHeight){seat.boxAt=.4;seat.w=innerWidth;seat.h=innerHeight;const b=ui.free();if(!seat.box||Math.abs(b.t-seat.box.t)>3||Math.abs(b.b-seat.box.b)>3||b.r!==seat.box.r)seat.box=b}
  const marks=[];if(seat.look<.02&&!falling)for(const b of [...mine,...f.pending.filter(q=>!mine.some(b=>b.on===q.on))]){
    const q=spotOf(b.on),wins=start&&q.n.includes(g.r.n);if(s*1000>LANDS+1600&&!wins)continue
    const n=b.n+(mine.includes(b)?sum(f.pending.filter(q=>q.on===b.on)):0),[x,z]=world(f.place,U(q.u),V(q.v));hit.set(x,TOP+Math.min(7,pileOf(n,1).length)*.0145+.004,z).project(camera)
    marks.push({x:(hit.x+1)/2*innerWidth,y:(1-hit.y)/2*innerHeight,back:css(t.mine),ink:t.mine===5?'#172233':'#fff',text:String(wins&&s*1000>LANDS+2500?n*backOf(q):n),won:wins})
  }
  ui.marks(marks)
  return 'Rulett'
}

// ---- The camera: fits what is to be seen into the free part of the screen, whatever the screen.
const F=new T.Vector3(),RIGHT=new T.Vector3(),UPW=new T.Vector3(),basis=new T.Matrix4(),v3=new T.Vector3()
const poses=[{pos:new T.Vector3(),q:new T.Quaternion()},{pos:new T.Vector3(),q:new T.Quaternion()}]
// points: [u,y,v…] on the table; turn: which way one looks along it (0: from the players' side, 1: from the far end to the wheel); down: how steeply.
function fit(out,place,points,turn,down,box){
  const [ax,az]=[-Math.sin(turn),-Math.cos(turn)],[wx,wz]=[ax*Math.cos(place.a)+az*Math.sin(place.a),-ax*Math.sin(place.a)+az*Math.cos(place.a)]
  F.set(wx*Math.cos(down),-Math.sin(down),wz*Math.cos(down)).normalize();RIGHT.set(-wz,0,wx).normalize();UPW.crossVectors(RIGHT,F)
  basis.makeBasis(RIGHT,UPW,v3.copy(F).negate());out.q.setFromRotationMatrix(basis)
  const th=Math.tan(camera.fov*Math.PI/360),tw=th*camera.aspect,W=innerWidth,H=innerHeight,L=box.l/W*2-1,R=box.r/W*2-1,TT=1-box.t/H*2,B=1-box.b/H*2
  let d=3;const [cx,cz]=world(place,points[0][0],points[0][2]);out.pos.set(cx,points[0][1],cz).addScaledVector(F,-d)
  for(let i=0;i<14;i++){
    let x0=9,x1=-9,y0=9,y1=-9,mid=0
    for(const [u,y,v] of points){const [x,z]=world(place,u,v);v3.set(x,y,z).sub(out.pos);const far=Math.max(.05,v3.dot(F)),a=v3.dot(RIGHT)/far/tw,b=v3.dot(UPW)/far/th;x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b);mid+=far/points.length}
    out.pos.addScaledVector(RIGHT,((x0+x1)/2-(L+R)/2)*mid*tw).addScaledVector(UPW,((y0+y1)/2-(B+TT)/2)*mid*th)
    out.pos.addScaledVector(F,mid*(1-Math.max((x1-x0)/(R-L),(y1-y0)/(TT-B))))
  }
}
const cornersOf=[[44,66],[968,66],[968,456],[44,456]].map(([x,y])=>[U(x),TOP,V(y)])
const ring=r=>Array.from({length:12},(_,i)=>[WU+Math.sin(i/12*TAU)*r,TOP+.1,Math.cos(i/12*TAU)*r])
let clip=0
// The lamps over the table (hall.js) hang between a high eye and the cloth: the picture begins under them.
function under(camera,place,points){
  F.set(0,0,-1).applyQuaternion(camera.quaternion);const deep=(u,y,v)=>{const [x,z]=world(place,u,v);return v3.set(x,y,z).sub(camera.position).dot(F)}
  let near=.8,most=99;for(const q of points)most=Math.min(most,deep(...q));for(const u of [-1,0,1])near=Math.max(near,deep(u,2.72,0)+.12)
  return Math.min(near,most-.25)
}
function view(t,camera,k){
  if(!seat?.box)return false
  const {f,box}=seat,tall=upright(),run=f.run(),s=run?.real?(f.clock-run.start)/1000:0
  fit(poses[0],f.place,cornersOf,tall?Math.PI/2:0,tall?1.52:1.13,box)
  const e=smooth(seat.look)
  if(e>0){
    // Closer while the ball falls into the pockets.
    const close=run?smooth((s-run.t1+.8)/2.2):0;fit(poses[1],f.place,ring(.8-.25*close),tall?Math.PI/2:.12,tall?.98:.86-.06*close,box)
    poses[0].pos.lerp(poses[1].pos,e);poses[0].q.slerp(poses[1].q,e)
  }
  camera.position.lerp(poses[0].pos,k);camera.quaternion.slerp(poses[0].q,k)
  clip=k*under(camera,f.place,e>.5?ring(.8):cornersOf);return true
}
onFrame(597,()=>{if(seat&&clip>.3){camera.near=clip;camera.updateProjectionMatrix()}})
addTable('rulett',{label:()=>'Istu · Rulett',begin,end,tick,key,hands:true,always:true,felt,view})
testApi({rulett:{tables,get seat(){return seat},spots,spotOf,
  // Where a place of the cloth is on the screen now, px.
  xy(id){const q=spotOf(id),[x,z]=world(seat.f.place,U(q.u),V(q.v));hit.set(x,TOP,z).project(camera);return [(hit.x+1)/2*innerWidth,(1-hit.y)/2*innerHeight]}}})
