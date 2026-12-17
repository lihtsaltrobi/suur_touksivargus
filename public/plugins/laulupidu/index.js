import {box,cyl,orb,group,sign,batch,pedestrian} from '../../art.js'
import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {play} from '../../tunes.js'
import * as sound from '../../sound.js'
import {musicVolume} from '../../music.js'
import {rhythmPanel} from '../../rhythm-panel.js'
import {press,pass,percent,together} from '../../rhythm.js'
import {place,level,drawArch,flame,stand,rows,square} from '../../song-arch.js'
import {song,title,lyric,parts,partOf,begin,firstNote,letter,lead,tuning,current,nextFestival,mayRehearse,pay,rank,toNext} from './rules.js'
// B894: the song and dance festival at Lauluväljak. On every full and half hour all players hear
// one song: they sing one of four voices on the stand, dance on the square or watch.
const door=place.world(0,square.to+2.5)
export const manifest={name:'Laulupidu',at:along(door.x,door.z),icon:'♪',color:0x2f6fd0,peaceful:true}
const ring={x:0,z:12.5,r:5.4},podium={x:0,z:4.2},mid={sopran:-.75,alt:-.26,tenor:.26,bass:.75}
const now=()=>w.now()/1000,near=(q,r)=>Math.hypot(w.p.x-q.x,w.p.z-q.z)<r
let w,hud,bus,mine,run,last,heard,playing,results,done,choir,dancers,leader,fire,busy,book,paid
const partOfPlayer=id=>{const k=w.state['laul:'+id];return w.members.includes(id)&&partOf(k)?k:''}
const inPart=id=>w.members.filter(m=>partOfPlayer(m)===id)

// The choir in folk dress: four groups that sway as they sing. The front row is left for players.
const skirts=[0xb3262e,0x1f4f8f,0x2f7a4a,0x7a2f6b,0xd08a1f,0x31343c],wreaths=[0xffd34e,0xff8bb0,0x8fe0ff,0xffffff]
function singers(){
  return parts.slice(0,4).map((p,s)=>{
    const g=group(w.root)
    for(let row=1;row<rows;row++)for(let k=0;k<6;k++){
      const side=-1+(s+(k+.5+(row%2?.2:-.2))/6)/2,q=stand(row,side*.97),n=row*31+k*7+s*13,f=group(g,q.x,q.y,q.z,q.a),high=s>1?1.06:.98
      box(f,s>1?0x2b2e36:skirts[n%6],0,.45*high,0,s>1?.4:.58,.9*high,.34);box(f,n%3?0xf6f1e4:skirts[(n+2)%6],0,1.17*high,0,.5,.56,.32)
      orb(f,[0xffc28d,0xf3b184,0xc58254,0xffad73][n%4],0,1.62*high,0,.32,.36,.32);orb(f,[0x3b2a1e,0xd9b062,0x6d4a2c,0x8d8d8d][(n>>1)%4],0,1.7*high,-.05,.36,.3,.34)
      if(s<2)cyl(f,wreaths[n%4],0,1.78*high,0,.36,.07,.36)
      box(f,0xf4efe2,0,1.12,.3,.36,.26,.03)
    }
    batch(g);return g
  })
}
// Eight couples dance in a ring around the players' places.
function couples(){
  return Array.from({length:8},(_,i)=>{
    const g=group(w.root)
    for(const s of [-1,1]){const f=group(g,s*.42,0,0,-s*Math.PI/2);box(f,s>0?0x2b2e36:skirts[i%6],0,.45,0,s>0?.4:.66,.9,.36);box(f,0xf6f1e4,0,1.17,0,.5,.56,.32);orb(f,0xffc28d,0,1.62,0,.32,.36,.32);orb(f,s>0?0x3b2a1e:0xd9b062,0,1.71,.05,.36,.3,.34);box(f,0xf6f1e4,0,1.25,-.36,.5,.12,.5)}
    batch(g);return g
  })
}
// Where player number i of n stands in a part, and the way they face.
function spotOf(id,t){
  const list=inPart(id),i=Math.max(0,list.indexOf(w.net.id)),n=list.length
  if(id!=='steps'){const q=stand(0,mid[id]+(i-(n-1)/2)*Math.min(.045,.4/n));return {x:q.x,y:q.y+.02,z:q.z,a:Math.PI+q.a}}
  const turn=i/Math.max(1,n)*Math.PI*2+(t>0?t*.22:0),r=n>1?2.3:0
  return {x:ring.x+Math.sin(turn)*r,y:0,z:ring.z+Math.cos(turn)*r,a:turn}
}
const out=()=>{
  const live=sound.audio();if(!live)return null
  if(bus?.ctx!==live.ctx){bus={ctx:live.ctx,gain:live.ctx.createGain()};bus.gain.connect(live.master)}
  bus.gain.gain.value=.9*musicVolume()
  return live
}
const instrument=id=>id==='steps'?'drums':id==='accordion'?id:'choir'
const ringOut=(id,n,when,seconds,level)=>{const live=out();if(live)play(live,bus.gain,instrument(id),n,when,seconds,level)}
function strike(i){
  const s=current(now(),w.state.song);if(!mine||!s||!run||i<0||i>3)return
  const t=now()-s.start;if(t<-.2)return
  hud.light(i);last[mine]=now()
  const r=press(run,i,t);run.said=now()
  if(!r){run.word='mööda';return tell(0)}
  run.word=r.mark==='perfect'?'TÄPNE!':'hea'
  for(const n of r.c.notes)ringOut(mine,n.n,Math.max(0,n.when-t),n.seconds,n.level*1.5);tell(1)
}
// The others hear this player over the choir while the notes come on time.
function tell(ok){if(run.ok!==ok){run.ok=ok;w.emit({ok})}}
function take(id){
  if(busy||mine)return
  busy=true
  w.change({['laul:'+w.net.id]:id},()=>{
    busy=false;if(!w)return
    mine=id;done=null;const s=current(now(),w.state.song);run=s?begin(id,Math.max(0,now()-s.start+1)):null
    const q=spotOf(id,0);w.warp(q.x,q.z,q.a);w.p.y=q.y;w.toast((id==='steps'?'Oled tantsijate seas':partOf(id).name+' · oled kooris')+' · F astub välja')
  },()=>{busy=false;w.toast('Proovi uuesti')})
}
function leave(){
  if(!mine)return
  const q=mine==='steps'?{x:0,z:20}:{x:mid[mine]*22,z:9};mine=run=null
  w.change({['laul:'+w.net.id]:''},()=>{},()=>{});w.warp(q.x,q.z,0)
}
const key_=()=>'laulupidu:'+w.p.name.trim().toLowerCase()
const read=()=>{try{return Math.max(0,Math.floor(+localStorage.getItem(key_())||0))}catch{return book||0}}
function finish(s){
  const n=percent(run);results.push(n);w.emit({result:[n,run.best]})
  done={lines:['Sinu osa '+n+' % · pikim jada '+run.best],until:now()+14}
  const sum=s.festival&&paid!==s.start?pay(n):0
  if(sum){paid=s.start;book=read()+1;try{localStorage.setItem(key_(),book)}catch{};w.stats.money+=sum;sound.ping();done.lines.push('+€'+sum+' · '+rank(book)+(toNext(book)?' · järgmine tase '+toNext(book)+' peo pärast':''))}
  run=null
}
function tally(s){
  playing=0;if(!results.length)return
  w.toast((s?.festival?'Laulupidu':'Proov')+' · ühine tulemus '+together(results)+' % · osalejaid '+results.length);results=[]
}

export function enter(world){
  w=world;bus=mine=run=done=null;last={};results=[];heard=-99;playing=0;busy=false;book=read();paid=0
  // The real place shows around the festival, turned so that the stage frame is the room's.
  const y=level()
  if(y==null){drawArch(group(w.root));box(w.root,0x7fae5a,0,-.2,20,160,.3,120)}
  else{const c=Math.cos(place.a),n=Math.sin(place.a),o=w.outside;o.visible=true;o.rotation.y=-place.a;o.position.set(-(place.x*c-place.z*n),-y,-(place.x*n+place.z*c))}
  choir=singers();dancers=couples();fire=flame(w.root);fire.visible=false
  leader=pedestrian(group(w.root,podium.x,.5,podium.z,0),2,{model:0,skin:0,hair:1,hairColor:3,outfit:3})
  cyl(w.root,0x8e2f3f,podium.x,.25,podium.z,1.5,.5,1.5);w.solids.push(solid(podium.x,podium.z,1.2,1.2,.5))
  for(const p of parts.slice(0,4)){const q=stand(0,mid[p.id]),l=sign(w.root,p.name.toUpperCase(),q.x,.24,q.z,2.4,.36,'#1f3b5c','#ffffff');l.rotation.y=q.a;l.position.x+=Math.sin(q.a)*.8;l.position.z+=Math.cos(q.a)*.8}
  // Visitors stay on the paved square: the stand behind it and a low edge all round.
  for(const [x,z,wide,deep] of [[0,square.to+3.6,64,.4],[-30.5,14,.4,28],[30.5,14,.4,28]])w.solids.push(solid(x,z,wide,deep,2))
  for(let k=0;k<8;k++){const q=stand(0,(k+.5)/4-1);w.solids.push(solid(q.x,q.z,7.4,1.4,2,q.a))}
  w.warp(0,square.to-1,0);hud=rhythmPanel('laulupidu',s=>strike(Math.floor(s*4)),now)
}
export function key(code){
  const n=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(n)strike(+n[1]-1)
  if(code==='KeyF')leave()
}
export function receive(e,by){
  if(by===w.net.id)return
  if(e.ok===0||e.ok===1)last['ok:'+by]=e.ok
  if(Array.isArray(e.result)&&e.result[0]>=0&&e.result[0]<=100&&partOfPlayer(by))results.push(Math.round(e.result[0]))
}
// Singers see themselves from the square, dancers from the hill.
export function view(camera){
  if(!mine)return false
  const q=w.p
  if(mine==='steps'){camera.position.set(camera.aspect>1?2:0,5.2,23.5);camera.lookAt(camera.aspect>1?2.4:0,1.4,11)}
  else{const a=q.a-Math.PI,s=camera.aspect>1?1.5:0;camera.position.set(q.x+Math.sin(a)*6.5+s,q.y+2,q.z+Math.cos(a)*6.5);camera.lookAt(q.x+s,q.y+1.5,q.z)}
  return true
}
export function pose(body,id,q,t){
  const part=partOfPlayer(id);body.position.y=0
  if(!part)return
  const {arms,forearms,legs,shins}=body.userData.joints,me=id===w.net.id,s=playing?now():0
  if(part==='steps'){
    const hit=Math.exp(-Math.max(0,now()-(last[me?'steps':'ok:'+id+':at']||s))*7),hop=playing?Math.abs(Math.sin(now()*song.bpm/60*Math.PI)):0
    body.position.y=.09*hop;legs.forEach((l,i)=>{l.rotation.x=playing?.5*Math.max(0,Math.sin(now()*song.bpm/60*Math.PI+i*Math.PI)):0;shins[i].rotation.x=-l.rotation.x*1.5})
    arms.forEach((a,i)=>{a.rotation.x=.5+.5*hit;a.rotation.z=(i?1:-1)*(.9-.7*hit)});forearms.forEach(a=>a.rotation.x=.6+.5*hit)
  }else{
    arms.forEach((a,i)=>{a.rotation.x=.7;a.rotation.z=(i?-1:1)*.12});forearms.forEach(a=>a.rotation.x=1)
    body.rotation.z=playing?.04*Math.sin(now()*song.bpm/60*Math.PI/2):0
  }
}
const clock=s=>String(Math.floor(s/60))+':'+String(Math.floor(s%60)).padStart(2,'0')
function draw(s,t){
  if(!mine)return hud.hide()
  const part=partOf(mine)
  if(!s||t<-lead+.5&&done&&now()<done.until||t>song.seconds)return hud.pads(part.name+' · '+title,done&&now()<done.until?done.lines:['Laulupeoni '+clock(nextFestival(now())-now()),mayRehearse(now())?'E alustab proovi':''],0)
  if(t<tuning[1])return hud.pads(t<tuning[0]?'Kohe algab':'Häälestus',[mine==='steps'?'Vaata jalgu ja hoia rütmi':'Sinu algnoot on '+letter(firstNote(mine)),title+' · '+Math.round(song.seconds)+' s'],0)
  hud.fall(run,t,Math.max(0,Math.ceil(song.seconds-t)),{label:mine==='steps'?undefined:c=>letter(c.notes[0].n),names:part.moves||[]})
}
export function tick(dt){
  const time=now(),s=current(time,w.state.song),t=s?time-s.start:-99,beat=Math.max(0,t)*song.bpm/60,live=t>0&&t<song.seconds
  if(mine&&!busy&&partOfPlayer(w.net.id)!==mine)mine=run=null
  if(s&&t<song.seconds-2&&playing!==s.start){playing=s.start;heard=t;results=[];done=null;for(const m of w.members)last['ok:'+m]=1;if(mine)run=begin(mine,Math.max(0,t))}
  if(s){
    // Tuning: every voice gives its first note, the player's own one louder.
    const to=t+.2
    for(const p of parts.slice(0,4))if(tuning[0]>=heard&&tuning[0]<to)ringOut(p.id,firstNote(p.id),tuning[0]-t,2.6,mine===p.id?.16:.04)
    for(let b=1;b<=4;b++){const at=-b*60/song.bpm;if(at>=heard&&at<to)ringOut('steps','hat',at-t,.05,.12)}
    for(const n of song.notes){
      const at=n.at*60/song.bpm;if(at<heard||at<t-.05)continue;if(at>=to)break
      // The choir always sings; players of a voice who keep time make it fuller.
      const more=inPart(n.voice).filter(m=>m!==w.net.id&&last['ok:'+m]!==0).length
      ringOut(n.voice,n.n,at-t,n.len*60/song.bpm,n.level*(.8+Math.min(.6,more*.2)))
    }
    heard=Math.max(heard,to)
    if(run){if(pass(run,t)){run.word='mööda';run.said=time;tell(0)}if(t>song.seconds-.2)finish(s)}
  }
  if(playing&&(!s||s.start!==playing||t>song.seconds+1.2))tally(s)
  choir.forEach((g,i)=>g.rotation.z=live?.0022*Math.sin(beat*Math.PI/2+i*.5):0)
  dancers.forEach((g,i)=>{const a=i/8*Math.PI*2+(live?beat*.11:0);g.position.set(ring.x+Math.sin(a)*ring.r,live?.12*Math.abs(Math.sin(beat*Math.PI)):0,ring.z+Math.cos(a)*ring.r);g.rotation.y=a+(live?beat*Math.PI/4:0)})
  const {arms,forearms}=leader.userData.joints;arms.forEach((a,i)=>{a.rotation.x=live||t>tuning[0]?1.1+.35*Math.cos(beat*Math.PI):0;a.rotation.z=live?(i?1:-1)*(.35+.25*Math.sin(beat*Math.PI/2)):0});forearms.forEach(a=>a.rotation.x=live?.7:.1)
  fire.visible=!!s?.festival;if(fire.visible)fire.scale.setScalar(1+.12*Math.sin(time*11))
  draw(s,t)
  if(mine){const q=spotOf(mine,t);Object.assign(w.p,{x:q.x,y:q.y,z:q.z,a:q.a,moving:false})}
  const line=live?lyric(t):'',rehearse=mayRehearse(time)&&!(s&&!s.festival)
  if(rehearse&&(mine||near({x:podium.x,z:podium.z+1.6},1.8)))w.prompt('E','Alusta proovi',()=>mayRehearse(now())&&w.change({song:now()+lead},()=>{},()=>w.toast('Proov juba algab')))
  else if(!mine){
    const id=near(ring,4.6)?'steps':parts.slice(0,4).find(p=>{const q=stand(0,mid[p.id]);return near({x:q.x+Math.sin(q.a)*1.6,z:q.z+Math.cos(q.a)*1.6},4)})?.id
    if(id)w.prompt('E',id==='steps'?'Tantsi kaasa':'Laula kaasa · '+partOf(id).name.toLowerCase(),()=>take(id))
  }
  const crew=w.members.filter(m=>partOfPlayer(m)).length
  if(line)return '♪ '+line
  if(s)return (s.festival?'Laulupidu':'Proov')+(t<0?' algab · '+Math.ceil(-t)+' s':' · '+title)
  return 'Laulupidu algab '+clock(nextFestival(time)-time)+' pärast · osalejaid '+crew+(mine?' · F astub välja':' · vali hääl laval või tants platsil')
}
export function exit(){
  if(mine)w.change({['laul:'+w.net.id]:''},()=>{},()=>{})
  hud?.remove();if(bus)try{bus.gain.gain.setTargetAtTime(0,bus.ctx.currentTime,.05);const g=bus.gain;setTimeout(()=>g.disconnect(),600)}catch{}
  w.outside.rotation.y=0;w.outside.position.set(0,0,0)
  w=hud=bus=mine=run=choir=dancers=leader=fire=null
}
