import {progress} from '../../progress.js'
import {group,box,dispose} from '../../art.js'
import {along} from '../../venues.js'
import {project} from '../../projection.js'
import {build,entrance} from './hill.js'
import {fresh,press,step,windAt,ramp,hill,slope,gap,target,leaders} from './rules.js'

// Hill location: https://www.skisprungschanzen.com/EN/Ski%2BJumps/EST-Estonia/Otep%C3%A4%C3%A4/0125-Tehvandi
const location=project([26.516873,58.04909])
export const manifest={name:'Tehvandi K90',city:'Otepää',at:along(...location),icon:'⛷',color:0x148cd8,peaceful:true,bus:true}
export const scenery=t=>entrance(t,...location)
let w,j,hud,lane,record,gear
function reset(){
  j=fresh(windAt(w.now()))
  w.warp(lane,62,0)
  w.p.y=j.y
}
export function enter(world){
  w=world;gear=new Map()
  lane=w.net.id%2?1.35:-1.35
  record=0 // B1622: the best jump, per identity on the server (progress.js; this browser's copy was 'tehvandi.best.'+name)
  try{record=Number(progress.get('tehvandi',w.p.name))||0}catch{}
  reset();build(w.root)
  hud=document.createElement('section')
  hud.id='tehvandi';hud.lang='et'
  hud.style.cssText='position:fixed;bottom:clamp(74px,13vh,135px);left:50%;transform:translateX(-50%);width:min(90vw,410px);box-sizing:border-box;background:#0d243cef;border:1px solid #92d3ff;border-radius:14px;color:#f5fbff;font:600 14px/1.35 DM,system-ui,sans-serif;padding:12px 16px;z-index:6;pointer-events:none'
  hud.innerHTML='<header style="display:flex;justify-content:space-between;color:#91d6ff"><b>TEHVANDI  /  K90</b><span></span></header><strong style="display:block;margin:4px 0;font-size:17px"></strong><div style="background:#44647e;border-radius:6px;position:relative;height:9px;margin:9px 0"><i style="position:absolute;background:#28cc91;height:100%;border-radius:4px"></i><b style="position:absolute;top:-3px;height:15px;width:4px;border-radius:2px;background:white"></b></div><footer></footer><aside style="border-top:1px solid #36566f;padding-top:5px;margin-top:8px;white-space:pre-line;font-size:13px"></aside>'
  document.body.append(hud)
}
export function exit(){
  hud.remove()
  for(const g of gear.values())dispose(g)
  gear.clear();w=j=hud=null
}
function submit(result,room=w,tries=3){
  if(w!==room||w?.game?.id!=='tehvandi'||!tries)return
  const best=leaders(w.state.jumpBest,{...result,name:w.p.name})
  room.change({jumpBest:best},()=>{},()=>submit(result,room,tries-1))
}
export function key(code){
  if(code!=='KeyF')return
  if(j.result)reset()
  if(j.stage==='ready')j.wind=windAt(w.now())
  press(j)
}
function draw(){
  const {stage,s,result:r}=j
  const [header,title,bar,info,table]=hud.children
  const run=stage==='run',flying=stage==='air',land=flying&&s>12&&gap(j)<9
  header.lastChild.textContent=(j.wind>=0?'Vastutuul ':'Taganttuul ')+Math.abs(j.wind).toFixed(1)+' m/s'
  bar.hidden=!run&&!flying
  if(!bar.hidden){
    const value=run?1+s/25:land?1-gap(j)/9:.5+j.lean*.5
    const width=run?.18:land?.51:.2
    const start=run?.82:land?.444:.4+.5*target(j)
    bar.firstChild.style.left=100*start+'%'
    bar.firstChild.style.width=100*width+'%'
    bar.lastChild.style.left=Math.max(0,Math.min(99,100*value))+'%'
  }
  title.textContent=r?r.metres+' m   ·   '+r.points+' p   ·   '+(r.telemark?'Telemark!':'Tavamaandumine'):
    run?j.effort==null?'F  ·  Tõuka rohelisel':'Äratõuge lukus':
    flying?land?'F  ·  Maandu rohelisel':'A / D  ·  Hoia tasakaalu':'F  ·  Alusta hoovõttu'
  info.textContent=r?'Stiil '+r.style+' / 20   ·   F  Uus katse':
    run?Math.round(j.speed*3.6)+' km/h   ·   servani '+(-s).toFixed(1)+' m':
    flying?'Kõrgus '+gap(j).toFixed(1)+' m   ·   '+(j.landing!=null?'Maandumine valitud':'jälgi rohelist ala'):
    'F  Äratõuge   ·   A / D  Lennuasend   ·   F  Maandu'
  table.hidden=run||flying
  if(!table.hidden){
    const top=leaders(w.state.jumpBest).slice(0,3)
    table.textContent='Isiklik rekord  '+record+' p'+(top.length?'   ·   Mäe esikolmik\n'+top.map((r,i)=>(i+1)+'.  '+r.name+'    '+r.points+' p    '+r.metres+' m').join('\n'):'')
  }
}
export function tick(dt){
  const k=w.keys,result=j.result
  if(j.stage==='ready')j.wind=windAt(w.now())
  step(j,dt,Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft')))
  Object.assign(w.p,{x:lane,y:j.y+.115,z:-j.s,a:0,moving:false})
  if(!result&&j.result){
    record=Math.max(record,j.result.points)
    progress.set('tehvandi',w.p.name,record)
    submit(j.result)
    w.score?.('tehvandi',j.result.points) // B966: the shared board
  }
  for(const [id,g] of gear)if(!w.members.includes(id)){dispose(g);gear.delete(id)}
  draw()
  return 'F · hüppa    A / D · tasakaal    X · tagasi Otepääle'
}
export function view(camera){
  const s=j.s,h=j.y,wide=camera.aspect>1.2
  const side=wide?3.5:2.5,back=wide?5.4:6.3
  const behind=s<0?ramp(s-back):hill(s-back)
  camera.position.set(lane+side,Math.max(h+3.3,behind+2.85),-s+back)
  const pitch=s<0?slope(s):j.stage==='air'?Math.atan2(j.vy,j.speed):slope(s)
  camera.lookAt(lane,h+.58+Math.sin(pitch)*2,-s-2)
  return true
}
export function pose(body,id,q){
  const s=-q.z,air=s>=0&&q.y>hill(s)+.25
  const {legs,shins,arms,body:chest}=body.userData.joints
  const mine=id===w.net.id,lean=mine?j.lean:0
  const crouch=s<0||air&&mine&&j.landing!=null
  const angle=air?-.14-.19*lean:slope(s)
  const mark=mine&&j.result?.telemark&&j.stage==='out'
  body.position.y=crouch?-.28:mark?-.17:0
  chest.rotation.x=air?-.98-.28*lean:crouch?-.79:-.24
  let g=gear.get(id)
  if(!g){
    g=group(w.root);gear.set(id,g)
    for(const d of [-1,1]){
      const foot=group(g,d*.17,0,0)
      box(foot,0xf43e22,0,.03,0,.135,.064,2.52)
      box(foot,0xffd12c,0,.13,-1.44,.14,.065,.44).rotation.x=.46
    }
  }
  g.position.copy(body.parent.position)
  g.rotation.x=angle
  for(let i=0;i<2;i++){
    const d=i*2-1
    legs[i].rotation.x=crouch?1.25:mark?.54+d*.43:.16
    shins[i].rotation.x=crouch?-1.82:mark?-.98:-.25
    arms[i].rotation.x=air||crouch?-1.43:-.22
    arms[i].rotation.z=d*(mark?1.35:air?.28:.12)
    g.children[i].rotation.y=air?-.17*d:0
    g.children[i].position.z=mark?-.3*d:0
  }
}
