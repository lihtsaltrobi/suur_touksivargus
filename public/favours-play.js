// B1795: how each favour of favours-rules.js is done and what stands there. scenes: the things everybody sees by the
// giver. plays: the doing itself, for the one player who helps: {first, frame(dt), late(), prompt(show), status(), end(),
// thanks(answer), thanker, bye}. reset() puts a scene back when somebody gave up. favours.js loads this file when a giver
// is near and calls it only then; api is its side of it. Steps go to the server with api.step().
import {fit} from './goal-rules.js'
import {T,vehicle,orb,group,sign,dispose,cyl,shells} from './art.js'
import {poseResident} from './care-art.js'
import {follow} from './care-rules.js'
import {heard as through} from './hush.js'
import {puff} from './puffs.js'
import {headingOf} from './facing.js'
import {setExtras,slab,post} from './props-rules.js'
import * as sound from './sound.js'
import * as R from './favours-rules.js'
import * as A from './favours-art.js'
import {now as calendar} from './season.js'
import {WALK} from './boost.js'
import {G,p,w,ui,net,pad,camera,outside,distance} from './game.js'
import {show as onScreen} from './screen.js'

export const marker=A.marker
// B1982: who else and which car belong to a scene, for favours.js to have them made before it. car() hands over the one made.
export const looks={coffee:q=>[['builder',R.mateOf(q.seed).look]],queue:()=>[['seller'],['line0'],['line1'],['line2'],['line1']],parked:q=>q.cast.map(m=>['man',m.look])}
export const cars={push:['Wagon',0x8f7a45],parked:['Crossover',0x3d6fa8]}
const made=new Map()
export function stock(kind){const c=cars[kind];if(c&&!made.has(kind))made.set(kind,vehicle(new T.Group(),...c))}
export function clearStock(){for(const o of made.values())dispose(o);made.clear()}
function car(kind){
  const o=made.get(kind);if(!o)return vehicle(outside,...cars[kind])
  made.delete(kind);outside.add(o);shells.add(o);return o // guns.js forgets a car that is not in the scene
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),mix=(a,b,k)=>a+(b-a)*k
const to=(q,s=0,n=0,c)=>({x:q.x+c.u.x*s+c.n.x*n,z:q.z+c.u.z*s+c.n.z*n})
const metres=d=>Math.round(d)+' m'
const put=(o,q,y,a)=>{o.position.set(q.x,y,q.z);if(a!==undefined)o.rotation.y=a}
const smooth=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)}
// Somebody who walks to a place; true when there.
function walk(fig,q,dt,pace,api){
  const at=fig.position,d=Math.hypot(q.x-at.x,q.z-at.z),k=Math.min(d,pace*dt),dx=d>1e-3?(q.x-at.x)/d:0,dz=d>1e-3?(q.z-at.z)/d:0
  at.x+=dx*k;at.z+=dz*k;at.y=api.lift(at);poseResident(fig,G.elapsed,dx*k,dz*k);return d-k<.05
}
const face=(fig,q)=>poseResident(fig,G.elapsed,q.x-fig.position.x,q.z-fig.position.z)
// What the player carries, in their right hand.
const palm=new T.Vector3()
function inHand(o,drop=.02){
  const fore=G.actors.get('me')?.body?.userData.joints?.forearms?.[1]
  if(fore){palm.set(0,-.38,-.04);fore.localToWorld(palm)}else palm.set(p.x+Math.cos(p.a)*.35,p.y+.95,p.z-Math.sin(p.a)*.35)
  o.position.set(palm.x,palm.y-drop,palm.z);o.rotation.y=p.a;o.visible=!w.game
}
// A sound with a place: from where it comes, quieter and duller behind a house.
function chirp(key,at,notes,{level=.2,far=80,type='sine'}={}){
  const live=sound.outside(),d=distance(at),wall=through('favour:'+key,at.x,at.z),loud=level*Math.max(0,1-d/far)**1.6*wall.level
  if(!live||loud<.001)return
  const {ctx,master}=live,t=ctx.currentTime+.01,g=ctx.createGain(),f=ctx.createBiquadFilter(),pan=ctx.createPanner()
  f.type='lowpass';f.frequency.value=Math.min(20000,wall.hz);pan.panningModel='HRTF';pan.rolloffFactor=0
  if(pan.positionX){pan.positionX.value=at.x;pan.positionY.value=at.y??p.y;pan.positionZ.value=at.z}else pan.setPosition(at.x,at.y??p.y,at.z)
  g.gain.value=loud;g.connect(f);f.connect(pan);pan.connect(master)
  let end=t
  for(const [when,hz,len,to] of notes){
    const o=ctx.createOscillator(),e=ctx.createGain();o.type=type;o.frequency.setValueAtTime(hz,t+when);if(to)o.frequency.linearRampToValueAtTime(to,t+when+len)
    e.gain.setValueAtTime(0,t+when);e.gain.linearRampToValueAtTime(1,t+when+.01);e.gain.setValueAtTime(1,t+when+len*.7);e.gain.linearRampToValueAtTime(0,t+when+len)
    o.connect(e);e.connect(g);o.start(t+when);o.stop(t+when+len+.02);end=Math.max(end,t+when+len)
  }
  setTimeout(()=>pan.disconnect(),(end-ctx.currentTime+.3)*1000)
}
const tune=[[0,988,.12],[.14,1319,.12],[.28,1175,.12],[.42,1568,.22],[.8,988,.12],[.94,1319,.12],[1.08,1175,.12],[1.22,1568,.22]]
const crank=(at,ok)=>chirp('car',at,ok?[[0,62,.16,70],[.2,60,.16,72],[.4,70,1.6,118]]:[[0,58,.18,66],[.25,54,.18,62],[.5,48,.3,30]],{type:'sawtooth',level:.32,far:70})
const mew=at=>chirp('gull',at,[[0,1150,.18,820],[.24,1100,.2,760]],{type:'triangle',level:.13,far:50})

// ---- The view finder and the ladder's level, over the picture.
let view=null
function screen(){
  if(view)return view
  const o=document.createElement('div');o.id='favourView';o.hidden=true
  o.innerHTML='<div class="frame"><b></b></div><div class="level"><b></b><i></i></div>';onScreen(o,'panel')
  return view={o,frame:o.querySelector('.frame'),text:o.querySelector('.frame b'),level:o.querySelector('.level'),dot:o.querySelector('.level i'),word:o.querySelector('.level b')}
}
const show=(o,on)=>{const v=screen();v.o.hidden=!on;v.frame.hidden=o!=='frame';v.level.hidden=o!=='level';return v}
const hide=()=>{if(view)view.o.hidden=true}
const write=(el,text)=>{if(el.textContent!==text)el.textContent=text}

// ---- What stands there. Solid things go to G.props (props.js) under the giver's key.
const block=(c,list)=>setExtras('favour:'+c.k,list)
const undo=c=>{const o=group(outside);c.props.push(o);o.addEventListener('removed',()=>setExtras('favour:'+c.k,[]))}
export const scenes={
  push(c,api){
    c.type='Wagon';c.home={...c.car};c.car={...c.car};c.auto=car('push');c.props.push(c.auto);c.gone=0
    c.live=()=>{
      const busy=G.elapsed&&(c.m||c.pushed||c.rec?.by)&&c.end===null
      c.fig.visible=!busy&&c.end===null
      if(c.rec?.by&&!c.pushed){const s=Math.max(0,(c.at.x-c.home.x)*c.u.x+(c.at.z-c.home.z)*c.u.z);if(s>2)Object.assign(c.car,to(c.home,s,0,c))}
      if(c.end!==null){const s=Math.max(0,(net.now()-c.end)/1000-1.2);c.stay=true;const q=c.last||(c.last={...c.car});Object.assign(c.car,to(q,Math.min(34,1.6*s*s),0,c));c.auto.visible=s<4.4}
      put(c.auto,c.car,api.lift(c.car),c.car.a)
    }
  },
  coffee(c,api){
    const m=c.mateIs=R.mateOf(c.seed);c.mate=api.person('builder','Ehitaja '+m.n,c.spots[0],c.a,{talk:false},m.look);c.props.push(c.mate)
    const heap=group(outside,c.spots[0].x+c.n.x*.9,api.lift(c.spots[0]),c.spots[0].z+c.n.z*.9);c.props.push(heap)
    orb(heap,0x9a9288,0,.05,0,1.1,.5,.9);cyl(heap,0x3f5f8a,.7,.2,.1,.3,.4,.3)
    c.live=()=>face(c.mate,c.drink?p:distance(c.mate.position)<14?p:c.at)
  },
  scooter(c,api){
    const y=api.lift(c.spots[0]);c.finds=[0,1,2].map(i=>{const o=A.find(outside,i),q=to(c.at,[1.1,1.9,3][i],[.6,.7,.5][i],c);o.visible=false;put(o,q,api.lift(q),c.a+[.4,0,.9][i]);c.props.push(o);return o})
    c.shore=y;c.live=()=>{if(!c.fishing)c.finds.forEach((o,i)=>{o.visible=i<c.m})}
  },
  photo(c,api){const q=to(c.at,1.1,0,c),o=A.streetSign(outside,c.street);put(o,q,api.lift(q),c.a);c.props.push(o);c.sign=q;undo(c);block(c,[post(q.x,q.z,.08,api.lift(q)+2.4)])},
  gulls(c,api){
    const q=to(c.at,0,-.85,c),o=A.table(outside);put(o,q,api.lift(q),c.a);c.props.push(o);c.table={...q,o};undo(c);block(c,[slab(q.x,q.z,1.9,.8,api.lift(q)+.85,c.a)])
    c.birds=[0,1,2,3].map(i=>{const b=A.gull(outside,i===3);c.props.push(b);b.visible=i<3;return {o:b,x:0,z:0,h:0,big:i===3,mode:'idle',t:0}})
    c.live=()=>{
      if(c.guarding)return
      c.birds.forEach((b,i)=>{const s=[-3.2,3.6,2.1][i]??9,out=[-.2,.3,1.5][i]??2,q=to(c.at,s+.5*Math.sin(G.elapsed*.4+i*2),out,c);b.o.visible=i<3&&c.end===null;put(b.o,q,api.lift(q)+.04*Math.abs(Math.sin(G.elapsed*2.2+i)),headingOf(c.table.x-q.x,c.table.z-q.z));b.o.userData.flap(G.elapsed,false)})
    }
  },
  ladder(c,api){
    const q=to(c.at,0,.75,c),o=A.lamp(outside);put(o,q,api.lift(q),c.a);c.props.push(o);c.lamp=o;undo(c);block(c,[post(q.x,q.z,.1,api.lift(q)+3.8)])
    c.live=()=>{c.up=c.rec?.by&&c.end===null?1.75:0;if(c.end!==null||c.m>=2)o.userData.on(true);else if(!c.held)o.userData.on(false)}
    c.pose=(c,j)=>{if(c.up)for(const [i,a] of j.arms.entries())a.rotation.set(2.7,0,(i?1:-1)*.12)}
  },
  queue(c,api){
    const q=to(c.at,6.2,1.5,c),o=A.kiosk(outside),y=api.lift(q);put(o,q,y,c.a);c.props.push(o);undo(c);block(c,[slab(q.x,q.z,2.5,1.7,y+2.6,c.a)])
    c.slot=i=>to(c.at,6-1.2*i,-.15,c);c.clerk=api.person('seller','Kioski müüja',to(c.at,6.2,1.75,c),c.a,{talk:false});c.props.push(c.clerk)
    c.folks=[0,1,2,3].map(i=>{const f=api.person(['line0','line1','line2','line1'][i],['Punapäine naine','Tutimütsiga mees','Kannatlik proua','Vaikne mees'][i],c.slot(i),0);c.props.push(f);return f})
    c.live=dt=>{face(c.clerk,c.slot(0));c.fig.visible=!(c.rec?.by&&c.end===null);if(!c.queueing)c.folks.forEach((f,i)=>{f.visible=true;const q=c.slot(i);put(f,q,api.lift(q));poseResident(f,G.elapsed,c.u.x,c.u.z)})}
  },
  parked(c,api){
    c.type='Crossover';c.auto=car('parked');put(c.auto,c.car,api.lift(c.car),c.car.a);c.props.push(c.auto);c.car={...c.car}
    const gate=group(outside,0,0,0),q=to(c.at,4.4,2,c);c.props.push(gate);put(gate,q,api.lift(q),c.a)
    for(const d of [-1.7,1.7])cyl(gate,0x3a4552,d,.65,0,.12,1.3,.12);for(const y of [.45,.8,1.1])cyl(gate,0x6b7480,0,y,0,.04,3.4,.04).rotation.z=Math.PI/2
    sign(gate,'VÄRAV · ÄRA PARGI',0,.95,-.05,2,.3,'#ffffff','#c02b38').rotation.y=Math.PI
    c.folks=c.cast.map((m,i)=>{const f=api.person('man',m.who,c.spots[i],c.a,{talk:!0,lines:[m.line]},m.look);c.props.push(f);return f})
    c.live=dt=>{
      c.folks.forEach((f,i)=>{if(i!==c.driver)face(f,distance(f.position)<9?p:{x:f.position.x-c.n.x,z:f.position.z-c.n.z})})
      if(c.end!==null){
        const s=(net.now()-c.end)/1000,f=c.folks[c.driver??=R.answerOf(c.seed,3)];c.stay=true;c.bye=11
        if(s<4)walk(f,to(c.car,0,1.3,c),dt,gap(f.position,c.car)>14?7:4,api);else f.visible=false
        if(s>4.6){const k=s-4.6,q=c.last||(c.last={...c.car});Object.assign(c.car,{x:q.x-Math.sin(q.a)*1.8*k*k,z:q.z-Math.cos(q.a)*1.8*k*k});put(c.auto,c.car,api.lift(c.car));c.auto.visible=k<4}
      }
    }
  },
}
export function reset(c,api,ended){
  if(c.kind==='push'){c.pushed=false;if(!ended)Object.assign(c.car,c.home)}
  if(c.kind==='scooter')c.fishing=false
  if(c.kind==='gulls'&&!ended){c.guarding=false;for(const o of c.table.o.userData.pies)o.visible=true}
  if(c.kind==='ladder'){c.held=false;c.lamp.userData.lean.rotation.z=0;c.fig.rotation.z=0}
  if(c.kind==='queue'){c.queueing=false}
  c.drink=false;c.eyes=null
}

// ---- The doing.
export const plays={
  phone(c,api){
    const [q]=c.spots,o=A.phone(outside);put(o,q,api.lift(q),c.a+1);let found=false,last=-1
    const at={x:q.x,z:q.z,y:api.lift(q)+.1}
    return {
      first:'Nüüd heliseb! Kuula hoolega.',
      frame(){
        const beat=G.elapsed%4.4,on=beat<1.7
        if(!found){
          o.userData.face.visible=on;o.rotation.z=on?.07*Math.sin(G.elapsed*60):0
          const n=Math.floor(G.elapsed/4.4);if(n!==last&&on){last=n;chirp('phone',at,tune,{level:.42,far:85,type:'square'})}
        }
      },
      late(){if(found)inHand(o,.02)},
      prompt(ask){
        if(!found)return distance(q)<2.3&&ask('Võta telefon',()=>api.step({},()=>{
          found=true;o.userData.face.visible=false;api.goal(c.at)
          const {caller:[who],call:text,answers:say,replies:reply}=c.K.say
          ui.choose(who+' helistab',text,say.map((t,i)=>[t,()=>api.note(who+': „'+reply[i]+'“')]),{here:true})
        }))
        return distance(c.at)<R.reach&&ask('Anna telefon '+c.q.g+'le',()=>api.step())
      },
      status(){
        if(found)return 'Vii leitud telefon '+c.q.g+'le · '+metres(distance(c.at))
        const d=distance(q);return 'Otsi kadunud telefoni helina järgi · see on '+(d>50?'vaevu kuulda':d>28?'kaugel':d>13?'lähemal':d>5?'päris lähedal':'siinsamas jalgade ees')
      },
      end(){dispose(o)}
    }
  },
  push(c,api){
    let v=0,s=0,tries=0,told=0,sent=0,shut=false
    const {car,home}=c,limits=[13,31];c.pushed=true
    api.goal(to(home,-2.9,0,c),'Lükka siit')
    return {
      first:c.K.say.first,thanks:()=>c.K.thanks,
      frame(dt){
        // Behind the car, against it and walking towards it.
        const dx=p.x-car.x,dz=p.z-car.z,along=dx*c.u.x+dz*c.u.z,side=Math.abs(dx*c.n.x+dz*c.n.z),way=-Math.sin(p.a)*c.u.x-Math.cos(p.a)*c.u.z
        const forward=pad.on?pad.forward>.2:w.keys.has('KeyW')||w.keys.has('ArrowUp'),push=api.free()&&!shut&&along<-1.8&&along>-3.25&&side<1&&forward&&way>.55
        const most=limits[Math.min(tries,1)]+5
        v=push&&s<most?Math.min(2.5,v+dt*.85):Math.max(0,v-dt*(s>=most?3:.55))
        s=Math.min(most,s+v*dt);Object.assign(car,to(home,s,0,c));car.v=v;c.at={x:car.x,z:car.z}
        if(push&&api.flag)api.goal(null)
        if(push&&v>.8&&G.elapsed>told){told=G.elapsed+9;api.bubble(c,c.auto,tries?c.K.say.again:c.K.say.pace,3,2.1)}
        if(G.elapsed>sent&&v>.1){sent=G.elapsed+.7;api.update(c)}
      },
      prompt(ask){
        const ready=s>=limits[tries]&&(v>1.5||s>=limits[tries]+4.9)&&distance(car)<5
        return ready&&!shut&&ask('Hüüa „Nüüd!”',()=>{
          shut=true
          if(!api.step({},()=>{
            if(!tries){tries=1;crank(car,false);puff('smoke',car.x-c.u.x*2.2,api.lift(car)+.4,car.z-c.u.z*2.2,-c.u.x,-c.u.z,1.2);v*=.35;api.bubble(c,c.auto,c.K.say.fail,4.5,2.1);shut=false}
            else{crank(car,true);for(let i=0;i<5;i++)puff('smoke',car.x-c.u.x*2.2,api.lift(car)+.4,car.z-c.u.z*2.2,-c.u.x*(1+i*.4),-c.u.z*(1+i*.4),1.5);sound.horn(distance(car),car)}
          },()=>{shut=false}))shut=false
        })
      },
      status(){return (s<limits[tries]?'Lükka auto käima, mine selle taha · '+Math.round(s/limits[tries]*100)+'%':'Hüüa „Nüüd!”, hoog on sees')},
      end(){car.v=0}
    }
  },
  door(c,api){
    const box=A.parcel(outside),tried=new Set(),signs=c.spots.map(q=>{const g=group(outside,q.x,api.lift(q),q.z);g.mark=sign(g,'?',0,2.75,0,.4,.44,'#ffcf21','#2a2014',true);return g})
    const near=()=>c.spots.findIndex((q,i)=>distance(q)<2.1&&!tried.has(i))
    return {
      // The doors about, on the map as well: which of them it is, the riddle says.
      marks:()=>c.spots.filter((_,i)=>!tried.has(i)).map(q=>({x:q.x,z:q.z,color:0xffcf21,icon:'?',label:q.street+' '+q.no})),
      first:c.riddle,thanker:'Paki saaja',thanks:()=>R.rightDoor,
      late(){inHand(box,.1)},
      prompt(ask){
        const i=near();if(i<0)return false
        const q=c.spots[i];return ask('Koputa · '+q.street+' '+q.no,()=>api.step({i},m=>{
          sound.thud(3)
          if(!m.wrong)return
          dispose(signs[i].mark);signs[i].mark=sign(signs[i],'✗',0,2.75,0,.4,.44,'#5a6472','#ffffff',true)
          api.bubble(c,signs[i],R.wrongDoor[tried.size%R.wrongDoor.length],5,2.2);tried.add(i)
        }))
      },
      status:()=>fit('Leia paki õige maja: ',c.street+' · „'+c.riddle,'“'),
      end(){dispose(box);c.says=c.says.filter(s=>{if(signs.includes(s.fig)){dispose(s.o);return false}return true});for(const g of signs)dispose(g)}
    }
  },
  coffee(c,api){
    const [q]=c.spots,cup=A.cupOf(outside),from=G.elapsed;let full=100,air=false,told=100,was={x:p.x,z:p.z}
    api.goal(q,c.mateIs.n)
    const temp=()=>R.heat(G.elapsed-from,calendar.season)
    return {
      first:'Kruus on triiki täis. Kõnni, ära jookse!',thanker:'Ehitaja '+c.mateIs.n,
      thanks:()=>full<55?R.coffeeSays.spilled:temp()<48?R.coffeeSays.cold:temp()<66?R.coffeeSays.sugar:c.K.thanks,
      frame(dt){
        const v=dt>0?gap(p,was)/dt:0;was={x:p.x,z:p.z}
        const spill=v>WALK*1.12&&v<20||p.ride
        if(spill)full=Math.max(0,full-R.cup.spill*dt)
        if(G.grounded===false&&!air&&G.vy>1){air=true;full=Math.max(0,full-R.cup.jump)}
        if(G.grounded!==false)air=false
        if(full<told-18){told=full;api.note(full<45?'Loksus! Pool kohvi on juba tänaval.':'Loksus! Kõnni, siis jääb kohv kruusi.');puff('smoke',p.x,p.y+.9,p.z,0,0,.3)}
        if(Math.random()<dt*2.5&&temp()>50)puff('steam',cup.position.x,cup.position.y+.2,cup.position.z,0,0,.16)
      },
      late(){inHand(cup,.06)},
      prompt:ask=>distance(q)<R.reach&&ask('Anna kohv '+c.mateIs.g+'le',()=>api.step({full:Math.round(full)},()=>{sound.munch(true);c.drink=true;put(cup,to(c.mate.position,.3,-.2,c),api.lift(q)+1.25)})),
      status:()=>'Vii kohv '+c.mateIs.g+'le · '+Math.round(temp())+'° · kruusis '+Math.round(full)+'% · '+metres(distance(q)),
      end(){dispose(cup)}
    }
  },
  scooter(c,api){
    const [q]=c.spots,mag=A.magnet(outside),rope=cyl(outside,0xe8dfc8,0,0,0,.025,1,.025);rope.userData.own=false
    let stage='idle',t=0,d=0,strain=0,n=0,tug=0
    const reach=8.5,edge=c.edge+.2,hand=new T.Vector3(),end=new T.Vector3(),up=new T.Vector3(0,1,0);c.fishing=true
    api.goal(q,'Siia')
    const on=()=>distance(q)<1.9,item=()=>c.finds[n]
    const point=m=>({x:q.x+c.out.x*m,z:q.z+c.out.z*m})
    return {
      first:'Astu kalda äärde ja viska magnet sisse.',
      frame(dt){
        t+=dt
        if(on()&&api.flag)api.goal(null)
        if(stage==='throw'&&t>.9){stage='wait';t=0;tug=1.6+Math.random()*1.8;sound.thud(3)}
        else if(stage==='wait'&&t>tug){stage='pull';t=0;d=reach;strain=.15;sound.clang(3,point(d));api.note('Klõps! Midagi jäi magneti külge.')}
        else if(stage==='pull'){
          // It pulls back in fits: the rope is tightest then.
          const fight=Math.sin(t*2.1+n)>.45?.42:0
          strain=Math.max(0,strain+dt*(fight-.36))
          if(strain>1){strain=.35;d=Math.min(reach,d+2.6);api.note('Libises! Lase nööril vahepeal lõdveneda.');sound.thud(2)}
          if(!on()&&distance(q)>5){stage='idle';d=0}
        }
        if(stage==='pull'||stage==='landed'){
          const o=item();if(o){const m=point(d),k=1-(d-edge)/(reach-edge);o.visible=true;put(o,m,mix(c.shore-1.5,c.shore-.02,smooth(k*1.15)),c.a+Math.PI+.15*Math.sin(t*4))}
        }
        c.finds.forEach((o,i)=>{if(i<n)o.visible=true;else if(i>n||stage!=='pull'&&stage!=='landed')o.visible=false})
      },
      late(){
        const out=stage==='idle'?0:stage==='throw'?reach*smooth(t/.9):stage==='wait'?reach:d
        rope.visible=mag.visible=true
        if(!out){inHand(mag,.5);hand.copy(palm);end.copy(mag.position)}
        else{inHand(mag,.1);hand.copy(palm);const m=point(out),y=stage==='throw'?Math.sin(Math.PI*Math.min(1,t/.9))*2.2:0;put(mag,m,mix(c.shore-(stage==='pull'?.1:.55),c.shore+.6,smooth((3-out)/3))+y);end.copy(mag.position)}
        rope.position.copy(hand).add(end).multiplyScalar(.5);end.sub(hand);const l=end.length()||.01;rope.scale.set(.025,l,.025);rope.quaternion.setFromUnitVectors(up,end.multiplyScalar(1/l))
      },
      prompt(ask){
        if(!on())return false
        if(stage==='idle')return ask('Viska magnet',()=>{stage='throw';t=0})
        if(stage==='pull')return ask(strain>.68?'Oota, nöör on pingul!':'Tõmba · '+Math.max(1,Math.round(d-edge))+' m',()=>{
          strain+=.24;d=Math.max(edge,d-.78)
          if(d<=edge&&strain<=1){stage='landed';const i=n;if(!api.step({},m=>{
            const o=c.finds[i],q=to(c.at,[1.1,1.9,3][i],[.6,.7,.5][i],c);put(o,q,api.lift(q),c.a+[.4,0,.9][i]);n=i+1;stage='idle';sound.thud(4);sound.blip()
            if(!m.done)api.bubble(c,c.fig,c.K.say.catches[i],4.5)
          },()=>{stage='pull';d=edge+1}))stage='pull'}
        })
        return false
      },
      status(){
        if(!on())return 'Mine kaldaserva ja tõmba tõuks veest välja · '+metres(distance(q))
        const bar=Math.round(strain*100)
        return ({idle:'Viska magnet vette',throw:'Oota, magnet lendab',wait:'Oota, kuni tõuks jääb külge',landed:'Oota, see on käes'}[stage]||'Tõmba tõuks välja · nöör pingul '+bar+'%')+' · '+n+'/3'
      },
      end(){dispose(mag);dispose(rope)}
    }
  },
  photo(c,api){
    const LOOK=('Vaata '+c.q.g+' poole').toUpperCase(),BOTH=(c.q.n+' ja silt pildile').toUpperCase()
    const shots=[[2.6,6.5],[7,13],[1.3,2.7]],v=new T.Vector3();let n=0,fine=false,flash=0,word='',strike=0
    const seen=(x,y,z,mx=.5,my=.62)=>{v.set(x,y,z).project(camera);return v.z<1&&Math.abs(v.x)<mx&&Math.abs(v.y)<my}
    c.pose=(c,j,t)=>{ // proud, a wave, a hand to the cheek
      if(n===0){for(const [i,a] of j.arms.entries()){a.rotation.set(-.15,0,(i?1:-1)*.75);j.forearms[i].rotation.set(0,0,-(i?1:-1)*1.5)}}
      else if(n===1){j.arms[1].rotation.set(0,0,2.55+.2*Math.sin(t*6));j.forearms[1].rotation.set(0,0,.2)}
      else{j.arms[1].rotation.set(1.35,0,-.35);j.forearms[1].rotation.set(1.5,0,0)}
    }
    return {
      first:'Mina siia, silt sinna. Palun nii, et mõlemad näha on!',bye:7,
      frame(){
        const d=distance(c.at),[a,b]=shots[n]||[0,0],y=api.lift(c.at),on=!!shots[n]&&d<20&&api.free()
        const both=seen(c.at.x,y+1.5,c.at.z)&&(n===2||seen(c.sign.x,y+2,c.sign.z,.6,.8))
        fine=on&&both&&d>=a&&d<=b
        word=d<a?'KAUGEMALT':d>b?'LÄHEMALE':!both?(n===2?LOOK:BOTH):'PILT ON KÄES'
        const s=show('frame',on);s.frame.classList.toggle('good',fine);write(s.text,(n+1)+'/3 · '+word)
        if(strike&&G.elapsed>strike){strike=0;s.o.classList.remove('flash')}
      },
      prompt:ask=>fine&&G.elapsed>flash&&ask('Tee pilt',()=>{
        const s=screen();if(!api.step({},m=>{
          s.o.classList.remove('flash');void s.o.offsetWidth;s.o.classList.add('flash');strike=G.elapsed+.4;sound.tick(true);flash=G.elapsed+2.9;n++
          if(!m.done)api.bubble(c,c.fig,c.K.say.photos[n-1],4.2)
        }))return
      }),
      status:()=>({KAUGEMALT:'Astu kaugemale ja tee pilt','LÄHEMALE':'Astu lähemale ja tee pilt','PILT ON KÄES':'Tee pilt'}[word]||'Sihi nii, et '+c.q.n+(n===2?'':' ja silt')+' oleks pildil')+' · '+Math.min(3,n+1)+'/3',
      end(){hide();screen().o.classList.remove('flash');c.pose=null}
    }
  },
  gulls(c,api){
    const pies=c.table.o.userData.pies,total=40;let t=0,left=pies.length,asked=false,said=false;c.guarding=true
    const ring=(b,r,a=Math.random()*6.283)=>{b.x=c.table.x+Math.sin(a)*r;b.z=c.table.z+Math.cos(a)*r;b.h=2.5}
    c.birds.forEach((b,i)=>{ring(b,9+i*2,i*2.1);b.mode=i===3?'far':'in';b.t=0})
    const flee=b=>{const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz)||1;b.mode='flee';b.t=0;b.wait=(b.big?3.2:1.8)+Math.random()*1.6;b.vx=dx/d*6.5;b.vz=dz/d*6.5;mew(b)}
    return {
      first:'Kolm. Kaks. Ja sealt nad juba tulevad!',bye:7,
      frame(dt){
        t+=dt
        for(const b of c.birds){
          b.t+=dt
          const dx=c.table.x-b.x,dz=c.table.z-b.z,d=Math.hypot(dx,dz)||1
          if(b.mode==='far'){b.o.visible=false;if(t>13){b.mode='in';ring(b,13);api.bubble(c,c.fig,c.K.say.boss,4)}continue}
          b.o.visible=true
          if(b.mode==='in'){
            const fast=d>4?3.4:b.big?1.15:1.35;b.x+=dx/d*fast*dt;b.z+=dz/d*fast*dt;b.h=Math.max(0,Math.min(b.h,(d-3.2)*.6))
            if(d<1.15){b.mode='eat';b.t=0}
          }else if(b.mode==='eat'){
            b.h=.85
            if(b.t>1.6&&left>0){left--;pies[left].visible=false;b.t=0;sound.munch();mew(b)}
          }else if(b.mode==='flee'){b.x+=b.vx*dt;b.z+=b.vz*dt;b.vx*=1-dt*.9;b.vz*=1-dt*.9;b.h=Math.min(3.4,b.h+dt*3);if(b.t>b.wait){b.mode='in';b.t=0}}
          if(b.mode!=='flee'&&!b.big&&distance(b)<(p.moving?2.5:1.3)&&b.h<1.6&&api.free())flee(b)
          const fly=b.h>.12&&b.mode!=='eat',a=b.mode==='flee'?headingOf(b.vx,b.vz):headingOf(dx,dz)
          const y=api.lift(b)+b.h;put(b.o,b,y+(b.mode==='in'&&!fly?.03*Math.abs(Math.sin(b.t*9)):0),a);b.o.userData.flap(G.elapsed+(b.vx||0),fly)
        }
        if(t>total-6&&!said){said=true;api.bubble(c,c.fig,c.K.say.soon,3)}
        if(t>=total&&!asked)asked=api.step({left},()=>{},()=>{asked=false;t-=2})
      },
      prompt(ask){const b=c.birds[3];return b.mode!=='far'&&b.mode!=='flee'&&distance(b)<3.3&&ask('Vehi kätega',()=>{p.act={k:'taunt',t:Math.round(net.now())};flee(b)})},
      status:()=>'Hoia kajakad eemal · '+Math.max(0,Math.ceil(total-t))+' s · pirukaid '+left+'/'+pies.length,
      end(){c.guarding=false}
    }
  },
  ladder(c,api){
    const foot=to(c.at,0,-.62,c),{lean}=c.lamp.userData;let hold=false,tilt=0,turn=0,t=0,part=0,asked=false,note=0,called=false
    const need=13,keys=()=>document.body.classList.contains('touch')?'juhtpulk':'A ja D';api.goal(foot,'Hoia siit')
    const steer=()=>pad.on&&Math.abs(pad.side)>.15?pad.side:(w.keys.has('KeyD')||w.keys.has('ArrowRight')?1:0)-(w.keys.has('KeyA')||w.keys.has('ArrowLeft')?1:0)
    return {
      first:'Võta alt kinni, siis ronin üles.',bye:8,
      frame(dt){
        c.up=hold?1.75:0;G.busyHands=hold
        if(!hold)return hide()
        if(!api.free()&&!ui.modal){hold=false;return}
        p.x=foot.x;p.z=foot.z;p.a=headingOf(c.n.x,c.n.z);p.moving=false;p.speed=0
        if(ui.modal)return
        t+=dt
        // It sways on its own, more while he talks on the phone, and faster the further it leans.
        const wild=called&&part<.75?1.45:1
        turn+=dt*(wild*(1.5*Math.sin(t*1.13)+1.1*Math.sin(t*2.03+1))+tilt*1.5+steer()*4.2);turn*=1-dt*1.7;tilt+=turn*dt
        const bad=Math.abs(tilt)>.62
        if(!bad)part=Math.min(1,part+dt/need)
        if(Math.abs(tilt)>1){tilt*=.25;turn=0;part=Math.max(asked?.0:0,part-.3);api.bubble(c,c.fig,c.K.say.calls[0],2.6);sound.clang(1,c.at)}
        lean.rotation.z=-tilt*.16;c.fig.rotation.z=-tilt*.12
        if(!called&&part>.45&&c.m>0){called=true;api.bubble(c,c.fig,c.K.say.calls[1],4.5);chirp('uno',{...c.at,y:api.lift(c.at)+3},tune.slice(0,4),{level:.25,type:'square'})}
        const s=show('level',true);s.dot.style.left=50+tilt*48+'%';write(s.word,bad?'PÜÜA KINNI! · '+keys():'Hoia otse · '+keys()+' · '+Math.round((c.m+part)*50)+'%')
        if(part>=1&&!asked)asked=api.step({},()=>{asked=false;part=0;c.held=true;if(c.m>=2)c.lamp.userData.on(true);else sound.blip()},()=>{asked=false;part=.9})
      },
      prompt:ask=>!hold&&distance(foot)<1.9&&ask('Hoia redelit',()=>{hold=true;api.goal(null);sound.blip();if(c.m===0)api.bubble(c,c.fig,c.K.say.up,3)}),
      status:()=>hold?'Hoia redelit, suru vastassuunda ('+keys()+') · '+(c.m+1)+'/2':'Astu redeli juurde ja hoia seda',
      end(){hide();G.busyHands=false;lean.rotation.z=0;c.fig.rotation.z=0;c.up=0}
    }
  },
  hat(c,api){
    const o=A.hat(outside),path=[c.at,...c.spots];let i=0,t=0,fly=true,held=false
    const y=q=>api.lift(q)+.02
    return {
      at:()=>held?c.at:o.position,first:'Seal ta läheb! Vaata, kuidas tuul keerutab!',
      frame(dt){
        if(held)return
        t+=dt
        const a=path[i],b=path[i+1]
        if(fly){
          const k=Math.min(1,t/1.5),q={x:mix(a.x,b.x,k),z:mix(a.z,b.z,k)}
          o.position.set(q.x,mix(i?y(a):y(a)+1.8,y(b),k)+Math.sin(Math.PI*k)*(1.6+.5*i),q.z);o.rotation.set(Math.sin(k*9)*.7*(1-k),k*14,Math.cos(k*7)*.5*(1-k))
          if(k>=1){fly=false;i++;t=0;sound.thud(1)}
        }else{
          // It waits until somebody is almost there, shivers and goes with the next gust.
          const d=distance(path[i]),last=i===path.length-1
          if(!last&&d<3.4&&t>.4){if(!c.gust)c.gust=G.elapsed+.4;if(G.elapsed>c.gust){c.gust=0;fly=true;t=0;sound.rustle(.7)}}
          const s=c.gust?1:.25;o.rotation.set(.12*s*Math.sin(G.elapsed*17),14,.18*s*Math.sin(G.elapsed*13))
        }
      },
      late(){if(held)inHand(o,.04)},
      prompt(ask){
        if(held)return distance(c.at)<R.reach&&ask('Anna kübar '+c.q.g+'le',()=>api.step())
        return !fly&&i===path.length-1&&distance(path[i])<2.1&&ask('Võta kübar',()=>api.step({},()=>{held=true;o.rotation.set(0,0,0);api.goal(c.at)}))
      },
      status:()=>held?'Vii kübar '+c.q.g+'le · '+metres(distance(c.at)):'Püüa lendav kübar kinni · '+metres(distance(o.position)),
      end(){dispose(o);c.gust=0}
    }
  },
  gossip(c,api){
    const [q]=c.spots,bag=A.shopping(outside),story=R.stories[c.story],D=gap(c.spot,q),flag=sign(outside,c.who.split(' ')[0]+' '+c.q.g+' kodu',q.x,api.lift(q)+2.8,q.z,1.7,.34,'#122c43','#ffffff',true)
    let told=0,stop=0,home=false,call=0,asked=false;api.goal(q)
    const question=()=>ui.choose(c.who,story.ask,R.answersOf(c.seed,c.story).map((text,i)=>[text,()=>api.step({i})]),{who:c.fig})
    return {
      first:'Nii armas! Lähme siis, rahulikult.',thanks:m=>m.right?c.K.thanks:c.K.say.wrong,
      frame(dt){
        if(home)return
        const d=distance(c.at)
        if(stop>0){if(d<6)stop-=dt;else if(G.elapsed>call){call=G.elapsed+6;api.bubble(c,c.fig,c.K.say.wait,3)}}
        else{
          // The last few steps to her own door she knows by herself.
          const h=gap(c.at,q);if(h<7&&d<9){const k=Math.min(1,1.45*dt/(h||1));if(h>1)c.at={x:mix(c.at.x,q.x,k),z:mix(c.at.z,q.z,k)}}
          else c.at=follow(c.at,d<7.5?p:c.at,dt,1.45)
          if(d>9&&G.elapsed>call){call=G.elapsed+7;api.bubble(c,c.fig,c.K.say.wait,3)}
          const done=1-gap(c.at,q)/D
          if(told<3&&done>.12+told*.28&&d<7){api.bubble(c,c.fig,story.told[told],6.2);told++;stop=5}
        }
        if(told>=3&&stop<=0&&gap(c.at,q)<2.6&&!asked)asked=api.step({},()=>{home=true;api.goal(null);question()},()=>{asked=false})
      },
      late(){inHand(bag,.08)},
      prompt:ask=>home&&distance(c.at)<6&&!ui.modal&&ask('Vasta '+c.q.g+'le',question),
      status:()=>home?'Vasta '+c.q.g+' küsimusele':stop>0?'Seisa ja kuula '+c.q.p:distance(c.at)>7.5?'Oota '+c.q.p+', ta jäi maha':'Vii kott koju, kõnni '+c.q.g+' ees · '+metres(gap(c.at,q)),
      end(){dispose(bag);dispose(flag)}
    }
  },
  queue(c,api){
    // 0 the front. Everybody moves up when the first one has been served; the player has the place behind them.
    const folks=c.folks.map((f,i)=>({f,i})),cut=api.person('cutter','Trügija',to(c.at,3,-3,c),c.a,{talk:false});cut.visible=false
    let t=0,next=8,mine=4,lost=0,late=0,cutter=null,asked=false,n=0,cuts=0;c.queueing=true
    const place=()=>c.slot(mine),aim=()=>{const q=place();api.goal(q,'Sinu koht')};aim()
    const start=()=>{cutter={t:0,in:false,out:false};const q=to(place(),.4,-2.6,c);put(cut,q,api.lift(q));cut.visible=true}
    return {
      first:'Seisa minu kohale ja astu teistega kaasa.',bye:8,
      frame(dt){
        const here=gap(p,place())<1
        if(here&&api.flag)api.goal(null)
        if(!here&&!api.flag)aim()
        // Nobody is served while somebody argues.
        if(!cutter)t+=dt
        if(t>next&&mine>0){ // the first one is served and leaves, everybody steps up
          t=0;next=6.6;mine--;late=0;n++
          for(const o of folks)o.i--
          api.bubble(c,c.clerk,R.seller[n%3],2.6,2.9);aim();sound.beep()
          if(mine===2||mine===1)cuts=G.elapsed+2.6
        }
        if(cuts&&G.elapsed>cuts&&!cutter){cuts=0;start();api.bubble(c,cut,R.cutters[n%3],4.4)}
        for(const o of folks){
          if(o.i>=0){const q=c.slot(o.i);if(walk(o.f,q,dt,1.5,api))poseResident(o.f,G.elapsed,c.u.x,c.u.z)}
          else if(o.f.visible&&walk(o.f,to(c.at,11,-.6,c),dt,1.4,api))o.f.visible=false
        }
        if(!here&&!cutter&&mine<4){late+=dt;if(late>6){late=0;start();cutter.t=5.2;api.bubble(c,cut,R.cutters[1],3)}}
        if(cutter){
          cutter.t+=dt
          if(cutter.out){if(walk(cut,to(c.at,-6,-1.6,c),dt,2.2,api)||cutter.t>5){cut.visible=false;cutter=null}}
          else if(cutter.t>6.5){if(!cutter.in){cutter.in=true;lost++;api.note('Trügija sai vahele! Ütle järgmisele kohe.')}if(walk(cut,to(c.at,8.4,-1,c),dt,2,api)||cutter.t>11){cut.visible=false;cutter=null}}
          else walk(cut,to(place(),.5,-1,c),dt,1.5,api)
        }
        if(mine===0&&here&&!cutter&&t>2&&!asked){c.fig.visible=true;asked=api.step({lost},()=>{c.at={...to(place(),-1.1,-.6,c)}},()=>{asked=false;t=.5})}
      },
      prompt:ask=>!!cutter&&!cutter.out&&!cutter.in&&distance(cut.position)<4.5&&ask('Ütle · '+R.toCutter,()=>{cutter.out=true;cutter.t=0;api.bubble(c,cut,R.sorry,3);sound.blip()}),
      status:()=>(cutter&&!cutter.out&&!cutter.in?'Ütle trügijale, et siin on järjekord':gap(p,place())>1?'Astu järjekorras edasi oma kohale':'Hoia '+c.q.g+' kohta järjekorras'+(mine?' · sinu ees '+mine:' · ta on kohe tagasi')),
      end(){for(const s of c.says)if(s.fig===cut){dispose(s.o);s.until=0}c.says=c.says.filter(s=>s.until);dispose(cut);c.queueing=false}
    }
  },
  parked(c,api){
    const right=R.answerOf(c.seed,3),clue=c.cast[right].clue,asked=new Set(),marks=c.folks.map(f=>sign(f,'?',0,2.5,0,.4,.46,'#ffcf21','#2a2014',true));let seen=false,busy=false
    api.goal(to(c.car,-1.6,-1,c),'Piilu sisse')
    return {
      first:'Vaata enne autosse. Siis tead, keda küsida.',thanks:()=>c.K.thanks,bye:11,
      frame(){},
      prompt(ask){
        const i=c.folks.findIndex((f,i)=>f.visible&&!asked.has(i)&&distance(f.position)<R.reach)
        if(i>=0&&!busy)return ask('Räägi · '+c.cast[i].who,()=>{
          const q=c.cast[i]
          ui.choose(q.who,q.line,[['See on sinu auto!',()=>{busy=api.step({i},m=>{
            busy=false
            if(m.wrong){api.bubble(c,c.folks[i],R.notMine[asked.size%2],4);asked.add(i);marks[i].visible=false;return}
            c.driver=i;api.bubble(c,c.folks[i],R.mineIs,4)
          },()=>{busy=false})}],['Head päeva!',()=>{}]],{who:c.folks[i]})
        })
        return distance(c.car)<3.4&&ask('Piilu autosse',()=>{seen=true;api.goal(null);sound.blip();api.bubble(c,c.auto,clue,6,1.9);api.note('Autos: „'+clue+'“')})
      },
      status:()=>(seen?fit('Leia auto omanik: ',clue):'Piilu autosse, siis leiad selle omaniku'),
      end(){for(const m of marks)dispose(m)}
    }
  },
}
