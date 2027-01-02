// B932: local tasks in the smaller settlements. Each 300 m tile outside Tallinn gets
// up to two small tasks derived from what is mapped there (school, library, eatery,
// station, street names such as Kiriku or Staadioni, farmsteads). Generation uses
// only the bundled tile layer and a seed from the tile id, so every client finds the
// same task at the same spot. Pure rules (no Three.js) so node tests can import them.
import {finish} from './build-steps.js'
import {headingOf} from './facing.js'
import {ground,standing,strewn,atDoor} from './plea-place.js' // B2433

// mode: collect = pick up n items near the giver and come back; carry = take
// something to a house; visit = reach n points (back = then return); goals = kick a ball in.
// B2433: r: the metres their scene takes about (chores-art.js draws it, chores-folk.js has who it is and what they say) · yard: in
// somebody's yard · far: how far off the things lie.
export const kinds={
  hay:{who:'Talunik Jaan',title:'Korja heinapallid',mode:'collect',n:5,item:'heinapall',pay:8,color:'#e3b341',r:3.4,yard:true},
  eggs:{who:'Perenaine Liivi',title:'Korja munad',mode:'collect',n:5,item:'muna',pay:6,color:'#f2ead2',r:3,yard:true,far:22},
  wood:{who:'Peremees Toomas',title:'Too küttepuud',mode:'collect',n:4,item:'puuhalg',pay:6,color:'#a5703d',r:3.4,yard:true},
  apples:{who:'Aednik Ene',title:'Korja õunad',mode:'collect',n:5,item:'õun',pay:5,color:'#e2483b',r:3.4,yard:true,far:22},
  mushrooms:{who:'Metsavaht Rein',title:'Korja seened',mode:'collect',n:5,item:'seen',pay:6,color:'#c98a4b',r:2.8,far:32},
  backpack:{who:'Õpilane Mari',title:'Leia kadunud seljakott',mode:'collect',n:1,item:'seljakott',pay:5,color:'#3f7be0',r:2.4,far:40},
  goals:{who:'Treener Peeter',title:'Löö 3 väravat',mode:'goals',n:3,pay:7,color:'#ffffff',r:2.4},
  books:{who:'Raamatukoguhoidja Anne',title:'Korja tagastamata raamatud',mode:'collect',n:3,item:'raamat',pay:6,color:'#7c4fd0',r:2.4,far:35},
  exhibits:{who:'Muuseumijuht Kalju',title:'Leia kadunud eksponaadid',mode:'collect',n:3,item:'eksponaat',pay:8,color:'#c7a34a',r:3,far:35},
  posters:{who:'Kultuurijuht Tiina',title:'Kleebi plakatid üles',mode:'visit',n:3,pay:6,color:'#ff5fa2',r:2.4},
  delivery:{who:'Kokk Ants',title:'Vii toidupakk kliendile',mode:'carry',pay:7,color:'#ff9a3c',r:2.8},
  suitcase:{who:'Külaline Hans',title:'Vii kohver külalistemajja',mode:'carry',pay:7,color:'#3ddc97',r:2.2},
  canister:{who:'Tankla Urmas',title:'Vii kütusekanister majja',mode:'carry',pay:6,color:'#e5484d',r:2.8},
  parcel:{who:'Postiljon Kati',title:'Vii pakk naabrile',mode:'carry',pay:6,color:'#d9a15a',r:2.6},
  flowers:{who:'Köster Mart',title:'Vii kirikulilled koju',mode:'carry',pay:6,color:'#ff7fbf',r:2.4},
  bell:{who:'Köster Mart',title:'Helista kirikukella',mode:'collect',n:1,item:'kellanöör',pay:5,color:'#ffd166',r:3,far:35},
  timetable:{who:'Vanaisa Ülo',title:'Loe sõiduplaan ette',mode:'visit',n:1,back:true,pay:4,color:'#ff7827',r:2.2,far:24},
  crates:{who:'Turumüüja Leida',title:'Korja turukastid kokku',mode:'collect',n:3,item:'kast',pay:6,color:'#b5793c',r:2.8},
}
const byPlace={raamatukogu:['books'],muuseum:['exhibits'],kultuurikeskus:['posters'],kino:['posters'],teater:['posters'],toitlustus:['delivery'],majutus:['suitcase']}
const byStreet=[[/kiriku/i,['bell','flowers']],[/staadioni|spordi/i,['goals']],[/kooli/i,['backpack']],[/jaama/i,['timetable']],[/turu/i,['crates']],[/aia|pargi/i,['apples']],[/veski|talu|põllu|heina|niidu/i,['hay']]]
export const reach=2.4,cooldown=300,ballR=.3

// Tallinn has its own jobs. The box spans the city limits in game metres.
export const inTallinn=(x,z)=>x>-10500&&x<11200&&z>-7000&&z<10000
export function seed(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
export function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const centre=b=>{let x=0,z=0;for(const [u,v] of b.line){x+=u;z+=v};return {x:x/b.line.length,z:z/b.line.length}}

// Tasks of tile i,j from its bundled layer: {ways,blocks,places,details,fuel,labels, reach,over,rails,ponds,parking: plea-place.js}.
// stations are the rail stops [{x,z,name}]. Returns [{id,kind,x,z,a,points,ball?,street,place}]: a is the heading of the scene and
// of a point where something stands.
export const generate=(...args)=>finish(generating(...args))
// B2433: in steps (build-steps.js): a place for a whole scene is looked for among many.
export function* generating(tile,i,j,stations=[]){
  const X=i*300,Z=j*300
  if(inTallinn(X,Z))return []
  const g=ground(tile,X,Z),blocks=g.own,ways=(tile.ways||[]).filter(w=>w.line?.length>1)
  if(!ways.length||!blocks.length)return []
  yield
  const r=rng(seed('chore '+i+','+j)),mine=(x,z)=>Math.round(x/300)===i&&Math.round(z/300)===j
  const found=[],add=(list,at)=>{for(const k of list)if(!found.some(f=>f.kind===k))found.push({kind:k,at})}
  for(const [k,x,z] of tile.details||[])if(k==='school'&&mine(x,z))add(['backpack','goals'],{x,z})
  for(const q of tile.places||[])if(byPlace[q.kind]&&mine(q.x,q.z))add(byPlace[q.kind],q)
  for(const f of tile.fuel||[])if(mine(f[0],f[1]))add(['canister'],{x:f[0],z:f[1]})
  for(const s of stations)if(mine(s.x,s.z))add(['timetable'],s)
  for(const w of ways)if(w.name)for(const [re,list] of byStreet)if(re.test(w.name))add(list,{x:w.line[w.line.length>>1][0],z:w.line[w.line.length>>1][1]})
  // Everyday work where nothing is mapped: farm chores in a hamlet, garden ones in town.
  const trees=(tile.details||[]).filter(d=>d[0]==='tree').length
  const home=()=>centre(blocks[Math.floor(r()*blocks.length)])
  const other=(i+j)%2!==0 // B2433: the next tile has the other one: two hen houses side by side looked copied
  if(blocks.length<15)add([other?'hay':'eggs','wood'],home())
  else add([other?'apples':'parcel'],home())
  if(trees>80&&blocks.length<30)add(['mushrooms'],home())
  // Mapped places first, then one shuffled pick among the rest.
  const tasks=[]
  const order=found.map((f,k)=>({f,k:k+(byPlace[f.kind]||f.kind==='timetable'?0:100)+r()*50})).sort((a,b)=>a.k-b.k).map(o=>o.f)
  for(const {kind,at:anchor} of order){
    if(tasks.length>=2)break
    const k=kinds[kind],at=yield* standing(g,anchor,k.r,{yard:k.yard,lone:kind==='timetable'})
    if(!at||tasks.some(t=>gap(t,at)<80))continue
    let points=null,ball
    if(k.mode==='collect')points=strewn(g,at,k.n,k.r+2,k.far||28,r)
    else if(k.mode==='visit')points=strewn(g,at,k.n,k.r+5,k.far||45,r,{r:1,apart:8})
    else if(k.mode==='goals'){
      ball={x:at.x-Math.sin(at.a)*(k.r+1),z:at.z-Math.cos(at.a)*(k.r+1)}
      points=strewn(g,{...ball,a:at.a},1,8,12,r,{r:2,ahead:true})
    }else{
      // To a door: a house by the lot, the next ones when nobody can stand before it.
      const houses=blocks.filter(b=>{const d=gap(centre(b),at);return d>=50&&d<=220}),first=Math.floor(r()*houses.length)
      for(let n=0;n<houses.length&&n<12&&!points;n++){
        const door=atDoor(g,houses[(first+n)%houses.length],1.6);yield
        if(door&&gap(door,at)>=40)points=[door]
      }
    }
    if(!points)continue
    // What stands at a point looks at whoever comes from the scene.
    if(k.mode==='visit'||k.mode==='goals')for(const q of points)q.a=Math.round(headingOf((ball||at).x-q.x,(ball||at).z-q.z)*100)/100
    const label=points[0]&&(tile.labels||[]).reduce((b,l)=>!b||Math.hypot(l[0]-points[0].x,l[1]-points[0].z)<Math.hypot(b[0]-points[0].x,b[1]-points[0].z)?l:b,null)
    tasks.push({id:'L'+i+','+j+':'+kind,kind,...at,points,...ball&&{ball},street:label?.[2]||'',place:anchor.name||''})
  }
  return tasks
}

// A running task from a generated one. got marks reached points; back = returning. B2433: home: how many of them are with the giver
// already, for what is brought shows there (a rack fills) also halfway.
const place=task=>({x:(task.ball||task).x,z:(task.ball||task).z}) // where the ball waits
export function begin(task){
  const k=kinds[task.kind]
  return {task,k,got:task.points.map(()=>false),home:0,score:0,phase:'go',ball:k.mode==='goals'?{...place(task),vx:0,vz:0}:null}
}
// One step with the player at q. phase go → back → done.
export function step(s,q,dt){
  if(s.phase==='done')return s
  const {k,task}=s
  if(k.mode==='goals'){
    const b={...s.ball},goal=task.points[0],d=Math.hypot(b.x-q.x,b.z-q.z)
    // Walking into the ball kicks it away from the player.
    if(d<.9&&d>1e-6){b.vx=(b.x-q.x)/d*12;b.vz=(b.z-q.z)/d*12}
    b.x+=b.vx*dt;b.z+=b.vz*dt;const f=Math.exp(-.8*dt);b.vx*=f;b.vz*=f
    let score=s.score
    if(gap(b,goal)<1.6){score++;Object.assign(b,{...place(task),vx:0,vz:0})}
    // A ball that rolled far away comes back to the spot.
    if(gap(b,place(task))>40)Object.assign(b,{...place(task),vx:0,vz:0})
    return {...s,ball:b,score,phase:score>=k.n?'done':'go'}
  }
  const got=s.got.map((g,n)=>g||gap(task.points[n],q)<reach)
  const all=got.every(Boolean),back=k.mode==='collect'||k.back,here=gap(task,q)<k.r+1
  return {...s,got,home:back&&here?got.filter(Boolean).length:s.home,phase:!all?'go':!back?'done':here?'done':'back'}
}
// Where the player should head next: the nearest open point, or the giver.
export function target(s,q){
  if(s.k.mode==='goals')return s.task.points[0]
  if(s.phase==='back')return s.task
  let best=null,d=Infinity
  s.task.points.forEach((p,n)=>{if(!s.got[n]&&gap(p,q)<d){d=gap(p,q);best=p}})
  return best||s.task
}
export const reward=s=>s.k.pay+(s.k.mode==='carry'?Math.floor(gap(s.task,s.task.points[0])/50):0)
const far=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
// The objective line on the HUD.
export function status(s,q){
  const {k,task}=s,left=s.got.filter(g=>!g).length,to=far(gap(target(s,q),q))
  if(k.mode==='goals')return k.title+' · löödud '+s.score+'/'+k.n
  if(s.phase==='back')return 'Mine tagasi, '+k.who+' ootab · '+to
  if(k.mode==='collect')return k.title+' · leitud '+(k.n-left)+'/'+k.n+' · lähim '+to
  if(k.mode==='carry')return k.title+(task.street?' · '+task.street:'')+' · '+to
  return k.title+' · '+(k.n>1?(k.n-left)+'/'+k.n+' · ':'')+to
}
