// B1944: the points flight from Patkuli on the page (glider-course-rules.js): the choice at the rental box, the rings, the
// rising air, the gust and the mark, the strip at the top while flying, the result card, and E for the next flight at
// once. The server judges the flight (server/glider-course.mjs); the page only shows at once what it will find.
import {T,group,sign,dispose} from './art.js'
import {toast} from './hud.js'
import {earned} from './earn.js'
import * as sound from './sound.js'
import {G,onSetup,onFrame,onPrompt,ask,testApi,p,w,ui,net,town,stats,outside,floor,down,seldom} from './game.js'
import {fee,spots} from './glider-rules.js'
import {flight,launch,free,high} from './glider.js'
import * as R from './glider-course-rules.js'
import {show as onScreen} from './screen.js'

const orange=0xff8a1f,violet=0xc04dff,touch=()=>document.body.classList.contains('touch')
let mine=null,asked=0,ended=null,conn=null
const send=()=>{
  if(!net.online)return toast('Levi pole')
  if(performance.now()<asked)return
  asked=performance.now()+1500;net.send({glider:{go:true}})
}

// ---- What hangs in the air: one mesh a ring, one for each kind of arrow, all unlit so that the night does not hide them.
// Solid, with depth, so that TAA keeps their edges whole.
const plain=o=>new T.MeshBasicMaterial({side:T.DoubleSide,...o})
// A ring in stripes of its colour and white.
function hoop(r,colour){
  const g=new T.TorusGeometry(r,.2,8,48),n=g.attributes.position.count,c=new Float32Array(n*3),a=new T.Color(colour)
  for(let i=0;i<n;i++)(Math.floor(i%49/4)%2?a:new T.Color(0xffffff)).toArray(c,i*3)
  g.setAttribute('color',new T.BufferAttribute(c,3));return g
}
// A bent arrow in two crossed planes, pointing up, or along -z.
function arrow(flat){
  const v=[],bar=(ax,ay,bx,by)=>{for(const [k,l] of [[1,0],[0,1]])for(const [x,y] of [[ax,ay],[bx,by],[bx,by-.45],[ax,ay],[bx,by-.45],[ax,ay-.45]])v.push(x*k,y,x*l)}
  bar(-.75,0,0,.7);bar(0,.7,.75,0)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));if(flat)g.rotateX(-Math.PI/2)
  return g
}
let air=null
function build(){
  const g=group(outside),rings=[]
  for(const [i,ways] of R.gates.entries())for(const q of ways){
    const m=new T.Mesh(hoop(q.r,q.hard?violet:orange),plain({vertexColors:true}))
    m.position.set(q.x,q.y,q.z);m.rotation.y=Math.atan2(q.nx,q.nz);m.userData.tileGeometry=true;g.add(m)
    const tag=sign(g,'+'+q.points,q.x,q.y+q.r+1.3,q.z,2.6,1,q.hard?'#8a2be2':'#d9640a','#ffffff',true)
    rings.push({m,q,gate:i,tag})
  }
  const flock=(geo,colour,n)=>{const m=new T.InstancedMesh(geo,plain({color:colour}),n);m.frustumCulled=false;m.userData.tileGeometry=true;g.add(m);return m}
  const up=flock(arrow(false),0xfff3b0,44),side=flock(arrow(true),0x8fe3ff,30)
  sign(g,'TÕUSEV ÕHK',R.column.x,R.column.top+1,R.column.z,8,1.7,'#7a5a00','#ffffff',true)
  sign(g,'TUULEIIL',(R.gust.x0+R.gust.x1)/2,29,R.gust.z1-4,8,1.9,'#0b5f86','#ffffff',true)
  // Over the mark a thin post of light, to be found from far.
  const post=new T.Mesh(new T.CylinderGeometry(.35,.35,30,8,1,true),plain({color:orange,transparent:true,opacity:.4,depthWrite:false}));post.position.set(R.mark.x,R.mark.y+17,R.mark.z);post.userData.tileGeometry=true;g.add(post)
  return {g,rings,up,side,post}
}
const matrix=new T.Matrix4(),bit=(i,k)=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
function blow(t){
  const {column:c,gust:q}=R
  for(let i=0;i<air.up.count;i++){
    const u=(bit(i,1)+t*(c.up+1)/c.top)%1,a=bit(i,2)*6.283+u*2.5,d=c.r*(.2+.8*bit(i,3)),s=.6+.9*Math.sin(u*Math.PI)
    air.up.setMatrixAt(i,matrix.makeRotationY(a).scale(scale.set(s,s,s)).setPosition(c.x+Math.cos(a)*d,-1+u*c.top,c.z+Math.sin(a)*d))
  }
  for(let i=0;i<air.side.count;i++){
    const u=(bit(i,4)+t*.32)%1,s=.5+.8*Math.sin(u*Math.PI)
    air.side.setMatrixAt(i,matrix.makeScale(s,s,s*1.6).setPosition(q.x0+1+(q.x1-q.x0-2)*bit(i,5),6+22*bit(i,6),q.z1+(q.z0-q.z1)*u))
  }
  air.up.instanceMatrix.needsUpdate=air.side.instanceMatrix.needsUpdate=true
}
const scale=new T.Vector3()
function show(on,dt){
  if(!on){if(air){dispose(air.g);for(const o of [...air.rings.map(r=>r.m),air.up,air.side,air.post])o.material.dispose();air=null}return}
  air??=build()
  const t=performance.now()/1000,run=mine?.run
  blow(t)
  for(const r of air.rings){
    const done=run&&r.gate<run.next,next=run&&r.gate===run.next,hit=done&&run.ways[r.gate]===r.q.k,m=r.m.material
    r.tag.visible=!done
    // One flown through shoots open and is gone, a missed one goes grey; those behind the next are darker.
    if(done)r.left=(r.left??.35)-dt;else r.left=null
    r.m.visible=!done||r.left>0
    r.m.scale.setScalar(done?1+(.35-Math.max(0,r.left))*(hit?.5:0):next?1+.035*Math.sin(t*6):1)
    m.color.setHex(done?hit?0x8dffa8:0x8a8f98:next||!run?0xffffff:0xb9bdc6)
  }
}

// ---- The mark on the meadow, laid on the ground; always there, also for who flies freely.
let mark=null,under=NaN
function paint(){
  const at=town.current(R.mark.x,R.mark.z)?floor(R.mark.x,R.mark.z):NaN
  if(!(at>0)||w.game||p.room!=='city')return
  if(mark&&Math.abs(at-under)<.02)return
  if(mark)dispose(mark)
  under=at;mark=group(outside)
  const v=[],c=[],n=40,add=(r0,r1,colour)=>{
    const k=new T.Color(colour)
    for(let i=0;i<n;i++){
      const q=(r,j)=>{const a=j/n*2*Math.PI,x=R.mark.x+Math.cos(a)*r,z=R.mark.z+Math.sin(a)*r;return [x,floor(x,z)+.13,z]}
      for(const o of [q(r0,i),q(r1,i+1),q(r1,i),q(r0,i),q(r0,i+1),q(r1,i+1)]){v.push(...o);k.toArray(c,c.length)}
    }
  }
  for(const [r0,r1,k] of [[0,1.5,orange],[1.5,4,0xffffff],[4,8,orange],[8,11.4,0xffffff],[11.4,12,0x202838]])for(let r=r0;r<r1;r+=2)add(r,Math.min(r1,r+2),k)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:0xd8d8d8}));m.userData.tileGeometry=true;mark.add(m)
}

// ---- The strip and the card.
const make=(id,name)=>{const el=onScreen(document.createElement('div'),name);el.id=id;el.lang='et';el.hidden=true;return el}
let strip=null,card=null,pop=null,hide=0
const text=(el,v)=>{if(el.textContent!==v)el.textContent=v}
function say(words,cls=''){
  pop??=make('gliderPop','card');pop.textContent=words;pop.className=cls;pop.hidden=false
  void pop.offsetWidth;pop.classList.add('go');clearTimeout(pop.timer);pop.timer=setTimeout(()=>{pop.hidden=true},1100)
}
function guide(){
  if(!strip){strip=make('gliderStrip','panel');strip.innerHTML='<i aria-hidden="true">➤</i><span></span><b></b>'}
  const on=!!mine?.was;if(strip.hidden===on)strip.hidden=!on
  if(!on)return
  const run=mine.run,last=run.next>=R.gates.length,q=last?R.mark:R.gates[run.next][0],[i,s,b]=strip.children
  const want=Math.atan2(p.x-q.x,p.z-q.z),turn=Math.atan2(Math.sin(want-p.a),Math.cos(want-p.a)),far=Math.round(Math.hypot(q.x-p.x,q.z-p.z))
  i.style.transform='rotate('+(-90-turn*180/Math.PI).toFixed(0)+'deg)'
  const near=last&&high()<1.1
  strip.classList.toggle('now',near)
  text(s,near?(touch()?'Tõmba alla: pidurda!':'S: pidurda!'):(last?'Märk':'Rõngas '+(run.next+1)+'/'+R.gates.length)+' · '+far+' m')
  text(b,run.got.reduce((a,c)=>a+c,0)+' p')
}
function result(d){
  card??=make('gliderCard','card');card.replaceChildren()
  const el=(tag,t,cls)=>{const o=document.createElement(tag);if(t!=null)o.textContent=t;if(cls)o.className=cls;return o}
  const row=(a,b,cls)=>{const o=el('p',null,cls);o.append(el('span',a),el('b',b));card.append(o)}
  card.append(el('h3',{mark:'MÄRGIL',out:'MÄRGIST MÖÖDA',water:'PLÄRTS!'}[d.kind]),el('strong',d.score+' p'))
  row('Rõngad '+d.rings+'/'+R.gates.length,'+'+d.ringPoints,d.ringPoints?'good':'')
  if(d.clean)row('Kõik rõngad','+'+d.clean,'good')
  if(d.kind==='mark'){row('Märgi keskelt '+String(d.d).replace('.',',')+' m','+'+d.near,'good');row('Maandumine: '+d.feel,'+'+d.soft,d.soft?'good':'')}
  else row(d.kind==='water'?'Maandusid vette':'Märgist '+Math.round(d.d)+' m kaugusel','−'+d.cost,'bad')
  if(d.best!=null)row(d.record?'Sinu uus parim':'Sinu parim '+d.best+' p',d.rank+'. koht',d.record?'good':'')
  if(d.paid)row('Teenisid','€'+d.paid)
  if(d.top.length){const o=el('ol');for(const t of d.top){const l=el('li',null,t.you?'you':'');l.append(el('span',t.name),el('b',t.value+' p'));o.append(l)}card.append(o)}
  card.hidden=false;hide=performance.now()+12000
}
const clear=()=>{mine=null;asked=0}

onSetup(()=>{net.onGlider=m=>{
  const here=()=>{ended={x:p.x,z:p.z,until:performance.now()+R.again.ms-5000}}
  if(m.out&&mine?.was)here()
  if(m.error||m.out){clear();toast(m.error||m.out)}
  if(m.go){
    if(!free())return net.send({glider:{leave:true}})
    clear();mine={run:{...R.fresh(),ways:[]},was:null};ended=null;if(card)card.hidden=true
    launch(R.start);say('Lenda läbi rõngaste!')
  }
  if(m.done){here();clear();result(m.done);if(m.done.paid)earned(m.done.paid,'glider');if(m.done.record)sound.ping()}
}})
// ---- What glider.js asks.
flight.scored=()=>!!mine
flight.menu=take=>{
  const start=()=>{
    if(stats.money<fee)return toast('Paraplaan maksab €'+fee+' · raha ei jätku')
    if(!net.online)return toast('Levi pole')
    stats.money-=fee;send()
  }
  ui.choose('Paraplaan','Punktilend: '+R.gates.length+' rõngast ja märk Šnelli tiigi ääres. Lillad rõngad annavad rohkem. Maandu märgi keskele ja pidurda vahetult enne maad'+(touch()?'':' (S)')+'. Tasu €'+fee+', uuesti saab kohe ja tasuta.\n\nVabalend: hüppa ise alla ja lenda, kuhu tahad. €'+fee+'.',
    [['Punktilend',start],['Vabalend',take]],{here:true})
}
flight.landed=()=>{if(mine)mine.over=performance.now()}

const nearBox=()=>Math.hypot(p.x-spots[0].x,p.z-spots[0].z)<12
onPrompt(3.5,()=>{
  if(!free()||w.game)return false
  if(mine?.was&&!mine.over)return ask('E','Alusta uuesti',send,true)
  if(ended&&performance.now()<ended.until&&Math.hypot(p.x-ended.x,p.z-ended.z)<25&&!mine)return ask('E','Kohe uuesti üles',send)
  return false
})
onFrame(221,dt=>{
  if(conn!==net.id){if(mine){clear();toast('Ühendus katkes · punktilend jäi pooleli')}conn=net.id}
  if(card&&!card.hidden&&(performance.now()>hide||w.game))card.hidden=true
  paint()
  const city=p.room==='city'&&!w.game
  if(mine){
    const at={x:p.x,y:p.y,z:p.z}
    if(mine.was&&!mine.over)for(const s of R.advance(mine.run,mine.was,at)){
      mine.run.ways[s.gate]=s.way
      if(s.points){sound.ping();say('+'+s.points,s.points>R.worth.easy?'hard':'')}
      else{sound.thud(2);say('Mööda!','bad')}
    }
    mine.was=at
    if(!city||down()||p.glide===undefined&&!mine.over||mine.over&&performance.now()-mine.over>4000){if(!mine.over||performance.now()-mine.over>4000)net.send({glider:{leave:true}});clear()}
  }
  show(city&&(!!mine||flight.flying()&&R.offMark(p)<260||nearBox()),dt)
  guide()
})
onFrame(308,()=>{if(!mine)return seldom;G.objective=''})
testApi({course:{get mine(){return mine&&{next:mine.run.next,got:[...mine.run.got],over:!!mine.over}},get card(){return card&&!card.hidden?card.innerText:''},get strip(){return strip&&!strip.hidden?strip.innerText:''},
  get built(){return !!air},get mark(){return !!mark},rules:R}})
