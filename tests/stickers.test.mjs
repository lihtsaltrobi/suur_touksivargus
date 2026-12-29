// B1027: stickers on the rear window and the bumper of some private cars, the same on every client.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle,models} from '../public/art.js'
import {bodyShape,styles} from '../public/parked-cars.js'
import {stickers,sizes,cells,layout,unit,columns,rows,uvOf,textArea,share,stickersOf,carKey,fadeAt,kindsOf,rearView,spotOn,MOVING,WHITE} from '../public/stickers-rules.js'
import {GLASS} from '../public/car-shine-rules.js'
import {parties} from '../public/parody-names.js'
import {words} from './helpers/real-names.mjs'

const ids=n=>Array.from({length:n},(_,i)=>[300*(i%37)-5400,300*(i%23)+600,i].join(','))
test('a car has the same stickers for everybody and keeps them when it is taken',()=>{
  for(const id of ids(400)){
    assert.deepEqual(stickersOf(id,'Car'),stickersOf(id,'Car'))
    assert.deepEqual(stickersOf('traffic:'+id,'Car'),stickersOf(id,'Car'))
  }
  assert.equal(carKey('traffic:1,2,3'),'1,2,3')
  // Different cars differ.
  const seen=new Set(ids(400).map(id=>JSON.stringify(stickersOf(id,'Estate'))))
  assert.ok(seen.size>30,String(seen.size))
})
test('about a third of private cars carry stickers, no supercars, no police, MUPO, taxi or bus',()=>{
  const all=ids(20000),rate=(type,flags)=>all.filter(id=>stickersOf(id,type,flags).length).length/all.length
  for(const [type,s] of Object.entries(share))assert.ok(Math.abs(rate(type)-s)<.02,type+' '+rate(type))
  for(const type of ['Car','Estate','SUV'])assert.ok(rate(type)>=.25&&rate(type)<=.35,type)
  assert.equal(rate('Sport'),0) // B1884: the supercar has no window for one
  for(const flags of [{police:true},{mupo:true},{taxi:true}])assert.equal(rate('Car',flags),0)
  for(const type of ['Bus','Van','Truck','Moto','Bolt','Bike','FireEngine'])assert.equal(rate(type),0,type)
  assert.deepEqual(stickersOf('','Car'),[]);assert.deepEqual(stickersOf(null,'Car'),[])
})
test('every sticker turns up, Maksud sõidavad Lätti most often, and a second one is never the same',()=>{
  const count=new Map(),all=ids(30000)
  let two=0,stickered=0
  for(const id of all){
    const list=stickersOf(id,'Car')
    if(!list.length)continue
    stickered++
    if(list.length>1){two++;assert.notEqual(list[0].sticker,list[1].sticker)}
    assert.ok(list.length<=2)
    for(const s of list){
      count.set(s.sticker,(count.get(s.sticker)||0)+1)
      const q=stickers[s.sticker]
      assert.ok(['glass','bumper'].includes(s.place)&&['left','right'].includes(s.side))
      if(q.place!=='any')assert.equal(s.place,q.place,q.id)
    }
    if(list.length>1&&list[0].place===list[1].place)assert.notEqual(list[0].side,list[1].side)
  }
  assert.equal(count.size,stickers.length)
  const top=[...count].sort((a,b)=>b[1]-a[1])[0][0]
  assert.equal(stickers[top].id,'lati')
  assert.ok(two/stickered>.18&&two/stickered<.34,String(two/stickered))
})
test('the stickers are Estonian, friendly and made up: the game parties, no real names, brands or radios',()=>{
  assert.ok(stickers.length>=16&&stickers.length<=24,String(stickers.length))
  assert.equal(new Set(stickers.map(q=>q.id)).size,stickers.length)
  const texts=stickers.flatMap(q=>q.lines),all=texts.join(' ')
  assert.match(all,/MAKSUD SÕIDAVAD LÄTTI/)
  // Each of the game's four parties has its own; the cat party's winks instead of naming itself.
  for(const {id,name} of parties){
    assert.ok(stickers.some(q=>q.party===id),id)
    if(id!=='kass')assert.ok(stickers.some(q=>q.party===id&&q.lines.join(' ').includes(name)),name)
  }
  for(const text of texts)assert.ok(!words.test(text),text)
  // Real stations and bands, and nothing against any people.
  for(const bad of [/Kuku/i,/Vikerraadio/i,/Sky ?Plus/i,/Power ?Hit/i,/Star ?FM/i,/Retro ?FM/i,/Elmar/i,/Raadio 2\b/i,/Aafrika/i,/neeg/i,/tibla/i,/venel/i,/mustlas/i,/pagulas/i])
    assert.ok(!bad.test(all),String(bad))
  assert.match(all,/[õäöü]/i)
})
test('the atlas holds every sticker in its own cell of the right shape, with words big enough to read',()=>{
  assert.equal(columns*unit,1024);assert.equal(rows*unit,512)
  assert.deepEqual(layout(),cells)
  cells.forEach((a,i)=>{
    const q=stickers[i],[cw,ch]=sizes[q.size].cells,[w,h]=sizes[q.size].metres
    assert.ok(a&&a.x>=0&&a.y>=0&&a.x+a.w<=1024&&a.y+a.h<=512,q.id)
    assert.equal(a.w,cw*unit);assert.equal(a.h,ch*unit)
    assert.ok(Math.abs(a.w/a.h-w/h)<.05,q.id+' keeps its shape on the car')
    for(const b of cells.slice(i+1))assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,q.id+' overlaps')
    const [u0,v0,u1,v1]=uvOf(a);assert.ok(u0<u1&&v0<v1&&u0>0&&v1<1)
    // A bold letter is about .6 of its height wide; every line gets at least 13 px (a 2 cm letter on the car).
    const [,,tw,th]=textArea(q)
    for(const line of q.lines){
      const px=Math.min(th/q.lines.length*.86,tw/(line.length*.6))
      assert.ok(px>=13,q.id+': '+line+' '+px.toFixed(1))
    }
  })
})
test('a sticker fades out from 30 m and is gone by 40 m',()=>{
  assert.equal(fadeAt(5),1);assert.equal(fadeAt(30),1);assert.equal(fadeAt(40),0);assert.equal(fadeAt(80),0)
  assert.ok(fadeAt(35)>0&&fadeAt(35)<1)
})
// The baked body of a model and its back as seen from behind.
const viewOf=geo=>rearView(geo.attributes.position.array,kindsOf(geo.attributes.color.array,geo.userData.pieces))
function driven(type){
  let body=null
  const o=vehicle(new T.Group(),type,0x1f5fd6),known=new Set(models.values())
  o.traverse(m=>{if(!body&&m.isMesh&&known.has(m.geometry))body=m})
  return body.geometry
}
// Between the chrome bumper, the lamps and the plate of these no strip fits on the tail (B2130): it goes on the window (stickers.js).
const narrow=['Kopikas','Volang','Hirv','Saabas'],onlyParked=['Car','Coupe','Laada','Moskiito']
test('every private body has room on its rear window, and the standing ones on the bumper too',()=>{
  for(const type of Object.keys(share))for(const [name,geo] of [['driven',driven(type)],['standing',bodyShape(type)]]){
    const view=viewOf(geo)
    for(const size of Object.keys(sizes))for(const side of ['left','right']){
      const [w,h]=sizes[size].metres,s=spotOn(view,w,h,'glass',side),label=[name,type,size,side].join(' ')
      assert.ok(s,label)
      // Low on the back half, facing back, on its own side (a little over the middle at most), on glass.
      assert.ok(s.c[2]>.5&&s.n[2]>.3&&Math.abs(s.n[0])<.2,label)
      assert.ok(side==='left'?s.c[0]<=0:s.c[0]>=0,label)
      const k=Math.round((s.c[1]-view.y0)/view.step)*view.nx+Math.round((s.c[0]-view.x0)/view.step)
      assert.equal(view.kind[k],GLASS,label)
      // The basis is square and right-handed: right, up, out.
      const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
      assert.ok(Math.abs(dot(s.r,s.u))<1e-6&&Math.abs(dot(s.r,s.n))<1e-6&&s.u[1]>0&&s.r[0]>0,label)
    }
    if(!narrow.includes(type)&&(name==='standing'||!onlyParked.includes(type))){
      const [w,h]=sizes.strip.metres
      for(const side of ['left','right'])assert.ok(spotOn(view,w,h,'bumper',side),[name,type,'bumper',side].join(' '))
    }
  }
  assert.deepEqual([...styles].sort(),['Sport',...Object.keys(share)].sort())
})
test('nothing fits where the back is not flat or not the right surface',()=>{
  // One flat plate of glass 0.6 × 0.3 m facing back: a strip fits, a band only barely, a bigger one not at all.
  const pane=(x0,x1,y0,y1,z)=>[x0,y0,z,x1,y0,z,x1,y1,z,x0,y0,z,x1,y1,z,x0,y1,z]
  const pos=new Float32Array(pane(-.3,.3,1,1.3,2)),view=rearView(pos,new Int8Array([GLASS,GLASS]))
  assert.ok(spotOn(view,.2,.1,'glass','left'))
  assert.equal(spotOn(view,.2,.1,'bumper','left'),null,'glass is no bumper')
  assert.equal(spotOn(view,.5,.4,'glass','left'),null)
  // A step of 5 cm across the middle of a bumper: a sticker does not bridge it.
  const step=new Float32Array([...pane(-.8,0,.4,.7,2),...pane(0,.8,.4,.7,2.05)]),kinds=new Int8Array(4).fill(4),v=rearView(step,kinds)
  const s=spotOn(v,.4,.1,'bumper','left')
  assert.ok(s&&s.c[0]+.2<=0,'left of the step')
  assert.ok(!spotOn(v,.9,.1,'bumper','left'))
  // A piece that moves on its own close by (a wheel, a wiper, a spare wheel) hides what is behind it and takes none.
  const moving=kindsOf(new Float32Array(36).fill(8.5),[{from:6,count:6}])
  assert.deepEqual([...moving],[4,4,MOVING,MOVING])
  // B2130: nor does a sticker cover the number plate, told by its light colour; dark plastic takes one.
  assert.deepEqual([...kindsOf(new Float32Array(18).fill(.9))],[WHITE,WHITE])
  assert.deepEqual([...kindsOf(new Float32Array(18).fill(.1))],[0,0])
  const covered=rearView(new Float32Array([...pane(-.8,.8,.4,.7,2),...pane(-.8,.8,.4,.7,2.1)]),moving)
  assert.equal(spotOn(covered,.4,.1,'bumper','left'),null)
})
test('B1982: the places are the same when looked for in steps, and no step looks through much of a body',async()=>{
  const pane=(x0,x1,y0,y1,z)=>[x0,y0,z,x1,y0,z,x1,y1,z,x0,y0,z,x1,y1,z,x0,y1,z]
  const {viewing,spotting}=await import('../public/stickers-rules.js'),pos=new Float32Array([...pane(-.8,0,.4,.7,2),...pane(0,.8,.4,.7,2)]),long=new Float32Array(Array.from({length:40},()=>[...pos]).flat()),kinds=new Int8Array(160).fill(4)
  const steps=job=>{let n=0;for(;;){const {done,value}=job.next();if(done)return [value,n];n++}}
  const [view,n]=steps(viewing(long,kinds));assert.deepEqual(view,rearView(long,kinds));assert.equal(n,5)
  const [spot,m]=steps(spotting(view,.4,.1,'bumper','left'));assert.deepEqual(spot,spotOn(view,.4,.1,'bumper','left'));assert.ok(spot&&m>=1)
  assert.ok(steps(spotting(view,3,3,'bumper','left'))[1]>10,'one row at a time')
})
