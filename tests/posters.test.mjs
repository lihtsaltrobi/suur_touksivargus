// B1480: election posters on lamp posts, bus shelters and walls, and street banners (posters-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {candidates,calls,designs,cells,banners,sides,fringe,sideOf,partyMix,density,heat,scribbled,assign,squareOf,size,
  lampSpots,shelterSpots,wallSpots,bannerSpots,quadsOf,formats,toWorld,panel,piers,glass,bayOf,tagsOf} from '../public/posters-rules.js'
import {cols,rows,cellUv,bannerUv} from '../public/posters-art.js'
import {parties} from '../public/parody-names.js'
import {platforms} from '../public/election-rules.js'
import {thing,keep} from '../public/thing-rules.js'
import {main} from '../public/ads.js'
import {distance} from '../public/shapes.js'
import {words} from './helpers/real-names.mjs'

test('made-up candidates of every party of the game election, numbered, each on the atlas',()=>{
  assert.ok(candidates.length>=20,candidates.length+' candidates')
  for(const q of parties)assert.ok(candidates.filter(c=>c.party===q.id).length>=3,q.name)
  for(const q of fringe)assert.ok(candidates.some(c=>c.party===q.id),q.name)
  for(const q of calls)assert.ok(sideOf(q.party),q.party)
  assert.equal(new Set(candidates.map(q=>q.nr)).size,candidates.length,'every list number once')
  assert.equal(new Set(candidates.map(q=>q.name)).size,candidates.length,'every name once')
  for(const q of candidates){
    assert.ok(q.nr>=100&&q.nr<1000,q.name)
    assert.ok(q.line&&q.look&&q.look.wear&&q.look.tint,q.name)
  }
  // Faces differ: hair, skin and clothes vary, and some candidates are cats.
  assert.ok(new Set(candidates.map(q=>q.look.hair)).size>=8&&new Set(candidates.map(q=>q.look.skin)).size>=5)
  assert.ok(candidates.filter(q=>q.look.cat).every(q=>q.party==='kass'))
  // All cells, the scribbled copies included, fit the atlas; every party of the election has a banner.
  assert.ok(cells<=cols*rows,cells+' cells');assert.equal(designs.length+designs.filter(q=>q.vandal).length,cells)
  assert.ok(designs.filter(q=>q.vandal).length>=10)
  assert.deepEqual(banners.map(q=>q.party),parties.map(q=>q.id))
  for(let i=0;i<cells;i++){const [u0,v0,u1,v1]=cellUv(i);assert.ok(u0>=0&&u1<=1&&v0>=0&&v1<=1&&u1>u0&&v1>v0,'cell '+i)}
  for(const q of banners){const [u0,v0,u1,v1]=bannerUv(q.id);assert.ok(u0>=0&&u1<=1&&v0>=0&&v1<cellUv(cols*(rows-1))[1],'banner '+q.id)}
  // The parties' own posters print the platform of the game's election.
  for(const q of calls.filter(c=>platforms[c.party]))assert.equal(q.small,platforms[q.party].text)
})

test('no real party, politician or brand on any poster or banner',()=>{
  const texts=[...sides.map(q=>q.name),...designs.flatMap(q=>[q.name,q.line,q.small||'']),...banners.flatMap(q=>[q.name,q.line])]
  for(const text of texts)assert.ok(!words.test(text),text)
  // The check knows real names when they come, also inside a slogan, and lets the made-up ones be.
  for(const s of ['Vali Kaja Kallas!','Jüri Ratas nr 1','Keskerakond','Isamaa eest','EKRE','Eesti 200','Sotsiaaldemokraatlik Erakond','Reinsalu','Kõlvart linnapeaks','Putin'])
    assert.ok(words.test(s),s)
  for(const s of ['Raivo Rattur','Rattarahva Ühendus','Läänemeri','Kõnnime kõik koos','Tõukside Liit','Kiiktool'])assert.ok(!words.test(s),s)
})

const at=(...labels)=>tagsOf(['Harju maakond','Tallinn',...labels])
const lasna=at('Lasnamäe linnaosa','Pae asum'),kesk=at('Kesklinna linnaosa','Kesklinna asum'),vana=at('Kesklinna linnaosa','Vanalinna asum')

test('no poster next to itself: two closer than 30 m never show the same candidate, whatever the order',()=>{
  const places=[lasna,kesk,vana,at('Põhja-Tallinna linnaosa','Kalamaja asum'),tagsOf(['','Tartu','','']),tagsOf(['Rapla maakond','','',''])]
  // A patchwork of districts and dense spots: lamp posts, shelters and walls a few metres apart.
  const tagsAt=(x,z)=>{const [i,j]=squareOf(x,z);return places[((Math.imul(i,73856093)^Math.imul(j,19349663))>>>0)%places.length]}
  let seed=7;const rnd=()=>(seed=Math.imul(seed,48271)%2147483647)/2147483647
  const spots=Array.from({length:3000},()=>({x:(rnd()-.5)*1200,z:(rnd()-.5)*1200}))
  const placed=assign(spots.map(s=>({...s})),tagsAt)
  assert.ok(placed.length>spots.length*.97,placed.length+' of '+spots.length+' get a poster')
  let near=0
  for(let a=0;a<placed.length;a++)for(let b=a+1;b<placed.length;b++){
    const p=placed[a],q=placed[b]
    if(Math.hypot(p.x-q.x,p.z-q.z)>=size)continue
    near++;assert.notEqual(p.design,q.design,`${p.x.toFixed(1)},${p.z.toFixed(1)} and ${q.x.toFixed(1)},${q.z.toFixed(1)}`)
  }
  assert.ok(near>1000,near+' close pairs checked')
  // The same posters in whatever order the spots come.
  const again=assign([...spots].reverse().map(s=>({...s})),tagsAt),key=s=>s.x+','+s.z
  const was=new Map(placed.map(s=>[key(s),s.cell]))
  for(const s of again)assert.equal(s.cell,was.get(key(s)))
  // Some are scribbled on, never the same as a clean copy of another candidate.
  const dirty=placed.filter(s=>s.cell!==s.design)
  assert.ok(dirty.length>placed.length*.05&&dirty.length<placed.length*.25,dirty.length+' scribbled')
  for(const s of dirty)assert.equal(designs[s.design].vandalCell,s.cell)
})

test('Lasnamäe and Kesklinn mix differently, the Old Town has its cats and fewer posters',()=>{
  const share=(tags,party)=>{
    const spots=[];for(let i=0;i<80;i++)for(let j=0;j<80;j++)spots.push({x:i*size+3,z:j*size+3})
    const placed=assign(spots,()=>tags)
    return placed.filter(s=>designs[s.design].party===party).length/placed.length
  }
  assert.ok(share(lasna,'seapraad')>share(kesk,'seapraad')*1.3)
  assert.ok(share(lasna,'parkla')>share(kesk,'parkla')*1.5)
  assert.ok(share(kesk,'tousk')>share(lasna,'tousk')*1.3)
  assert.ok(share(vana,'kass')>share(kesk,'kass')*1.5)
  assert.ok(partyMix(lasna).seapraad>partyMix(kesk).seapraad)
  assert.ok(density(lasna)>density(kesk)&&density(kesk)>density(vana),[density(lasna),density(kesk),density(vana)].join())
  // Every party shows somewhere in Tallinn's mix.
  for(const q of sides)assert.ok(share(kesk,q.id)+share(lasna,q.id)>0,q.id)
})

test('the election week: more posters every campaign day, all on Saturday and voting Sunday, fewer after the count',()=>{
  // 14 December 2026 is a Monday; noon in Tallinn is 10:00 UTC.
  const day=d=>heat(Date.UTC(2026,11,14+d,10))
  const week=[0,1,2,3,4,5].map(day)
  for(let i=1;i<week.length;i++)assert.ok(week[i]>week[i-1],week.join())
  assert.equal(week[5],1);assert.equal(day(6),1)
  const after=heat(Date.UTC(2026,11,20,20)) // Sunday 22:00, counted
  assert.ok(after<week[0],String(after))
  assert.ok(scribbled(after)>scribbled(week[2])&&scribbled(1)>scribbled(week[2]))
})

// A lamp post of the street furniture as verges.js stands it: the head 1 m towards a.
function lamp(t,x,z,a,y=0){const q=thing('lamp',x,y,z);t.things.push(q);keep(q,t.lamps,[x+Math.sin(a),y+5.13,z+Math.cos(a)]);return q}
test('a lamp post poster is strapped to the post, two-sided and facing along the street',()=>{
  const t={x:0,z:0,things:[],lamps:[]}
  for(let i=0;i<60;i++)lamp(t,-140+i*4.5,(i%7)*3,i*.37,2)
  const all=lampSpots(t,1),some=lampSpots(t,.4),none=lampSpots(t,0)
  assert.equal(all.length,60);assert.equal(none.length,0)
  assert.ok(some.length>10&&some.length<40,some.length+' of 60 at 0.4')
  for(const s of lampSpots(t,.2))assert.ok(some.some(q=>q.thing===s.thing),'more posters keep the ones there were')
  const f=formats.lamp
  for(const s of all){
    const quads=quadsOf(s),hx=Math.sin(s.a),hz=Math.cos(s.a)
    assert.equal(quads.length,2)
    assert.ok(Math.abs(quads[0].n[0]+quads[1].n[0])<1e-9&&Math.abs(quads[0].n[1]+quads[1].n[1])<1e-9,'back to back')
    for(const q of quads){
      // On the post: its middle .135 m from the axis, out of the way of the head, and above a walker's head.
      assert.ok(Math.abs(Math.hypot(q.c[0]-s.x,q.c[2]-s.z)-.135)<1e-6)
      assert.ok(Math.abs(q.n[0]*hx+q.n[1]*hz)<1e-9,'faces along the street, across the head')
      assert.ok(q.c[1]-q.h/2>=s.y+2.2&&q.c[1]+q.h/2<=s.y+3.3,'at '+(q.c[1]-s.y))
      assert.ok(Math.abs(q.r[0]*q.n[0]+q.r[1]*q.n[1])<1e-9&&q.w===f.w&&q.h===f.h)
      // The viewer's right is right: n × up points the same way as r (counter-clockwise front faces).
      assert.ok(Math.abs(q.r[0]-q.n[1])<1e-9&&Math.abs(q.r[1]+q.n[0])<1e-9)
    }
  }
  // Only lamp posts of this tile, never another thing.
  t.things.push(thing('bin',1,0,1),thing('lamp',200,0,0))
  assert.equal(lampSpots(t,1).length,60)
})

test('a bus shelter shows the poster in its side pane, both faces inside the glass',()=>{
  const t={x:0,z:0,things:[],platforms:[]}
  for(const [x,z,a,glass] of [[10,20,.4,true],[-50,30,2.2,true],[60,-70,-1.1,false]]){
    t.platforms.push({x,z,a,y:1})
    if(glass){const b=toWorld(x,z,a,0,-1.82);t.things.push(thing('shelter',b.x,1,b.z))}
  }
  const spots=shelterSpots(t,1)
  assert.equal(spots.length,2,'only stops with a shelter')
  for(const s of spots){
    const {x,z,a}=s.stop,quads=quadsOf(s)
    for(const q of quads){
      // Back in the shelter's own frame: u across, v towards the road.
      const dx=q.c[0]-x,dz=q.c[2]-z,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a)
      assert.ok(Math.abs(Math.abs(u-panel.u)-.04)<1e-6,'on the pane: '+u)
      assert.ok(v-q.w/2>=-1.75&&v+q.w/2<=-.65,'within the pane: '+v)
      const y=q.c[1]-1;assert.ok(y-q.h/2>=.45&&y+q.h/2<=2.25,'within the glass: '+y)
      assert.ok(Math.abs(q.h/q.w-1.414)<.01)
    }
  }
})

// A tile with one house: a 30 × 12 m block whose front faces a street 8 m off, and a side wall to a yard.
const inside=(b,x,z,r=0)=>{
  let s=false;const l=b.line
  for(let i=0,j=l.length-1;i<l.length;j=i++){const [a,c]=l[i],[d,e]=l[j];if((c>z)!==(e>z)&&x<(d-a)*(z-c)/(e-c)+a)s=!s}
  return s||(r>0&&distance([...l,l[0]],x,z)<r)
}
const street={line:[[-100,8],[100,8]],width:10,lanes:2}
const house=(style,more={})=>({line:[[-15,0],[15,0],[15,-12],[-15,-12]],h:15,face:{y:0,style,shop:false,...more}})
test('wall posters hang between the ground-floor windows of walls that face a street',()=>{
  const t={x:0,z:0,ways:[street],solids:[house(0)],plates:[]}
  const spots=wallSpots(t,inside,distance,[],20)
  assert.ok(spots.length>=2,spots.length+' posters')
  for(const s of spots){
    assert.ok(Math.abs(s.z-.04)<1e-9&&s.nz===1,'on the front wall, out of it towards the street: '+s.z+' '+s.nz)
    // Its width is clear of every window of the wall: windows sit in the middle of each bay.
    const width=30,bays=bayOf(width),bay=width/bays,along=s.x+15,half=bay*(glass[0]+22)/128/2
    for(let k=0;k<bays;k++){const mid=(k+.5)*bay;assert.ok(Math.abs(along-mid)>=half+s.w/2-1e-9,'over the window of bay '+k)}
    assert.ok(s.w>=formats.wall.min&&s.w<=formats.wall.w&&Math.abs(s.h/s.w-1.414)<1e-9)
    const [q]=quadsOf(s,0);assert.ok(q.c[1]-q.h/2>=1.4&&q.c[1]+q.h/2<=2.6)
  }
  for(let a=0;a<spots.length;a++)for(let b=a+1;b<spots.length;b++)assert.ok(Math.hypot(spots[a].x-spots[b].x,spots[a].z-spots[b].z)>=12)
  // The back and the sides face no street; a glass office, a shop, a church and the Old Town's houses get none.
  for(const look of [{style:4},{style:6},{style:0,shop:true},{style:16,church:true},{style:8}])
    assert.equal(wallSpots({...t,solids:[house(look.style,look)]},inside,distance,[],20).length,0,JSON.stringify(look))
  assert.equal(wallSpots({...t,solids:[{...house(0),face:undefined}]},inside,distance,[],20).length,0)
  // Not over a house number plate, not by a shop's door, and not where the street is far off.
  const plate=spots[0]
  assert.ok(!wallSpots({...t,plates:[{x:plate.x,z:0,w:.8}]},inside,distance,[],20).some(s=>Math.abs(s.x-plate.x)<.1))
  assert.equal(wallSpots(t,inside,distance,[[0,1]],20).filter(s=>Math.abs(s.x)<9).length,0)
  assert.equal(wallSpots({...t,ways:[{...street,line:[[-100,30],[100,30]]}]},inside,distance,[],20).length,0)
  // Narrow piers between wide windows (the panel blocks of Lasnamäe) get a smaller poster or none.
  assert.ok(piers(30,5).every(p=>p.clear<piers(30,0)[0].clear))
  assert.equal(wallSpots(t,inside,distance,[],1).length,1,'at most as many as asked')
})

test('a banner across a main street, on two poles on the verges clear of the carriageway',()=>{
  const big={line:[[-120,0],[120,0]],width:12,lanes:4},t={x:0,z:0,ways:[big],rails:[]}
  const [b]=bannerSpots(t,()=>true,distance,main)
  assert.ok(b,'a banner')
  for(const e of b.ends)assert.ok(distance(big.line,e.x,e.z)>big.width/2+2+1.35,'pole off the carriageway and its shoulder')
  assert.ok(b.span>formats.banner.w+2)
  const quads=quadsOf(b,0)
  for(const q of quads){assert.ok(q.c[1]-q.h/2>=5,'over a truck');assert.ok(Math.abs(q.n[0])>.99,'faces along the street')}
  // Not over a side street, a tram line or a small street, nor where the verge is taken.
  const side={line:[[0,-50],[0,50]],width:6}
  for(let x=-90;x<=90;x+=15){const [c]=bannerSpots({...t,ways:[big,{...side,line:side.line.map(([u,v])=>[u+x,v])}]},()=>true,distance,main);assert.ok(c&&Math.abs(c.x-x)>=side.width/2+b.span/2,'over the side street at '+x)}
  // Nor where the street bends.
  assert.equal(bannerSpots({...t,ways:[{...big,line:Array.from({length:49},(_,i)=>[-120+i*5,((i%2)*2-1)*.8])}]},()=>true,distance,main).length,0)
  assert.equal(bannerSpots({...t,rails:[[[-100,3],[100,3]]]},()=>true,distance,main).length,0)
  assert.equal(bannerSpots({...t,ways:[{...big,width:6,lanes:2}]},()=>true,distance,main).length,0)
  assert.equal(bannerSpots(t,()=>false,distance,main).length,0)
})
