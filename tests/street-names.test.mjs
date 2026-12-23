// B1763: the street names on the houses and at the junctions (public/street-name-rules.js, house-signs.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {textWidth,sizeOf,kindsFor,frontsOf,cornerOf,cornerWall,spotOn,wishes,SPOT,LOOK,WALL,POST,PICTURE,pack,keyOf,namable,junctionsOf,unnamed,cornersOf,boardsAt,byCrossing} from '../public/street-name-rules.js'
import {houseSigns,painted} from '../public/house-signs.js'
import {safePost} from '../public/addresses.js'
import {finish} from '../public/build-steps.js'
import {network} from '../public/traffic.js'
import {distance,inside} from '../public/shapes.js'
import {keepClear} from '../public/utility-rules.js'

const house=[[0,0],[20,0],[20,10],[0,10],[0,0]]
const pikk={name:'Pikk',width:7,line:[[-100,-9],[100,-9]]},lai={name:'Lai',width:7,line:[[29,-100],[29,100]]}
const clear=(rects,s,u,y)=>!rects.some(r=>r[0]<u+s.w/2&&r[1]>u-s.w/2&&r[2]<y+s.h/2&&r[3]>y-s.h/2)

test('a sign is as wide as its words: long names and Estonian letters fit, the number alone is small',()=>{
  for(const name of ['Vana-Kalamaja','Rahvusraamatukogu','Tööstuse','Õismäe tee','Šoti žürii'])for(const kind of ['stack','line','name','post']){
    const s=sizeOf(kind,name,'16/2')
    for(const r of s.rows)assert.ok(textWidth(r.t)*r.em<=s.w-.1||s.w===LOOK.most,name+' '+kind)
  }
  assert.ok(sizeOf('stack','Rahvusraamatukogu','2').w<LOOK.most,'the longest stands whole over its number')
  assert.ok(textWidth('Õ')>textWidth('õ')&&textWidth('W')>textWidth('i'))
  assert.deepEqual([sizeOf('number','Pikk','5').w,sizeOf('number','Pikk','5').h],[.44,.44])
  assert.ok(sizeOf('number','Pikk','16/2').w<.8)
})
test('what a house shows is its own and always the same: name and number, or the number alone; a corner has the name',()=>{
  const all=Array.from({length:400},(_,i)=>kindsFor(i*13.7,i*7.1)[0]),n=k=>all.filter(q=>q===k).length
  assert.deepEqual(kindsFor(12.5,8),kindsFor(12.5,8))
  assert.ok(n('number')>120&&n('number')<240&&n('stack')>70&&n('line')>50)
  for(let i=0;i<50;i++)assert.notEqual(kindsFor(i*13.7,i*7.1,true)[0],'number')
})
test('the wall is the one by the house\'s own street, not one against a neighbour; its corner is the end by another street',()=>{
  const [w]=frontsOf(house,'Pikk',[lai,pikk])
  assert.equal(w.nz,-1);assert.equal(frontsOf(house,'Lai',[lai,pikk])[0].nx,1)
  assert.notEqual(frontsOf(house,'Pikk',[lai,pikk],(x,z)=>z>0)[0]?.nz,-1)
  assert.equal(frontsOf(house,'Mere',[lai,pikk])[0].nz,-1,'a street not on the map: the nearest one')
  assert.deepEqual(cornerOf(w,'Pikk',[lai,pikk]),{end:w.b[0]===20?1:0,street:'Lai'})
  assert.equal(cornerOf(w,'Pikk',[pikk,{...lai,line:[[60,-100],[60,100]]}]),null,'too far for a corner')
  assert.deepEqual(cornerWall(house,'Pikk',[lai,pikk]),{x:10,z:0,end:w.b[0]===20?1:0})
})
test('the spot: some 2.7 m over the street, clear of all that is on the wall, near where it is wished for, or none',()=>{
  const s=sizeOf('stack','Juhkentali','16/2')
  let p=spotOn([],20,s,{want:.8})
  assert.equal(p.y,SPOT.ideal);assert.ok(Math.abs(p.u-.8)<.01)
  // The ground floor's windows of a plastered house and the next floor's: beside or over them.
  for(const strip of [0,1,2,3,8,10,17,18,20,24,25])for(const len of [6,9,14,24]){
    const rects=keepClear(len,{storeys:[0,1].map(j=>({low:j*3.35,high:j*3.35+3.35,strip,bays:Math.round(len/3.3)})),plate:false})
    for(const kind of ['stack','line','number']){
      const q=sizeOf(kind,'Vana-Kalamaja','5')
      p=spotOn(rects,len,q,{want:1})
      if(p)assert.ok(clear(rects,q,p.u,p.y)&&p.y-q.h/2>=SPOT.low-.01&&p.y+q.h/2<=SPOT.high+.01&&p.u-q.w/2>=SPOT.edge-.01,strip+' '+len)
      if(kind==='number')assert.ok(p,'the number fits on strip '+strip+' of '+len+' m')
    }
  }
  assert.equal(spotOn([[0,20,-1,9]],20,s,{want:1}),null);assert.equal(spotOn([],.8,s,{want:.4}),null)
  assert.equal(spotOn([[0,9,-1,9]],20,s,{want:1}),null,'not at the far end of the wall')
  assert.equal(spotOn([],20,s,{want:1,ground:-1}).y,1.7,'on a slope by the street\'s ground, not the house\'s foot')
  assert.ok(spotOn([],20,s,{want:1,top:2.7}).y+s.h/2<=2.6+1e-6,'under a low house\'s eaves')
  assert.ok(wishes(20,1,{corner:1})[0]>19&&wishes(20,1,{corner:0})[0]<1)
})
test('painted: the glass of a wall drawn without frames; the office and the school leave their bands',()=>{
  const look={ground:4,upper:4,floors:5,rise:3.5,shop:false}
  const s=sizeOf('line','Liivalaia','33'),p=spotOn(painted(20,look),20,s,{want:1})
  assert.ok(p&&clear(painted(20,look),s,p.u,p.y))
  const shop=painted(20,{...look,ground:0,upper:1,shop:true}),q=spotOn(shop,20,sizeOf('number','','5'),{want:1})
  assert.ok(q&&clear(shop,sizeOf('number','','5'),q.u,q.y));assert.deepEqual(painted(20,null),[])
})

// One tile with houses along Pikk and a corner by Lai.
const kitsOf=(rects=[])=>({onWall:()=>rects,entrances:[],ways:[]})
function tile(numbered,more={}){
  const box=line=>({line,h:9,minX:Math.min(...line.map(p=>p[0])),maxX:Math.max(...line.map(p=>p[0])),minZ:Math.min(...line.map(p=>p[1])),maxZ:Math.max(...line.map(p=>p[1]))})
  const t={x:0,z:0,ways:[pikk,lai],reach:[],solids:numbered.map(q=>box(q.line)),plates:[],places:[],keep:[],kits:kitsOf(),height:()=>0,numbered,...more}
  finish(houseSigns(t));return t.plates
}
const row=(line,street='Pikk',number='5',more={})=>({line,address:[(line[0][0]+line[2][0])/2,5,street,number,'house',''],y:0,top:9,look:{ground:1,upper:1,floors:2,rise:3.35,shop:false},...more})
test('a house gets one address sign, a corner house the other street\'s name round the corner too, none a second on a wall',()=>{
  const far=[[-60,0],[-40,0],[-40,10],[-60,10],[-60,0]]
  const one=tile([row(far)]);assert.equal(one.length,1);assert.equal(one[0].nz,-1);assert.ok(one[0].z<0&&one[0].z>-.1)
  const two=tile([row(house)])
  assert.equal(two.length,2);assert.equal(two[0].street,'Pikk');assert.match(two[0].text,/Pikk 5/);assert.equal(two[1].text,'Lai')
  assert.ok(Math.abs(two[0].nx*two[1].nx+two[0].nz*two[1].nz)<.1);assert.ok(two[0].x>12&&two[1].z<5,'both by the corner')
  assert.equal(tile([row(far),row(far.map(p=>[...p]))]).length,1,'two outlines over each other')
  assert.deepEqual(tile([row(house)]),two,'the same every time')
})
test('a sign keeps off a neighbour, a passage and the game\'s doors; a wall with no room leaves the house without',()=>{
  const q=row(house)
  const p=tile([q],{places:[{x:17,z:1,door:[17,0]}]}).find(s=>s.nz===-1)
  assert.ok(!p||Math.abs(p.x-17)>2)
  const g=tile([{...q,gaps:[{line:[[16,-5],[16,15]],half:3}]}]).find(s=>s.nz===-1)
  assert.ok(!g||Math.abs(g.x-16)>3)
  assert.equal(tile([q],{kits:kitsOf([[-1,99,-9,99]])}).length,0)
})

const cross=[{name:'Pikk',width:7,line:[[-100,0],[0,0],[100,0]]},{name:'Lai',width:6,line:[[0,-100],[0,0],[0,100]]}]
test('junctions: named streets only; no slip road, motorway, path or road between towns; two carriageways are one',()=>{
  const [j,...rest]=junctionsOf(network(cross))
  assert.ok(j&&!rest.length);assert.deepEqual([j.x,j.z],[0,0]);assert.deepEqual([...j.names].sort(),['Lai','Pikk'])
  for(const more of [{limits:[[0,90,90]]},{link:true},{name:''},{width:2}])assert.equal(junctionsOf(network([cross[0],{...cross[1],...more}])).length,0,JSON.stringify(more))
  assert.ok(!namable({name:'Tallinn–Narva',width:8})&&!namable({name:'Lai',width:8,bridge:true})&&namable({name:'Vana-Kalamaja',width:7}))
  const twin=[cross[0],{...cross[0],line:[[-100,14],[0,14],[100,14]]},{...cross[1],line:[[0,-100],[0,0],[0,14],[0,100]]}]
  assert.equal(junctionsOf(network(twin)).length,1)
  assert.deepEqual(unnamed(j,[{x:8,z:8,street:'Pikk'},{x:90,z:0,street:'Lai'}]),['Lai'])
})
test('a junction\'s post stands on the verge in a corner, its boards along their streets and over no carriageway',()=>{
  for(const ways of [cross,[cross[0],{name:'Lai',width:6,line:[[0,0],[40,90]]}],[cross[0],{name:'Lai',width:6,line:[[0,0],[0,100]]}]]){
    const [j]=junctionsOf(network(ways)),t={x:0,z:0,solids:[],rails:[],ways:ways.map(w=>({...w,line:w.line}))}
    // safePost keeps the middle of the city free: the same junction further out.
    const at=60,moved=ways.map(w=>({...w,line:w.line.map(([x,z])=>[x+at,z+at])}))
    const spot=cornersOf(j).find(p=>safePost({...t,ways:moved},p.x+at,p.z+at,()=>false,distance,null,POST.verge))
    assert.ok(spot)
    for(const w of ways)assert.ok(distance(w.line,spot.x,spot.z)>w.width/2+1)
    const boards=boardsAt(j,spot)
    assert.deepEqual(boards.map(b=>b.text).sort(),['Lai','Pikk'])
    for(const b of boards){
      const w=ways.find(w=>w.name===b.text),n=w.line.length-1,dx=w.line[n][0]-w.line[0][0],dz=w.line[n][1]-w.line[0][1]
      assert.ok(Math.abs(b.nx*dx+b.nz*dz)/Math.hypot(dx,dz)<.01,'turned along its street')
      for(const k of [-1,1])for(const w of ways)assert.ok(distance(w.line,b.x+b.nz*b.w/2*k,b.z-b.nx*b.w/2*k)>w.width/2)
    }
    assert.ok(Math.abs(boards[0].y-boards[1].y)>=(boards[0].h+boards[1].h)/2,'one over the other')
    assert.ok(Math.min(...boards.map(b=>b.y-b.h/2))>2)
  }
})
test('no post before a crossing; past it there is room',()=>{
  const walks=[{x:20,z:0,dx:1,dz:0,hw:3.5}]
  assert.ok(byCrossing(walks,20,5)&&byCrossing(walks,21.5,-5)&&!byCrossing(walks,24,5)&&!byCrossing(walks,20,12)&&!byCrossing(undefined,0,0))
})
test('the picture has each different sign once, none over another, all inside it',()=>{
  const signs=['Pikk','Lai','Rahvusraamatukogu','Vana-Kalamaja'].flatMap(n=>['5','7a','16/2'].flatMap(k=>['stack','line','number','name','post'].map(kind=>sizeOf(kind,n,k))))
  const {at,w,h}=pack(signs),list=[...at.values()]
  assert.equal(list.length,new Set(signs.map(keyOf)).size);assert.equal(at.get('number|5').s.kind,'number');assert.ok(list.length<signs.length)
  for(const [i,a] of list.entries()){
    assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=w&&a.y+a.h<=h);assert.ok(Math.abs(a.w/a.h-a.s.w/a.s.h)<.08*a.s.w/a.s.h)
    for(const b of list.slice(i+1))assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y)
  }
  assert.ok(PICTURE.px>=150)
})
