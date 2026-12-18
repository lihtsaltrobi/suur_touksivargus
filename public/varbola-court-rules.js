// B1486, B1487: the basketball court on the lawn by the Varbola school, Kaarel and Andrus on its bench, their two
// missions (beat Andrus at "viis miinust", fetch Kaarel a new lemon iced tea from the Puhvet 24h at Vaimõisa) and their
// two cars on the verge of the school road, which they defend with pistols. Pure rules, so node tests can import them;
// varbola-court-art.js builds the court and varbola-court.js plays it.

// The court's own frame after the aerial photo and the paths that end at it: u along the gravel strip from the west
// hoop to the east one (10° south of east), v across it, +v to the south, where the bench and the goal stand.
const C={x:-15640.6,z:43875.4},th=10*Math.PI/180,U=[Math.cos(th),Math.sin(th)],V=[-Math.sin(th),Math.cos(th)]
export const frame={...C,a:Math.atan2(-U[1],U[0])}
export const world=(u,v)=>({x:C.x+u*U[0]+v*V[0],z:C.z+u*U[1]+v*V[1]})
export const local=(x,z)=>{const dx=x-C.x,dz=z-C.z;return {u:dx*U[0]+dz*U[1],v:dx*V[0]+dz*V[1]}}
// Green steel posts at the ends of the grey strip, the boards facing each other; the small goal on the grass in
// front, the little green bin at the strip's edge and the bench beside it, looking over the strip (to -v).
export const strip={u0:-12.6,u1:12.6,v0:-1.3,v1:1.3}
export const posts=[-13.7,13.7]
export const rimHeight=3.05,rimR=.23,ballR=.12,reachOut=1.2 // the rim's middle hangs 1.2 m out from its post
export const goal={u:-1.2,v:8.2,w:2,h:1.2,d:.9}
export const bin={u:-4.2,v:1.9}
export const bench={u:-6.2,v:2.6,w:1.9,h:.46}
// Who sits where on the bench (u along it), and how they look: young men, made up.
export const lads=[
  {id:'andrus',name:'Andrus',du:-.42,look:2,profile:{model:0,skin:0,hair:0,hairColor:1,gear:3,bag:3,jewel:0}},
  {id:'kaarel',name:'Kaarel',du:.42,look:1,profile:{model:0,skin:2,hair:0,hairColor:4,gear:0,bag:3,jewel:0}},
]
export const seatOf=l=>world(bench.u+l.du,bench.v)
export const talkSpot=world(bench.u,bench.v-1.1)
export const reach=2.4
// Trees, benches and parked scooters of the tile keep off the lawn.
export const clear=[...Object.values(world(-1,2.5)),19]
export const owns=(t,x=C.x,z=C.z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z

// ---- B1487: the two cars, nose to the north on the grass east of the school road (way from -15680.2,43865.1 to
// -15685.1,43891.6), parallel to it and clear of its edge.
const A=[-15680.2,43865.1],B=[-15685.1,43891.6],L=Math.hypot(B[0]-A[0],B[1]-A[1]),D=[(B[0]-A[0])/L,(B[1]-A[1])/L]
const verge=(s,off)=>({x:A[0]+D[0]*s+D[1]*off,z:A[1]+D[1]*s-D[0]*off,a:Math.atan2(D[0],D[1])})
export const cars=[
  {id:'varbola:kombi',type:'Wagon',color:0x121417,owner:'andrus',...verge(16.6,5.4)},
  {id:'varbola:sedan',type:'Saloon',color:0xb9c0c6,owner:'kaarel',...verge(10.4,5.4)},
]
export const roadLine=[A,B]
export const carOf=id=>cars.find(c=>c.id===id)
export const rest=30e3 // back in its place 30 s after it is left
export const parked=c=>({id:c.id,type:c.type,color:c.color,x:c.x,z:c.z,a:c.a})
// The shared ride (net.state value) goes home when nobody drives it and it is away, damaged or sunk.
export function astray(v,driven,c){
  if(!v||driven)return false
  return Math.hypot(v.x-c.x,v.z-c.z)>1||Math.abs(Math.atan2(Math.sin(v.a-c.a),Math.cos(v.a-c.a)))>.05||!!v.wear||!!v.sank||!!v.tyres
}
export const home=(v,c)=>!v||!astray(v,false,c)

// ---- Days, missions and the grudge. A city day is 45 real minutes from noon at the epoch; it turns at midnight.
export const dayMs=45*60e3
export const dayOf=(now,epoch)=>Math.floor((now-epoch)/dayMs+.5)
export const grudgeMs=4*60e3 // after a theft the lads will not deal with you for a while
export const pay={hoops:40,tea:15}
export const tea={shop:'puhvet',id:'jaatee',key:'puhvet:jaatee'}
export const fresh=()=>({hoops:-1,tea:-1,errand:false,grudge:0})
export function revive(s){
  const o=fresh()
  if(!s||typeof s!=='object')return o
  for(const k of ['hoops','tea'])if(Number.isSafeInteger(s[k]))o[k]=s[k]
  if(s.errand===true)o.errand=true
  if(Number.isFinite(s.grudge)&&s.grudge>0)o.grudge=s.grudge
  return o
}
export const sulking=(s,now)=>Math.max(0,s.grudge-now)
// What a lad offers now: 'grudge', 'done' (already today), 'open' or, for Kaarel, 'errand' (waiting for the tea).
export function offer(s,who,day,now){
  if(sulking(s,now))return 'grudge'
  const k=who==='andrus'?'hoops':'tea'
  if(s[k]===day)return 'done'
  return who==='kaarel'&&s.errand?'errand':'open'
}
// The tea counts only new: a whole bottle in the hand (snack: stats.snack, full: bites in a whole one).
export const sealed=(snack,full)=>snack?.k===tea.key&&snack.left>=full
export function handOver(s,stats,day,now,full){
  if(offer(s,'kaarel',day,now)!=='errand'||!sealed(stats.snack,full))return 0
  stats.snack=null;s.errand=false;s.tea=day;stats.money+=pay.tea
  return pay.tea
}
export function won(s,stats,day,now){
  if(offer(s,'andrus',day,now)!=='open')return 0
  s.hoops=day;stats.money+=pay.hoops
  return pay.hoops
}
// Taking either car: the grudge starts and Kaarel forgets the errand.
export const stolen=(s,now)=>({...s,grudge:now+grudgeMs,errand:false})
// Whether they shoot: hostile since the theft until the thief is beyond 120 m or both cars stand home again and
// the thief is not in one. Peaceful mode (P) never shoots.
export const range=120
export function hostile(angry,d,driving,bothHome,chill){
  if(!angry)return false
  if(d>range||!driving&&bothHome)return false
  return !chill
}
// One pistol shot: the hit chance falls with distance and against a moving car.
export const fireEvery=[.9,1.5]
export const hitChance=(d,riding)=>Math.max(.08,Math.min(.55,.62-d*.006))*(riding?.6:1)
export const shotDamage=7

// ---- "Viis miinust": a 1-on-1 shooting game at the west hoop. Each round both shoot from the same spot, the
// player first; the first to five baskets wins. Spots are [u,v] in the court frame.
export const hoop={u:posts[0]+reachOut,v:0}
export const rim=(()=>{const q=world(hoop.u,hoop.v);return {x:q.x,y:rimHeight,z:q.z}})()
const ring=[[2.4,0],[3.6,-2.2],[3.8,2.4],[5,0],[4.6,-3.4],[4.8,3.2],[6.2,-1.2],[6.4,1.6]]
export const spots=ring.map(([du,dv])=>world(hoop.u+du,hoop.v+dv))
export const target=5
export const startGame=()=>({turn:'player',round:0,score:{player:0,bot:0},done:null})
export const spotOf=g=>spots[g.round%spots.length]
// Where Andrus throws from: the spot, or a step beside it while the player still stands there.
export function botSpot(s,player){
  if(Math.hypot(player.x-s.x,player.z-s.z)>1.2)return s
  const dx=rim.x-s.x,dz=rim.z-s.z,d=Math.hypot(dx,dz),side=(player.x-s.x)*dz-(player.z-s.z)*dx>0?-1:1
  return {x:s.x+dz/d*1.3*side,z:s.z-dx/d*1.3*side}
}
export function record(g,who,made){
  if(g.done||g.turn!==who)return g
  const score={...g.score,[who]:g.score[who]+(made?1:0)}
  if(score[who]>=target)return {...g,score,done:who}
  return who==='player'?{...g,score,turn:'bot'}:{...g,score,turn:'player',round:g.round+1}
}
// Andrus makes about half: better close in, worse far out.
export const botChance=d=>Math.max(.3,Math.min(.68,.82-d*.075))
// His miss (r, k random in 0…1): short of the ring, or pulled to one side. Long ones would bank in off the board.
export const missErr=(r,k)=>r<.5?{power:-(.06+k*.03)}:{aim:(r<.75?-1:1)*(.08+k*.04)}

// ---- The ball. Positions are world metres; the rim lies level at rim.y, the board stands behind it towards the post.
export const gravity=9.81
// Steeper from close in, so the ball still comes down into the ring.
const launchAngle=d=>(55+Math.max(0,4.5-d)*5)*Math.PI/180
// The throw from a hand at `from` that drops through the middle of the rim; err.power scales the speed, err.aim
// turns the throw sideways (radians).
export function launch(from,to=rim,err={}){
  const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz),h=to.y-from.y
  const th=launchAngle(d),c=Math.cos(th),v=Math.sqrt(gravity*d*d/(2*c*c*(d*Math.tan(th)-h)))*(1+(err.power||0))
  const yaw=Math.atan2(dx,dz)+(err.aim||0),flat=v*c
  return {x:from.x,y:from.y,z:from.z,vx:Math.sin(yaw)*flat,vy:v*Math.sin(th),vz:Math.cos(yaw)*flat}
}
// The board: a plane behind the rim, facing the court (n points from the post to the rim).
const N=[U[0],U[1]],board=(()=>{const q=world(posts[0]+reachOut-rimR-.16,0);return {x:q.x,z:q.z,w:1.2,y0:2.85,y1:3.8}})()
export const backboard=board
// One step of dt seconds: gravity, the rim (a thin ring), the board and the ground. b.made turns true as the
// ball's middle drops through the ring, b.landed once it has touched the ground, b.rest once it has stopped bouncing.
export function step(b,dt,ground=0){
  const was=b.y
  b.vy-=gravity*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt
  // The rim: the nearest point of the ring, then bounce off it.
  const rx=b.x-rim.x,rz=b.z-rim.z,h=Math.hypot(rx,rz)||1e-6
  const qx=rim.x+rx/h*rimR,qz=rim.z+rz/h*rimR,ex=b.x-qx,ey=b.y-rim.y,ez=b.z-qz,e=Math.hypot(ex,ey,ez),reach=ballR+.012
  if(e<reach){
    const nx=ex/e,ny=ey/e,nz=ez/e,vn=b.vx*nx+b.vy*ny+b.vz*nz
    b.x=qx+nx*reach;b.y=rim.y+ny*reach;b.z=qz+nz*reach
    if(vn<0){b.vx-=1.6*vn*nx;b.vy-=1.6*vn*ny;b.vz-=1.6*vn*nz;b.touched=(b.touched||0)+1}
  }
  // The board: within its face, the ball's front may not pass behind it.
  const bx=b.x-board.x,bz=b.z-board.z,front=bx*N[0]+bz*N[1],side=-bx*N[1]+bz*N[0]
  if(front<ballR&&front>-.3&&Math.abs(side)<board.w/2&&b.y>board.y0&&b.y<board.y1){
    const vn=b.vx*N[0]+b.vz*N[1]
    b.x+=(ballR-front)*N[0];b.z+=(ballR-front)*N[1]
    if(vn<0){b.vx-=1.65*vn*N[0];b.vz-=1.65*vn*N[1];b.touched=(b.touched||0)+1}
  }
  if(!b.made&&was>=rim.y&&b.y<rim.y&&b.vy<0&&Math.hypot(b.x-rim.x,b.z-rim.z)<rimR)b.made=true
  if(b.y<ground+ballR){
    b.y=ground+ballR;b.landed=true
    if(b.vy<0)b.vy*=-.62
    b.vx*=.8;b.vz*=.8
    if(Math.abs(b.vy)<.4&&Math.hypot(b.vx,b.vz)<.3)b.rest=true
  }
  return b
}
// The whole flight, for the tests and the bot: true when it goes in within `seconds`.
export function goesIn(from,err={},seconds=4,ground=0,dt=1/240){
  const b=launch(from,rim,err)
  for(let t=0;t<seconds&&!b.rest;t+=dt){step(b,dt,ground);if(b.made)return true}
  return false
}
// The swing meter: E starts it, it fills over `fill` seconds and drains again; E at `sweet` throws true.
export const fill=1.1,sweet=.8
export const meter=t=>{const k=(t/fill)%2;return k<1?k:2-k}
export const powerErr=m=>(m-sweet)*.1
// The hand: a step in front of the chest, at shooting height.
export const release=(x,z,y=0)=>{const dx=rim.x-x,dz=rim.z-z,d=Math.hypot(dx,dz)||1;return {x:x+dx/d*.35,y:y+2.15,z:z+dz/d*.35}}
