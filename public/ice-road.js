// B2379: the winter road Rohuküla–Heltermaa over the sea: what of it is built round the camera, the guards at its two ends and those who fish
// by it, the snow that drifts over it, its line on the map and the words the driver gets. When it is open the server says (server/ice.mjs),
// the ice is ice.js's, the rules are ice-road-rules.js's, and the looks ice-road-art.js's. In summer nothing of this runs.
import {T,box,cyl,orb,dispose} from './art.js'
import {looks,person,drop,live,say} from './vargamae-people.js'
import {isDown} from './folk.js'
import {vehicles} from './motion.js'
import {setExtras,slab} from './props-rules.js'
import {grounds} from './clearings.js'
import {mapPaint,miniPaint} from './map-view.js'
import {icy} from './sea.js'
import {mapMarks,toast} from './hud.js'
import {cityMinutes,clockText} from './clock.js'
import {air} from './wind-rules.js'
import {lies,sheetOf,dice} from './ice-rules.js'
import * as R from './ice-road-rules.js'
import {ice,onIce,under,landed,punch} from './ice.js'
import {groan,crackle} from './ice-sound.js'
import {stretch,strip,postAt,angler,limitSign} from './ice-road-art.js'
import {G,p,w,net,town,outside,camera,distance,floor,onFrame,onUi,seldom,testApi} from './game.js'

grounds.push(R.roadGround)
const spot={s:0,d:0,far:0}
under((x,z)=>{const q=R.locate(x,z,spot);return q.far<R.off(q.s)+8||R.roadGround(x,z)})
const LONG=250,SEE=560,level=R.sheet.level,sheet=()=>sheetOf(R.sheet.id)
const until=t=>t?clockText(cityMinutes(t)):''
// On the sea the ice is the ground; at the shore it is the land, once its tile has come with its heights.
const onShore=s=>s<400||s>R.length-400
const top=(x,z)=>{const t=town.current?.(x,z);return t?.grid?Math.max(level,t.height(x,z)):level}

// ---- What is built. The road in stretches, the two ends whole.
const parts=new Map(),ends=[null,null]
let job=null,scan=-9
const eye={s:0,d:0,far:0}
function bare(k){const q=parts.get(k);if(job?.q===q)job=null;if(q?.g)dispose(q.g);parts.delete(k)}
function endsOff(e){const q=ends[e];if(!q)return;if(job?.q===q)job=null;for(const o of q.crew||[])drop(o);if(q.g)dispose(q.g);ends[e]=null;setExtras('ice-post-'+e,[]);setExtras('ice-bar-'+e,[])}
function* raise(e,q){
  const gate=R.gates[e],points=[]
  for(let i=1;i<R.access[e].length;i++){const a=R.access[e][i-1],b=R.access[e][i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4);for(let k=i>1?1:0;k<=n;k++)points.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}
  for(const s of [6,13]){const q=R.spot(e?R.length-s:s);points.push([q.x,q.z])}
  const post=postAt(outside,gate,top);q.g=post.g;q.post=post;yield
  post.g.add(strip(points,3.5,(x,z)=>top(x,z)-.015,{x:gate.x,y:top(gate.x,gate.z),z:gate.z},'Jäätee algus',1,1));yield
  setExtras('ice-post-'+e,post.solids);post.board(ice.road);limitSign(ice.road.limit)
  const at=R.gatePoint(gate,-1.5,-(gate.half+1.1));q.crew=[person(e?'jaavalveH':'jaavalveR',{...at,a:gate.a+Math.PI},{role:true,talk:false})]
}
function look(){
  const on=p.room==='city'&&!w.game,s=sheet(),show=on&&ice.road.why!=='suvi',cx=camera.position.x,cz=camera.position.z
  for(let e=0;e<2;e++){
    const g=R.gates[e],d=Math.hypot(g.x-cx,g.z-cz),ready=landed(g.x,g.z)&&landed(...R.access[e][0])
    if(ends[e]&&(!show||d>SEE+60))endsOff(e)
    else if(!ends[e]&&!job&&show&&d<SEE&&ready){const q=ends[e]={g:null,crew:null,post:null,up:0,said:-99,was:''};job={q,step:raise(e,q)}}
  }
  R.locate(cx,cz,eye)
  const near=show&&s.on&&eye.far<SEE,a=Math.floor((eye.s-SEE)/LONG),b=Math.floor((eye.s+SEE)/LONG),n=Math.ceil(R.length/LONG)
  for(const k of parts.keys())if(!near||k<a-1||k>b+1)bare(k)
  if(!near||job)return
  let best=-1,far=Infinity
  for(let k=Math.max(0,a);k<=Math.min(n-1,b);k++){
    if(parts.has(k))continue
    const s0=k*LONG,s1=Math.min(R.length,s0+LONG),d=Math.abs((s0+s1)/2-eye.s);if(d>far)continue
    if(onShore(s0)||onShore(s1)){let all=true;for(let s=s0;s<=s1&&all;s+=50)for(const d of [-20,20]){const u=R.spot(s,d);if(!landed(u.x,u.z))all=false}if(!all)continue}
    far=d;best=k
  }
  if(best>=0){const q={g:null};parts.set(best,q);job={q,step:stretch(outside,best*LONG,Math.min(R.length,(best+1)*LONG),onShore(best*LONG)||onShore((best+1)*LONG)?top:()=>level)}}
}

// ---- The people: a guard at each end, and who fishes by the road.
const warm=(head,body,c,cap)=>{box(body,c,0,1.14,-.01,.5,.56,.36);for(const y of [1.0,1.24])box(body,0xe8ecef,0,y,-.01,.51,.05,.37);cyl(head,cap,0,1.93,0,.42,.16,.44);for(const e of [-1,1])box(head,cap,e*.2,1.74,.02,.07,.24,.2)}
const guard=(name,look,model,c,cap,tall)=>({look,name,at:{model,hair:1,hairColor:4,skin:0,gear:0,bag:3,jewel:0,tall,mass:10,fit:[2,8,4,5,2,2]},dress({head,body,forearms}){warm(head,body,c,cap);box(forearms[1],0x1b1f24,0,-.38,-.06,.08,.2,.06);return {}}})
looks.jaavalveR=guard('Valve',0,1,0xe9e13a,0x5a4636,4);looks.jaavalveH=guard('Ago',1,0,0xf08a24,0x3a3d42,7)
const fisher=(name,c,cap)=>({look:2,name,at:{model:0,hair:0,hairColor:4,skin:0,gear:0,bag:3,tall:5,mass:12,fit:[4,7,1,10,2,2]},dress({head,body,forearms}){box(body,c,0,1.08,0,.56,.74,.42);orb(body,0x8d7a62,0,1.46,0,.5,.2,.44);cyl(head,cap,0,1.92,0,.42,.18,.44);cyl(forearms[1],0xd9a441,0,-.5,-.22,.02,.6,.02).rotation.x=1.1;return {}}})
looks.jaanou=fisher('Endel',0x44583f,0x5a4636);looks.jaakirp=fisher('Juhan',0x35475c,0x2b2f36)
const tales={nou:['Ahven võtab, aga näpud külmetavad.','Ära siin seisa oma masinaga, kala ehmub ära.','Kui jää laulab, on ta terve. Kui jääb vait, siis mõtle.'],kirp:['Praam läks. Nüüd läheb pool tundi kala eest.','Turvavöö lahti, kuulsid? See ei ole nali.','Neljakümnega ja edasi. Kolmkümmend on kõige hullem.']}
const folk=R.anglers.map((q,i)=>({...R.spot(q.s,q.d),look:q.look,i,o:null,kit:null,said:-99,n:i}))
const plan={see:null,pose:'',talk:false}
function guardSays(q,e,t){
  const g=R.gates[e],r=ice.road,me=R.atGate(g,p.x,p.z),heavy=p.ride&&!G.passenger&&t>r.limit,other=R.ends[1-e]
  if(me.u>4)return r.open?'':'Tulge kaldale, tee on kinni!'
  if(!r.open)return {jaa:'Jää alles külmub. Täna veel ei lase.',sula:'Jää sulab, üle enam ei saa. Minge praamile.',pime:'Pimedas jääle ei lase. Avame kell '+until(r.next)+'.',tuisk:'Tuisk, kolmesaja meetri pealt ei näe tähist. Oodake.'}[r.why]||'Täna jääle ei lase.'
  if(heavy)return 'Teie masin on liiga raske. Jää kannab '+String(r.limit).replace('.',',')+' tonni.'
  if(!p.ride)return 'Jala on '+other.to+' kakskümmend kaks kilomeetrit. Pange müts pähe.'
  const c=net.now()-(q.last||0)
  if(c<R.law.gap*1000&&q.lastId!==G.rideId)return 'Oodake, eelmine läks just. Kaks minutit vahet!'
  return ['Turvavöö lahti! Uks olgu selline, et lahti saab.','Kümme kuni kakskümmend viis või nelikümmend kuni seitsekümmend. Vahepeal mitte!','Kui jää ragiseb, ärge jääge seisma. Head teed!'][Math.floor(G.elapsed/5.2)%3]
}
const own=()=>p.ride&&!G.passenger?R.tonnes(p.ride,vehicles):0
function people(dt){
  for(let e=0;e<2;e++){
    const q=ends[e],o=q?.crew?.[0];if(!o||isDown(o.g))continue
    const d=distance(o.g.position);if(d>150)continue
    plan.see=d<24?p:null;plan.talk=!!o.bubble;plan.pose=!ice.road.open&&d<24?'fist':ice.road.open&&d<24&&p.ride?'point':'hips';live(o,dt,plan)
    if(d<17&&G.elapsed-q.said>5.2){const line=guardSays(q,e,own());q.said=G.elapsed;if(line&&(line!==q.was||G.elapsed-q.at>14)){q.was=line;q.at=G.elapsed;say(o,line,5)}}
  }
  const on=sheet().on
  for(const q of folk){
    const d=distance(q);if(!on||d>260){if(q.o){drop(q.o);dispose(q.kit);q.o=q.kit=null}continue}
    if(!q.o){if(d>230)continue;q.kit=angler(outside,q.x,level,q.z,q.a+1.2,q.i);const b=q.a+1.2;q.o=person(q.look==='nou'?'jaanou':'jaakirp',{x:q.x-Math.sin(b)*-.1,z:q.z-Math.cos(b)*-.1,a:b},{role:true,talk:false});return}
    if(d>130||isDown(q.o.g))continue
    plan.see=d<6?p:null;plan.pose='lean';plan.talk=false;live(q.o,dt,plan)
    if(d<11&&G.elapsed-q.said>9){q.said=G.elapsed;say(q.o,tales[q.look][q.n++%3],5)}
  }
}

// ---- The bar: open the road, and it stands up; shut, it is down for who goes on the ice. Who comes ashore always gets off.
function bars(dt){
  for(let e=0;e<2;e++){
    const q=ends[e];if(!q?.crew)continue
    const g=R.gates[e],me=R.atGate(g,p.x,p.z),leaving=me.u>-1.2&&me.u<16&&Math.abs(me.v)<9,up=ice.road.open||leaving,want=up?1:0
    if(q.up!==want){q.up+=Math.sign(want-q.up)*Math.min(Math.abs(want-q.up),dt*.6);q.post.turn.rotation.z=-1.32*q.up;q.post.turn.updateMatrix()}
    const shut=!up;if(q.shut!==shut){q.shut=shut;setExtras('ice-bar-'+e,shut?[slab(g.x,g.z,g.half*2+.6,.25,top(g.x,g.z)+1.1,g.a)]:[])}
    // Who has just gone out: the next one waits for two minutes.
    if(me.u>2&&q.side<2&&Math.abs(me.v)<5&&p.ride){q.last=net.now();q.lastId=G.rideId}
    q.side=me.u
  }
}

// ---- Snow that runs over the ice before the wind, in streaks, round the camera.
const N=110,AREA=96,drift={mesh:null,x:new Float32Array(N),z:new Float32Array(N),on:new Uint8Array(N),turn:0}
const M=new T.Matrix4(),E=M.elements
function snow(dt,on){
  if(!on){if(drift.mesh?.visible)drift.mesh.visible=false;return}
  if(!drift.mesh){
    const c=document.createElement('canvas');c.width=128;c.height=32;const g=c.getContext('2d')
    for(let i=0;i<46;i++){const y=3+26*dice(i,1),x=100*dice(i,2),l=18+44*dice(i,3),f=g.createLinearGradient(x,0,x+l,0),a=.5*(1-Math.abs(y-16)/16);f.addColorStop(0,'rgba(255,255,255,0)');f.addColorStop(.6,'rgba(255,255,255,'+a+')');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(x,y,Math.min(l,126-x),1.6)}
    const map=new T.CanvasTexture(c),geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2)
    drift.mesh=new T.InstancedMesh(geo,Object.assign(new T.MeshStandardMaterial({map,transparent:true,opacity:.75,depthWrite:false}),{name:'Pinnatuisk'}),N);drift.mesh.name='Pinnatuisk';drift.mesh.frustumCulled=false;drift.mesh.userData.tileGeometry=true;outside.add(drift.mesh)
    for(let i=0;i<N;i++){drift.x[i]=AREA*dice(i,4);drift.z[i]=AREA*dice(i,5)}
  }
  const m=drift.mesh,cx=Math.round(camera.position.x),cz=Math.round(camera.position.z),l=Math.hypot(air.x,air.z)||1,ux=air.x/l,uz=air.z/l,a=m.instanceMatrix.array;m.visible=true;m.position.set(cx,level,cz)
  drift.turn=(drift.turn+1)%12
  for(let i=0;i<N;i++){
    const v=6+5*(i%7)/7;drift.x[i]+=ux*v*dt;drift.z[i]+=uz*v*dt
    let x=(drift.x[i]-cx)%AREA,z=(drift.z[i]-cz)%AREA;if(x<-AREA/2)x+=AREA;else if(x>AREA/2)x-=AREA;if(z<-AREA/2)z+=AREA;else if(z>AREA/2)z-=AREA
    if(i%12===drift.turn)drift.on[i]=lies(cx+x,cz+z)&&R.iceAt(cx+x,cz+z)?1:0
    const k=drift.on[i]*(1-Math.max(Math.abs(x),Math.abs(z))/(AREA/2)),w=k*(5+6*(i%5)/5),h=k*(.9+.9*(i%3)),o=i*16
    a[o]=ux*w;a[o+1]=0;a[o+2]=uz*w;a[o+4]=0;a[o+5]=1;a[o+6]=0;a[o+8]=-uz*h;a[o+9]=0;a[o+10]=ux*h;a[o+12]=x;a[o+13]=.09+.02*(i%9);a[o+14]=z;a[o+15]=1
  }
  m.instanceMatrix.needsUpdate=true
}

// ---- What who is on it hears and reads.
const mine={s:0,d:0,far:0,dir:1};let wasOpen=null,wasWhy='',stage=0,murmur=0,ridden='',onIt=false
onIce(m=>{
  if(m.road){
    for(const q of ends)q?.post?.board(m.road);if(m.road.limit)limitSign(m.road.limit)
    if(onIt&&m.road.why!==wasWhy){
      if(m.road.why==='sula')toast('Jää sulab! Kaldale on aega '+Math.max(1,Math.round((m.road.next-net.now())/60e3))+' minutit.')
      else if(wasOpen&&!m.road.open)toast('Jäätee suleti: '+(m.road.why==='pime'?'läheb pimedaks':'tuiskab')+'. Jää kannab, sõida rahulikult kaldale.')
    }
    wasOpen=m.road.open;wasWhy=m.road.why
  }
  if(m.me&&m.me.stage!==stage){
    if(m.me.stage>stage){G.shake=Math.max(G.shake,.12*m.me.stage);if(m.me.stage===3)toast('Jää murdub! Sõida minema!')}
    stage=m.me.stage
  }
  if(m.crossed){
    const first=!localStorage.getItem('jaatee');localStorage.setItem('jaatee','1')
    toast((first?'Esimest korda üle mere jää! ':'Üle jää '+R.ends[m.crossed.to].to+': ')+Math.floor(m.crossed.took/60)+' min '+m.crossed.took%60+' s.')
  }
})
function words(){
  onIt=p.room==='city'&&!!lies(p.x,p.z)&&p.y<level+1.6
  if(!onIt){ridden='';ice.me.strain=ice.me.stage=stage=0;return}
  const s0=mine.s;R.locate(p.x,p.z,mine);if(Math.abs(mine.s-s0)>.6)mine.dir=Math.sign(mine.s-s0);else mine.s=s0
  if(ridden&&!p.ride&&sheet().on&&R.tonnes(ridden,vehicles)>=.5&&mine.s>120&&mine.s<R.length-120)toast('Ära jäta masinat jääle: paari minutiga vajub see läbi.')
  ridden=G.passenger?'':p.ride||'';if(!ridden)ice.me.strain=ice.me.stage=stage=0
}
onFrame(205.95,dt=>{
  const on=sheet().on||ends[0]||ends[1]||ice.road.why!=='suvi'
  if(!on||p.room!=='city'||w.game){if(parts.size||ends[0]||ends[1]||drift.mesh?.visible){look();snow(dt,false)}return seldom}
  if(G.elapsed-scan>.3){scan=G.elapsed;look();words()}
  if(job){const end=performance.now()+1.2;do{const r=job.step.next();if(r.done){if(r.value){job.q.g=r.value;job.q.g.traverse(o=>{if(o.name==='Jäätee rada')punch(o)})}job=null}}while(job&&performance.now()<end)}
  people(dt);bars(dt);snow(dt,sheet().on&&eye.far<700)
  // The ice talks to itself now and then, far off; that is how one knows that it is whole.
  if(onIt&&G.elapsed>murmur){murmur=G.elapsed+14+22*Math.random();const a=Math.random()*6.3,d=160+200*Math.random();groan({x:p.x+Math.cos(a)*d,z:p.z+Math.sin(a)*d},.35)}
  if(onIt&&ice.me.strain>.45&&p.ride&&G.elapsed%1.6<dt)crackle(p,1)
})
// The line of the task: a warning goes before any other, the road's own only where there is none.
onFrame(308.6,()=>{
  if(!onIt||w.game||!p.ride||G.passenger)return seldom
  const warn=ice.me.strain>=.12;if(G.objective&&!warn||!warn&&mine.far>90)return
  const to=mine.dir>0?1:0,left=to?R.length-mine.s:mine.s,melts=ice.road.why==='sula'?Math.max(1,ice.road.next-net.now()):0
  G.goal('jaatee',R.lineOf({me:ice.me,road:ice.road,to:R.ends[to].to,left,t:own(),melts}))
})

// ---- The map: the road's line while it is there, and a mark at each end that says whether it is open.
const line=[];for(let s=0;s<=R.length;s+=250)line.push(R.spot(s))
mapPaint.push((c,X,Y)=>{
  if(ice.road.why==='suvi')return
  c.save();c.beginPath();for(const q of line)c.lineTo(X(q.x),Y(q.z));c.strokeStyle='#ffffff';c.lineWidth=5;c.stroke();c.setLineDash([9,6]);c.strokeStyle=ice.road.open?'#1e7d46':'#b3202a';c.lineWidth=3;c.stroke();c.restore()
})
// On the small map the ice itself too, so that one sees the ferries' channel, in squares of 30 m.
const ways=[1,-1].map(e=>{const l=[];for(let s=0;s<=R.length;s+=60)l.push(R.spot(s,e*R.off(s)));return l})
miniPaint.push((c,x,z,scale)=>{
  if(!sheet().on)return
  const r=Math.min(660,110/scale+120);R.locate(x,z,spot);if(spot.far>r+700)return
  c.save();c.fillStyle='#dcebf3'
  for(let v=Math.floor((z-r)/30)*30;v<z+r;v+=30){
    let from=null;for(let u=Math.floor((x-r)/30)*30;;u+=30){const end=u>x+r,t=!end&&lies(u+15,v+15)&&town.current(u+15,v+15),on=!end&&!!lies(u+15,v+15)&&(!t?.built||icy(t,u+15,v+15));if(on)from??=u;else if(from!=null){c.fillRect(from,v,u-from,30.5);from=null}if(end)break}
  }
  c.lineCap='butt'
  for(const l of ways){c.beginPath();for(const q of l)if(Math.abs(q.x-x)<r+90)c.lineTo(q.x,q.z);c.lineWidth=Math.max(9,4/scale);c.strokeStyle='#8fa3b3';c.stroke();c.lineWidth=Math.max(6,2.4/scale);c.strokeStyle='#ffffff';c.stroke()}
  c.restore()
})
const marks=R.gates.map((g,e)=>({id:'jaatee-'+e,x:g.x,z:g.z,color:0x1f5bb5,icon:'J',label:''}))
export const roadWords=r=>'Jäätee '+(r.open?'avatud'+(r.next?' kella '+until(r.next)+'-ni':'')+' · kuni '+String(r.limit).replace('.',',')+' t':'suletud · '+R.reasons[r.why].replace(/^Suletud:? /,'')+(r.why==='pime'&&r.next?', avatakse '+until(r.next):''))
onUi(466.2,()=>{
  const show=ice.road.why!=='suvi'
  for(const m of marks){const i=mapMarks.indexOf(m);if(show&&i<0)mapMarks.push(m);else if(!show&&i>=0)mapMarks.splice(i,1)}
  if(show&&marks[0].of!==ice.road){const t=roadWords(ice.road);for(const m of marks){m.label=t;m.of=ice.road}}
})
testApi({iceRoad:{rules:R,parts,ends,folk,marks,drift,own,get building(){return !!job},get mine(){return {...mine,onIt}}}})
