// B1409: walking about in a shopping centre (mall-rules.js, malls.js, drawn by mall-art.js): in by a door of its
// house, up and down by escalators, stairs and the lift (B1969: mall-lift.js, the same one for everybody), into the shops, and out by any door to that side of the house.
// The centre is a room of its own (rooms.js), so the city is not drawn meanwhile; who is in it sees the others there, each on
// their floor. Built a stretch a frame, the floor one stands on first; drawn are that floor and, by the open wells, what
// shows of the next ones.
import {headingOf} from './facing.js'
import {group,batch,dispose,pedestrian} from './art.js'
import {malls} from './malls.js'
import {plan,yOf,levelOf,numberAt,floorAt,linkAt,along,onFloor,roomAt,inLift,doorAt,directory,strollAt,HOP,TALL} from './mall-rules.js'
import {mallLift} from './mall-lift.js'
import {build,escalators,streetDoor} from './mall-art.js'
import {frontageFor,nearWalls,extras} from './places.js'
import {wardrobe} from './crowd.js'
import {menuFor,label} from './eatery.js'
import {types} from './shop-room-rules.js'
import {heading} from './bench-rules.js'
import {inside} from './city.js'
import {enter,exit,eat} from './rooms.js'
import {G,onPrompt,onUi,testApi,ask,p,w,net,ui,town,outside,distance} from './game.js'
import {want} from './furniture-model.js'
import {releaseMouse} from './input.js'

const PACE=.75 // metres a second along an escalator
const FAR=46 // from here on the goods behind a shop's glass are not drawn, only its lit walls
let world=null
// Every centre of malls.js: its data and plan (worked out when somebody first comes near), the middle of its street doors,
// and those doors on the walls of its house.
const middle=(list,k)=>list.reduce((s,d)=>s+d.near[k],0)/list.length
const centres=malls.map(data=>({data,made:null,get m(){return this.made??=plan(data)},heart:{x:middle(data.doors,0),z:middle(data.doors,1)},
  front:null,seen:[],doors:new Map()})) // doors: id -> {x, z, a, y}
const mall=()=>world?.m||centres[0].m

// ---- The street doors: on the house wall nearest to each real one, found again when the houses there are rebuilt.
const none=[]
// The place on the wall for a door: the nearest one to the real one, up to 9 m along, that stands clear of the doors of the
// map's places and of posts and shelters; where there is none, the one furthest from them.
function spare(near,tiles,walls){
  const from=frontageFor({x:near[0],z:near[1]},null,inside,walls)
  if(!from||Math.hypot(from.x-near[0],from.z-near[1])>14)return null
  const things=[...tiles.flatMap(t=>t.doors||none),...tiles.flatMap(t=>t.props||none)].filter(o=>Math.abs(o.x-from.x)<16&&Math.abs(o.z-from.z)<16)
  let best=null,most=-1
  for(const s of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8,-8,9,-9]){
    const at=s?frontageFor({x:from.x+Math.cos(from.a)*s-Math.sin(from.a)*1.1,z:from.z-Math.sin(from.a)*s-Math.cos(from.a)*1.1},null,inside,walls):from
    if(!at||Math.abs(Math.sin(at.a-from.a))>.2||Math.cos(at.a-from.a)<0)continue
    const free=Math.min(9,...things.map(o=>{const x=o.x-at.x,z=o.z-at.z,out=x*Math.sin(at.a)+z*Math.cos(at.a);return Math.abs(out)>3?9:Math.abs(x*Math.cos(at.a)-z*Math.sin(at.a))}))
    if(free>most+.01){most=free;best=at}
    if(free>=3.1)break
  }
  return best
}
function hang(c){
  const {heart,doors}=c,far=Math.hypot(p.x-heart.x,p.z-heart.z)
  if(c.front)c.front.visible=far<230
  if(far>260){if(c.front){dispose(c.front);c.front=null;c.seen=[];doors.clear()}return}
  const tiles=[...town.tiles.values()].filter(t=>Math.abs(t.x-heart.x)<190&&Math.abs(t.z-heart.z)<190),now=tiles.flatMap(t=>[t.solids,t.doors||none])
  if(c.front&&now.length===c.seen.length&&now.every((s,i)=>s===c.seen[i]&&s.length===c.seen.long[i]))return
  if(!tiles.some(t=>t.solids.length))return
  c.seen=now;c.seen.long=now.map(s=>s.length);doors.clear()
  const near=nearWalls(tiles)
  for(const d of c.data.doors){
    // porch: how far a landmark's own porch (landmark.js) stands out of the wall there: the door is on its front, not on the wall behind it.
    let at=d.porch?frontageFor({x:d.near[0],z:d.near[1]},null,inside,(x,z)=>near(x,z).filter(b=>b.line)):spare(d.near,tiles,near)
    if(at&&d.porch)at={...at,x:at.x+Math.sin(at.a)*d.porch,z:at.z+Math.cos(at.a)*d.porch}
    if(at)doors.set(d.id,{...at,y:town.height(at.x,at.z)})
  }
  if(c.front)dispose(c.front)
  want() // the furniture of the shops, before anybody goes in
  c.front=group(outside);c.front.name=c.data.name+' · uksed'
  for(const at of doors.values())streetDoor(c.front,at,c.data.sign||c.data.name)
  batch(c.front);c.front.traverse(o=>{if(o.isMesh)o.castShadow=false})
}
onUi(102,()=>{if(!w.game)for(const c of centres)hang(c)})
onPrompt(167,()=>{
  if(w.game||p.ride||p.seat||p.carry||p.room!=='city')return false
  for(const c of centres)for(const [id,at] of c.doors)if(distance(at)<2.2){
    const d=c.m.doors.find(d=>d.id===id)
    return ask('E',c.data.name+' · sisse · '+d.label,()=>enter(room(c,d)))
  }
  return false
})
// Out by a door: on the pavement before it, a step further out where that is free.
function leave(d){
  if(world.going)return
  const {m,doors}=world
  world.going=true
  setTimeout(()=>{
    if(w.game?.id!==m.id)return
    const at=doors.get(d.id)
    if(at){
      const u=at.x+Math.sin(at.a)*.9,v=at.z+Math.cos(at.a)*.9,walls=nearWalls([...town.tiles.values()])
      const spot=walls(u,v).some(b=>inside(b,u,v,.4))?at:{x:u,z:v}
      w.back={x:spot.x,y:town.height(spot.x,spot.z)+.09,z:spot.z,a:at.a+Math.PI}
    }
    exit()
  })
}

// ---- Inside.
const benchSeat=t=>({x:t.x+Math.sin(t.a||0)*.05,z:t.z+Math.cos(t.a||0)*.05,a:(t.a||0)+Math.PI})
function sit(actor){
  const j=actor.userData.joints
  j.legs.forEach((l,i)=>{l.rotation.set(1.5,0,(i?1:-1)*.08);j.shins[i].rotation.set(-1.5,0,0)})
  j.arms.forEach((a,i)=>{a.rotation.set(.45,0,i?.1:-.1);j.forearms[i].rotation.set(.8,0,0)})
}
// The people of a level: some on its walks, some on the benches and at the tables, one behind a few of the food counters.
function* folk(m,level,built){
  const y=yOf(m,level.n);let seed=(level.n+3)*911
  const one=(x,z,a)=>{seed+=379;const g=pedestrian(built.g,seed%4,wardrobe(seed%9973),true);g.position.set(x,y,z);g.rotation.y=a;g.traverse(o=>{if(o.isMesh)o.castShadow=false});return g}
  for(const walk of level.walks||[]){
    const n=Math.min(4,Math.max(2,Math.round(walk.length/4)))
    for(let i=0;i<n;i++){built.people.push({g:one(walk[0][0],walk[0][1],0),walk,seed:seed%997,at:{x:0,z:0,a:0,moving:false}});yield}
  }
  let k=0
  for(const t of level.things||[]){
    if(t.t==='bench'&&k++%2===0){const s=benchSeat(t),g=one(s.x+Math.cos(t.a||0)*.7,s.z-Math.sin(t.a||0)*.7,s.a);g.position.y=y-.38;sit(g);built.seated.push({x:g.position.x,z:g.position.z});yield}
    if(t.t==='table'&&k++%3===0){const d=k%2?1:-1,g=one(t.x+d*.8,t.z,d*Math.PI/2);g.position.y=y-.42;sit(g);yield}
  }
  for(const u of level.units)if((u.kind==='eat'||u.kind==='kohv')&&u.w>3&&k++%3===0){one(u.x-u.nx*1.35-u.nz*.5,u.z-u.nz*1.35+u.nx*.5,headingOf(u.nx,u.nz));yield}
}
// One floor's stretches, people and shops' staff, a step a frame.
function* raise(m,level,root,rec){
  const b=build(m,level,root)
  for(let s=b.next();!s.done;s=b.next()){Object.assign(rec,{g:s.value.g,base:s.value.base,parts:s.value.parts});yield}
  for(const u of level.rooms){staffed(m,level,u,rec);yield}
  yield* folk(m,level,rec)
}
// The staff and the till of a shop one walks into: as in a shop of the map (places.js extras).
function staffed(m,level,u,rec){
  const y=yOf(m,level.n),part=rec.parts.find(q=>q.room===u)
  const place={id:m.id.slice(7)+'-'+u.key.replaceAll(':','-'),name:u.name,kind:'pood',shop:u.shop,type:types[u.shop].type}
  const at={x:0,z:0},here=()=>{const l=u.f.local(p.x,p.z);at.x=l.x;at.z=l.z;return at}
  const me={get x(){return here().x},get z(){return here().z},get y(){return p.y-y},get a(){return p.a-u.f.a},get room(){return p.room},get name(){return p.name},get profile(){return p.profile}}
  const v=Object.assign(Object.create(w),{root:part.g,solids:[],p:me,dims:u.size,later:[],wall(){},prompt(key,text,fn){if(world?.shop===u)w.prompt(key,text,fn)}})
  const more=extras.map(f=>f(v,place)).filter(Boolean)
  for(const make of v.later)make()
  part.g.traverse(o=>{if(o.isMesh)o.castShadow=false})
  rec.shops.push({u,place,part,more})
}
function floorsText(m){
  const box=document.createElement('div')
  for(const l of [...m.levels].reverse()){
    const h=document.createElement('p'),b=document.createElement('b');b.textContent=l.n+'. korrus · '+l.title
    h.append(b,document.createElement('br'),directory(l,14).join(' · '));box.append(h)
  }
  return box
}
const foods=['Burgerilett','Kohvik','Restoran']
function room(c,door){
  const {m}=c
  const r={id:m.id,manifest:{name:m.name,peaceful:true},
    lift:m.lift,arm:(...at)=>world?world.lift.arm(...at):Infinity,get carries(){return !!world?.lift.carries},
    floor:(x,z,y)=>world?.lift.floor(x,z,y)??floorAt(m,x,z,y),
    canDress:()=>world?.shop?.shop==='riided',
    shop:id=>world?.levels.get(world.n)?.shops.some(s=>s.place.id===id&&s.u===world.shop),
    enter(v){
      const i=door.inside,root=v.root
      world={m,doors:c.doors,going:false,n:door.level,lift:mallLift(m,root),shop:null,bench:null,good:{x:i.x,z:i.z,y:i.y},levels:new Map(),work:null,steps:escalators(m,root),left:true}
      for(const l of m.levels)world.levels.set(l.n,{l,g:null,base:null,parts:[],people:[],seated:[],shops:[],work:null,
        text:m.name+' · '+l.n+'. korrus · '+l.title+(m.links.some(k=>!k.way)?' · lift, trepp ja':' · lift ja')+' eskalaatorid keskel · uksed viivad tänavale'})
      v.warp(i.x,i.z,i.a);p.y=i.y+.09;v.solids=world.lift.solids(levelOf(m,door.level))
      // The floor's shell and the stretches round the door stand before the first picture.
      const rec=world.levels.get(door.level);rec.work=raise(m,rec.l,root,rec)
      rec.work.next()
      show(m)
    },
    tick(dt){
      raising(m)
      walls(m,dt)
      world.lift.draw(dt,world.n)
      show(m)
      const t=net.now()/1000,rec=world.levels.get(world.n)
      world.steps.move(t,PACE)
      for(const [n,q] of world.levels)if(q.g?.visible)for(const a of q.people){
        strollAt(a.walk,t,a.seed,a.at);a.g.position.x=a.at.x;a.g.position.z=a.at.z;a.g.rotation.y=a.at.a
        a.g.visible=n===world.n&&Math.hypot(a.at.x-p.x,a.at.z-p.z)<60||n!==world.n&&q.near&&Math.hypot(a.at.x-16,a.at.z-3)<17
        if(a.g.visible)a.g.userData.animate?.(t+a.seed,a.at.moving)
      }
      const d=doorAt(m,world.n,p.x,p.z)
      if(d){leave(d);return ''}
      return prompts(m,rec,t)
    },
    // The camera stays under the ceiling, except where the next floor's well is open over it.
    view(camera){
      const c=camera.position,above=m.levels[m.levels.findIndex(l=>l.n===world.n)+1],top=yOf(m,world.n)+TALL-.3
      if(c.y>top&&!(above?.voids||[]).some(v=>c.x>v[0]+.2&&c.x<v[2]-.2&&c.z>v[1]+.2&&c.z<v[3]-.2)&&!inLift(m,c.x,c.z))c.y=top
      if(world.lift.riding)c.y=Math.min(c.y,world.lift.y+2.7)
      return false
    },
    exit(){
      delete p.bench
      for(const q of world.levels.values())for(const s of q.shops)s.more.forEach(o=>o.exit?.())
      world.lift.exit()
      world=null
    }
  }
  return r
}
// A step of the building a frame: this floor, then the next ones, then the rest.
function raising(m){
  let best=null,d=1/0
  for(const q of world.levels.values()){const e=Math.abs(q.l.n-world.n);if(q.work!=='done'&&e<d){d=e;best=q}}
  world.left=!!best
  if(!best)return
  best.work??=raise(m,best.l,w.root,best)
  if(best.work.next().done)best.work='done'
}
// What holds the player: the level's solids, the moving steps, the lift, and the last good spot if they ever got out.
function walls(m,dt){
  world.lift.carry(dt)
  const n=numberAt(m,p.y)
  if(n!==world.n){world.n=n;delete p.bench;world.bench=null}
  w.solids=world.lift.solids(levelOf(m,n))
  if(world.lift.moving)return
  const k=linkAt(m,p.x,p.z,p.y)
  if(k){
    if(k.way&&p.y<floorAt(m,p.x,p.z,p.y)+.35){const {l}=along(k,k.foot[0],k.foot[1]),q=k.way*PACE*dt/l;p.x+=(k.top[0]-k.foot[0])*q;p.z+=(k.top[1]-k.foot[1])*q}
  }else if(!onFloor(levelOf(m,n),p.x,p.z)&&!inLift(m,p.x,p.z)){
    p.x=world.good.x;p.z=world.good.z;p.y=world.good.y+.09;G.vy=G.kick=0
    world.saved=(world.saved||0)+1;return
  }
  const y=world.lift.floor(p.x,p.z,p.y)??floorAt(m,p.x,p.z,p.y)
  if(p.y>y+HOP){p.y=y+HOP;if(G.vy>0)G.vy=0}
  if(!k&&G.grounded&&p.y<y+.2){world.good.x=p.x;world.good.z=p.z;world.good.y=y}
  world.shop=roomAt(levelOf(m,n),p.x,p.z)
}
// Which floors and stretches are drawn from here: worked out again after a step or two, on another floor and while the
// floors are being built.
const near=(o,r)=>{
  if(o.room)return Math.hypot(o.room.x-p.x,o.room.z-p.z)<22
  for(let i=0;i<o.units.length;i++)if(Math.hypot(o.units[i].x-p.x,o.units[i].z-p.z)<r)return true
  return false
}
function show(m){
  if(!world.left&&world.shown===world.n&&Math.hypot(p.x-world.sx,p.z-world.sz)<.7)return
  world.shown=world.n;world.sx=p.x;world.sz=p.z
  const i=m.levels.findIndex(l=>l.n===world.n)
  for(let k=0;k<m.levels.length;k++){
    const q=world.levels.get(m.levels[k].n)
    if(!q.g)continue
    if(k===i){q.g.visible=true;q.near=false;for(const o of q.parts)o.g.visible=near(o,FAR);continue}
    // Through the wells between the two floors.
    let d=1/0
    if(Math.abs(k-i)===1)for(const v of m.levels[Math.max(i,k)].voids||[])d=Math.min(d,Math.hypot(Math.max(v[0]-p.x,0,p.x-v[2]),Math.max(v[1]-p.z,0,p.z-v[3])))
    q.near=d<18;q.g.visible=d<50
    for(const o of q.parts)o.g.visible=q.near&&o.near&&near(o,FAR) // not those by another well, a hall further on
  }
}
function prompts(m,rec,t){
  const l=rec.l
  if(world.bench){
    if(p.moving||p.jump||Math.hypot(p.x-world.bench.x,p.z-world.bench.z)>.5){world.bench=null;delete p.bench;net.update()}
    else{p.y=yOf(m,world.n)+.505;G.vy=0;G.grounded=true;w.prompt('E','Tõuse pingilt',()=>{const b=world.bench;world.bench=null;delete p.bench;p.x=b.x-Math.sin(p.a)*.75;p.z=b.z-Math.cos(p.a)*.75;p.y=yOf(m,world.n)+.09;net.update()});return 'E tõuse'}
  }
  if(world.lift.prompt(world.n))return m.name+(world.lift.moving?' · lift sõidab':world.lift.riding?' · lift · '+world.n+'. korrus':rec.text.slice(m.name.length)) // short in the car: it hangs over the plate with the buttons
  if(world.shop){
    const s=rec.shops.find(s=>s.u===world.shop)
    if(s){const said=[];for(const o of s.more){const text=o.tick?.(t);if(text)said.push(text)}return [s.place.name,...said].join(' · ')}
  }else for(const s of rec.shops)if(Math.hypot(s.u.x-p.x,s.u.z-p.z)<14)for(const o of s.more)o.tick?.(t)
  {
    for(const h of l.things||[]){
      const d=Math.hypot(h.x-p.x,h.z-p.z)
      if(h.t==='board'&&d<1.9){w.prompt('E','Korruste plaan',()=>{releaseMouse();ui.choose(m.name+' · korrused',floorsText(m),[['Selge',()=>{}]])});break}
      if(h.t==='bench'&&d<1.7&&G.grounded){
        const s=benchSeat(h),side=[-.65,.65].map(u=>({x:s.x+Math.cos(h.a||0)*u,z:s.z-Math.sin(h.a||0)*u})).find(q=>![...rec.seated,...w.others.filter(o=>o.bench)].some(o=>Math.hypot(o.x-q.x,o.z-q.z)<.5))
        if(side)w.prompt('E','Istu pingile',()=>{world.bench=side;Object.assign(p,side,{a:s.a,y:yOf(m,world.n)+.505,bench:heading(s.a),moving:false});G.vy=0;net.update()})
        break
      }
    }
    for(const u of l.units){
      if(u.kind!=='eat'&&u.kind!=='kohv')continue
      const x=p.x-u.x,z=p.z-u.z,out=x*u.nx+z*u.nz,side=x*u.nz-z*u.nx
      if(out<0||out>1.7||Math.abs(side)>u.w/2)continue
      const menu=menuFor({kind:'toitlustus',name:foods[u.kind==='kohv'?1:/Burger|Pitsa|Võilei|Piruka|Nuudli/.test(u.name)?0:2]}),key=menu[side<-u.w/6?0:side>u.w/6?2:1]
      w.prompt('E',u.name+' · '+label(key),()=>eat(key));break
    }
  }
  return rec.text
}
testApi({mall:{
  enter(id){const c=centres.find(c=>c.data.doors.some(d=>d.id===id))||centres[0];enter(room(c,c.m.doors.find(d=>d.id===id)||c.m.doors[0]))},
  get doors(){return Object.fromEntries(centres.flatMap(c=>[...c.doors]))},get plan(){return mall()},
  get state(){return world&&{n:world.n,lift:world.lift.moving?world.lift.y:null,shop:world.shop?.name||null,bench:!!world.bench,saved:world.saved||0,built:[...world.levels.values()].filter(q=>q.work==='done').map(q=>q.l.n)}},
  look(n,x,z,a,pitch){w.warp(x,z,a);p.y=yOf(mall(),n)+.09;if(world)world.n=n;if(pitch!=null)G.pitch=pitch},go:n=>world?.lift.press(world.lift.buttons.find(b=>b.id===String(n)))
}})
