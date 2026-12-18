// B1563: the farm machines at Lapitalu: the slow heavy tractor, hitching and pulling the trailer and the cultivator, the
// beds the cultivator works, the hay bales on the meadow, the server steps, the traffic behind the tractor and the
// farmyards where the other tractors stand.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {open} from 'node:fs/promises'
import {inflateRawSync} from 'node:zlib'
import {vehicles,controls} from '../public/motion.js'
import {enclosed} from '../public/physics.js'
import {hulls} from '../public/thing-rules.js'
import {cars} from '../public/parody-names.js'
import {T,vehicle} from '../public/art.js'
import '../public/farm-machines-art.js'
import {tractor,tops,top,kmh,capSpeed,tools,kinds,hookOf,trail,canHitch,hitchReach,before,boxOf,pieces,bar,inside,worked,park,yard,
  ids,meadow,bales,baleAt,baleNear,baleReach,baleWorld,balesOf,take,hay,farmyards,lapitaluTractor,towKey,validTow,towOf,home}
  from '../public/farm-machines-rules.js'
import {sets,fieldBeds,beds,bedAt,fieldX,world,middle,glass,reach} from '../public/farm-rules.js'
import {paddock,barn,stall,dayOf} from '../public/farm-animals-rules.js'
import {goods} from '../public/cotton-rules.js'
import {beside} from '../public/quad-rules.js'
import {clearance,travelSpeed} from '../public/spacing.js'
import {validState} from '../server/state.mjs'
import {farmStore} from '../server/farm.mjs'
import {farm as handler} from '../server/msg/farm.mjs'
import {dayMs,cityEpoch} from '../public/clock.js'
import {moneyStore} from '../server/money.mjs'
import {decode} from '../server/rural-tiles.mjs'

const M=n=>n*dayMs/1440
const at=(d,hh,mm=0)=>{const m=d*1440+360+((hh*60+mm-360)%1440+1440)%1440;return cityEpoch+M(m-720)}
const run=(seconds,tow='')=>{const p={ride:'Tractor',x:0,y:0,z:0,a:0,speed:0};let most=0;for(let i=0;i<seconds*60;i++){controls(p,1,0,false,1/60,0,1,1);p.speed=capSpeed(p.speed,tow);most=Math.max(most,p.speed)}return most}

test('B1563 the tractor is slow and heavy: top speed 20-24 km/h, under the traffic cruise of 25, less with an implement, an enclosed cab, its own make',()=>{
  const bare=run(40)
  assert.ok(kmh(bare)>=20&&kmh(bare)<=24,'bare '+kmh(bare)+' km/h')
  assert.ok(run(2)<bare*.8,'it takes a while to get there: '+run(2).toFixed(1))
  assert.ok(kmh(run(40,'Kultivaator'))<=17&&kmh(run(40,'Haagis'))<=27)
  assert.ok(top('Kultivaator')<top('Haagis')&&top('Haagis')<top('')&&top('x')===tops[''])
  assert.equal(capSpeed(-20,''),-tops['']);assert.equal(capSpeed(undefined,''),0)
  const spec=vehicles.Tractor
  assert.ok(spec.mass>vehicles.Van.mass&&spec.offRoad===1&&enclosed('Tractor'))
  assert.ok(cars.Tractor&&!/john|deere|valtra|fendt|claas|massey|zetor|belarus|new holland|kubota/i.test(cars.Tractor),'a made-up make')
  // The body fits its hull, with four wheels, two of them steered.
  const o=vehicle(new T.Group(),'Tractor',0x3f8f3a),size=new T.Box3().setFromObject(o).getSize(new T.Vector3()),[wd,l]=hulls.Tractor.size
  assert.ok(Math.abs(size.x-wd)<.15&&Math.abs(size.z-l)<.15&&Math.abs(size.y-hulls.Tractor.high)<.15,size.toArray().join())
  let parts=[];o.traverse(m=>{if(m.isMesh)parts=m.geometry.userData.pieces||[]})
  assert.equal(parts.length,4);assert.equal(parts.filter(q=>q.front).length,2)
  assert.ok(validState('city',{'ride:traktor-lapitalu':{...lapitaluTractor(),type:'Tractor'}}))
})

test('B1563 hitching: the tractor backed up to the drawbar hitches it, not from the side or from afar',()=>{
  for(const kind of kinds){
    const s=home(kind),t=before(s)
    const u=hookOf(t);assert.ok(Math.hypot(u.x-s.x,u.z-s.z)<1e-9,'the hitch is on the eye')
    assert.ok(canHitch(t,s))
    assert.ok(canHitch({...t,x:t.x+1.2,z:t.z-.8},s),'a little off is fine')
    assert.ok(!canHitch({...t,z:t.z-hitchReach-.2},s),'too far ahead')
    assert.ok(!canHitch({...t,a:t.a+Math.PI/2},s),'side on');assert.ok(!canHitch({...t,a:t.a+Math.PI},s),'nose to it')
  }
  assert.equal(validTow(towKey(ids.Haagis),home('Haagis')),true)
  assert.equal(validTow(towKey(ids.Haagis),{...home('Haagis'),by:3}),true)
  for(const bad of [{...home('Haagis'),kind:'Kultivaator'},{...home('Haagis'),x:'1'},{...home('Haagis'),by:1.5},{...home('Haagis'),id:'x'},null])
    assert.equal(validTow(towKey(ids.Haagis),bad),false)
  assert.ok(validState('city',{[towKey(ids.Kultivaator)]:home('Kultivaator')}))
  assert.ok(!validState('city',{'tow:traktor':{...home('Kultivaator'),id:'traktor'}}))
  assert.equal(towOf('Tractor','Haagis'),'Haagis');assert.equal(towOf('Car','Haagis'),undefined);assert.equal(towOf('Tractor','x'),undefined)
})

test('B1563 an implement follows on its drawbar: straight behind, swinging round a bend, never folding into the cab',()=>{
  for(const kind of kinds){
    let t={x:0,z:0,a:0},s=trail(null,kind,t)
    const axle=s=>({x:s.x+Math.sin(s.a)*tools[kind].reach,z:s.z+Math.cos(s.a)*tools[kind].reach})
    for(let i=0;i<200;i++){t={...t,z:t.z-.1};s=trail(s,kind,t)}
    assert.ok(Math.abs(s.a)<1e-6&&Math.abs(s.x)<1e-6,'straight behind')
    const r=axle(s);assert.ok(Math.abs(Math.hypot(r.x-s.x,r.z-s.z)-tools[kind].reach)<1e-9)
    // A quarter turn to the right on a 10 m circle: the implement cuts inside and comes round.
    let bentMost=0
    const z0=t.z
    for(let i=1;i<=160;i++){const th=i/160*Math.PI/2;t={x:10-10*Math.cos(th),z:z0-10*Math.sin(th),a:-th};s=trail(s,kind,t);bentMost=Math.max(bentMost,Math.abs(Math.atan2(Math.sin(s.a-t.a),Math.cos(s.a-t.a))))}
    assert.ok(bentMost>.1&&bentMost<=1.3+1e-9,kind+' bends '+bentMost)
    // Driven on straight again, it lines up.
    for(let i=0;i<300;i++){t={...t,x:t.x-Math.sin(t.a)*.1,z:t.z-Math.cos(t.a)*.1};s=trail(s,kind,t)}
    assert.ok(Math.abs(Math.atan2(Math.sin(s.a-t.a),Math.cos(s.a-t.a)))<.02)
    // Moved far at once (a warp): it is put straight behind.
    s=trail(s,kind,{x:500,z:500,a:1});assert.ok(Math.abs(s.a-1)<1e-9)
    const b=boxOf(kind,{x:0,z:0,a:0});assert.ok(b.z>0&&b.d>1,'its box lies behind the eye')
    assert.ok(pieces(kind,{x:0,z:0,a:0},0).every(q=>q.ride&&q.flow&&q.hard&&q.z>0&&q.half>0))
  }
})

test('B1563 the cultivator works each field bed it passes over, only beds it really covers, never the glasshouse',()=>{
  assert.ok(Math.abs(inside([[-5,0],[5,0]],{x:0,z:0,w:3.2,d:1.6})-3.2)<1e-9)
  assert.equal(inside([[-5,2],[5,2]],{x:0,z:0,w:3.2,d:1.6}),0)
  assert.ok(Math.abs(inside([[1,-1],[1,1]],{x:0,z:0,w:3.2,d:1.6})-1.6)<1e-9)
  const [a,b]=bar({x:0,z:0,a:0});assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-2*tools.Kultivaator.work)<1e-9)
  assert.ok(a[1]>0&&Math.abs(a[1]-tools.Kultivaator.reach)<1e-9,'the tines are behind the eye')
  // Driven north along each set's column, the tractor's hitch from below the beds to past them.
  const pass=(x,turn=0)=>{
    const got=new Set()
    for(let z=5.5;z>=-10;z-=.1){const t={x:x+Math.sin(turn)*(z-5.5),z,a:turn},s=hookOf(t);for(const [i,k] of worked({...s,a:turn}))got.add(i+'/'+k)}
    return [...got].sort()
  }
  for(let i=0;i<sets;i++)assert.deepEqual(pass(fieldX(i)),Array.from({length:fieldBeds},(_,k)=>i+'/'+k),'set '+i)
  for(let i=0;i+1<sets;i++)assert.deepEqual(pass((fieldX(i)+fieldX(i+1))/2),[],'between sets '+i+' and '+(i+1))
  assert.deepEqual(pass(fieldX(1)+.9),['1/0','1/1','1/2'],'a little off the middle still works the set')
  // Across the beds (driving east along row 1) it works row 1 of every set.
  const across=new Set()
  for(let x=-20;x<=9;x+=.1){const t={x,z:0,a:-Math.PI/2},s=hookOf(t);for(const [i,k] of worked({...s,a:t.a}))across.add(i+'/'+k)}
  assert.deepEqual([...across].sort(),['0/1','1/1','2/1','3/1'])
  // Nothing in the glasshouse.
  for(let x=glass.x0;x<=glass.x1;x+=.5)for(let z=glass.z0;z<=glass.z1;z+=.5)assert.deepEqual(worked({x,z,a:0}).filter(([,k])=>k>=fieldBeds),[])
})

// The houses and tracks round the farmyard, as tests/farm.test.mjs has them.
const src=readFileSync(new URL('./farm.test.mjs',import.meta.url),'utf8')
const houses=JSON.parse(src.match(/const houses=(\[.*?\])\r?\n/s)[1]),ways=JSON.parse(src.match(/const ways=(\[.*?\])\r?\n/s)[1])
const seg=(px,pz,[ax,az],[bx,bz])=>{const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/L));return Math.hypot(px-ax-dx*t,pz-az-dz*t)}
const lined=(x,z,l)=>{let m=1e9;for(let k=1;k<l.length;k++)m=Math.min(m,seg(x,z,l[k-1],l[k]));return m}
const within=(x,z,ring)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,zi]=ring[i],[xj,zj]=ring[j];if(zi>z!==zj>z&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
const apart=(a,b)=>a.every(([x,z])=>x<b[0][0]||x>b[1][0]||z<b[0][1]||z>b[2][1])&&b.every(([x,z])=>x<a[0][0]||x>a[1][0]||z<a[0][1]||z>a[2][1])

test('B1563 the machine yard and the meadow: east of the glasshouse, clear of everything at the farm, the houses and the tracks',()=>{
  const spots=[rect(park.x,park.z,hulls.Tractor.size[0],hulls.Tractor.size[1])]
  for(const kind of kinds){const b=boxOf(kind,yard[kind]);spots.push(rect(b.x,b.z,b.w,b.d+(tools[kind].from)*2))}
  spots.push(rect((meadow.x0+meadow.x1)/2,(meadow.z0+meadow.z1)/2,meadow.x1-meadow.x0,meadow.z1-meadow.z0))
  const farm=[rect((glass.x0+glass.x1)/2,(glass.z0+glass.z1)/2,glass.x1-glass.x0,glass.z1-glass.z0),
    rect((paddock.x0+paddock.x1)/2,(paddock.z0+paddock.z1)/2,paddock.x1-paddock.x0,paddock.z1-paddock.z0),
    rect((barn.x0+barn.x1)/2,(barn.z0+barn.z1)/2,barn.x1-barn.x0,barn.z1-barn.z0),rect(stall.x,stall.z,stall.d,stall.w)]
  for(let i=0;i<sets;i++)for(let k=0;k<beds;k++){const b=bedAt(i,k);farm.push(rect(b.x,b.z,b.w,b.d))}
  for(let a=0;a<spots.length;a++){
    for(const f of farm)assert.ok(apart(spots[a],f),'spot '+a+' overlaps the farm')
    for(let b=a+1;b<spots.length;b++)assert.ok(apart(spots[a],spots[b]),'spots '+a+' and '+b)
    for(const [u,v] of spots[a]){
      const q=world(u,v)
      for(const h of houses){assert.ok(!within(q.x,q.z,h));assert.ok(lined(q.x,q.z,h)>20,'a house '+lined(q.x,q.z,h).toFixed(1)+' m away')}
      for(const r of ways)assert.ok(lined(q.x,q.z,r.line)-r.width/2>10,'a track '+(lined(q.x,q.z,r.line)-r.width/2).toFixed(1)+' m away')
    }
  }
  // The yard is within the farm's reach (the server's check for hitching nothing, but the cultivator works from there).
  for(const q of [park,...Object.values(yard)])assert.ok(Math.hypot(q.x,q.z)<reach)
  for(let j=0;j<bales;j++){const q=baleAt(j);assert.ok(q.x>meadow.x0+1&&q.x<meadow.x1-1&&q.z>meadow.z0+1&&q.z<meadow.z1-1)}
  assert.deepEqual(lapitaluTractor(),{...world(park.x,park.z),a:park.a,color:lapitaluTractor().color,id:'traktor-lapitalu'})
})

test('B1563 hay bales: loaded from beside the tractor or the trailer, gone for the day, back the next game day',()=>{
  const q=baleAt(4)
  assert.equal(baleNear({x:q.x+2,z:q.z+1},null),4)
  assert.equal(baleNear({x:q.x+3,z:q.z+3},null),-1,'too far for the tractor')
  assert.equal(baleNear({x:q.x,z:q.z+9},{x:q.x+1,z:q.z+2}),4,'the trailer is beside it')
  assert.equal(baleNear({x:q.x+2,z:q.z},null,[4]),-1,'already taken')
  const t=at(30,12);let s=balesOf(null,t)
  assert.deepEqual(s,{day:dayOf(t),taken:[]})
  assert.ok(take(s,4));assert.ok(!take(s,4));assert.ok(!take(s,bales));assert.ok(!take(s,1.5))
  assert.equal(balesOf(s,at(30,5,59)),s,'until 06:00 the next morning');assert.deepEqual(balesOf(s,at(31,6)).taken,[])
  assert.ok(goods[hay.item]&&hay.perBale>=1&&hay.perMeal>=1)
  const w=baleWorld(0),l=baleAt(0);assert.ok(Math.abs(w.x-middle.x-l.x)<1e-9)
})

test('B1563 the server: the cultivator digs several beds of your own set in one step, bales once a day, hay feeding',()=>{
  const now=at(40,10),money=moneyStore(':memory:',{}),farm=farmStore(':memory:',money),sent=[]
  const me={money:{tab:'tab-aaaaaaaa'}},other={money:{tab:'tab-bbbbbbbb'}}
  money.open('uid-a',me.money.tab,now);money.open('uid-b',other.money.tab,now)
  const peers=new Map([[me,{id:1,uid:'uid-a',room:'city'}],[other,{id:2,uid:'uid-b',room:'city'}]])
  const w={farm,money,peers,send:(s,m)=>sent.push([s,m]),testClock:true}
  const p={uid:'uid-a',name:'Mari',room:'city',...world(fieldX(1),0),ride:'Tractor',tow:'Kultivaator'},c={}
  const to=(s,f)=>sent.filter(([q,m])=>q===s&&m.farm?.[f]!==undefined).map(([,m])=>m.farm[f])
  let n=now
  const go=(o,q=p)=>{n+=300;handler.farm({farm:o},{s:me,p:q,now:n,c,w})}
  go({claim:1})
  go({cultivate:[0,1]},{...p,ride:'Car'});assert.equal(to(me,'error').at(-1),'Kultivaator pole traktori taga')
  go({cultivate:[0,1]},{...p,tow:'Haagis'});assert.equal(to(me,'error').at(-1),'Kultivaator pole traktori taga')
  assert.deepEqual(farm.state()[1].beds.slice(0,3),[null,null,null])
  go({cultivate:[0,1,1]});assert.deepEqual(farm.state()[1].beds.slice(0,3),[{t:1},{t:1},null],'two beds in one step')
  assert.ok(to(other,'sets').at(-1)[1].beds[0],'everyone sees it')
  go({cultivate:[0,1]});assert.equal(to(me,'error').at(-1),'Seda ei saa praegu teha','nothing left to dig there')
  go({cultivate:[3]});go({cultivate:[2,'x']});go({cultivate:Array(20).fill(2)})
  assert.equal(farm.state()[1].beds[2],null,'no glass beds, no junk, no floods');assert.equal(farm.state()[1].beds[3],null)
  go({cultivate:[2]});assert.deepEqual(farm.state()[1].beds[2],{t:1})
  // Too fast after the last step: not done, and the sender hears why.
  handler.farm({farm:{cultivate:[0]}},{s:me,p,now:n+20,c,w});assert.equal(to(me,'error').at(-1),'Oota hetk')
  // The bales.
  const b=baleWorld(2),driver={...p,...b,z:b.z+5,tow:'Haagis'}
  go({bale:2},{...driver,ride:''});assert.equal(to(me,'error').at(-1),'Heinapalli laadib traktor')
  go({bale:2},{...driver,z:b.z+baleReach+1});assert.equal(to(me,'error').at(-1),'Sõida pallile lähemale')
  sent.length=0;go({bale:2},driver)
  assert.deepEqual(to(me,'hay'),[1]);assert.deepEqual(to(other,'hay'),[],'the hay is the sender\'s')
  assert.deepEqual(to(other,'bales').at(-1),[2],'everyone sees it gone')
  go({bale:2},driver);assert.equal(to(me,'error').at(-1),'Seda palli enam pole')
  go({bale:99},driver);go({bale:'2'},driver)
  go({skip:1440});sent.length=0;go({view:true},driver)
  // A new game day: the bales are back (the view answers once a second at most, so ask the store).
  assert.deepEqual(farm.view('uid-a',n).bales,[])
  // Feeding with hay takes a bale from the stores; without it, as before.
  go({buy:'kana'})
  sent.length=0;go({feed:true,hay:true},{...p,ride:''});assert.deepEqual(to(me,'hay'),[-1])
  sent.length=0;go({feed:true,hay:true},{...p,ride:''});assert.deepEqual(to(me,'hay'),[],'fed already: no hay taken')
})

test('B1563 the traffic queues behind a slow tractor and its trailer, and never drives into them',()=>{
  // A car comes up a straight road (heading north, -z) behind a tractor doing 3 m/s.
  const drive=(withTrailer)=>{
    const lead={x:0,y:0,z:0,a:0,ride:'Tractor'},car={x:0,y:0,z:40,speed:7}
    let closest=1e9,dt=1/30
    for(let i=0;i<30*40;i++){
      lead.z-=3*dt
      const obstacles=[lead,...withTrailer?pieces('Haagis',trail(null,'Haagis',lead),0):[]]
      const gap=clearance(car,0,false,obstacles)
      car.speed=travelSpeed(car.speed,dt,gap);car.z-=car.speed*dt
      closest=Math.min(closest,car.z-lead.z)
    }
    return {closest,speed:car.speed,behind:car.z-lead.z}
  }
  const bare=drive(false),pulled=drive(true)
  assert.ok(bare.closest>hulls.Tractor.size[1]/2+2,'keeps off the tractor: '+bare.closest.toFixed(1))
  assert.ok(Math.abs(bare.speed-3)<.3,'and follows at its speed: '+bare.speed.toFixed(2))
  assert.ok(bare.behind<15,'queued close behind: '+bare.behind.toFixed(1))
  const tail=tractor.hitch+tools.Haagis.to
  assert.ok(pulled.closest>tail+1,'keeps off the trailer: '+pulled.closest.toFixed(1)+' > '+tail)
  assert.ok(Math.abs(pulled.speed-3)<.3)
})

test('B1563 the other tractors stand in real farmyards in the country, on clear ground beside the houses',async()=>{
  const {names}=JSON.parse(readFileSync(new URL('../server/rural.json',import.meta.url)))
  const f=await open(new URL('../server/rural.bin',import.meta.url))
  try{
    const rd=async(o,s)=>{const b=Buffer.alloc(s);await f.read(b,0,s,o);return b}
    const n=(await rd(0,4)).readUInt32LE(0),head=await rd(4,n*8),index=new Map()
    let off=4+n*8
    for(let k=0;k<n;k++){const i=head.readInt16LE(k*8),j=head.readInt16LE(k*8+2),s=head.readUInt32LE(k*8+4);index.set(i+','+j,[off,s]);off+=s}
    assert.equal(farmyards.length,4)
    for(const q of farmyards){
      const i0=Math.round(q.x/300),j0=Math.round(q.z/300),tiles=[]
      assert.ok(index.has(i0+','+j0),q.name+' is in the country archive')
      for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const e=index.get((i0+di)+','+(j0+dj));if(e)tiles.push(decode(i0+di,j0+dj,JSON.parse(inflateRawSync(await rd(...e))),names))}
      const ws=tiles.flatMap(t=>t.ways),bs=tiles.flatMap(t=>t.blocks)
      assert.ok(bs.filter(b=>lined(q.x,q.z,b.line)<60).length>=3,q.name+': a farmyard has houses')
      assert.ok(bs.filter(b=>lined(q.x,q.z,b.line)<60).every(b=>b.h<12),q.name+': low houses only')
      const free=(x,z)=>!bs.some(b=>within(x,z,b.line)||lined(x,z,b.line)<2.5)&&!ws.some(r=>lined(x,z,r.line)<r.width/2+2.5)
      const spot=beside(q,free)
      assert.ok(spot&&Math.hypot(spot.x-q.x,spot.z-q.z)<=24,q.name)
    }
  }finally{await f.close()}
})
