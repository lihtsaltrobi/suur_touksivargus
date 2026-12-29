// B2077: what moves, shines and changes on the things at home (use.js): pictures on the televisions, lamps' light, flames, steam,
// the fish at feeding time, drawn blinds, neon words, cups and darts. All of it stands in one group of its own over the
// furniture, which is one still mesh; a thing gets its part when it is switched on and loses it when it is off.
import {T,box,cyl,orb,group,batch,dispose} from '../../art.js'
import {model} from '../../furniture-model.js'
import {homePieces} from '../../home-pieces.js'
import {catalog} from './items.js'
import {keyOf,useOf,modelOf,valueOf,board,metal} from './use-rules.js'
import {angle,lift} from './layout.js'
import {games,shown} from '../../scores-rules.js'

const {sin,cos,PI}=Math
// The box round one colour area of a model: where the screen or the bulb is, without a table of it.
const spans=new Map()
function span(t,area){
  const name=modelOf(t),k=name+' '+area
  if(spans.has(k))return spans.get(k)
  const m=model(name),a=m?.area.find(q=>q.name===area);if(!a)return null
  const lo=[9,9,9],hi=[-9,-9,-9]
  for(let i=a.from;i<a.from+a.count;i++)for(let j=0;j<3;j++){const v=m.pos[i*3+j];if(v<lo[j])lo[j]=v;if(v>hi[j])hi[j]=v}
  const out={x:(lo[0]+hi[0])/2,y:(lo[1]+hi[1])/2,z:(lo[2]+hi[2])/2,w:hi[0]-lo[0],h:hi[1]-lo[1],front:hi[2]};spans.set(k,out);return out
}
const own=o=>{o.userData.own=true;if(o.material.map?.userData.kept)o.userData.sharedMap=true;o.castShadow=o.receiveShadow=false;return o}
function canvas(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');paint?.(x)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return {c,x,map}
}
// Pictures all things share: a soft round light, a flame, a puff. They stay for the next home.
const kept={}
const shared=(name,w,h,paint)=>{if(!kept[name]){kept[name]=canvas(w,h,paint).map;kept[name].userData.kept=true}return kept[name]}
const soft=()=>shared('soft',64,64,c=>{const f=c.createRadialGradient(32,32,2,32,32,32);f.addColorStop(0,'#fff');f.addColorStop(.3,'#ffffff80');f.addColorStop(1,'#fff0');c.fillStyle=f;c.fillRect(0,0,64,64)})
const flame=()=>shared('flame',64,96,c=>{for(const [col,w,h] of [['#ff6a1a',26,90],['#ffa62b',18,66],['#fff0a0',10,40]]){c.fillStyle=col;c.beginPath();c.moveTo(32,94-h);c.bezierCurveTo(32+w*.3,94-h*.6,32+w,94-h*.45,32+w*.8,82);c.quadraticCurveTo(32,100,32-w*.8,82);c.bezierCurveTo(32-w,94-h*.45,32-w*.1,94-h*.5,32,94-h);c.fill()}})
const cloth=()=>shared('cloth',64,8,c=>{for(let i=0;i<64;i++){const v=232+22*sin(i/64*PI*10);c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(i,0,1,8)}})
const glow=(o={})=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending,...o})
const plane=(g,mat,w,h,x=0,y=0,z=0)=>{const m=own(new T.Mesh(new T.PlaneGeometry(w,h),mat));m.position.set(x,y,z);g.add(m);return m}
function halo(g,colour,size,x,y,z,opacity=.8){
  const s=own(new T.Sprite(new T.SpriteMaterial({map:soft(),color:colour,transparent:true,opacity,depthWrite:false,fog:false,blending:T.AdditiveBlending})));s.scale.set(size,size,1);s.position.set(x,y,z);g.add(s);return s
}
// A pool of light on the floor under a lamp; up: how high the lamp's own floor is.
const pool=(g,colour,size,x,y,z,opacity=.35)=>{const m=plane(g,glow({map:soft(),color:colour,opacity}),size,size,x,y,z);m.rotation.x=-PI/2;return m}

// ---- One maker for each thing: (g, item, value, room) draws it and may answer a function of (t seconds, dt).
const lamps={lamp:['bulb',0xffd9a0,1.5],lavalamp:['glass',0xff6aa8,1],lighthouse:['light',0xfff0b0,1.5],moonlamp:['moon',0xfff3cf,1.2],arclamp:['bulb',0xffe2b0,1.6]}
function light(g,o){
  const t=modelOf(o.t)
  if(t==='fairylights'){const c=[0xff8a6a,0xffe08a,0x8fd0ff,0xa8e89a],l=Array.from({length:12},(_,i)=>halo(g,c[i%4],.26,-.92+i*.167,.12+.08*cos(i*1.9),.04,.9));return s=>{for(let i=0;i<12;i++)l[i].material.opacity=.55+.4*sin(s*2+i*1.7)}}
  if(t==='discoball')return disco(g,o)
  const [area,colour,size]=lamps[t]||['bulb',0xffe2b0,1.3],b=span(o.t,area)||{x:0,y:catalog[o.t].h*.8,z:0},big=halo(g,colour,size,b.x,b.y,b.z,.75)
  halo(g,0xffffff,size*.3,b.x,b.y,b.z,.7)
  if(catalog[o.t].at==='floor')pool(g,colour,2.4,b.x,.03,b.z,.3)
  if(t==='lavalamp')return s=>{big.material.color.setHSL((s*.03)%1,.9,.65)}
  if(t==='lighthouse'){ // two beams go round
    const arm=group(g,b.x,b.y,b.z),mat=glow({map:soft(),color:0xfff0b0,opacity:.3,side:T.DoubleSide});for(const d of [-1,1])plane(arm,mat,3,.34,d*1.5,0,0)
    return s=>{arm.rotation.y=s*.9}
  }
}
function disco(g,o,room){
  const n=44,mesh=own(new T.InstancedMesh(new T.PlaneGeometry(.34,.34),glow({map:soft(),opacity:.75}),n)),m=new T.Matrix4(),c=new T.Color(),hues=[0xff5fb0,0x4ff0e0,0xffe08a,0x8f7bff,0x9be650];mesh.frustumCulled=false
  for(let i=0;i<n;i++)mesh.setColorAt(i,c.setHex(hues[i%5]))
  g.add(mesh);halo(g,0xffffff,.9,0,.2,0,.5)
  const up=lift(o)
  return s=>{for(let i=0;i<n;i++){const r=.5+(i*37%n)/n*3.4,a=i*2.4+s*(i%2?.35:-.28);m.makeRotationX(-PI/2);m.setPosition(cos(a)*r,.025-up,sin(a)*r);mesh.setMatrixAt(i,m)}mesh.instanceMatrix.needsUpdate=true}
}
function fire(g,o){
  const out=o.t==='firepit',y=out?.06:.1,h=out?.75:.52,mat=glow({map:flame(),side:T.DoubleSide,opacity:.95}),l=[];
  for(let i=0;i<4;i++){const m=plane(g,mat,h*.62,h,out?0:-.21+i*.14,y+h/2,out?0:-.03+(i%2)*.04);if(out)m.rotation.y=i*PI/4;l.push(m)}
  const a=halo(g,0xff9a3a,out?2.4:1.8,0,y+.25,out?0:.12,.55),b=pool(g,0xff8a2a,2.6,0,.03,out?0:1,.4)
  return s=>{for(let i=0;i<4;i++){const k=.78+.2*sin(s*9+i*2.1)+.1*sin(s*23+i);l[i].scale.set(1,k,1);l[i].position.y=y+h*k/2}const f=.85+.1*sin(s*11)+.06*sin(s*29);a.material.opacity=.5*f;b.material.opacity=.38*f}
}
function pull(g,o){
  const c=catalog[o.t],col=c.colours?.cloth??homePieces[modelOf(o.t)]?.colours.cloth??0xe9dcc6
  plane(g,new T.MeshStandardMaterial({color:col,map:/curtain/.test(modelOf(o.t))?cloth():null,roughness:1,side:T.DoubleSide}),2.12,1.42,0,1.6-(o.y||0),.0)
}
// ---- Neon (its words: neon-sign.js): the glow round it, or the dark over it.
function neon(g,o,v){
  if(v){const col=o.s?0xff5fb0:0x4ff0e0;const h=plane(g,glow({map:soft(),color:col,opacity:.5}),2.1,1.3,0,.27,.045);return s=>{h.material.opacity=.46+.05*sin(s*3.1)+(s%7<.09?-.25:0)}}
  plane(g,new T.MeshBasicMaterial({color:0x14161c,transparent:true,opacity:.78,depthWrite:false}),1.1,.54,0,.27,.045)
}
// ---- A television: its own canvas, drawn some eight times a second while somebody is near.
let set=null,setAsked=false
function screen(g,o,v,room){
  const a=span(o.t,'screen')||{x:0,y:.6,w:1.2,h:.7,front:.1},{x,map}=canvas(512,288,c=>{c.fillStyle='#10161f';c.fillRect(0,0,512,288)})
  map.generateMipmaps=false;map.minFilter=T.LinearFilter
  plane(g,new T.MeshBasicMaterial({map,fog:false}),a.w,a.h,a.x,a.y,a.front+.006);const h=halo(g,0x8fc0ff,a.w*2,a.x,a.y,a.front+.2,.22)
  if(!setAsked){setAsked=true;import('./tv-set.js').then(m=>{set=m},()=>{setAsked=false})}
  let last=-1
  return (s,dt,at)=>{
    if(!set||s-last<.12&&s>=last||at.far(o)>14)return
    last=s;set.draw(x,v,(at.now-0)/1000%86400,at.now,at.phone());map.needsUpdate=true;h.material.opacity=.2+.05*sin(s*5)
  }
}
export const shutTv=()=>set?.close()
function lit(g,o){ // the arcade machine while somebody plays
  halo(g,0x72f6ad,1.5,0,1.32,.25,.4);const h=halo(g,0xf9d05a,1.2,0,1.73,.3,.4);return s=>{h.material.opacity=.3+.2*sin(s*8)}
}
function spin(g,o){ // the record goes round
  const y=o.t==='gramophone'?.184:.113,b=span(o.t,'label')||{x:0,z:0},m=group(g,b.x,y,b.z);box(m,0xf2c14a,.035,0,0,.03,.002,.012);box(m,0x3a3f4a,.1,0,0,.05,.0015,.006);return s=>{m.rotation.y=-s*3.5}
}
const beat=(g,o)=>{const l=[.34,.68,.93].map((y,i)=>halo(g,0xd9a441,.36-.06*i,0,y,.22,.2));return s=>{for(let i=0;i<3;i++)l[i].material.opacity=.12+.25*Math.max(0,sin(s*PI*4+i*.6))}}
function steam(g,y,wide,n=10,colour=0xffffff,power=.26){
  const l=Array.from({length:n},(_,i)=>{const s=halo(g,colour,.5,0,y,0,0);s.material.blending=T.NormalBlending;s.material.opacity=0;return s})
  return s=>{for(let i=0;i<n;i++){const u=(s*.22+i/n)%1,a=i*2.4;l[i].position.set(cos(a)*wide*.6+.1*sin(s+i),y+u*1.1,sin(a)*wide*.6);l[i].material.opacity=power*sin(u*PI);l[i].scale.setScalar(.35+u*.6)}}
}
// ---- Cups: gold, silver, bronze and blue, five on a board; the plates under them say what for.
const metals=[0xe6b23a,0xc9d3dc,0xb8733a,0x3f8fc9]
function cups(g,o,v,room){
  const list=room.cups;if(!list.length)return
  const all=group(g)
  list.slice(0,15).forEach((q,i)=>{
    const x=-.56+(i%5)*.28,y=.69-Math.floor(i/5)*.33,c=metals[metal(q.r)],k=group(all,x,y,.0),h=q.r===1?1.15:q.r<=3?1:.85
    k.scale.setScalar(h);box(k,0x2a2426,0,.02,0,.08,.04,.08);cyl(k,c,0,.07,0,.018,.06,.018);cyl(k,c,0,.105,0,.05,.02,.05);cyl(k,c,0,.15,0,.095,.08,.095);cyl(k,c,0,.195,0,.112,.014,.112)
    for(const d of [-1,1]){box(k,c,d*.062,.175,0,.03,.01,.012);box(k,c,d*.074,.15,0,.01,.05,.012);box(k,c,d*.058,.125,0,.03,.01,.012)}
    if(q.r===1)orb(k,0xff6a5a,0,.225,0,.03,.03,.03)
  })
  batch(all)
  const {map}=canvas(1420,900,c=>{
    c.textAlign='center';c.textBaseline='middle'
    list.slice(0,15).forEach((q,i)=>{
      const x=710+(-.56+(i%5)*.28)*1000,y=(.985-.69+Math.floor(i/5)*.33)*909;c.fillStyle='#d9a441';c.fillRect(x-125,y-2,250,44);c.fillStyle='#24180c'
      const name=games[q.g].name;let px=22;do c.font='800 '+px+'px DM, Arial';while(c.measureText(name).width>240&&--px>9)
      c.fillText(name,x,y+12);c.font='700 17px DM, Arial';c.fillText(q.r+'. koht · '+shown(q.g,q.v),x,y+32)
    })
  })
  plane(g,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),1.42,.99,0,.49,.118)
}
// ---- Darts in the board, and the flight of the last one.
const darts=[0xd9402f,0x3f8fc9,0xf2c14a]
function dartGroup(g,i){
  const d=group(g);const body=cyl(d,0xb4bfc7,0,0,.045,.008,.07,.008);body.rotation.x=PI/2;cyl(d,0x3a3f4a,0,0,.1,.004,.05,.004).rotation.x=PI/2
  for(const a of [0,PI/2]){const f=box(d,darts[i%3],0,0,.135,.036,.001,.04);f.rotation.z=a}
  batch(d);return d
}
const makers={light,neon,fire,watch:screen,pull,music:(g,o)=>o.t==='speaker'?beat(g,o):spin(g,o),cups}

// room: {root, layout(), state(), cups (list), now(), far(item), phone()}.
export function useArt(room){
  let root=null,live=new Map(),shots=new Map(),brief=[],mark=null
  const place=o=>group(root,o.x,lift(o),o.z,angle(o))
  function drop(q){dispose(q.g)}
  // Everything as the state says; anew: the furniture has been built again.
  function sync(anew=false){
    if(anew){if(root)dispose(root);root=group(room.root);live=new Map();shots=new Map();brief=[];mark=null}
    if(!root)return
    const state=room.state(),users=Object.values(state.users),seen=new Set()
    for(const o of room.layout().items){
      const use=useOf(o.t);if(!use)continue
      const k=keyOf(o);let v=0,make=makers[use]
      if(use==='music')v=state.music&&!placesHeld(o)&&(state.music.k===k||o.t==='speaker')?state.music.v:0
      else if(use==='cups')v=room.cups.length?1+room.cups.reduce((n,q)=>n+q.r+q.v,0):0
      else if(use==='play'){v=users.some(u=>u.k===k)?1:0;make=lit}
      else if(o.t==='hottub'){v=1;make=g=>steam(g,.9,.6)}
      else if(use==='dart'){dartsOn(o,k,state.darts[k]);continue}
      else if(use==='neon')v=valueOf(state,k,o.t)+1
      else v=valueOf(state,k,o.t)
      const id=use==='neon'?v+(o.s||''):v
      seen.add(k);const was=live.get(k)
      if(was?.v===id)continue
      if(was){drop(was);live.delete(k)}
      if(!v||!make)continue
      const g=place(o);live.set(k,{v:id,g,run:make(g,o,use==='neon'?v-1:v,room)||null,use})
    }
    for(const [k,q] of live)if(!seen.has(k)){drop(q);live.delete(k)}
    for(const [k,q] of shots)if(!state.darts[k]){dispose(q.g);shots.delete(k)}
  }
  const placesHeld=o=>o.t==='piano'||o.t==='kannel'
  function dartsOn(o,k,d){
    let q=shots.get(k)
    if(!d){if(q){dispose(q.g);shots.delete(k)}return}
    if(!q){q={g:place(o),said:'',list:[]};shots.set(k,q)}
    const said=JSON.stringify(d.shots);if(said===q.said)return
    q.said=said
    const old=q.list.length;if(d.shots.length<=old){for(const m of q.list)dispose(m);q.list=[]}
    for(let i=q.list.length;i<d.shots.length;i++){
      const [x,y]=d.shots[i],m=dartGroup(q.g,i);m.rotation.set(.12,0,0);m.userData.to=[x*board.r,board.y+y*board.r,board.z];m.userData.at=room.time;m.position.set(...m.userData.to);q.list.push(m)
    }
  }
  return {
    sync,
    // Where one aims, on the board k: x, y as in use-rules.js; null hides it.
    aim(o,p){
      if(!p){if(mark)mark.visible=false;return}
      if(!mark){mark=group(root);const r=own(new T.Mesh(new T.RingGeometry(.026,.038,24),new T.MeshBasicMaterial({color:0xffca28,fog:false})));mark.add(r);const d=own(new T.Mesh(new T.CircleGeometry(.008,10),new T.MeshBasicMaterial({color:0xffca28,fog:false})));d.position.z=.001;mark.add(d)}
      const a=angle(o),x=p.x*board.r,z=board.z+.012;mark.visible=true;mark.rotation.y=a
      mark.position.set(o.x+x*cos(a)+z*sin(a),lift(o)+board.y+p.y*board.r,o.z-x*sin(a)+z*cos(a))
    },
    // A moment's thing: fish that gather, steam over the sauna.
    poke(o,use){
      if(!root)return
      let g=null,run=null,ttl=6
      if(use==='feed'){
        g=place(o);const cols=[0xf2c14a,0xe0622f,0x3560c9,0xf2c14a,0xe0622f],l=cols.map(c=>{const f=group(g);orb(f,c,0,0,0,.1,.055,.03);box(f,c,-.06,0,0,.035,.045,.006);batch(f);return f}),flakes=Array.from({length:12},(_,i)=>own(new T.Mesh(new T.PlaneGeometry(.014,.014),new T.MeshBasicMaterial({color:0xd98a4a,side:T.DoubleSide}))));flakes.forEach(f=>g.add(f))
        run=s=>{l.forEach((f,i)=>{const a=s*(1.6+i*.2)+i*1.3,k=Math.min(1,s/.8);f.position.set(.42*cos(a)*(1.3-.5*k),1.05+.12*k+.05*sin(s*3+i),.225);f.rotation.y=sin(a)>0?PI:0});flakes.forEach((f,i)=>{f.position.set(-.33+i*.06,1.34-s*(.05+.012*(i%4)),.226);f.visible=s<4.5})}
      }else if(use==='leil'){g=group(root,o.x,1.0,o.z);run=steam(g,0,1,16,0xffffff,.4);ttl=5}
      else if(use==='bell'||use==='press'||use==='clock'){g=place(o);const h=halo(g,use==='press'?0xff4a3a:0xffe08a,1,0,catalog[o.t].h/2,.15,.7);run=s=>{h.material.opacity=.7*Math.max(0,1-s)};ttl=1}
      if(g)brief.push({g,run,t:0,ttl})
    },
    tick(dt){
      room.time=(room.time||0)+dt
      const s=room.time
      for(const q of live.values())q.run?.(s,dt,room)
      for(const q of shots.values())for(const m of q.list){const u=Math.min(1,(s-m.userData.at)/.22);if(u<1||m.userData.fly){m.userData.fly=u<1;const to=m.userData.to;m.position.set(to[0],to[1]+.12*sin(u*PI),to[2]+(1-u)*1.6)}}
      for(let i=brief.length;i--;){const b=brief[i];b.t+=dt;if(b.t>b.ttl){dispose(b.g);brief.splice(i,1)}else b.run?.(b.t)}
    },
    exit(){if(root)dispose(root);root=null;live.clear();shots.clear();brief=[];shutTv()},
    get facts(){return {live:[...live].map(([k,q])=>k+'='+q.v),darts:[...shots.values()].map(q=>q.list.length),brief:brief.length}}
  }
}
