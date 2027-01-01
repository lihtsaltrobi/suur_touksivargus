// B2320: the ferry harbours as they look (where all of it is: ferry-harbour-rules.js): the asphalt of the waiting ground with its numbered
// lanes, the quay, the booths with their barriers, the lights over the lanes, the board, the terminal, lamps, flags and stones. One harbour
// is built at a time, a few rows of its ground a picture, while one is near; far from all of them nothing runs. ferry-harbour-art.js has
// the houses and the things, ferry-crew.js the people, ferry-queue.js the cars that wait.
import {T,group,bake,dispose} from './art.js'
import {lift,decal} from './road-layers.js'
import {noiseAt,hashAt} from './snow-bank-rules.js'
import {slab,setExtras} from './props-rules.js'
import {grounds,floors} from './clearings.js'
import {mapMarks} from './hud.js'
import {hulls} from './thing-rules.js'
import {smooth} from './ways.js'
import {daylightAt} from './clock.js'
import {lines,harbours} from './ferry-rules.js'
import {yards,harbourGround,inYard,ofYard,laneAt,onGround,quayPoint,quayFrame,quayHalf,quay,bar,gateState,hours,footway,LANE} from './ferry-harbour-rules.js'
import {terminal,things,lettering,laneBoards,arms,digits} from './ferry-harbour-art.js'
import {lights} from './ferry-cars-rules.js'
import {G,p,w,net,town,outside,camera,distance,floor,onFrame,seldom,testApi} from './game.js'
import {whole} from './ground-plane.js'

const SEE=340
const spread=[];for(const y of yards){
  const add=(q,r)=>spread.push([q.x??q[0],q.z??q[1],r])
  for(let s=0;s<=y.end;s+=11)for(const w of [-y.wide*.6,0,y.wide*.6])add(inYard(y,s,w),9)
  for(const l of [y.lead,y.come,...y.pave?[y.leave]:[]])for(const q of smooth(l).filter((_,i)=>i%4===0))add(q,6.5)
  for(let u=2;u<quay.long;u+=9)for(const v of [-8,0,8])add(quayPoint(y,u,v),9)
  add(y.house,y.house.w*.75+2)
}
const near=(y,x,z)=>Math.abs(y.at[0]-x)<190&&Math.abs(y.at[1]-z)<190
// Nothing of the city stands on a harbour's own ground, and no tree.
grounds.push(harbourGround)
floors.push(t=>{for(const c of spread)if(Math.abs(t.x-c[0])<150+c[2]&&Math.abs(t.z-c[1])<150+c[2])t.keep.push(c)})
for(const y of yards){const q=inYard(y,y.booth,y.islands[0]);mapMarks.push({x:q.x,z:q.z,color:0xf2c230,icon:'🎫',label:'Praami piletikassa · '+y.name+' → '+harbours[lines[y.berth.line].ends[1-y.berth.end]].name})}

// ---- The ground, as the hauliers' yards lay theirs (haul-yard.js): a mesh on the city's own ground, painted by its corners.
let paint=null
const material=()=>paint??=Object.assign(new T.MeshStandardMaterial({vertexColors:true,roughness:.94,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:decal}),{name:'Sadamaplats'})
const chalk=[.62,.62,.58],gold=[.62,.42,.05],green=[.1,.24,.15]
function* ground(y,mid,y0){
  const at=[],rgb=[],index=[]
  const put=(x,z,up,c)=>{at.push(x-mid.x,floor(x,z,y0+2)-y0+lift.surface+up,z-mid.z);rgb.push(...c);return at.length/3-1}
  const tar=(x,z)=>{const n=noiseAt(x,z,5,3),t=.86+.2*n+.06*(hashAt(x,z,7)-.5);return [.112*t,.115*t,.12*t]}
  const stone=(x,z)=>{const n=noiseAt(x,z,7,3),t=.9+.18*n+.05*(hashAt(x,z,7)-.5);return [.3*t,.3*t,.285*t]}
  // A field of cells over point(i, j), rows of them.
  function* field(rows,cols,point,up,colour){
    for(let j=0;j<rows;j++){
      const b=at.length/3
      for(let i=0;i<cols;i++){const [x,z]=point(j,i);put(x,z,up,colour(x,z));if(i&&j)index.push(b+i,b+i-1,b+i-1-cols,b+i,b+i-1-cols,b+i-cols)}
      if(j%4===3)yield
    }
  }
  const strip=function*(line,half,up){
    const l=smooth(line),n=5
    yield* field(l.length,n,(j,i)=>{const [a,b]=l[Math.max(0,j-1)],[c,d]=l[Math.min(l.length-1,j+1)],k=Math.hypot(c-a,d-b)||1,o=(i/(n-1)*2-1)*half;return [l[j][0]-(d-b)/k*o,l[j][1]+(c-a)/k*o]},up,tar)
  }
  const yard=(s0,s1,half,up)=>{const n=Math.ceil((s1-s0)/2),m=Math.ceil(half);return field(n+1,m+1,(j,i)=>{const q=inYard(y,s0+(s1-s0)*j/n,(i/m*2-1)*half);return [q.x,q.z]},up,tar)}
  yield* strip(y.come,4,.026);yield* strip(y.lead,4,.029);if(y.pave)yield* strip(y.leave,3.5,.023)
  yield* yard(-4,y.long-1,y.half+1,.032);yield* yard(y.long-1,y.end+4,y.wide+1.8,.032)
  // The quay is concrete by the water and asphalt further in, where the lanes of a small harbour begin already.
  const h=quayHalf(y)-.02,berth=(x,z)=>{const f=Math.max(0,Math.min(1,(quayFrame(y,x,z).u-13)/3)),a=stone(x,z),b=tar(x,z);return a.map((c,i)=>c+(b[i]-c)*f)};yield* field(quay.long/2+1,Math.ceil(h)+1,(j,i)=>{const q=quayPoint(y,Math.max(.02,Math.min(quay.long-.02,j*2)),(i/Math.ceil(h)*2-1)*h);return [q.x,q.z]},quay.paving,berth)
  // The faces of the quay down into the sea.
  const wall=(a,b)=>{const c=[.2,.2,.19],i=put(...a,quay.paving,c),k=put(...b,quay.paving,c);for(const o of [i,k]){at.push(at[o*3],at[o*3+1]-3.4,at[o*3+2]);rgb.push(.09,.1,.085)}walls.push([i,k,k+1,k+2])}
  const walls=[],edge=[[quay.long-.02,-h],[.02,-h],[.02,h],[quay.long-.02,h]]
  for(let e=1;e<5;e++){const [u0,v0]=edge[e-1],[u1,v1]=edge[e%4],n=Math.ceil(Math.hypot(u1-u0,v1-v0)/2),q=f=>{const o=quayPoint(y,u0+(u1-u0)*f,v0+(v1-v0)*f);return [o.x,o.z]};for(let i=0;i<n;i++)wall(q(i/n),q((i+1)/n))}
  yield
  // Paint. line(): along points [x, z], wide metres, in dashes when `dash`.
  const line=(points,wide,c,dash=0,gap=dash)=>{
    // Where two cross, one lies above the other: green undermost, then yellow, then white; at one height they flicker.
    const up=c===green?.065:c===gold?.08:.095
    let left=0,on=true,was=null,run=dash||Infinity
    for(let k=1;k<points.length;k++){
      const [a,b]=points[k-1],[c2,d]=points[k],l=Math.hypot(c2-a,d-b);if(l<.01)continue
      const nx=-(d-b)/l*wide/2,nz=(c2-a)/l*wide/2;let s=0;was=null
      while(s<l-.001){
        const step=Math.min(1,l-s,run-left)
        if(on){const p0=[a+(c2-a)*s/l,b+(d-b)*s/l],p1=[a+(c2-a)*(s+step)/l,b+(d-b)*(s+step)/l],i=was??[put(p0[0]+nx,p0[1]+nz,up,c),put(p0[0]-nx,p0[1]-nz,up,c)],j=[put(p1[0]+nx,p1[1]+nz,up,c),put(p1[0]-nx,p1[1]-nz,up,c)];index.push(i[0],i[1],j[0],j[0],i[1],j[1]);was=j}else was=null
        s+=step;left+=step
        if(dash&&left>=run-1e-6){left=0;on=!on;run=on?dash:gap;was=null}
      }
    }
  }
  const Y=(s,w)=>{const q=inYard(y,s,w);return [q.x,q.z]}
  for(let k=0;k<=y.lanes;k++){const w=-y.half+k*LANE;line([Y(0,w),Y(y.long,w)],k&&k<y.lanes?.12:.18,chalk,k&&k<y.lanes?3:0,3)}
  line([Y(0,-y.half),Y(0,y.half)],.45,chalk);yield
  // Each lane's number twice, once in a short one, and arrows between.
  for(let n=1;n<=y.lanes;n++){
    const w=laneAt(y,n)
    for(const s of y.long<28?[5]:[5,Math.min(y.long-5,y.long*.55)])for(const l of digits[n])line(l.map(([a,b])=>Y(s-b*3.2,w+a*2)),.3,chalk)
    for(const s of y.long<28?[11,y.long-4]:[11,y.long*.55+7,y.long-4]){if(s>y.long-2)continue;line([Y(s+1.6,w),Y(s-1,w)],.16,chalk);line([Y(s-.2,w-.6),Y(s-1.4,w),Y(s-.2,w+.6)],.2,chalk)}
    yield
  }
  // The way to the ramp: a yellow edge on both sides and arrows; the walkers' green path beside the lanes and along it.
  const way=smooth(y.lead),side=(o,l=way)=>l.map((q,j)=>{const [a,b]=l[Math.max(0,j-1)],[c,d]=l[Math.min(l.length-1,j+1)],k=Math.hypot(c-a,d-b)||1;return [q[0]-(d-b)/k*o,q[1]+(c-a)/k*o]})
  for(const o of [-3.6,3.6])line(side(o).slice(2),.14,gold,2,1.4)
  for(let j=6;j<way.length-6;j+=9){const [a,b]=way[j],[c,d]=way[j+1],l=Math.hypot(c-a,d-b)||1,f=[(c-a)/l,(d-b)/l],q=(s,o)=>[a+f[0]*s-f[1]*o,b+f[1]*s+f[0]*o];line([q(-1.6,0),q(1,0)],.18,chalk);line([q(.2,-.7),q(1.5,0),q(.2,.7)],.22,chalk)}
  line([Y(y.end+2,y.side*(y.wide+1.1)),Y(y.arm-3,y.side*(y.wide+1.1)),Y(y.long,y.side*(y.half+.4)),Y(1,y.side*(y.half+.4))],1,green);line(side(y.side*3.1).slice(1),.8,green)
  // B2387: and the one from the ramp to the terminal's door, as far as the asphalt goes.
  let run=[];for(const [i,b] of footway(y).entries()){const a=footway(y)[i-1];if(!a)continue;const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let k=0;k<=n;k++){const q=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];if(onGround(y,...q))run.push(q);else{if(run.length>3)line(run,.8,green);run=[]}}}
  if(run.length>3)line(run,.8,green)
  // The quay's yellow edge and the stop line before the bar.
  const Q=(u,v)=>{const q=quayPoint(y,u,v);return [q.x,q.z]};line([Q(15,-h+.3),Q(.35,-h+.3),Q(.35,h-.3),Q(15,h-.3)],.3,gold);line([Q(bar.u+1.6,-bar.half),Q(bar.u+1.6,bar.half)],.4,chalk)
  yield
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index)
  // Which way round a triangle is depends on its field's frame: all of them look up.
  const P=geo.attributes.position,I=geo.index;for(let k=0;k<I.count;k+=3){const [a,b,c]=[I.getX(k),I.getX(k+1),I.getX(k+2)],up=(P.getZ(b)-P.getZ(a))*(P.getX(c)-P.getX(a))-(P.getX(b)-P.getX(a))*(P.getZ(c)-P.getZ(a));if(up<0){I.setX(k+1,c);I.setX(k+2,b)}}
  geo.computeVertexNormals();yield
  // The walls look away from the quay, both ways round since the sea is seen from under them too.
  const all=[...I.array];for(const [a,b,c,d] of walls)all.push(a,b,c,b,d,c,b,a,c,d,b,c);geo.setIndex(all)
  const N=geo.attributes.normal;for(const [a,b,c,d] of walls){const dx=P.getX(b)-P.getX(a),dz=P.getZ(b)-P.getZ(a),l=Math.hypot(dx,dz)||1;for(const i of [a,b,c,d])N.setXYZ(i,dz/l,.2,-dx/l)}
  geo.computeBoundingSphere();const m=new T.Mesh(geo,material());m.name='Sadamaplats';m.receiveShadow=true;m.userData.tileGeometry=true;m.position.set(mid.x,y0,mid.z);return m
}

const about=new Map() // a yard's number → {y, step: what builds it, g, mesh, board, lanes, arms, tiles, solids, lamps, state}
let solidsDue=false,scan=-9,shut='',mine=null
const middle=y=>{const a=inYard(y,y.end/2,0);return {x:(a.x+y.berth.x)/2,z:(a.z+y.berth.z)/2}},mids=yards.map(middle)
const corners=y=>[...[[-4,-y.wide],[-4,y.wide],[y.end+4,-y.wide],[y.end+4,y.wide]].map(([s,w])=>inYard(y,s,w)),quayPoint(y,0,0),{x:y.house.x,z:y.house.z},{x:y.way[0][0],z:y.way[0][1]}]
// The tile's own ground is cut from corners metres apart, so a hollow of it would show through the asphalt: under a harbour its corners go
// a hand's breadth down. Only what is drawn: what one stands on is town.height()'s.
function* dig(y,tiles){
  for(const t of new Set(tiles)){
    const geo=t.groundMesh?.geometry,pos=geo?.attributes.position;if(!pos)continue
    whole(geo)
    const down=t.dug??=new Set();let done=0
    for(let i=0;i<pos.count;i++){
      const x=t.x+pos.getX(i),z=t.z+pos.getZ(i);if(!near(y,x,z)||down.has(i))continue
      if(++done%400===0)yield
      if(onGround(y,x,z,-2.4)){down.add(i);pos.setY(i,pos.getY(i)-.35)}
    }
    pos.needsUpdate=true
  }
}
function* raise(s){
  const {y}=s,mid=mids[y.i],y0=floor(mid.x,mid.z);s.mesh=yield* ground(y,mid,y0);outside.add(s.mesh);yield
  yield* dig(y,s.tiles)
  const g=s.g=group(outside,0,0,0);g.name='Praamisadam · '+y.name;const kit={solids:[],lamps:[],glow:[],text:[]}
  // Everything on it is made near its own middle, so no number is large.
  const o=group(g,mid.x,0,mid.z),at={x:mid.x,z:mid.z}
  yield* things(o,y,at,kit);yield
  const h=group(g,y.house.x,floor(y.house.x,y.house.z),y.house.z,y.house.a);terminal(h,y,kit);bake(h,'praami-maja-'+y.i);yield
  s.letters=lettering(g,y,at,kit);yield
  s.lanes=laneBoards(g,y,at);yield
  s.arms=arms(g,y,at)
  s.solids=kit.solids;s.lamps=kit.lamps.map(q=>{const t=town.current(q[0],q[2]);(t.lamps??=[]).push(q);return [t,q]})
  s.letters.board(net.now()/1000);solidsDue=true
}
function bare(s){
  s.mesh?.removeFromParent();s.mesh?.geometry.dispose();if(s.g)dispose(s.g)
  for(const [t,q] of s.lamps||[]){const i=t.lamps?.indexOf(q);if(i>=0)t.lamps.splice(i,1)}
  s.g=s.mesh=s.step=s.letters=s.lanes=s.arms=s.want=null;s.lamps=[];s.solids=[];solidsDue=true
}
function look(){
  const on=p.room==='city'&&!w.game
  for(const y of yards){
    let s=about.get(y.i);const m=mids[y.i],d=Math.hypot(m.x-camera.position.x,m.z-camera.position.z)
    if(!on||d>SEE+(s?40:0)){if(s){bare(s);about.delete(y.i)}continue}
    if(!s)about.set(y.i,s={y,solids:[],tiles:null})
    // Built when all the tiles it lies on stand, and again when one of them is another or has got its heights.
    const tiles=corners(y).map(q=>town.current?.(q.x,q.z)),ready=tiles.every(t=>t?.built&&!t.unraised&&!t.painting),same=s.tiles&&tiles.every((t,i)=>t===s.tiles[i]&&t?.grid===s.grids[i])
    if(s.tiles&&!same){bare(s);s.tiles=null}
    if(ready&&!s.tiles){s.tiles=tiles;s.grids=tiles.map(t=>t.grid);s.step=raise(s)}
  }
}
// Who may pass: ferry.js tells what the player holds. pass(y): 'none' or 'ticket' ({lane} with a car).
let pass=()=>null
export const passes=fn=>{pass=fn}
// What of the clock's own cars is at which booth, and whether one is under the ramp's bar (ferry-queue.js).
let queue=()=>({gates:new Set(),over:false})
export const queueOf=fn=>{queue=fn}
// The booths' bars are down in front of this player who has no ticket, and never hold anybody who comes from the ferry's side. B2387: the bar of the
// ramp is the same for everybody, by the clock: up from when those on board drive off till the ramp goes up; down it stops whoever comes, from either side.
function gates(s,t){
  const {y}=s,g=s.state,me=ofYard(y,p.x,p.z),ticket=pass(y),out=[],up=[],cars=queue(y)
  // Past a bar with all but its nose or tail, or one coming ashore would have it come down inside the car.
  const clear=p.ride?Math.max(.1,(hulls[p.ride]?.size[1]||1.6)/2-.25):.1
  y.gates.forEach((w,k)=>{
    const wide=y.islands.length>1?3.3:3.5,behind=me.s>y.arm+clear,here=behind&&me.s<y.arm+14&&Math.abs(me.w-w)<wide*.6
    if(behind&&!ticket){const c=inYard(y,y.arm,w),b=slab(c.x,c.z,wide,.25,floor(c.x,c.z)+1.1,y.a);out.push(b)}
    up.push(here?!!ticket:Math.abs(me.w-w)<wide*.6&&me.s>y.arm-9&&me.s<=y.arm+clear||cars.gates.has(w))
  })
  // It does not come down on whoever is under it.
  const under=(x,z,r)=>{const q=quayFrame(y,x,z);return Math.abs(q.u-bar.u)<r&&Math.abs(q.v)<bar.half+1}
  const open=!!g.ferry&&g.since>hours(y.q).off-3&&g.since<hours(y.q).shut||cars.over||under(p.x,p.z,clear)||w.others.some(o=>o.room==='city'&&under(o.x,o.z,hulls[o.ride]?2.2:.4))
  if(!open){const c=quayPoint(y,bar.u,0);out.push(slab(c.x,c.z,bar.half*2+.4,.25,floor(c.x,c.z)+1.1,y.berth.a))}
  up.push(open)
  return {out,up}
}
let beat=0
onFrame(205.7,dt=>{
  if(G.elapsed-scan>.5){scan=G.elapsed;look()}
  if(!about.size&&!solidsDue)return seldom
  for(const s of about.values())if(s.step){if(s.step.next().done)s.step=null;break}
  if(solidsDue){solidsDue=false;setExtras('ferry-harbours',[...about.values()].flatMap(s=>s.solids))}
  const t=net.now()/1000;mine=null;let best=170
  for(const s of about.values()){const d=Math.min(distance(mids[s.y.i]),Math.hypot(p.x-s.y.berth.x,p.z-s.y.berth.z));if(s.g&&d<best){best=d;mine=s}}
  if(++beat>11){
    beat=0;const lit=daylightAt(G.minutes)<.6
    for(const s of about.values()){
      if(!s.arms)continue
      s.state=gateState(s.y,t)
      // The lanes of the clock's cars are on while those cars have their turn.
      if(s.dueFor!==s.state.next.time){s.dueFor=s.state.next.time;s.due=lights(s.y,s.dueFor)}
      s.lanes.show(s.state.lanes.map((on,k)=>s.y.taken.includes(k+1)?!!s.due[k+1]&&t>s.due[k+1][0]&&t<s.due[k+1][1]:on));s.letters.board(t);s.letters.night(lit)
      const {out,up}=gates(s,t);s.want=up
      if(s===mine){const key=s.y.i+':'+out.map(b=>b.x.toFixed(1)).join();if(key!==shut){shut=key;setExtras('ferry-bars',out)}}
    }
    if(!mine&&shut){shut='';setExtras('ferry-bars',[])}
  }
  for(const s of about.values())if(s.want)s.arms.turn(s.want,dt)
})
// The harbour one is at: {y, state} or null, for ferry.js, ferry-crew.js and ferry-queue.js.
export const harbourHere=()=>mine?.state?mine:null
export const raised=()=>[...about.values()].filter(s=>s.g)
testApi({ferryHarbours:{get beat(){return [beat,scan,G.elapsed,daylightAt(G.minutes)]},about,yards,inYard,quayPoint,raise:()=>look(),floor,get here(){return harbourHere()},get shut(){return shut}}})
