// B1492: "Raudkoridor", a made-up 90s first-person shooter on the office computers. Its name, levels, enemies and
// weapons are invented here. Pure rules: the maps, rays, enemies, shots and damage, tested in fps.test.mjs.
// The picture, the keys and the touch controls are in fps.js.
export const title='Raudkoridor'

// A map is rows of cells. Walls: # = and % are the level's three wall kinds (1–3), X is the exit door (4).
// Floor: . empty, P the start (facing east), g a fast biter, s a slow shooter, h coffee (+health), a nails (+ammo).
export const levels=[
  {name:'Industry62 kontor',foes:{g:'Paberikoll',s:'Printerirobot'},map:[
    '########################',
    '#P....#.......=....s...#',
    '#.....#..g....=........#',
    '#.....#.......===.==.###',
    '#..h..........#........#',
    '#.....#.......#..g.....#',
    '###.###%%%.%%%#........#',
    '#.......%.....####.#####',
    '#..g....%..a...........#',
    '#.......%.........s....#',
    '#.====.=%.....%%%%%.%%%#',
    '#.=..........g%........#',
    '#.=..s.......%%....h...#',
    '#.=====.......%...g....X',
    '#........a....%........#',
    '########################']},
  {name:'Tallinna tunnelid',foes:{g:'Tunnelirott',s:'Torukoll'},map:[
    '########################',
    '#P..#.........#........#',
    '#...#..g......=..s.....#',
    '#...#.###.###.=.####...#',
    '#.......#...#.=....#...#',
    '###.#...#.h.#.=..g.#...#',
    '#...#...#...#......#.a.#',
    '#.###.###...######.#...#',
    '#...a.....s........%%.%#',
    '#.=========.%%%%%......#',
    '#.=......=..%...%..g...#',
    '#.=..g...=..%.h.%......#',
    '#.=......=......%%%.%%%#',
    '#...s....=..g.......s..X',
    '#........=.............#',
    '########################']},
]
const solid={'#':1,'=':2,'%':3,X:4}
export const EXIT=4

// g bites up close and runs; s keeps its distance and shoots, and hits less often from afar.
export const kinds={
  g:{hp:30,speed:2.1,reach:.85,hit:8,cool:.8,score:100},
  s:{hp:50,speed:1.1,reach:7,hit:10,cool:1.6,score:200,ranged:true},
}
// The stapler never runs out; the nail gun is quick but uses nails.
export const weapons=[
  {name:'Klammerdaja',damage:15,cool:.45,ammo:false},
  {name:'Naelapüss',damage:9,cool:.12,ammo:true},
]
export const speed=3.2,radius=.25,sight=12,maxHp=100,maxAmmo=99,bonus=500

export function parse(level){
  const rows=level.map,h=rows.length,w=rows[0].length,grid=new Uint8Array(w*h)
  const s={grid,w,h,start:null,foes:[],items:[]}
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{
    grid[y*w+x]=solid[c]||0
    const at={x:x+.5,y:y+.5}
    if(c==='P')s.start={...at,a:0}
    else if(kinds[c])s.foes.push({...at,kind:c,hp:kinds[c].hp,cool:kinds[c].cool,seen:false,hurt:0,dead:false})
    else if(c==='h'||c==='a')s.items.push({...at,kind:c,taken:false})
  }))
  return s
}
export const wall=(s,x,y)=>x<0||y<0||x>=s.w||y>=s.h?1:s.grid[(y|0)*s.w+(x|0)]

// A new run at level n, carrying health, nails and score over from the level before. level: another map (tests).
export function start(n=0,carry,level=levels[n]){
  const m=parse(level)
  return {n,name:level.name,...m,
    p:{x:m.start.x,y:m.start.y,a:m.start.a,hp:carry?.hp??maxHp,ammo:carry?.ammo??20,gun:carry?.gun??0,cool:0},
    score:carry?.score??0,kills:0,time:0,phase:'play',flash:0,hurt:0,msg:'',msgTime:0}
}

// Digital differential analyser: the first wall cell along the ray from (x,y) at angle a.
// dist is along the ray; side 0 hit a vertical face (x changed), 1 a horizontal one; u is 0…1 across the face.
export function cast(s,x,y,a,far=64){
  const dx=Math.cos(a),dy=Math.sin(a)
  let cx=Math.floor(x),cy=Math.floor(y)
  const sx=dx<0?-1:1,sy=dy<0?-1:1,ddx=Math.abs(1/dx),ddy=Math.abs(1/dy)
  let tx=(dx<0?x-cx:cx+1-x)*ddx,ty=(dy<0?y-cy:cy+1-y)*ddy,side=0
  for(let i=0;i<256;i++){
    if(tx<ty){cx+=sx;side=0;if(tx>far)break}else{cy+=sy;side=1;if(ty>far)break}
    const cell=wall(s,cx,cy)
    if(cell){
      const dist=side?ty:tx,hx=x+dx*dist,hy=y+dy*dist
      let u=side?hx-Math.floor(hx):hy-Math.floor(hy)
      if(side===0&&dx<0||side===1&&dy>0)u=1-u
      return {dist,cell,side,u,x:cx,y:cy}
    }
    if(tx<ty)tx+=ddx;else ty+=ddy
  }
  return {dist:far,cell:0,side:0,u:0,x:cx,y:cy}
}
// Clear line between two points: no wall on the way.
export function clear(s,a,b){
  const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/.1)
  for(let i=1;i<n;i++)if(wall(s,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false
  return true
}
const blocked=(s,x,y,r=radius)=>wall(s,x-r,y-r)||wall(s,x+r,y-r)||wall(s,x-r,y+r)||wall(s,x+r,y+r)
// Moves a body by (dx,dy), one axis at a time so it slides along walls. Returns the wall kind it bumped, or 0.
function slide(s,o,dx,dy,r=radius){
  let bump=0
  const bx=blocked(s,o.x+dx,o.y,r);if(bx)bump=bx;else o.x+=dx
  const by=blocked(s,o.x,o.y+dy,r);if(by)bump=bump===EXIT?bump:by;else o.y+=dy
  return bump
}
const angleTo=(p,o)=>{let d=Math.atan2(o.y-p.y,o.x-p.x)-p.a;d=(d+Math.PI)%(2*Math.PI);if(d<0)d+=2*Math.PI;return d-Math.PI}

// The foe under the crosshair: alive, roughly ahead and nearer than the wall behind it.
export function aimed(s){
  const {p}=s,back=cast(s,p.x,p.y,p.a).dist
  let best=null,bestD=Infinity
  for(const f of s.foes){
    if(f.dead)continue
    const d=Math.hypot(f.x-p.x,f.y-p.y),off=Math.abs(angleTo(p,f))
    if(d<bestD&&d<back+.3&&off<Math.atan(.32/d)+.02&&clear(s,p,f)){best=f;bestD=d}
  }
  return best
}
export function hurt(s,n){
  if(s.phase!=='play')return
  s.p.hp=Math.max(0,s.p.hp-n);s.hurt=.35
  if(!s.p.hp){s.phase='dead';say(s,'Said otsa')}
}
const say=(s,msg)=>{s.msg=msg;s.msgTime=2}

// One step of play. input: forward and side -1…1, turn in radians, fire held, gun 0/1 to switch (or null).
export function step(s,input,dt,rnd=Math.random){
  if(s.phase!=='play')return s
  const {p}=s
  dt=Math.min(dt,.05)
  s.time+=dt;s.flash=Math.max(0,s.flash-dt);s.hurt=Math.max(0,s.hurt-dt);s.msgTime=Math.max(0,s.msgTime-dt)
  p.cool=Math.max(0,p.cool-dt)
  if(input.gun!=null&&weapons[input.gun]&&input.gun!==p.gun){p.gun=input.gun;p.cool=Math.max(p.cool,.2);say(s,weapons[p.gun].name)}
  p.a=(p.a+(input.turn||0))%(2*Math.PI)
  let f=input.forward||0,side=input.side||0
  const len=Math.hypot(f,side);if(len>1){f/=len;side/=len}
  const c=Math.cos(p.a),n=Math.sin(p.a),v=speed*dt
  if(f||side){
    const bump=slide(s,p,(c*f-n*side)*v,(n*f+c*side)*v)
    if(bump===EXIT)return finish(s)
  }
  if(input.fire&&p.cool<=0){
    const gun=weapons[p.gun]
    if(gun.ammo&&p.ammo<=0){p.gun=0;say(s,'Naelad otsas')}
    else{
      p.cool=gun.cool;s.flash=.08
      if(gun.ammo)p.ammo--
      const foe=aimed(s)
      if(foe){
        foe.hp-=gun.damage;foe.hurt=.15;foe.seen=true
        if(foe.hp<=0){foe.dead=true;s.kills++;s.score+=kinds[foe.kind].score}
      }
      // The noise wakes everyone who can see the shooter.
      for(const o of s.foes)if(!o.dead&&Math.hypot(o.x-p.x,o.y-p.y)<sight&&clear(s,o,p))o.seen=true
    }
  }
  for(const o of s.foes){
    if(o.dead)continue
    const k=kinds[o.kind],d=Math.hypot(p.x-o.x,p.y-o.y)
    o.cool=Math.max(0,o.cool-dt);o.hurt=Math.max(0,o.hurt-dt)
    const sees=d<sight&&clear(s,o,p)
    if(sees)o.seen=true
    if(!o.seen)continue
    if(d<=k.reach&&sees){
      if(o.cool<=0){
        o.cool=k.cool
        // A shot hits more often up close; a bite always hits.
        if(!k.ranged||rnd()<Math.min(.85,Math.max(.25,1-d/sight)))hurt(s,k.hit)
      }
      if(k.ranged)continue
    }
    if(d>.6){const m=Math.min(k.speed*dt,d-.6);slide(s,o,(p.x-o.x)/d*m,(p.y-o.y)/d*m,.2)}
  }
  for(const it of s.items){
    if(it.taken||Math.hypot(it.x-p.x,it.y-p.y)>.55)continue
    if(it.kind==='h'&&p.hp<maxHp){it.taken=true;p.hp=Math.min(maxHp,p.hp+25);say(s,'Kohv · +25 tervist')}
    if(it.kind==='a'&&p.ammo<maxAmmo){it.taken=true;p.ammo=Math.min(maxAmmo,p.ammo+15);say(s,'Naelad · +15')}
  }
  return s
}
function finish(s){
  s.score+=bonus+s.p.hp
  s.phase=s.n+1<levels.length?'clear':'won'
  say(s,s.phase==='won'?'Kõik tasemed läbitud!':'Tase läbitud')
  return s
}
// After a clear the next level with what you carry; after a death the same level afresh; after the last one the first.
export const next=s=>s.phase==='clear'?start(s.n+1,{hp:s.p.hp,ammo:s.p.ammo,gun:s.p.gun,score:s.score}):start(s.phase==='won'?0:s.n)

// The high score kept in this browser: anything odd counts as no record.
export const readBest=text=>{const n=Number(text);return Number.isInteger(n)&&n>0?n:0}
export const better=(best,score)=>Math.max(readBest(best),Math.floor(score)||0)
