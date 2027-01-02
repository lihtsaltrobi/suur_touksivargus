// B2107: the bin lorry's crew, a job: the yard of Kolm Kotti on Betooni street and its boss Ülo Kolk, the round and what is odd at its
// stops, the weighbridge and the tip (waste-rules.js; how it looks: waste-art.js; the bins: waste-bins.js; the lorry's lift and press:
// waste-lorry.js; server/waste.mjs keeps the round and pays). One drives and one rolls the bins, or one does both. Away from it all
// nothing runs. A round of a player's own firm (B2108, waste-firm.js) is the same round with its own bins, lorry and till: the server
// says whose it is (run.own), and only the words differ here.
import {fit} from './goal-rules.js'
import {quits} from './pad-extras.js'
import {T,box,orb,cyl,dispose,sign,vehicle} from './art.js'
import * as sound from './sound.js'
import {toast,mapMarks} from './hud.js'
import {releaseMouse} from './input.js'
import {earned} from './earn.js'
import {track} from './job-registry.js'
import {isDown} from './folk.js'
import {clearings} from './clearings.js'
import {setExtras,slab,toWorld} from './props-rules.js'
import {G,w,p,net,town,outside,onSetup,onFrame,onKey,onPrompt,ask,testApi,distance,seldom,ui,floor,deed,seats} from './game.js'
import {looks,person,drop as gone,live,say} from './vargamae-people.js'
import * as R from './waste-rules.js'
import * as L from './waste-lorry-rules.js'
import * as B from './waste-bin-rules.js'
import {yardModel,tipModel,yardSolids,tipSolids,bag as bagModel} from './waste-art.js'
import {lorryOf,owners} from './waste-lorry.js'
import {dealt} from './waste-firm-places.js'
import {customers} from './waste-firm-lines.js'
import {say as euro} from './business-rules.js'
import {runs,own,mine,row,free,send,pour,catOut,teach} from './waste-bins.js'
import {sayOver} from './chats-bubble.js'

for(const q of [R.yard,R.tip])for(const u of [-14,0,14])for(const v of [-7,4]){const o=toWorld(q.x,q.z,q.a,u,v);clearings.push([o.x,o.z,9.5])}
{const o=R.at(R.tip,R.weigh.u,R.weigh.v+9);clearings.push([o.x,o.z,5])} // where one drives onto the bridge
// ---- Who is who: the boss in a track suit with a gold chain, the neighbour in a dressing gown, who runs after with a bag. All made up.
looks.prygiBoss={look:2,name:R.boss,at:{model:0,hair:0,hairColor:0,skin:1,gear:0,bag:3,tall:4,mass:15,fit:[6,1,1,2,2,10]},dress({head,body}){
  for(const d of [-1,1]){const g=box(body,0xe0b23c,d*.075,1.36,-.225,.03,.24,.02);g.rotation.z=d*.42;box(body,0xf2f0ea,d*.27,1.05,0,.02,.62,.2)}
  orb(body,0xe0b23c,0,1.235,-.24,.07,.07,.04);box(head,0x15181c,0,1.735,-.185,.3,.07,.05);box(head,0x2b2a28,0,1.6,-.19,.15,.03,.03);return {}}}
looks.prygiNaaber={look:1,name:'Ärganud naaber',at:{model:1,hair:2,hairColor:4,skin:0,gear:0,bag:3,jewel:0,tall:3,mass:6,fit:[8,9,4,2,2,10]},dress({head}){for(const [x,y] of [[-.1,1.9],[.04,1.93],[.13,1.86]])cyl(head,0xe08aa0,x,y,-.02,.1,.16,.1).rotation.z=1.57;return {}}}
looks.prygiKott={look:3,name:'Kotiga naaber',at:{model:0,hair:2,hairColor:2,skin:0,gear:0,bag:3,tall:6,mass:3,fit:[9,2,1,2,2,10]},dress(){return {}}}
const lines={
  ask:'„Hommik. Mina olen Kolk. Kastid on õues, auto on väravas ja linn ärkab. Kas sa oled see uus?“',
  how:'„Lihtne töö. Kast seinast auto taha, tõstukile, tühjaks. Täis kast on raske, ära jookse sellega. Lõpuks kaal ja jaam. Maksan kilo järgi, hilinejale vähem. Mida prügist leiad, sellest räägid mulle. Või ei räägi.“',
  busy:'„Ring on pooleli ja sina seisad siin. Kastid ise ei jaluta.“',
  bye:'„Võtmed lauale. Pole midagi isiklikku.“',
  done:['„Ilus. Homme jälle.“','„Kaal ei valeta. Sina ka mitte.“','„Tubli töö. Ma mäletan häid inimesi.“'],
  late:['„Linn ootas. Mina ka.“','„Prügi ei hiline kunagi. Sina küll.“'],
  part:['„Mõni kast jäi täis. Keegi helistas mulle.“'],
  shout:['Kell on kuus! Mis kriuksub?','Õlita see ratas ära!','Inimesed magavad!'],thanks:'No näed. Vaikne nagu öö.',
  wait:['Oota! Üks kott veel!','Pidage kinni!'],threw:'Aitäh! Päästsite nädala.',lost:'Eh. Järgmine kord siis.'
}
const pick=a=>a[Math.floor(Math.random()*a.length)]
let asked=0,looked=0,scan=9,you=null,crews=[],log=[],last='',told='',radio=0
const once=o=>{if(performance.now()-asked>350){asked=performance.now();send(o)}}

// ---- What a player's firm wants to know and to say (waste-firm.js): took() when one begins, over(o) after it, offer(): [answer, what follows] for who asks
// the boss, open(k): whether that firm looks for somebody.
export const firmHooks={took:null,over:null,offer:null,open:null}
const offers=()=>{const o=firmHooks.offer?.();return o?[o]:[]}

// ---- What the server says.
function receive(m){
  if(m.run){
    const v=m.run,was=runs.get(v.id)
    const r=was&&was.v.seed===v.seed?was:{q:dealt(v),people:was?.people||{},said:{}}
    const before=was?.v;r.v=v;runs.set(v.id,r);if(v.own)owners.set(v.ride,v.own);else owners.delete(v.ride)
    if(before&&before.seed===v.seed)for(let k=0;k<v.odd.length;k++)if(v.odd[k]!==before.odd[k])turned(r,k,v.odd[k])
    if(before&&!before.kg&&v.kg&&v.id===own.id){sound.ping();toast('Kaal: '+v.kg+' kg · tagurda punkri ette')}
    if(before&&!before.out&&v.out)r.drops=0
  }
  if(m.fell){
    const r=runs.get(m.run?.id);if(r&&r.v.id===own.id){
      const g=R.goodOf[m.fell.good];if(g){sound.ping();toast('Leid: '+g[1]+' · +€'+g[2])}
    }
  }
  if(m.gone){const r=runs.get(m.gone);if(r)clear(r);runs.delete(m.gone);if(own.id===m.gone){own.id=0;own.held=own.lift=null}}
  if(m.error){last=m.error;toast(m.error)}
  if(m.paid&&customers[m.paid.p]){sound.ping();toast(customers[m.paid.p].who+': „'+customers[m.paid.p].thanks+'“ · kassasse +'+euro(m.paid.cents))}
  if(m.crews)crews=m.crews
  if(m.log)log=m.log
  if('you' in m){
    you=m.you;const id=you?.id||0;if(id!==own.id){own.id=id;own.held=own.lift=null}
    if(you?.ask&&!you.shown){you.shown=true;setTimeout(find,2600)}
  }
  if(m.did){last=m.did;sound.thud(.6);toast(m.did==='take'?'Ring sinu · istu prügiautosse':'Oled ringil kaasas');firmHooks.took?.()}
  if(m.chose){last='chose';toast({jata:'Jäi sinu kätte',press:'Press tegi oma töö',boss:'Ülo Kolk võttis vaikides vastu'}[m.chose.how])}
  if(m.over)over(m.over)
}
function over(o){
  last=o.how;if(o.firm){ownOver(o);return firmHooks.over?.(o)}
  if(o.how==='done'){
    const words=pick(o.left?lines.part:o.late>15000?lines.late:lines.done)
    toast(R.boss+': '+words+(o.pay?' · '+o.kg+' kg · +€'+o.pay:''))
    if(o.pay){earned(o.pay,'waste');sound.ping();deed('good')}
    radio=performance.now()+3800
  }else toast(o.how==='quit'?R.boss+': '+lines.bye:'Ring jäi pooleli')
  firmHooks.over?.(o)
}
// A round of a player's firm: its till has what the customers paid, a friend their share.
function ownOver(o){
  if(o.firm.gone)return toast(o.how==='done'?'Firmat enam ei ole. Ring läks täiesti tasuta':'Ring jäi pooleli')
  if(o.how!=='done')return toast('Ring jäi pooleli · tühjad kastid lähevad arvesse')
  toast(o.firm.name+': ring on tehtud'+(o.pay?' · sinu osa +€'+o.pay:o.firm.till?' · kassas +'+euro(o.firm.till):''))
  if(o.pay){earned(o.pay,'waste');deed('good')}
  sound.ping();if(o.firm.broke)setTimeout(()=>{sound.thud(2);toast('Auto köhis, kustus ja läks remonti')},3200)
}
// Something odd was dealt with, or began.
function turned(r,k,s){
  const t=r.q.stops[k].trouble,stop=r.q.stops[k];if(distance(stop)>70)return
  if(t==='kass'&&s===2){catOut(stop);if(r.v.id===own.id)toast('Kass välja, kast vaba')}
  if(t==='kinni'&&s===2){sound.clang(2);if(r.v.id===own.id)toast('Kast on lahti')}
  if(t==='auto'&&s===2)sound.thud(1)
}
// ---- What turned up: the player's own choice, written down for later.
function find(){
  const o=you?.ask&&R.oddOf[you.ask];if(!o||w.game||ui.modal)return
  releaseMouse();ui.choose(o[1],o[2],Object.entries(R.choices).map(([k,t])=>[t,()=>{send({odd:k});if(you)you.ask=''}]),{here:true})
}

// ---- The yard and the tip, there while one is near.
const places=[{k:'yard',q:R.yard,make:yardModel,solids:yardSolids},{k:'tip',q:R.tip,make:tipModel,solids:tipSolids}]
let boss=null,board=null
function look(){
  if(net.online&&looked!==net.id){looked=net.id;net.send({prygi:{look:true}})}
  const on=p.room==='city'&&!w.game
  for(const o of places){
    const d=distance(o.q),t=town.current?.(o.q.x,o.q.z)
    if(o.g&&(!on||d>330||o.tile!==t)){dispose(o.g);o.g=null;setExtras('waste-'+o.k,[]);if(o.k==='tip')board=null}
    if(!o.g&&on&&d<300&&t?.built){o.tile=t;const low=town.height(o.q.x,o.q.z);o.g=o.make(outside,(u,v)=>{const c=toWorld(o.q.x,o.q.z,o.q.a,u,v);return town.height(c.x,c.z)-low});o.g.name=o.k==='yard'?'Kolme Koti õu':'Jäätmejaam';o.g.position.set(o.q.x,town.height(o.q.x,o.q.z)+.02,o.q.z);o.g.rotation.y=o.q.a;setExtras('waste-'+o.k,o.solids((x,z)=>town.height(x,z)))}
  }
  const near=on&&places[0].g&&distance(R.bossAt)<75
  if(near&&!boss)boss=person('prygiBoss',R.bossAt,{role:true,talk:false})
  if(!near&&boss){gone(boss);boss=null}
  if(boss&&distance(R.bossAt)<14&&!own.id)send({look:true})
}
function weight(text){
  const g=places[1].g;if(!g||board?.text===text)return
  if(board)dispose(board.m);const m=sign(g,text,R.weigh.u+2.9,3.05,R.weigh.v-3.46,1.9,.62,'#10161d','#ffb13d');m.rotation.y=Math.PI;board={text,m}
}
onSetup(()=>{
  net.onPrygi=receive
  mapMarks.push({x:R.bossAt.x,z:R.bossAt.z,color:0xe8842a,icon:'!',label:'Prügivedu · '+R.firm},tipMark)
  if(net.online)look()
})
const tipMark={x:R.tip.x,z:R.tip.z,color:0x2f5d86,icon:'!',label:'Jäätmejaam · prügiautod'},stopMarks=[]

// ---- Words with the boss.
function talk(){
  releaseMouse();const o={who:boss?.g}
  if(mine())return ui.choose(R.boss,lines.busy,[['Lähen',()=>{}],['Annan ringi ära',()=>once({quit:true})]],o)
  const list=[['Võtan ringi',()=>once({take:true})]]
  for(const [id,name,where] of crews.filter(c=>!c[3]).slice(0,2))list.push(['Lähen '+(name||'teise')+' autole · '+where,()=>once({join:id})])
  list.push(...offers())
  ui.choose(R.boss,lines.ask,[...list,['Kuidas see käib?',()=>setTimeout(()=>ui.choose(R.boss,lines.how,[...list,['Teine kord',()=>{}]],o),50)],['Teine kord',()=>{}]],o)
}
quits(()=>own.id&&!w.game?'Töö: Prügivedaja':'')
onKey(50.54,e=>{if(e.code==='KeyX'&&own.id&&!w.game&&!p.ride&&!p.seat&&!own.held){ui.choose('Prügiring',mine()?.v.own?'Kas jätad ringi pooleli? Täis kastid jäävad ootama.':'Kas jätad ringi pooleli? Tasu selle eest ei tule.',[['Teen lõpuni',()=>{}],['Jätan pooleli',()=>once({quit:true})]],{here:true});return true}})
const mineLorry=()=>{const r=mine();return r&&p.ride===L.type&&G.rideId===r.v.ride?r:null}
onPrompt(76.4,()=>{
  const r=mineLorry()
  if(r&&r.v.kg&&!r.v.out&&Math.abs(p.speed||0)<.6&&R.atPit(p))return ask('E','Tühjenda koorem',()=>once({empty:true}))
  if(!free())return false
  if(boss&&!isDown(boss.g)&&!own.held&&distance(boss.g.position)<R.reach.talk)return ask('E','Räägi · '+R.boss,talk)
  const m=mine()
  // B2108: somebody's own firm looks for a loader: at the back of its lorry.
  if(!m&&!own.held)for(const r of runs.values())if(r.v.own&&r.v.crew.length<R.crewMost){
    const v=lorryOf(r.v.ride),back=v&&toWorld(v.x,v.z,v.a,0,L.tail+1);if(back&&firmHooks.open?.(r.v.own.k)&&Math.hypot(p.x-back.x,p.z-back.z)<2.4)return ask('E','Tule kaasa · '+r.v.own.name,()=>once({join:r.v.id}))
  }
  if(!m||own.held)return false
  // The step at the back, before the wall one could write on.
  const lift=!own.lift&&seats.offer();if(lift&&lift.type===L.type&&lift.at>1)return ask('E','Astu astmele',()=>seats.board(lift))
  if(you?.ask&&!m.v.bins.some(o=>o[6]&&Math.hypot(p.x-o[11],p.z-o[12])<2.1)&&lorryOf(m.v.ride)&&distance(lorryOf(m.v.ride))<8&&!own.lift)return ask('E','Vaata leidu',find)
  for(let k=0;k<m.q.stops.length;k++){
    const s=m.q.stops[k];if(s.trouble!=='auto'||m.v.odd[k]===2)continue
    const door=toWorld(s.lorry[0],s.lorry[1],s.lorry[2],-1.5,-.2);if(Math.hypot(p.x-door.x,p.z-door.z)<1.9||Math.hypot(p.x-s.lorry[0],p.z-s.lorry[1])<2.1)return ask('E','Koputa aknale',()=>{sound.thud(1.1);once({knock:k})})
  }
  return false
})

// ---- What goes on at the stops: the car in the way, the neighbour, who runs with a bag.
let solids=''
function clear(r){for(const o of Object.values(r.people))lose(o);r.people={}}
function lose(o){if(o.o)gone(o.o);if(o.car)dispose(o.car);if(o.bag)dispose(o.bag);if(o.words)dispose(o.words)}
const plan={see:null,pose:'',talk:false,to:null,speed:1.3}
function stopLife(r,k,dt){
  const s=r.q.stops[k],t=s.trouble,v=r.v.odd[k],since=net.now()-(r.v.when[k]||0),d=distance(s);let o=r.people[k]
  const want=d<85&&(t==='auto'?v!==2||since<6000:t==='naaber'?v===1||v===2&&since<9000:t==='jooksja'?v===1&&since>0||v===2&&since<7000:false)
  if(!want){if(o){lose(o);delete r.people[k]}return}
  if(!o)o=r.people[k]={}
  if(t==='auto'){
    const [x,z,a]=s.lorry
    if(!o.car){o.car=new T.Group();outside.add(o.car);vehicle(o.car,'Car',0x8a3b3b);o.car.rotation.y=a;o.car.name='Ees seisev auto'}
    const go=v===2?Math.max(0,since-900)/1000:0,m=go*go*1.9;o.car.position.set(x-Math.sin(a)*m,floor(x-Math.sin(a)*m,z-Math.cos(a)*m),z-Math.cos(a)*m)
    if(v&&!o.words){o.words=sayOver(o.car,v===2?'Juba lähen!':'Mis? Kell on kuus.',0,2.2,0);o.state=v}
    if(o.state&&o.state!==v&&o.words){dispose(o.words);o.words=null}
  }
  if(t==='naaber'){
    const c=Math.cos(s.a),n=Math.sin(s.a),home={x:s.x+n*.5+c*2.4,z:s.z+Math.cos(s.a)*.5-n*2.4,a:s.a+Math.PI}
    if(!o.o)o.o=person('prygiNaaber',home,{role:true,talk:false})
    if(v===1&&G.elapsed>(o.next||0)){o.next=G.elapsed+6;say(o.o,pick(lines.shout),4)}
    if(v===2&&!o.ok){o.ok=true;say(o.o,lines.thanks,5)}
    plan.to=null;plan.see=p;plan.pose=v===1?'fist':'fold';plan.talk=v===1;live(o.o,dt,plan)
  }
  if(t==='jooksja'){
    const q=lorryOf(r.v.ride)
    if(!o.o){o.o=person('prygiKott',{x:s.x+Math.sin(s.a)*.4,z:s.z+Math.cos(s.a)*.4,a:s.a},{role:true,talk:false});o.bag=bagModel(outside,0);o.way=[...s.way.map(([x,z])=>({x,z}))];say(o.o,pick(lines.wait),4)}
    const g=o.o.g.position,back=q&&toWorld(q.x,q.z,q.a,.9,L.tail+1.1);let to=null
    if(v===1&&back){
      const far=Math.hypot(back.x-g.x,back.z-g.z)
      if(far>60){if(!o.lost){o.lost=true;say(o.o,lines.lost,5)}}
      else{to=o.way[0]||back;if(o.way[0]&&Math.hypot(o.way[0].x-g.x,o.way[0].z-g.z)<.6)o.way.shift()
        if(far<1.3){to=null;if(Math.abs(q.speed)<1&&since>3000&&r.v.id===own.id&&G.elapsed>(o.told||0)){o.told=G.elapsed+1;send({caught:k})}}
        if(G.elapsed>(o.next||0)){o.next=G.elapsed+7;say(o.o,pick(lines.wait),4)}}
    }
    if(v===2&&!o.ok){o.ok=true;say(o.o,lines.threw,5);pour(r.v.ride,1);sound.thud(1)}
    plan.to=to;plan.speed=3.4;plan.see=q||p;plan.pose='';plan.talk=false;live(o.o,dt,plan)
    o.bag.visible=v===1;const a=o.o.a;o.bag.position.set(g.x-Math.cos(a)*-.34-Math.sin(a)*.12,g.y+.42,g.z+Math.sin(a)*-.34-Math.cos(a)*.12)
  }
}
onFrame(343.7,dt=>{
  if((scan+=dt)>.5){scan=0;look();if(own.id)advise()}
  if(boss&&!isDown(boss.g)){const d=distance(boss.g.position);plan.to=null;plan.see=d<18?p:null;plan.pose=d<5?'hips':'fold';plan.talk=d<4;live(boss,dt,plan)}
  if(radio&&performance.now()>radio){
    radio=0;if(!own.id&&distance(R.tip)<90&&!w.game&&!ui.modal){releaseMouse();ui.choose(R.boss+' · raadio','„Auto on soe ja linn on suur. Kas teed veel ühe ringi?“',[['Võtan ringi',()=>once({take:true})],...offers(),['Aitab tänaseks',()=>{}]],{here:true})}
  }
  const blocks=[]
  for(const r of runs.values()){
    if(p.room!=='city'||w.game){clear(r);continue}
    for(let k=0;k<r.q.stops.length;k++)if(r.q.stops[k].trouble){stopLife(r,k,dt);const s=r.q.stops[k];if(s.trouble==='auto'&&r.v.odd[k]!==2&&distance(s)<85)blocks.push([r.v.id+':'+k,s.lorry])}
    // The load comes out over the pit for some seconds.
    if(r.v.out){const n=Math.floor((net.now()-r.v.out)/420);if(n>(r.drops||0)&&n<15){r.drops=n;pour(r.v.ride,2,true);if(n%3===1&&distance(R.tip)<60)sound.rustle(.5)}}
  }
  const key=blocks.map(b=>b[0]).join();if(key!==solids){solids=key;setExtras('waste-cars',blocks.map(([,[x,z,a]])=>slab(x,z,1.8,4.3,floor(x,z)+1.45,a)))}
  // The bridge weighs who stands on it.
  const r=mineLorry();if(r&&!r.v.kg&&r.v.load>0&&Math.abs(p.speed||0)<.5&&R.onScale(p))once({weigh:true})
  if(places[1].g){const o=[...runs.values()].find(r=>r.v.kg&&!r.v.out);weight(o?o.v.kg+' kg':'0 kg')}
  if(!own.id&&!boss&&!runs.size&&!places[0].g&&!places[1].g&&!radio)return seldom
})

// ---- What to do next.
export function next(r=mine()){
  if(!r)return null
  if(r.v.kg)return {kind:'pit',at:R.at(R.tip,R.pit.u,R.pit.v)}
  const k=r.q.stops.findIndex((_,k)=>r.q.bins.some((b,i)=>b.stop===k&&!r.v.bins[i][8]))
  if(k<0)return {kind:'scale',at:R.at(R.tip,R.weigh.u,R.weigh.v)}
  return {kind:'stop',k,at:{x:r.q.stops[k].lorry[0],z:r.q.stops[k].lorry[1]},stop:r.q.stops[k]}
}
function advise(){
  const r=mine();if(!r)return;const n=next(r),v=lorryOf(r.v.ride)
  if(n.kind==='stop'&&p.ride===L.type&&Math.hypot(p.x-n.at.x,p.z-n.at.z)<32&&told!==r.v.id+':'+n.k){told=r.v.id+':'+n.k;toast(n.stop.address+' · pea kinni ja mine kasti järele')}
  if(n.kind==='scale'&&told!=='scale'+r.v.id){told='scale'+r.v.id;toast('Kõik kastid tühjad · sõida jäätmejaama kaalule')}
  // Its own marks on the map: the stops still to do.
  const left=r.q.stops.map((s,k)=>({s,k})).filter(({k})=>r.q.bins.some((b,i)=>b.stop===k&&!r.v.bins[i][8])),key=r.v.id+left.map(o=>o.k).join()
  if(advise.key!==key){advise.key=key;unmark();for(const {s} of left){const m={x:s.lorry[0],z:s.lorry[1],color:0xffa21f,icon:'!',label:s.id&&customers[s.id]?.name||'Kast · '+s.address};stopMarks.push(m);mapMarks.push(m)}}
  if(v&&v.o&&!p.ride&&n.kind==='stop'&&distance(n.stop)<30)teach('stop','Veoki taga on tõstuk · kast sinna')
}
function unmark(){for(const m of stopMarks.splice(0)){const i=mapMarks.indexOf(m);if(i>=0)mapMarks.splice(i,1)}}
const status=()=>{
  const r=mine();if(!r)return ''
  const n=next(r),left=r.v.end-net.now(),time=r.v.own?r.v.own.name:left>0?'aega '+R.clock(left):'hilined '+R.clock(-left),done=r.v.bins.filter(b=>b[8]).length
  if(r.v.out)return 'Oota, koorem läheb punkrisse'
  if(n.kind==='pit')return 'Tagurda punkri ette · '+r.v.kg+' kg · '+time
  if(n.kind==='scale')return 'Sõida jäätmejaama kaalule · '+time
  return fit('Tühjenda kastid: ',n.stop.address,' · '+done+'/'+r.v.bins.length+' · '+time)
}
onFrame(302.91,()=>{if(!own.id){if(stopMarks.length){unmark();advise.key=''}return seldom}if(!w.game&&!G.objective)G.goal('waste',status())})
track('waste',{
  at:()=>({...R.bossAt,label:R.firm}),
  step(){
    const r=mine();if(!r)return {i:0,at:{...R.bossAt,label:R.boss}}
    const n=next(r),v=lorryOf(r.v.ride)
    if(p.ride!==L.type&&!p.seat&&v&&distance(v)>45&&!own.held)return {i:1,at:{x:v.x,z:v.z,label:'Prügiauto'}}
    return n.kind==='stop'?{i:1,at:{...n.at,label:n.stop.address},text:status()}:{i:n.kind==='scale'?2:3,at:{...n.at,label:'Jäätmejaam'},text:status()}
  },
  stop(){if(own.id)once({quit:true})}
})
testApi({waste:{R,L,B,runs,own,mine,next,row,send,lorryOf,receive,status,talk,find,get you(){return you},get log(){return log},get last(){return last},get boss(){return boss},prompt:()=>G.action?.label}})
