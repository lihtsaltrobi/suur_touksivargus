import {way} from '../../room-door.js'
import {dispose,box,cyl,group,sign,batch,bake,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {along,frame} from '../../venues.js'
import {rhythmAudio} from '../../rhythm-audio.js'
import {rhythmPanel} from '../../rhythm-panel.js'
import {parts,partOf,song,title,lead,begin,press,pass,percent,together,verdict,bandName,choices} from './rules.js'
// B884: a rehearsal room in a painted container at Telliskivi. Four instruments, free playing and
// one original song that everyone in the room hears together.
const home=frame(-114,-228,0),door=home.world(0,4.2)
export const manifest={named:true,name:'Prooviruum',at:along(door.x,door.z),icon:'♫',color:0xe94f37,peaceful:true}
export function scenery(t){
  const y=t.height(-114,-228),g=group(t.g,-114,y,-228)
  box(g,0xe94f37,0,1.4,0,6.1,2.6,2.5);box(g,0x2b2b31,0,.06,0,6.3,.12,2.7);box(g,0x2b2b31,0,2.75,0,6.3,.12,2.7)
  for(let x=-2.8;x<=2.8;x+=.4)for(const s of [-1,1])box(g,0xc83f2a,x,1.4,s*1.26,.12,2.4,.05)
  box(g,0x23262c,-1.6,1.1,1.3,1.1,2.1,.06);box(g,0xf5c33b,-1.2,1.1,1.35,.08,.2,.05);box(g,0xffe9a8,1.2,1.5,1.3,2,.9,.05);box(g,0x2b2b31,1.2,1.5,1.33,.06,.9,.03)
  sign(g,'PROOVIRUUM',0,3.15,1.2,4.6,.7,'#1f1f25','#ffe35c');sign(g,'tule mängi · bänd otsib liikmeid',1.2,.75,1.31,2.4,.28,'#1f1f25','#ffffff')
  t.solids.push(solid(-114,-228,6.3,2.7,y+2.8,0))
  t.keep.push([-114,-228,4.2],[door.x,door.z,2.6])
}

// Where each instrument waits and where its player stands. The hall opens towards +z.
const spots={guitar:{x:2.5,z:-1.6,a:Math.PI},bass:{x:4.3,z:-1.1,a:Math.PI},drums:{x:0,z:-3,a:Math.PI},keys:{x:-3.4,z:-1.7,a:Math.PI}}
const near=(q,r)=>Math.hypot(w.p.x-q.x,w.p.z-q.z)<r
let w,racks,models,hud,mine,run,heard,playing,last,results,shownName,board,taking,done
const now=()=>w.now()/1000
const holder=id=>{const who=w.state['seat:'+id];return who&&w.members.includes(who)?who:0}
const started=()=>{const t=w.state.song?now()-w.state.song:-1;return w.state.song&&t<song.seconds+1.5&&t>-lead-1?t:null}

function hall(){
  const g=group(w.root)
  box(g,0x6b4a35,0,-.1,0,12.4,.2,9.4);box(g,0x8e2f3f,0,.01,-2.2,9.6,.03,4);box(g,0xd9a441,0,.015,-2.2,9,.03,3.4);box(g,0x7a2735,0,.02,-2.2,8.8,.03,3.2)
  w.wall(0,-4.6,12.4,.2,3.4,0x5a3f38);w.wall(0,4.6,12.4,.2,3.4,0x6a4a40);w.wall(-6.1,0,.2,9.4,3.4,0x644439);w.wall(6.1,0,.2,9.4,3.4,0x644439)
  box(g,0x2c2622,0,3.5,0,12.4,.2,9.4)
  // Foam on the back wall, lamps, a sofa and the amplifiers.
  for(let x=-5.6;x<=5.6;x+=.8)for(let y=.5;y<3;y+=.8)if(Math.abs(x)>2.7||y<1.2)box(g,(Math.round(x/.8)+Math.round(y/.8))%2?0x2d2f36:0x383b44,x,y,-4.46,.74,.74,.08)
  for(const x of [-4,0,4]){box(g,0x1c1e22,x,3.3,-1,1.4,.1,.3);box(g,0xfff0c2,x,3.24,-1,1.3,.04,.24)}
  box(g,0x3d5a80,-3.6,.35,3.8,2.6,.5,1);box(g,0x35506f,-3.6,.85,4.2,2.6,.7,.3);w.solids.push(solid(-3.6,3.9,2.6,1.1,.6))
  for(const [x,c] of [[3,0x23262c],[4.8,0x2c2a3a]]){box(g,c,x,.5,-3.7,1,1,.55);box(g,0x6f747c,x,.45,-3.41,.86,.7,.03);box(g,0xd9a441,x,.92,-3.41,.86,.08,.03);w.solids.push(solid(x,-3.7,1,.6,1))}
  sign(g,'BALTI JAAM TOUR',-6,2,1.6,2.4,.9,'#1f3b5c','#ffd34e').rotation.y=Math.PI/2
  sign(g,'VAIKUST · NAABER MAGAB',6,2.1,.8,2.6,.5,'#f4efe2','#8e2f3f').rotation.y=-Math.PI/2
  batch(g)
  // Drums stand where they are played. Keys on their stand too. Their bodies are solid.
  const d=group(w.root,0,0,-2.2)
  const kick=cyl(d,0xe94f37,0,.42,.15,.82,.5,.82);kick.rotation.x=Math.PI/2
  for(const s of [-1,1]){
    cyl(d,ink,0,.42,.15+s*.253,.848,.049,.848).rotation.x=Math.PI/2
    cyl(d,white,0,.42,.15+s*.278,.765,.015,.765).rotation.x=Math.PI/2
    cyl(d,ink,s*.353,.305,.066,.037,.566,.037).rotation.z=s*.28
  }
  cyl(d,ink,.163,.281,.441,.122,.021,.122).rotation.x=Math.PI/2
  for(const [x,y,z,r,h,c] of [[-.45,.75,-.05,.4,.26,0x2f74c0],[.45,.75,-.05,.4,.26,0x2f74c0],[-.75,.62,-.5,.42,.18,0xd9d4c8],[.8,.5,-.5,.52,.44,0x2f74c0]]){
    cyl(d,c,x,y,z,r,h,r)
    cyl(d,0x8d9196,x,(y-h/2)/2,z,.046,y-h/2,.046)
    for(const s of [-1,1])cyl(d,ink,x,y+s*h/2,z,r+.016,.035,r+.016)
    cyl(d,white,x,y+h/2+.016,z,r*.926,.015,r*.926)
    for(const s of [-1,1])box(d,0xd9d4c8,x+s*r*.265,y,z+r*.413,.029,h,.026)
  }
  for(const [x,y,z,r] of [[-1.05,1.05,-.3,.5],[-.85,1.35,.25,.6],[.95,1.4,.15,.66]]){
    cyl(d,0xe3b23c,x,y,z,r,.025,r)
    cyl(d,0xffcf56,x,y+.021,z,r*.39,.046,r*.39)
    cyl(d,0x8d9196,x,y/2,z,.04,y+.127,.04)
    cyl(d,ink,x,.055,z,.293,.059,.293)
  }
  cyl(d,0x23262c,0,.5,-.95,.4,.1,.4);cyl(d,0x8d9196,0,.25,-.95,.07,.5,.07)
  batch(d);w.solids.push(solid(0,-2.2,2.1,.9,1.2))
  const k=group(w.root,spots.keys.x,0,-1.2)
  box(k,0x23262c,0,.98,0,1.5,.12,.4)
  for(let i=0;i<14;i++){
    box(k,white,-.65+i*.1,1.045,-.05,.093,.027,.26)
    if(![2,6,9,13].includes(i))box(k,ink,-.6+i*.1,1.069,0,.053,.039,.15)
  }
  box(k,0x60cca8,0,1.046,.137,.22,.021,.081)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)cyl(k,i?0x9ca5b0:0xe94f37,s*(.184+i*.071),1.061,.144,.043,.039,.043)
    box(k,0x8d9196,s*.335,.065,0,.067,.06,.47)
  }
  for(const s of [-1,1]){const a=box(k,0x8d9196,0,.48,0,1.22,.05,.05);a.rotation.z=s*.9}
  batch(k);w.solids.push(solid(spots.keys.x,-1.2,1.5,.45,1.1))
}
// A guitar lies in the lap frame of its player: body at the origin, neck towards -x.
function axe(color,long,pegs){
  const g=group(w.root)
  const bass=pegs===4
  // The playing face points to local -Z. Round shoulders, a waist and two horns.
  const disc=(x,y,w,h)=>{cyl(g,color,x,y,0,w,.082,h).rotation.x=Math.PI/2}
  disc(.094,0,.357,bass?.341:.414)
  disc(-.089,0,.259,.303)
  for(const s of [-1,1])disc(-.143,s*.102,s<0?.173:.253,.109)
  box(g,white,-.041,-.028,-.045,.234,.196,.012)
  box(g,0x7a5030,-.2-long/2,.02,-.01,long,.087,.05)
  box(g,0x2a1710,-.155-long/2,.02,-.043,long+.113,.076,.026)
  box(g,color,-.28-long,.02,-.014,.2,.103,.057)
  for(let i=0;i<pegs;i++)cyl(g,0xd9dde2,-.212-long-.029*i,.083,-.013,.018,.052,.018)
  for(let i=1;i<=9;i++)box(g,0xe9bf7c,-.17-i*long*.1,.02,-.058,.007,.076,.006)
  for(const x of [-.115,-.012,.11])box(g,x>0?0xc7c8ca:ink,x,.02,-.061,.036,.114,.021)
  for(let i=0;i<pegs;i++)box(g,0xe8e4d8,-.091-long/2,.02+(i-(pegs-1)/2)*.012,-.074,long+.417,.004,.004)
  for(let i=0;i<2;i++)cyl(g,ink,.098+.061*i,-.102,-.052,.036,.027,.036).rotation.x=Math.PI/2
  return bake(g,bass?'band-bass':'band-guitar')
}
function rack(id){
  const s=spots[id],g=group(w.root,s.x,0,s.z)
  for(const x of [-.14,.14]){const l=box(g,0x8d9196,x,.3,.06,.03,.6,.03);l.rotation.x=.25}
  box(g,0x23262c,0,.32,-.08,.36,.04,.14)
  return g
}
function rest(id){const m=models[id];if(m.parent!==racks[id]){racks[id].add(m);m.position.set(0,.55,-.06);m.rotation.set(-.12,0,-Math.PI/2);m.scale.setScalar(1)}}

const tap=share=>mine&&strike(Math.floor(share*(started()==null?partOf(mine).free.length:4)))
function draw(t){
  if(!mine)return hud.hide()
  const part=partOf(mine),told=done&&now()<done.until
  if(t!=null)return hud.fall(run,t,Math.max(0,Math.ceil(song.seconds-t)))
  hud.pads(part.name+' · vaba mäng',told?[done.text,done.more]:['Klahvid 1–'+part.free.length+' mängivad · E alustab lugu',title+' · '+Math.round(song.seconds)+' s'],
    part.free.length,part.id==='drums'?['BASS','SOOLO','HI-HAT','TOM']:[])
}

const output=rhythmAudio()
const ring=(part,n,when=0,seconds=part.ring,level=part.level)=>output.ring(part.voice,n,when,seconds,level)
// A press on lane or note i, from the keys, the pads or a tap.
function strike(i){
  if(!mine||i<0)return
  const part=partOf(mine),t=started()
  if(t==null){
    if(i>=part.free.length||hud.lit(i)<.07)return
    hud.light(i);last[mine]=now();ring(part,part.free[i]);w.emit({note:[mine,i]});return
  }
  if(i>=4||!run||t<-.2)return
  hud.light(i);last[mine]=now()
  const r=press(run,i,t);run.said=now()
  if(!r){run.word='mööda';ring(part,part.voice==='drums'?'hat':part.free[0],0,.05,part.level*.25);return tell(0)}
  run.word=r.mark==='perfect'?'TÄPNE!':'hea'
  for(const n of r.c.notes)ring(part,n.n,Math.max(0,n.when-t),n.seconds);tell(1)
}
// The others hear this part from the score, quieter while its player misses.
function tell(ok){if(run.ok!==ok){run.ok=ok;w.emit({ok:[mine,ok]})}}

function take(id){
  if(taking||mine)return
  const key='seat:'+id,who=holder(id);if(who)return
  taking=true
  w.change({[key]:w.net.id},()=>{
    taking=false;if(!w)return
    mine=id;done=null;const t=started();run=t==null?null:begin(id,Math.max(0,t+1))
    const s=spots[id];if(id==='drums')w.warp(0,-3.15,s.a);else if(id==='keys')w.warp(s.x,-1.75,s.a)
    w.toast(partOf(id).name+' on sinu käes · F paneb tagasi')
  },()=>{taking=false;w.toast('Keegi jõudis ette')})
}
function leave(){
  if(!mine)return
  const id=mine;mine=run=null;w.change({['seat:'+id]:0},()=>{},()=>{})
  if(id==='drums'||id==='keys')w.warp(spots[id].x+(id==='keys'?-1.2:1.6),id==='keys'?-.4:-1.2,0)
}
function finish(){
  const n=percent(run);results[mine]={by:w.p.name,n};w.emit({result:[mine,n,run.best]})
  done={text:'Sinu osa '+n+' % · pikim jada '+run.best,more:'Bänd …',until:now()+9};run=null
}
// Half a second after the last chord the results are in: the bar of the whole band.
function tally(){
  const list=Object.values(results);playing=false
  if(!list.length)return
  const n=together(list.map(r=>r.n)),text=bandName(w.state.name)+' · '+n+' %'
  if(done)done.more=text+' · '+verdict(n);w.toast(text+' · '+verdict(n))
  if(n>(w.state.best||0)&&Math.min(...w.members)===w.net.id)w.change({best:n},()=>{},()=>{})
  results={}
}

export function enter(world){
  w=world;mine=run=done=null;heard=-9;playing=taking=false;last={};results={};shownName='';board=null
  w.warp(0,3,0);hall();way(w,0,4.5,Math.PI,{label:'ÕUE'});racks={guitar:rack('guitar'),bass:rack('bass')};models={guitar:axe(0xe94f37,.62,6),bass:axe(0x2f74c0,.82,4)}
  hud=rhythmPanel('band',tap,now)
}
export function key(code){
  const n=/^(?:Digit|Numpad)([1-8])$/.exec(code)
  if(n)strike(+n[1]-1)
  if(code==='KeyF')leave()
}
export function receive(e,by){
  if(by===w.net.id)return
  const valid=a=>Array.isArray(a)&&partOf(a[0])&&holder(a[0])===by
  if(valid(e.note)&&started()==null){const part=partOf(e.note[0]),n=part.free[e.note[1]];if(n!=null){last[part.id]=now();ring(part,n)}}
  if(valid(e.ok))last[e.ok[0]+':ok']=e.ok[1]
  if(valid(e.result)&&e.result[1]>=0&&e.result[1]<=100)results[e.result[0]]={by:w.name(by),n:Math.round(e.result[1])}
}
// The drummer and the keyboard player are seen from the hall, as they face it.
export function view(camera){
  if(mine!=='drums'&&mine!=='keys')return false
  const x=spots[mine].x;const side=camera.aspect>1?1:0
  camera.position.set(x*.8+.5*side,1.9,side?1.4:2.6);camera.lookAt(x+.9*side,side?1.3:1.6,-2.4);return true
}
export function pose(body,id,q,t){
  const j=body.userData.joints,part=parts.find(p=>holder(p.id)===id);body.position.y=0
  if(!part)return
  const hit=Math.exp(-Math.max(0,now()-(last[part.id]||-9))*9),{legs,shins,arms,forearms}=j
  if(part.id==='guitar'||part.id==='bass'){
    const m=models[part.id];if(m.parent!==body){body.add(m);m.position.set(.224,1.21,-.407);m.rotation.set(-.08,-.123,-.079)}
    arms[0].rotation.x=.75;arms[0].rotation.z=-.25;forearms[0].rotation.x=.75
    arms[1].rotation.x=.45+.18*hit;arms[1].rotation.z=.1;forearms[1].rotation.x=1.05-.35*hit
  }else if(part.id==='drums'){
    body.position.y=-.32;legs.forEach((l,i)=>{l.rotation.x=1.35;l.rotation.z=(i?1:-1)*.2;shins[i].rotation.x=-1.25+(i?.2*hit:0)})
    const left=Math.floor(now()*4)%2;arms.forEach((a,i)=>{const k=i===left?hit:hit*.4;a.rotation.x=.85-.45*k;a.rotation.z=(i?-1:1)*.12;forearms[i].rotation.x=.75+.7*(1-k)})
  }else arms.forEach((a,i)=>{a.rotation.x=.75;a.rotation.z=(i?.1:-.1);forearms[i].rotation.x=.72+(i===Math.floor(now()*3)%2?-.14*hit:0)})
}
function nameplate(){
  const text=bandName(w.state.name)+'|'+(w.state.best||0)
  if(text===shownName)return
  for(const s of board||[])dispose(s)
  shownName=text;board=[sign(w.root,bandName(w.state.name).toUpperCase(),0,2.55,-4.4,5,.95,'#1f1f25','#ffe35c'),sign(w.root,w.state.best?'parim proov '+w.state.best+' %':'lugu „'+title+'“',0,1.85,-4.4,2.8,.36,'#e94f37','#ffffff')]
}
// The panel needs the page, so it is fetched only when somebody opens it.
async function rename(){
  const [{ui},{releaseMouse}]=await Promise.all([import('../../game.js'),import('../../input.js')]);if(!w)return
  releaseMouse()
  ui.choose('Vali bändi nimi','Nimi ilmub lava taha ja kehtib kõigile prooviruumis.',choices(w.state.name).map(n=>[bandName(n),()=>w?.change({name:n},()=>w.toast('Bänd on nüüd '+bandName(n)),()=>w.toast('Proovi uuesti'))]),{here:true})
}
export function tick(){
  const t=started(),crew=parts.filter(p=>holder(p.id))
  nameplate()
  for(const id of ['guitar','bass'])if(!holder(id))rest(id)
  if(mine&&holder(mine)!==w.net.id&&!taking){mine=run=null}
  if(t!=null){
    // Nothing starts in the last seconds, so a finished song is not counted twice.
    if(!playing&&t<song.seconds-2){playing=true;heard=-1;results={};done=null;for(const p of parts)last[p.id+':ok']=1;if(mine)run=begin(mine,Math.max(0,t))}
    // Parts nobody holds play themselves. The count-in is four beats on the hat.
    const to=t+.2
    for(let b=1;b<=4;b++){const at=-b*60/song.bpm;if(at>=heard&&at<to)ring(partOf('drums'),'hat',at-t,.05,.2)}
    for(const n of song.notes){
      const at=n.at*60/song.bpm;if(at<heard||at<t-.05)continue;if(at>=to)break
      const part=parts.find(p=>p.voice===n.voice);if(part.id===mine)continue
      const good=!holder(part.id)||last[part.id+':ok']!==0
      ring(part,n.n,at-t,n.len*60/song.bpm,n.level*(good?.85:.12));if(good)last[part.id]=now()+at-t
    }
    heard=to
    if(run){if(pass(run,t)){run.word='mööda';run.said=now();tell(0)}if(t>song.seconds-.3)finish()}
  }
  if(playing&&(t==null||t>song.seconds+1))tally()
  draw(t)
  if(mine){
    if(mine==='drums'||mine==='keys'){const s=spots[mine];Object.assign(w.p,{x:s.x,z:mine==='drums'?-3.15:-1.75,a:s.a,moving:false})}
    if(t==null)w.prompt('E','Alusta lugu',()=>w.change({song:w.now()/1000+lead},()=>{},()=>w.toast('Lugu juba algab')))
    return t==null?'Alusta lugu või oota teisi · '+crew.length+'/4 pilli käes · F paneb pilli tagasi':'Mängi kaasa: '+title+(mine?' · 1–4':'')
  }
  const free=parts.find(p=>!holder(p.id)&&near({x:spots[p.id].x,z:spots[p.id].z+(p.id==='drums'?1.5:.6)},1.35))
  if(free)w.prompt('E','Võta '+{guitar:'kitarr',bass:'bass',drums:'trummipulgad',keys:'klahvpill'}[free.id],()=>take(free.id))
  else if(near({x:0,z:1},1.3)&&t==null)w.prompt('E','Vali bändi nimi',rename)
  return t!=null?'Kuula: '+title+' · '+bandName(w.state.name):'Vali pill, ülejäänud mängivad ise · '+crew.length+'/4 pilli käes · X tagasi'
}
export const busy=()=>!!mine&&started()!=null
export function exit(){
  if(mine)w.change({['seat:'+mine]:0},()=>{},()=>{})
  hud?.remove();output.close()
  w=hud=mine=run=racks=models=board=null
}
