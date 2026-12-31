// B2184: billiards at home as one sees and plays it (docs/billiards.md): the balls, the cues and the figures of every table in the room, one's own aim, the
// keys, the camera, the panel. The game is rules.js, kept by the server for a home with company (server/billiards.mjs), here for a home of one's own.
// plugins/home/use.js makes one of these with the home and asks it for the prompt, each picture, the view and the poses.
import {T,group} from '../art.js'
import {camera,G,onKey,touch,ui as windows} from '../game.js'
import {layer} from '../pad-extras.js'
import {releaseMouse} from '../input.js'
import {walkerSteps} from '../person-art.js'
import {stepNpc,poseNpc} from '../npc-motion.js'
import {hinge} from '../hinge.js'
import {inside} from '../city.js'
import {windowFrame,heading,note,fact,action,actions} from '../window-ui.js'
import {fit,under,world} from '../plugins/kasiino/table-view.js'
import {angle,lift} from '../plugins/home/layout.js'
import {keyOf,useOf} from '../plugins/home/use-rules.js'
import {Table,pockets,A,B,R,GRID,TURN,HZ,LINE,POWER,EDGE,way,speedOf} from './sim.js'
import {empty,act,tick as step,view as seenBy,player,npcs,free,kindOf,kinds,short,left as leftOf,text as rules,sayOf,STROKE,TURN_MS} from './rules.js'
import {levels} from './npc.js'
import {balls,cues,guide,BED,OUT} from './art.js'
import {mount,esc} from './panel.js'
import {hit,bell} from './sound.js'

const {sin,cos,atan2,abs,min,max,sqrt,PI}=Math,GAP=.33,HX=OUT[0]+GAP,HZZ=OUT[1]+GAP,FALL=.34,REACH=.75
const smooth=k=>{k=max(0,min(1,k));return k*k*(3-2*k)},near0=a=>{a%=2*PI;return a>PI?a-2*PI:a<-PI?a+2*PI:a}
const turnOf=(u,v)=>(Math.round(atan2(v,u)/(2*PI)*TURN)+TURN)%TURN
// The way round the table a figure walks: a rectangle a step off its edge, th the angle from its middle.
const ring=(th,out)=>{const c=cos(th),s=sin(th),k=1/max(abs(c)/HX,abs(s)/HZZ);out.u=c*k;out.v=s*k;return out}
const toBox=(u,v,x,y,X,Y)=>min(abs(x)<1e-9?99:(x>0?X-u:-X-u)/x,abs(y)<1e-9?99:(y>0?Y-v:-Y-v)/y)
const D={u:1,v:0},Q={u:0,v:0},V3=new T.Vector3(),V4=new T.Vector3(),INV=new T.Matrix4()
const npcLook={1:{model:0,fit:[1,4,1,3,0,0],hair:2,hairColor:3,skin:0,gear:0,bag:3},2:{model:0,fit:[4,4,1,2,1,2],hair:0,hairColor:1,skin:2,gear:0,bag:3},3:{model:0,fit:[5,2,1,2,1,2],hair:2,hairColor:6,skin:1,gear:4,bag:3}}
const memory={top:null,p:45}

let now_=null // the one that runs, for the keys
onKey(19.5,e=>now_?.key(e));globalThis.addEventListener?.('keyup',e=>now_?.up(e.code));globalThis.addEventListener?.('blur',()=>now_?.up(null))
layer('piljard',{walks:true,on:()=>!!now_?.me&&!windows.modal,turn:(x,y,dt)=>now_?.stick(x,y,dt),zoom:(by,dt)=>now_?.zoom(by,dt)})

export function billiards(on,{alone,now,myId}){
  const {w}=on,net=w.net,felts=new Map(),mineBefore=[],held=new Set()
  let wins={wins:0,npc:0},ui=null,win=null,seat=null,known=false,tries=0,asked=0,netId=null,wasAlone=alone(),sent=0,said='',saidTo=0,hold=0,box=null,boxAt=0,frame=0
  const phone=()=>!!touch.on,tall=()=>camera.aspect<1
  // ---- A table in the room.
  function felt(o,k){
    const place={x:o.x,z:o.z,a:angle(o)},y=lift(o),root=group(w.root,o.x,y,o.z,place.a),set=balls(root,{phone:phone()}),stick=cues(root),line=guide(root),sim=new Table(),going=new Float64Array(16).fill(-1),gone=new Float64Array(48)
    let t=null,run=null,last='',npc=null,made=null,aimed=null,spins=0
    const f={o,k,place,y,root,sim,set,stick,line,aim:{a:0,p:45,x:0,y:0},th:null,npcTh:-PI/2,shake:0,pull:0,
      get t(){return t},get run(){return run},get npc(){return npc},
      take(q){
        const was=t;t=q&&q.seats.length?q:null
        if(!t){run=null;f.lay(empty().b);aimed=null;last='';npcGone();rest();return}
        if(t.shot&&t.st==='roll'&&last!==t.shot.at){last=t.shot.at;sim.lay(t.shot.from);all();run={at:t.shot.at,hit:false,p:t.shot.p};sim.strike(t.shot);going.fill(-1);Object.assign(f.aim,{a:t.shot.a,p:t.shot.p,x:t.shot.x,y:t.shot.y});aimed=null}
        else if(t.st!=='roll'){if(!run||run.done||now()-run.at>sim.steps/HZ*1000+1500){run=null;f.lay(t.b)}}
        if(t.st==='aim'&&t.plan)aimed=t.plan
        if(t.mode==='npc'&&(!npc||npc.level!==t.level))npcCome(t.level);if(t.mode!=='npc')npcGone()
        if(was?.turn.side!==t.turn.side||was?.turn.n!==t.turn.n)f.mark=null
      },
      // What another one aims, or how the computer will hit.
      aimed(a){aimed={a:a[0],p:a[1],x:a[2],y:a[3]}},
      lay(b){sim.lay(b);going.fill(-1);all()},
      // The white ball in the hand of the one who plays here.
      white(u,v){sim.on[0]=1;sim.u[0]=u;sim.v[0]=v;set.put(0,u,0,v);set.done()},
      tick(dt){
        const time=now();if(run&&!run.done)roll(dt,time)
        if(!t)return
        const mine=seat?.f===f,turn=player(t),who=npcs(t)?'npc':turn
        if(aimed&&t.st==='aim'&&!(mine&&f.mine)){const d=((aimed.a-f.aim.a)%TURN+TURN*1.5)%TURN-TURN/2,k=min(1,dt*(npcs(t)?2.4:7));f.aim.a=(f.aim.a+d*k+TURN)%TURN;f.aim.p+=(aimed.p-f.aim.p)*k;f.aim.x=aimed.x;f.aim.y=aimed.y}
        // The cue: resting behind the ball, drawn back, through it.
        let pull=null
        if(t.st==='aim'&&sim.on[0]&&t.hand!==undefined&&!(mine&&f.laying)&&(who==='npc'?npc?.lean>.3:turn&&!turn.gone))pull=.018+.0022*f.aim.p+.004*sin(time/420)
        else if(run&&time<run.at+260){const s=(time-run.at)/STROKE,far=.03+.0028*run.p;pull=s<-.35?far*smooth((s+1)/.6)+.02:s<0?far*(-s/.35)**2+.004:-min(.16,(time-run.at)/1000*speedOf(run.p)*.6)}
        stick.begin()
        if(pull!==null){
          way(f.aim.a,D);const u=run&&time>=run.at?t.shot.from[0]/GRID:sim.u[0],v=run&&time>=run.at?t.shot.from[1]/GRID:sim.v[0],b=toBox(u,v,-D.u,-D.v,A,B),up=max(.045,min(.24,.024/max(.02,b))),q=R+.004+pull,sx=f.aim.x/100*R,h=R+f.aim.y/100*R
          f.up=up;stick.put(u-D.u*q*cos(up)-D.v*sx,BED+h+q*sin(up),v-D.v*q*cos(up)+D.u*sx,atan2(-D.u,-D.v),up)
        }else{stick.put(-.62,BED+.062,-OUT[1]+.05,PI/2,0)}
        stick.end();f.pull=pull
        if(npc)npcTick(dt,time)
      },
      free(){npcGone();set.free();stick.free();line.free();root.removeFromParent()}
    }
    const rest=()=>{stick.begin();stick.put(-.72,BED+.062,-OUT[1]+.045,PI/2,0);stick.put(.72,BED+.062,OUT[1]-.045,-PI/2,0);stick.end();line.hide()}
    function all(){for(let i=0;i<16;i++)if(sim.on[i])set.put(i,sim.u[i],0,sim.v[i]);else set.put(i,0,-.3,0,0);set.done()}
    const loud=()=>{const d=sqrt((w.p.x-o.x)**2+(w.p.z-o.z)**2);return 1/(1+(max(0,d-1.6)/4)**2)}
    sim.hit=(kind,v,i,j)=>{if(kind==='pocket'){going[i]=0;gone[i*3]=sim.u[i];gone[i*3+1]=sim.v[i];gone[i*3+2]=j}if(run&&!run.quiet&&v>.06)hit(kind,v,loud())}
    function roll(dt,time){
      const s=(time-run.at)/1000;if(s<0)return
      if(!run.hit){run.hit=true;if(s<.4)hit('cue',speedOf(run.p),loud())}
      const to=Math.floor(s*HZ);run.quiet=to-sim.steps>HZ*.4;let moving=sim.moving
      while(sim.steps<to&&moving)moving=sim.step()
      run.quiet=false;let falling=false;const d=min(dt,.1)
      for(let i=0;i<16;i++){
        if(sim.on[i]){if(sim.go[i]||moving||spins){set.roll(i,sim.ru[i],sim.rv[i],sim.w[i],d);set.put(i,sim.u[i],0,sim.v[i])}}
        else if(going[i]>=0){
          going[i]+=d;const k=going[i]/FALL,j=gone[i*3+2]
          if(k<1){falling=true;const e=smooth(k*1.4),c=pocketOf(j);set.put(i,gone[i*3]+(c.u-gone[i*3])*e,-.16*k*k,gone[i*3+1]+(c.v-gone[i*3+1])*e,1-.15*k)}
          else{going[i]=-1;set.put(i,0,-.3,0,0)}
        }
      }
      spins=moving?1:0;set.done()
      if(!moving&&!falling){
        run.done=true
        // What is on the table is what the server has.
        if(t?.shot?.after){const b=sim.places();run.same=b.every((q,i)=>q===t.shot.after[i]);if(!run.same)f.off=(f.off||0)+1}
        f.lay(t&&t.st!=='roll'?t.b:t?.shot?.after||sim.places())
      }
    }
    // ---- The computer's player.
    function npcCome(level){
      npcGone();const g=group(w.root,0,y,0);npc={level,g,o:null,x:0,z:0};made=walkerSteps(g,level+2,npcLook[level])
    }
    function npcGone(){if(!npc)return;npc.g.traverse(q=>q.isSkinnedMesh&&q.skeleton.dispose());npc.g.removeFromParent();npc=null;made=null}
    function npcTick(dt,time){
      if(made){const s=performance.now();while(performance.now()-s<3){const q=made.next();if(q.done){npc.o=q.value;made=null;break}}return}
      const j=npc.o.userData.joints,up=t.st==='aim'&&npcs(t)||t.st==='roll'&&t.turn.side===1&&time<run?.at+1500
      if(up)f.npcTh=walk(f,f.npcTh,standFor(f,f.aim.a),dt*2.5)
      else if(seat?.f===f&&f.th!==null&&abs(near0(f.th-f.npcTh))<1.9)f.npcTh=walk(f,f.npcTh,f.th+PI*.75,dt*1.3)
      ring(f.npcTh,Q);const [x,z]=world(place,Q.u,Q.v),moved=abs(x-npc.x)+abs(z-npc.z)>.002;npc.x=x;npc.z=z;npc.o.position.set(x,0,z)
      stepNpc(npc.o,time/1000)
      npc.lean=min(1,max(0,(npc.lean||0)+(up&&!moved?dt*2.6:-dt*6)));npc.o.rotation.y=faceOf(f,Q.u,Q.v,npc.lean>.4||up&&!moved,moved?npc.o.rotation.y:null)
      if(npc.lean>0){j.body.rotation.set(0,0,0);j.body.position.set(0,0,0);bend(j,smooth(npc.lean),Q.u,Q.v,f)}
    }
    f.lay(empty().b);rest();return f
  }
  const pocketOf=j=>pockets[j]||pockets[0]
  // Where one stands to hit along a: behind the white ball, the cue at one's right.
  function standFor(f,a){
    const u=f.sim.u[0],v=f.sim.v[0];way(a,D);const k=toBox(u,v,-D.u,-D.v,HX,HZZ)
    return open_(f,atan2(v-D.v*k-D.u*.08,u-D.u*k+D.v*.08))
  }
  // The nearest place to it round the table where there is room for a body.
  function open_(f,th,what='aim'){
    const o=(f.opens??={})[what]??={key:null,th:0},key=Math.round(th*40);if(o.key===key)return o.th
    o.key=key;o.th=th
    for(let i=0;i<26;i++){const q=th+(i%2?1:-1)*((i+1)>>1)*.12;ring(q,Q);const [x,z]=world(f.place,Q.u,Q.v);if(stands(x,z)){o.th=q;break}}
    return o.th
  }
  const stands=(x,z)=>{const r=on.room();if(abs(x)>r.width/2-.2||abs(z)>r.depth/2-.2||on.stands&&!on.stands(x,z))return false;for(const b of w.solids)if(b.h>.4&&inside(b,x,z,.17))return false;return true}
  const clear=(x,z)=>{const r=on.room();if(abs(x)>r.width/2-.12||abs(z)>r.depth/2-.12||on.stands&&!on.stands(x,z))return false;for(const b of w.solids)if(b.h>1.3&&inside(b,x,z,.1))return false;return true}
  function walk(f,th,to,far){ring(th,Q);const r=sqrt(Q.u*Q.u+Q.v*Q.v),d=near0(to-th),s=far*1.7/r;return abs(d)<=s?near0(to):near0(th+Math.sign(d)*s)}
  // Which way a figure at u, v of the table looks: along the cue, or to the table.
  function faceOf(f,u,v,aims,walking=null){if(walking!==null&&!aims)return walking;if(aims)way(f.aim.a,D);else{D.u=-u;D.v=-v}const x=D.u*cos(f.place.a)+D.v*sin(f.place.a),z=-D.u*sin(f.place.a)+D.v*cos(f.place.a);return atan2(-x,-z)}
  // Bent over the table: k how far, the left hand on the cloth, the right one on the cue.
  function bend(j,k,u,v,f){
    const far=sqrt((u-f.sim.u[0])**2+(v-f.sim.v[0])**2),L=max(.6,min(1.12,.5+.42*(far-.35))),pull=max(-.1,f.pull||0)
    j.body.rotation.x-=L*k;j.body.rotation.y-=.3*k;hinge(j.body)
    const arm=(i,x,z,e)=>{const p=j.arms[i].rotation,q=j.forearms[i].rotation;p.x+=(x-p.x)*k;p.y*=1-k;p.z+=(z-p.z)*k;q.x+=(e-q.x)*k;q.y*=1-k;q.z*=1-k}
    arm(0,L+.76,.4,.1);arm(1,L-.95-pull*1.5,.1,1.1+pull*1.2)
    j.legs[0].rotation.x+=(.16-j.legs[0].rotation.x)*k;j.legs[1].rotation.x+=(-.2-j.legs[1].rotation.x)*k
  }
  // ---- What the server (or the page itself) says.
  const local=(o,k)=>{
    const f=felts.get(k);if(!f)return
    f.game??=empty();const r=act(f.game,{key:'me',id:myId(),name:w.p.name||'Mängija'},o,now());if(r.why)tell(r.why);if(r.ok)localShow(f)
  }
  const localShow=f=>{const t=f.game;if(t.done){t.done=false;if(t.won===0&&t.mode==='npc'){wins.npc++}}if(!t.seats.length)f.game=null;got(f.k,seenBy(t))}
  function ask(o,k=seat?.f.k){if(!k)return;if(alone())return local(o,k);net.send({billiard:{k,o}})}
  function got(k,t){
    const f=felts.get(k);if(!f)return
    f.take(t);const mine=t.seats.find(q=>q.id===myId())
    if(mine&&!seat)sit(f);else if(!mine&&seat?.f===f)up_()
    if(seat?.f===f)turned()
  }
  function hears(m){
    if(m.wins)wins=m.wins
    if(m.all){known=true;const on_=new Map(m.all);for(const [k,f] of felts)if(on_.has(k))got(k,on_.get(k));else if(f.t){if(seat?.f===f)up_();f.take(null)}}
    if(m.t)got(m.k,m.t)
    if(m.no)tell(m.no)
    if(m.aim)felts.get(m.k)?.aimed(m.aim)
  }
  net.onBilliard=hears
  function hello(){if(netId!==net.id){if(netId!=null)mineBefore.push(netId);if(mineBefore.length>6)mineBefore.shift();netId=net.id}tries++;asked=performance.now();if(!alone())net.send({billiard:{hello:true,was:mineBefore}})}
  const tell=s=>{if(seat){said=s;saidTo=performance.now()+2600}else w.toast(s)}
  // ---- One's own place at the table.
  function sit(f){
    win?.win.shut();releaseMouse();G.atTable=true;document.activeElement?.blur?.();seat={f,key:'',since:performance.now(),cam:{pos:new T.Vector3(),q:new T.Quaternion()},k:0,wide:null}
    if(memory.top===null)memory.top=phone();const c=cos(f.place.a),s=sin(f.place.a),x=w.p.x-f.place.x,z=w.p.z-f.place.z;f.th=atan2(x*s+z*c,x*c-z*s)
    ui=mount({command,drag,force(v,by){if(!f.mine)return;f.aim.p=max(1,min(POWER,v===null?f.aim.p+by:v));memory.p=f.aim.p},spin(x,y){if(f.mine)spin(x,y)}});box=null;boxAt=0
  }
  function up_(){if(!seat)return;const {f}=seat;seat=null;G.atTable=false;f.mine=f.laying=false;f.line.hide();ui.remove();ui=null;held.clear();f.th=null;w.homelock?.held?.(f.y);net.update?.()}
  function leave(){if(seat)ask({leave:true})}
  const spin=(x,y)=>{const {aim}=seat.f,l=sqrt(x*x+y*y),k=l>EDGE?EDGE/l:1;aim.x=Math.trunc(x*k);aim.y=Math.trunc(y*k);seat.f.mark=null}
  // A new moment of the game: is it mine to play, and how one starts to aim.
  function turned(){
    const {f}=seat,{t}=f,me=player(t),mine=t.st==='aim'&&!npcs(t)&&me?.id===myId()&&(!f.run||f.run.done),key=t.st+':'+t.turn.side+':'+t.turn.n+':'+t.shots+':'+(t.shot?.n||0)+':'+mine
    f.mine=mine;if(!mine){f.laying=false;f.line.hide()}
    if(seat.key===key)return
    seat.key=key;f.mark=null;if(seat.mode==='wide'&&t.st!=='roll')seat.wide=wideFrom(f)
    if(mine){f.laying=t.hand==='any';Object.assign(f.aim,{a:t.shots?best(f):0,p:t.shots?min(70,memory.p):88,x:0,y:0});if(t.mode!=='free'&&performance.now()-seat.since>1500)bell();seat.wide=null}
  }
  // The nearest ball that is one's own: a way to begin to aim from.
  function best(f){
    const {sim,t}=f,g=t.groups[t.turn.side],own=g!=null&&leftOf(t,g)>0;let b=0,d0=99
    for(let i=1;i<16;i++)if(sim.on[i]&&(g==null||(own?kindOf(i)===g:i===8))){const d=(sim.u[i]-sim.u[0])**2+(sim.v[i]-sim.v[0])**2;if(d<d0){d0=d;b=i}}
    return b?turnOf(sim.u[b]-sim.u[0],sim.v[b]-sim.v[0]):0
  }
  function command(c){
    if(!seat)return
    const {f}=seat,{t}=f
    if(c==='leave')leave()
    else if(c==='view'){memory.top=!memory.top;boxAt=0}
    else if(c==='rules')rulesWindow()
    else if(c==='start')ask({start:true})
    else if(c==='swap')ask({swap:true})
    else if(c==='again')ask({again:true})
    else if(!f.mine)return
    else if(c==='hand'){if(t.hand){f.laying=!f.laying;f.mark=null}}
    else if(c==='shoot'){
      if(performance.now()-hold<250)return
      const u=Math.round(f.sim.u[0]*GRID),v=Math.round(f.sim.v[0]*GRID)
      if(f.laying){if(!free(t.b,u,v,t.hand))return tell(t.hand==='line'?'Pane valge pall joone taha':'Siia valge pall ei mahu');ask({lay:{u,v}});f.laying=false;f.mark=null;f.aim.a=best(f);hold=performance.now();return}
      hold=performance.now();ask({shoot:{a:Math.round(f.aim.a)%TURN,p:Math.round(f.aim.p),x:f.aim.x,y:f.aim.y}})
    }
  }
  const move=(f,u,v)=>{const X=(f.t.hand==='line'?LINE:A-R),U=max(-A+R,min(X-1e-4,u)),V=max(-B+R,min(B-R,v));if(free(f.t.b,Math.round(U*GRID),Math.round(V*GRID),f.t.hand)){f.white(U,V);f.mark=null}}
  // ---- The mouse and the finger: a tap aims there, a pull turns the aim; the white ball in hand goes along with it.
  let down=null
  function spot(x,y){
    const {root}=seat.f;INV.copy(root.matrixWorld).invert();V3.copy(camera.position).applyMatrix4(INV);V4.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(camera).applyMatrix4(INV).sub(V3)
    if(V4.y>-1e-4)return null;const k=(BED+R-V3.y)/V4.y;return {u:V3.x+V4.x*k,v:V3.z+V4.z*k}
  }
  function drag(what,x,y){
    if(!seat?.f.mine){down=null;return}
    const {f}=seat,q=spot(x,y),above=memory.top||f.laying
    if(what==='down'){down={x,y,q,far:0};return}
    if(!down)return
    const dx=x-down.x,dy=y-down.y;down.far+=abs(dx)+abs(dy)
    if(what==='move'){
      if(f.laying){if(q)move(f,q.u,q.v)}
      else if(above){
        const a=down.q,U=f.sim.u[0],V=f.sim.v[0];if(q&&a&&(q.u-U)**2+(q.v-V)**2>.004&&(a.u-U)**2+(a.v-V)**2>.004)by(near0(atan2(q.v-V,q.u-U)-atan2(a.v-V,a.u-U))/(2*PI)*360)
      }else by(dx*(abs(dx)<3?.035:.09))
      down.x=x;down.y=y;down.q=q
    }else if(what==='up'){
      if(q&&f.laying)move(f,q.u,q.v)
      else if(q&&down.far<9&&(q.u-f.sim.u[0])**2+(q.v-f.sim.v[0])**2>.003&&abs(q.u)<A+.1&&abs(q.v)<B+.1){f.aim.a=turnOf(q.u-f.sim.u[0],q.v-f.sim.v[0]);f.mark=null}
      down=null
    }else down=null
  }
  const by=d=>{const {aim}=seat.f;aim.a=((aim.a+d*1000)%TURN+TURN)%TURN;seat.f.mark=null}
  // ---- Keys.
  const keys=new Set(['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']),does={Space:'shoot',KeyE:'shoot',Enter:'shoot',KeyC:'view',KeyX:'leave',KeyF:'hand',KeyR:'again',KeyQ:'rules'}
  let since=0
  function key(e){
    if(!seat||windows.modal||e.ctrlKey||e.metaKey||e.altKey)return
    const c=e.code
    if(keys.has(c)){if(!held.has(c)){held.add(c);since=0;if(c.startsWith('Arrow')&&seat.f.mine&&!seat.f.laying)spin(seat.f.aim.x+(c==='ArrowRight'?10:c==='ArrowLeft'?-10:0),seat.f.aim.y+(c==='ArrowUp'?10:c==='ArrowDown'?-10:0))}e.preventDefault?.();return true}
    if(does[c]){if(!e.repeat){const t=seat.f.t;command(c==='KeyR'&&t.st==='lobby'?'start':c==='KeyF'&&t.st==='lobby'?'swap':does[c]==='shoot'&&t.st==='lobby'?'start':does[c]==='shoot'&&t.st==='over'?'again':does[c])}e.preventDefault?.();return true}
  }
  function steer(dt){
    const {f}=seat;if(!held.size||!f.mine)return
    since+=dt;const s=held.has('ShiftLeft')||held.has('ShiftRight'),x=held.has('KeyD')-held.has('KeyA'),y=held.has('KeyW')-held.has('KeyS')
    if(f.laying){
      const ax=x+held.has('ArrowRight')-held.has('ArrowLeft'),ay=y+held.has('ArrowUp')-held.has('ArrowDown'),k=(s?.12:.55)*dt;if(ax||ay)tall()?move(f,f.sim.u[0]+ay*k,f.sim.v[0]+ax*k):move(f,f.sim.u[0]+ax*k,f.sim.v[0]-ay*k);return
    }
    if(x)by(x*dt*(s?.9:since<.25?2.5:min(75,8+60*(since-.25))))
    if(y){f.aim.p=max(1,min(POWER,f.aim.p+y*dt*(s?12:45)));memory.p=f.aim.p}
  }
  // ---- The start: what one plays.
  function frameWindow(o){win?.remove();win=windowFrame({small:true,...o,onShut:()=>{const q=win;win=null;setTimeout(()=>q?.remove())}});win.win.open()}
  const ruleNotes=()=>[heading('Reeglid'),...rules.map(note)]
  function rulesWindow(){frameWindow({title:'Piljard',id:'billiardRules',draw:()=>[...ruleNotes(),heading('Löök'),note(phone()?'Puuduta lauda või lohista: siht. Kollane riba: tugevus. Punane täpp valgel pallil: kuhu lööd.':'Lohista lauda või A ja D: siht, Shift täpsemalt. W ja S või hiireratas: tugevus. Nooled: kuhu valget palli lööd. Tühik: löök.')]})}
  function startWindow(k){
    const go=o=>()=>{win?.win.shut();ask({open:o},k)}
    frameWindow({title:'Piljard',id:'billiardStart',draw:()=>[heading('Üksi'),actions(action('Harjuta',go({mode:'free'}),'go')),heading('Arvuti vastu'),actions(...[1,2,3].map(n=>action(levels[n].name+' · '+levels[n].say,go({mode:'npc',level:n})))),
      heading('Sõpradega'),alone()?note('Sõpradega mängid kodus, kuhu külalised saavad sisse tulla.'):actions(action('Ava laud · 2–4 mängijat',go({mode:'duo'}))),fact('Võidud',wins.wins+' sõprade · '+wins.npc+' arvuti vastu'),...ruleNotes()]})
  }
  function offer(o){
    const k=keyOf(o),t=felts.get(k)?.t
    if(!t)return ['Mängi piljardit',()=>startWindow(k)]
    if(t.st==='lobby'&&t.mode==='duo')return ['Liitu mänguga · Piljard',()=>ask({join:null},k)]
    return ['Vaata mängu · '+t.seats.map(q=>q.name).join(', '),()=>w.toast(t.mode==='duo'?'Mäng käib · uude mängu saad liituda, kui see on läbi':'Laua taga juba mängitakse')]
  }
  // ---- The line one aims by: to the first ball or cushion, where the white ball will be then, and how both go on.
  function lead(f){
    const {sim,t}=f,mark=f.aim.a+sim.u[0]*17+sim.v[0]*31+(f.laying?1e7:0)+(memory.top?2e7:0);if(f.mark===mark)return;f.mark=mark
    const g=f.line,u=sim.u[0],v=sim.v[0];g.begin()
    if(f.laying){const ok=free(t.b,Math.round(u*GRID),Math.round(v*GRID),t.hand);g.ring(u,v,R*1.9,.005);return g.end(ok?0xffffff:0xee5f69)}
    way(f.aim.a,D);const x=D.u,y=D.v;let far=toBox(u,v,x,y,A-R,B-R),b=0
    for(let i=1;i<16;i++){if(!sim.on[i])continue;const p=sim.u[i]-u,q=sim.v[i]-v,l=p*x+q*y,s=p*p+q*q-l*l;if(l<=0||s>=4*R*R)continue;const d=l-sqrt(4*R*R-s);if(d<far){far=d;b=i}}
    const X=u+x*far,Y=v+y*far,w=memory.top?.0042:.0022;g.strip(u+x*R*1.3,v+y*R*1.3,X-x*R,Y-y*R,w);g.ring(X,Y,R,w*1.6)
    let bad=false
    if(b){
      const nu=(sim.u[b]-X)/(2*R),nv=(sim.v[b]-Y)/(2*R),c=x*nu+y*nv,l=.05+.3*c,cu=x-c*nu,cv=y-c*nv,m=.22*sqrt(cu*cu+cv*cv);g.strip(sim.u[b]+nu*R,sim.v[b]+nv*R,sim.u[b]+nu*(R+l),sim.v[b]+nv*(R+l),w*1.3);if(m>.02)g.strip(X+cu*R,Y+cv*R,X+cu*(R+m),Y+cv*(R+m),w*.7)
      const own=t.groups[t.turn.side];bad=t.mode!=='free'&&(b===8?own!=null&&leftOf(t,own)>0||own==null&&t.shots>0:own!=null&&(kindOf(b)!==own))
    }
    g.end(bad?0xee5f69:0xffffff)
  }
  // ---- Each picture while one plays.
  function play(dt){
    const {f}=seat,{t}=f,time=now(),left=(t.until-time)/1000;turned();steer(dt)
    // The body goes round the table to where one hits from, and keeps out of the other's way.
    const busy=t.st==='aim'||t.st==='roll'&&time<(f.run?.at||0)+400
    if((f.mine&&!f.laying)||t.st==='roll'&&busy&&player(t)?.id===myId())f.th=walk(f,f.th,standFor(f,f.aim.a),dt*2.6)
    else if(t.st==='aim'&&!f.mine&&!f.laying){const s=npcs(t)?standFor(f,f.aim.a):player(t)?.gone?null:standFor(f,f.aim.a),d=s===null?9:near0(f.th-s);if(abs(d)<.95)f.th=walk(f,f.th,open_(f,s+(d<0?-1.05:1.05),'way'),dt*1.6)}
    ring(f.th,Q);const [x,z]=world(f.place,Q.u,Q.v);w.p.x=x;w.p.z=z;w.p.a=faceOf(f,Q.u,Q.v,shoots(f,myId()));w.homelock?.held?.(f.y);net.update&&frame%6===0&&net.update()
    if(f.mine){lead(f);if(!alone()&&performance.now()-sent>200){const a=[Math.round(f.aim.a)%TURN,Math.round(f.aim.p),f.aim.x,f.aim.y],s=a.join();if(s!==seat.sent&&!f.laying){seat.sent=s;sent=performance.now();net.send({billiard:{k:f.k,aim:a}})}}}
    panel(t,left)
  }
  const shoots=(f,id)=>{const {t}=f;return !!t&&(t.st==='aim'&&!f.laying||t.st==='roll'&&now()<(f.run?.at||0)+1500)&&player(t)?.id===id}
  let panelAt=0
  function panel(t,left){
    const {f}=seat;if(f.mine)ui.aim(Math.round(f.aim.p),f.aim.x,f.aim.y)
    if((panelAt-=1)>0)return;panelAt=6
    const me=t.seats.find(q=>q.id===myId()),turn=player(t),rolling=f.run&&!f.run.done,s=said&&performance.now()<saidTo?esc(said):'',word=esc(sayOf(t,f.mine)),names=n=>t.seats.filter(q=>q.side===n).map(q=>q.id===myId()?'Sina':q.name).join(' ja ')
    let say
    if(t.st==='lobby')say=names(0)&&names(1)?'<b>Kõik valmis?</b> Alusta mängu':'<b>Ootame mängijaid</b> · külaline vajutab laua juures E'
    else if(t.st==='over')say='<b>'+(me?.side===t.won?'Võitsid!':esc(names(t.won)||levels[t.level].name)+' võitis')+'</b>'+(word?' · '+word:'')
    else if(rolling||t.st==='roll')say=turn?.id===myId()?'Pallid veerevad':'Lööb <b>'+esc(turn?.name||levels[t.level].name)+'</b>'
    else if(f.mine){const g=t.groups[t.turn.side],todo=t.hand==='any'&&f.laying?'<b>Pane valge pall lauale</b>':t.mode==='free'?'<b>Harjutus</b>':'<b>Sinu löök</b>'+(g!=null?' · '+(leftOf(t,g)?kinds[g]:'must pall'):'');say=(word?word+'<br>':'')+todo}
    else say=(word?word+'<br>':'')+(npcs(t)?'<b>'+esc(levels[t.level].name)+'</b> sihib':'<b>'+esc(turn?.name||'')+'</b> lööb'+(turn?.gone?' · ühendus katkes':''))
    if(s)say=s
    if(t.st==='aim'&&t.mode==='duo'&&left<20||t.st==='aim'&&t.mode==='npc'&&f.mine&&left<20)say+=' · <span class="hot">'+max(0,Math.ceil(left))+' s</span>'
    ui.say(say);ui.time(t.st==='aim'&&t.mode!=='free'&&!npcs(t)?max(0,min(1,left*1000/TURN_MS)):0,left<15)
    const has=n=>{const g=t.groups[n];if(g==null)return [];const out=[];for(let i=1;i<16;i++)if(kindOf(i)===g&&(f.sim.on[i]||rolling&&t.b[i*2]!=null&&f.sim.on[i]))out.push(i);return out.length?out:f.sim.on[8]?[8]:[]}
    if(t.mode==='free'){ui.side(0,null,[],false);ui.side(1,null,[],false)}
    else{ui.side(0,names(0)||'Vaba koht',has(0),t.st!=='lobby'&&t.turn.side===0,t.groups[0]!=null?short[t.groups[0]]:'');ui.side(1,t.mode==='npc'?levels[t.level].name:names(1)||'Vaba koht',has(1),t.st!=='lobby'&&t.turn.side===1,t.groups[1]!=null?short[t.groups[1]]:'')}
    const end=[['rules','Q','Reeglid'],['leave','X','Lahku']],look=['view','C',memory.top?'Kii tagant':'Ülalt']
    if(t.st==='lobby')ui.buttons([['start','E','Alusta',true,!names(0)||!names(1)],['swap','F','Vaheta poolt'],...end],true)
    else if(t.st==='over')ui.buttons([['again','E',t.seats.find(q=>q.id===myId())?.ready?'Ootan teisi':'Uus mäng',true,!!me?.ready],...end],true)
    else if(!f.mine)ui.buttons([look,...end],true)
    else if(f.laying)ui.buttons([['shoot','E','Pane siia',true],...end],true)
    else ui.buttons([['shoot','E','Löö',true],look,...t.hand?[['hand','F','Liiguta palli']]:t.mode==='free'?[['again','R','Uus ring']]:[['rules','Q','Reeglid']],['leave','X','Lahku']],false)
  }
  // ---- The camera: behind the cue, from above, or from the side while the balls roll and another one plays.
  const eye=new T.Vector3(),look=new T.Vector3(),want={pos:new T.Vector3(),q:new T.Quaternion()},tilt=new T.Matrix4(),UP=new T.Vector3(0,1,0)
  const corners=[[-1.2,-.66],[1.2,-.66],[1.2,.66],[-1.2,.66]].map(([u,v])=>[u,BED+.04,v]),raised=corners.map(q=>q.slice())
  function wideFrom(f){ // the freest corner to look from, with nobody's back before it: across from who plays, or at one's own side, so that the picture does not fly over the table
    let best=0,most=-99;const who=[];if(f.npc)who.push(f.npcTh);if(f.th!==null)who.push(f.th);for(const q of w.others||[])if(f.t.seats.some(s=>s.id===q.id)){f.root.worldToLocal(V3.set(q.x,q.y,q.z));who.push(atan2(V3.z,V3.x))}
    const own=player(f.t)?.id===myId()&&!npcs(f.t),from=f.t.turn.side===1&&npcs({mode:f.t.mode,turn:f.t.turn})?f.npcTh:f.t.turn&&player(f.t)?.id!==myId()?standFor(f,f.aim.a):f.th??0
    for(let i=0;i<8;i++){const a=i*PI/4+.35;let r=0;for(let d=1.2;d<=2.7;d+=.25){const [x,z]=world(f.place,cos(a)*d,sin(a)*d);if(!clear(x,z))break;r=d}let s=r+(own?.5*cos(a-from):.5*(1-cos(a-from)));for(const b of who)s-=2.2*max(0,cos(a-b)-.45);if(s>most){most=s;best=a;f.wideR=max(1.2,r)}}
    return best
  }
  const HOLD=1300 // ms: after one's own shot the picture stays behind the cue until the hit has been seen
  function view(cam){
    if(!seat)return false
    const {f}=seat,rolling=f.run&&!f.run.done&&now()>f.run.at+120,mine=player(f.t)?.id===myId()&&!npcs(f.t),above=memory.top||f.laying,going=f.run&&!f.run.done&&mine,hold=going&&now()<f.run.at+HOLD,wide=!above&&!hold&&(rolling||!mine||f.t.st==='lobby'||f.t.st==='over'),dt=min(.1,(performance.now()-(seat.saw||performance.now()))/1000);seat.saw=performance.now()
    if((boxAt-=dt)<0||seat.w!==innerWidth||seat.h!==innerHeight){boxAt=.4;seat.w=innerWidth;seat.h=innerHeight;box=ui.free();}
    const mode=above?'top':wide?'wide':'cue';if(seat.mode!==mode){seat.mode=mode;seat.ease=0;if(wide)seat.wide=wideFrom(f)}
    if(above){for(let i=0;i<4;i++)raised[i][1]=corners[i][1]+f.y;fit(want,f.place,raised,tall()?PI/2:0,1.555,box)}
    else{
      if(wide){
        const a=seat.wide+.05*sin(performance.now()/5000),r=min(tall()?2.6:2.15,f.wideR),[x,z]=world(f.place,cos(a)*r,sin(a)*r),bu=f.sim.on[0]&&rolling?f.sim.u[0]*.3:0,bv=f.sim.on[0]&&rolling?f.sim.v[0]*.3:0,[X,Z]=world(f.place,bu,bv);eye.set(x,f.y+(r<1.7?2.35:2.05),z);look.set(X,f.y+BED-(tall()?.1:.22),Z)
      }else{
        way(f.aim.a,D);const u=going?f.t.shot.from[0]/GRID:f.sim.u[0],v=going?f.t.shot.from[1]/GRID:f.sim.v[0],high=going?.3*smooth(max(0,min(1,(now()-f.run.at)/HOLD))):0;let d=tall()?1.25:1.05,x,z;for(;d>.3;d-=.1){[x,z]=world(f.place,u-D.u*d,v-D.v*d);if(clear(x,z))break}
        const [X,Z]=world(f.place,u+D.u*.62,v+D.v*.62);eye.set(x,f.y+BED+.5+(1.05-min(1.05,d))*.55+high,z);look.set(X,f.y+BED-.06,Z)
      }
      tilt.lookAt(eye,look,UP);want.q.setFromRotationMatrix(tilt);want.pos.copy(eye)
    }
    seat.ease=min(1,(seat.ease||0)+dt);seat.k=min(1,seat.k+dt*1.6)
    const c=seat.cam,k=!seat.saw0?1:1-Math.exp(-dt*(mode==='cue'&&seat.ease>.9?16:4.5));seat.saw0=true;c.pos.lerp(want.pos,k);c.q.slerp(want.q,k)
    if(on.turn){cam.position.copy(c.pos);cam.quaternion.copy(c.q)}else{const e=smooth(seat.k);cam.position.lerp(c.pos,e);cam.quaternion.slerp(c.q,e)}
    if(above)under(cam,f.place,raised,min(1,seat.ease*1.4),f.y+2.35)
    // One's own figure is seen from the side; behind the cue it would stand before the table.
    return mode==='cue'||seat.ease<.35&&mode!=='top'?'close':true
  }
  function pose(body,id){
    for(const f of felts.values()){
      if(!f.t||!f.t.seats.some(q=>q.id===id))continue
      const own=id===myId()&&seat?.f===f,j=body.userData.joints;f.root.worldToLocal(V3.copy(body.parent.position));const u=V3.x,v=V3.z
      way(f.aim.a,D);const su=f.sim.u[0],sv=f.sim.v[0],bk=toBox(su,sv,-D.u,-D.v,HX,HZZ),aims=shoots(f,id)&&(own||(su-D.u*bk-u)**2+(sv-D.v*bk-v)**2<.45),k=body.userData.leans=max(0,min(1,(body.userData.leans||0)+(aims?.05:-.07)))
      return {yaw:own?w.p.a:faceOf(f,u,v,aims),after(){if(k>0&&!(own&&memory.top))bend(j,smooth(k),u,v,f)}}
    }
    return null
  }
  const api={
    get me(){return seat},get wins(){return wins},felts,key,up(c){c?held.delete(c):held.clear()},view,pose,offer,hears,
    stick(x,y,dt){if(!seat?.f.mine)return;if(seat.f.laying)move(seat.f,seat.f.sim.u[0]+(tall()?y:x)*dt*.4,seat.f.sim.v[0]+(tall()?x:-y)*dt*.4);else if(abs(x)>.05)by(Math.sign(x)*x*x*dt*14)},
    zoom(n,dt){if(seat?.f.mine){seat.f.aim.p=max(1,min(POWER,seat.f.aim.p+n*dt*55));memory.p=seat.f.aim.p}},
    // Where a place of the cloth is on the screen now, px.
    xy(u,v){V3.set(u,BED+R,v).applyMatrix4(seat.f.root.matrixWorld).project(camera);return [(V3.x+1)/2*innerWidth,(1-V3.y)/2*innerHeight]},
    built(){
      const there=new Map();for(const o of on.layout().items)if(useOf(o.t)==='billiard')there.set(keyOf(o),o)
      for(const [k,f] of felts)if(!there.has(k)){if(seat?.f===f)up_();f.free();felts.delete(k)}
      let more=false;for(const [k,o] of there)if(!felts.has(k)){felts.set(k,felt(o,k));more=true}
      if(more&&!alone())hello()
    },
    stand(){if(seat){leave();up_()}},
    tick(dt){
      frame++
      if(net.id!==netId||alone()!==wasAlone){wasAlone=alone();known=false;tries=0;if(felts.size)hello()}
      else if(!known&&felts.size&&tries<8&&!wasAlone&&performance.now()-asked>900)hello()
      if(wasAlone)for(const f of felts.values())if(f.game&&step(f.game,now()))localShow(f)
      for(const f of felts.values())if(f.t||f.run&&!f.run.done)f.tick(dt)
      if(!seat)return ''
      play(dt);return 'Piljard'
    },
    exit(){if(seat){leave();up_()}win?.win.shut();win?.remove();win=null;for(const f of felts.values())f.free();felts.clear();if(net.onBilliard===hears)net.onBilliard=null;if(now_===api)now_=null}
  }
  now_=api;return api
}
