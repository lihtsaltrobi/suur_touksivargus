// B1561: Lapitalu, the plot farm in Kiili vald: where it stands, its layout, the growth stages and yield by watering,
// the plot sets one per identity, the server store and message handler, and the pantry crops.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inverse} from '../public/projection.js'
import {minute,crops,wetFor,stages,beds,fieldBeds,sets,lapse,site,middle,world,local,glass,bedAt,postAt,signAt,kindOf,bedNear,postNear,
  freshSet,reviveSet,ripe,stageOf,progress,dry,wetShare,yieldOf,till,sow,water,harvest,next,free,setOf,claim,release,status,label,reach}
  from '../public/farm-rules.js'
import {ingredients,recipes} from '../public/bake-rules.js'
import {paddock,barn,stall} from '../public/farm-animals-rules.js'
import {farmStore} from '../server/farm.mjs'
import {farm as handler,farmAll} from '../server/msg/farm.mjs'

// The houses and tracks round the farmyard (rural tiles 21…23, 46…48): the big barn complex to the north, the sheds to
// the east and west, the house to the south-east; the farm track round the yard.
const houses=[[[6685.2,13848.5],[6619.9,13868.3],[6623.5,13879.4],[6688.2,13859.6],[6692.3,13872.9],[6631,13891.5],[6638.2,13914.8],[6700,13895.1],[6707.7,13919.5],[6644.7,13939.3],[6647.7,13947],[6641.4,13949.3],[6638.5,13940.5],[6627.1,13943.9],[6625.4,13938.4],[6610,13943],[6607.7,13935.3],[6621.9,13931.8],[6614.7,13908.4],[6610.2,13909.6],[6603.1,13887.4],[6609.3,13885.1],[6606.4,13877.4],[6609.8,13876.2],[6608.6,13871.8],[6615.4,13869.4],[6609.5,13851.7],[6615.1,13850.5],[6679.8,13830.8],[6685.2,13848.5]],[[6726.3,13950.5],[6708.7,13955.2],[6706.4,13949.6],[6724,13943.8],[6726.3,13950.5]],[[6730.7,13979.4],[6723.3,13981.7],[6721.5,13976.2],[6719.8,13976.2],[6718,13970.6],[6720.3,13969.5],[6717.9,13961.7],[6725.3,13959.4],[6730.7,13979.4]],[[6598.9,13959.9],[6572.2,13969.1],[6560.3,13931.4],[6587,13923.3],[6598.9,13959.9]],[[6700.8,14006.5],[6724.2,14007.3],[6723.7,14014],[6718,14014.1],[6718.1,14017.4],[6700.4,14016.5],[6700.8,14006.5]]]
const ways=[{"width":4,"name":"","line":[[6689.1,13840.7],[6710.9,13901.7],[6713.9,13916.1],[6708.4,13927.3],[6685.8,13944.3],[6652.4,13960.3],[6625.1,13966.3],[6617.7,13963],[6610.7,13953.1],[6602.4,13927.5],[6594,13894.2],[6596.2,13886.4],[6601.9,13881.9],[6602.4,13877.4],[6596.5,13863],[6587.8,13848.6]]},{"width":4,"name":"","line":[[6689.1,13840.7],[6710.9,13901.7],[6713.9,13916.1],[6708.4,13927.3],[6685.8,13944.3],[6652.4,13960.3],[6625.1,13966.3],[6617.7,13963],[6610.7,13953.1],[6602.4,13927.5],[6594,13894.2],[6596.2,13886.4],[6601.9,13881.9],[6602.4,13877.4],[6596.5,13863],[6587.8,13848.6]]},{"width":7,"name":"Sepamäe tee","line":[[6578,14021.4],[6586.6,14026.9],[6594.6,14027.9],[6612.2,14024.3],[6631.6,14024.1],[6675.5,14030.2],[6743.9,14036]]}]
const M=n=>n*minute,D=n=>M(n*1440)
const segd=(px,pz,[ax,az],[bx,bz])=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=Math.max(0,Math.min(1,l?((px-ax)*dx+(pz-az)*dz)/l:0));return Math.hypot(px-ax-t*dx,pz-az-t*dz)}
const lined=(x,z,line)=>{let m=1e9;for(let k=1;k<line.length;k++)m=Math.min(m,segd(x,z,line[k-1],line[k]));return m}
const within=(x,z,ring)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,zi]=ring[i],[xj,zj]=ring[j];if(zi>z!==zj>z&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
// Every corner of every bed, post, sign and the glasshouse, in world metres.
function corners(){
  const out=[]
  const rect=(x,z,w,d)=>{for(const u of [-1,1])for(const v of [-1,1])out.push(world(x+u*w/2,z+v*d/2))}
  for(let i=0;i<sets;i++){for(let k=0;k<beds;k++){const b=bedAt(i,k);rect(b.x,b.z,b.w,b.d)}const q=postAt(i);rect(q.x,q.z,.2,.2)}
  rect((glass.x0+glass.x1)/2,(glass.z0+glass.z1)/2,glass.x1-glass.x0,glass.z1-glass.z0)
  rect(signAt.x,signAt.z,2.4,.2)
  // B1562: the paddock, the barn and the Loomaturg stall.
  for(const r of [paddock,barn])rect((r.x0+r.x1)/2,(r.z0+r.z1)/2,r.x1-r.x0,r.z1-r.z0)
  rect(stall.x,stall.z,stall.d,stall.w)
  return out
}

test('B1561 Lapitalu stands on the open farmyard in Kiili vald, Harju county, clear of the houses and tracks',()=>{
  const [lon,lat]=inverse(middle.x,middle.z)
  assert.ok(Math.abs(lon-site.lon)<1e-5&&Math.abs(lat-site.lat)<1e-5)
  assert.ok(lat>59.28&&lat<59.34&&lon>24.8&&lon<24.9,'Kiili vald, south of Tallinn')
  const km=Math.hypot(middle.x,middle.z)/1000
  assert.ok(km>10&&km<20,'out in the country, '+km.toFixed(1)+' km from the centre')
  for(const q of corners()){
    for(const h of houses){assert.ok(!within(q.x,q.z,h));assert.ok(lined(q.x,q.z,h)>25,'a house '+lined(q.x,q.z,h).toFixed(1)+' m away')}
    for(const r of ways)assert.ok(lined(q.x,q.z,r.line)-r.width/2>15,'a track '+(lined(q.x,q.z,r.line)-r.width/2).toFixed(1)+' m away')
    assert.ok(Math.hypot(q.x-middle.x,q.z-middle.z)<24,'inside the cleared ground')
    assert.ok(Math.hypot(q.x-middle.x,q.z-middle.z)<reach-5,'within the server\'s reach')
  }
})

test('B1561 the layout: field beds in four sets, two bench spots each in the glasshouse, nothing overlaps',()=>{
  const rects=[]
  for(let i=0;i<sets;i++)for(let k=0;k<beds;k++){
    const b=bedAt(i,k)
    assert.equal(b.glass,kindOf(k)==='glass')
    if(b.glass){
      assert.ok(b.x-b.w/2>glass.x0&&b.x+b.w/2<glass.x1&&b.z-b.d/2>glass.z0&&b.z+b.d/2<glass.z1,'on a bench inside the glass')
      assert.ok(Math.abs(b.stand.z)<Math.abs(b.z),'the stand spot is in the aisle')
    }else assert.ok(b.x+b.w/2<glass.x0,'field beds west of the glasshouse')
    for(const o of rects)assert.ok(Math.abs(o.x-b.x)>=(o.w+b.w)/2||Math.abs(o.z-b.z)>=(o.d+b.d)/2,'beds '+i+'/'+k+' overlap')
    rects.push(b)
    assert.deepEqual(bedNear(b.glass?b.stand:{x:b.x,z:b.z}),[i,k])
  }
  for(let i=0;i<sets;i++)assert.equal(postNear(postAt(i)),i)
  assert.equal(bedNear({x:-30,z:0}),null);assert.equal(postNear({x:0,z:-20}),-1)
  assert.deepEqual(local(world(3,-2)),{x:3,z:-2})
})

test('B1561 crops: field ones outdoors, glass ones in the glasshouse, potatoes about two city days',()=>{
  assert.deepEqual(Object.keys(crops).filter(k=>crops[k].where==='field'),['kartul','porgand','kapsas'])
  assert.deepEqual(Object.keys(crops).filter(k=>crops[k].where==='glass'),['tomat','kurk'])
  assert.equal(crops.kartul.grow,2*1440)
  for(const c of Object.values(crops))assert.ok(c.grow>=1440&&c.grow<=3*1440&&c.full>=3)
  assert.equal(D(2),2*45*60e3,'two city days are 90 real minutes')
})

test('B1561 a bed is dug, sown, grows in visible stages on the clock and is harvested; the wrong crop is refused',()=>{
  const s=freshSet()
  assert.ok(!sow(s,0,'kartul',0),'grass is dug up first')
  assert.ok(till(s,0));assert.ok(!till(s,0))
  assert.ok(!sow(s,0,'tomat',0),'no tomatoes in the field');assert.ok(!sow(s,3,'kartul',0),'a glass bed is loosened first')
  assert.ok(till(s,3));assert.ok(!sow(s,3,'kartul',0),'no potatoes on the bench');assert.ok(sow(s,3,'kurk',0))
  assert.ok(sow(s,0,'kartul',0));assert.ok(!sow(s,0,'porgand',0),'already sown')
  const q=s.beds[0],g=crops.kartul.grow
  assert.equal(stageOf(q,0),0);assert.equal(stages[stageOf(q,0)],'külvatud')
  assert.equal(stageOf(q,M(g*.3)),1);assert.equal(stageOf(q,M(g*.6)),2);assert.equal(stageOf(q,M(g*.9)),3)
  assert.ok(!ripe(q,M(g)-1));assert.ok(ripe(q,M(g)));assert.equal(stageOf(q,M(g)),4)
  assert.equal(harvest(s,0,M(g)-1),null,'not before it is ripe')
  assert.equal(next(q,0,M(g)),'harvest')
  const got=harvest(s,0,M(g))
  assert.deepEqual(Object.keys(got).sort(),['crop','k','n']);assert.equal(got.crop,'kartulid')
  assert.equal(s.beds[0],null,'back to grass, dug again next time')
  assert.equal(next(null,0,0),'till');assert.equal(label(3,'till'),'Kobesta');assert.equal(label(0,'till'),'Kaeva üles')
})

test('B1561 watering only sets the yield: never watered still gives some, forgetting destroys nothing',()=>{
  const g=crops.kartul.grow,full=crops.kartul.full
  const dryBed=freshSet();till(dryBed,0);sow(dryBed,0,'kartul',0)
  assert.ok(dry(dryBed.beds[0],0),'sown dry')
  assert.equal(wetShare(dryBed.beds[0],M(g)),0)
  assert.equal(yieldOf(dryBed.beds[0],M(g)),Math.round(full*.3))
  // Left alone for weeks: still ripe, still there, same small crop.
  assert.ok(ripe(dryBed.beds[0],D(60)));assert.equal(harvest(dryBed,0,D(60)).n,Math.round(full*.3))
  // Watered every time it may be: the full crop.
  const wet=freshSet();till(wet,0);sow(wet,0,'kartul',0)
  for(let t=0;t<g;t+=wetFor.field/2)assert.ok(water(wet,0,M(t)),'water at '+t)
  assert.equal(wetShare(wet.beds[0],M(g)),1)
  assert.equal(harvest(wet,0,M(g)).n,full)
  // Watered once: in between.
  const once=freshSet();till(once,0);sow(once,0,'kartul',0);water(once,0,0)
  const share=wetShare(once.beds[0],M(g))
  assert.ok(Math.abs(share-wetFor.field/g)<1e-9)
  const n=yieldOf(once.beds[0],M(g));assert.ok(n>Math.round(full*.3)&&n<full)
})

test('B1561 watering is refused while the soil is still wet, and on a ripe crop; the glasshouse stays wet longer',()=>{
  const s=freshSet();till(s,0);till(s,3);sow(s,0,'porgand',0);sow(s,3,'tomat',0)
  assert.equal(next(s.beds[0],0,0),'water')
  assert.ok(water(s,0,0));assert.ok(!water(s,0,M(10)));assert.equal(next(s.beds[0],0,M(10)),'wait')
  assert.ok(water(s,0,M(wetFor.field/2)),'half dried: again')
  assert.ok(wetFor.glass>wetFor.field)
  assert.ok(water(s,3,0));assert.ok(!dry(s.beds[3],M(wetFor.field)))
  assert.ok(!water(s,0,M(crops.porgand.grow)),'ripe')
  assert.equal(progress(s.beds[0],M(crops.porgand.grow/2)),.5)
  assert.match(status(s.beds[0],0,M(crops.porgand.grow/2)),/^Porgand · kasvab · 50 %/)
  assert.match(status(s.beds[0],0,M(crops.porgand.grow)),/^Porgand · valmis · saak \d+$/)
  assert.equal(status(null,0,0),'rohumaa');assert.equal(status({t:1},3,0),'kobestatud, tühi')
})

test('B1561 one set per identity; a taken set is refused; a set left untended for a month is free again',()=>{
  const list=Array.from({length:sets},freshSet),t=1e12
  assert.ok(claim(list,1,'uid-a','Mari',t));assert.equal(setOf(list,'uid-a',t),1)
  assert.ok(!claim(list,2,'uid-a','Mari',t),'one each');assert.ok(!claim(list,1,'uid-b','Jaan',t),'taken')
  assert.ok(!claim(list,9,'uid-b','Jaan',t));assert.ok(!claim(list,0,'','x',t))
  assert.ok(claim(list,0,'uid-b','Jaan',t))
  assert.ok(!free(list[1],t+lapse));assert.ok(free(list[1],t+lapse+1))
  assert.ok(claim(list,1,'uid-c','Kati',t+lapse+1),'lapsed');assert.equal(setOf(list,'uid-a',t+lapse+1),-1)
  assert.ok(release(list,'uid-b',t+1));assert.ok(free(list[0],t+1));assert.ok(!release(list,'uid-b',t+1))
})

test('B1561 a saved set is cleaned when read back: unknown crops, wrong beds and bad numbers dropped',()=>{
  const s=reviveSet({who:'u',name:'Mari'.repeat(20),seen:5,beds:[{t:1},{k:'tomat',sown:0,wm:0,from:0,wet:0},{k:'kartul',sown:0,wm:0,from:0,wet:'x'},{k:'kurk',sown:1,wm:2,from:3,wet:4,x:9},'junk',7]})
  assert.equal(s.name.length,24);assert.equal(s.seen,5);assert.equal(s.beds.length,beds)
  assert.deepEqual(s.beds,[{t:1},null,null,{k:'kurk',sown:1,wm:2,from:3,wet:4},null])
  assert.deepEqual(reviveSet(null),freshSet());assert.deepEqual(reviveSet({name:'x',beds:[]}),freshSet())
})

test('B1561 the server keeps the sets in the database file, judges each step and hides identities',()=>{
  const dir=mkdtempSync(join(tmpdir(),'farm-')),file=join(dir,'g.db')
  try{
    let store=farmStore(file),t=Date.now()
    assert.equal(store.act('uid-a','Mari',{till:0},t).error,'Sul pole siin põllulappi')
    assert.deepEqual(store.act('uid-a','Mari',{claim:2},t),{ok:true})
    assert.equal(store.act('uid-b','Jaan',{claim:2},t).error,'See põllulapp on võetud')
    assert.equal(store.act('uid-a','Mari',{claim:0},t).error,'Sul on juba põllulapp')
    assert.ok(store.act('uid-a','Mari',{till:0},t).ok)
    assert.equal(store.act('uid-a','Mari',{till:0},t).error,'Seda ei saa praegu teha')
    assert.ok(store.act('uid-a','Mari',{sow:0,crop:'kartul'},t).ok)
    assert.ok(store.act('uid-a','Mari',{water:0},t).ok)
    assert.equal(store.act('uid-a','Mari',{harvest:0},t).error,'Seda ei saa praegu teha')
    const v=store.view('uid-a',t)
    assert.equal(v.mine,2);assert.equal(v.sets[2].name,'Mari');assert.equal(v.sets[2].beds[0].k,'kartul');assert.equal(v.sets[0].name,'')
    assert.ok(!JSON.stringify(v).includes('uid-a'),'no identity goes out')
    assert.equal(store.view('uid-b',t).mine,-1)
    store.close()
    store=farmStore(file) // read back
    assert.equal(store.view('uid-a',t).sets[2].beds[0].k,'kartul')
    store.skip(crops.kartul.grow)
    const r=store.act('uid-a','Mari',{harvest:0},t)
    assert.ok(r.ok);assert.equal(r.got.crop,'kartulid');assert.ok(r.got.n>=Math.round(crops.kartul.full*.3)&&r.got.n<crops.kartul.full)
    assert.equal(store.view('uid-a',t).sets[2].beds[0],null)
    assert.ok(store.act('uid-a','Mari',{release:true},t).ok);assert.equal(store.view('uid-a',t).mine,-1)
    store.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('B1561 the message handler: steps only at the farm, the change to everyone in the city, the harvest to the sender',()=>{
  const farm=farmStore(':memory:'),now=Date.now(),sent=[]
  const me={},other={},away={}
  const peers=new Map([[me,{id:1,uid:'uid-a',room:'city'}],[other,{id:2,uid:'uid-b',room:'city'}],[away,{id:3,uid:'uid-c',room:'home'}]])
  const w={farm,peers,send:(s,m)=>sent.push([s,m]),testClock:false}
  const p={uid:'uid-a',name:'Mari',room:'city',...world(0,0)}
  const to=s=>sent.filter(([q])=>q===s).map(([,m])=>m.farm)
  handler.farm({farm:{view:true}},{s:me,p,now,c:{},w})
  assert.equal(to(me).at(-1).mine,-1);assert.equal(to(me).at(-1).sets.length,sets)
  handler.farm({farm:{claim:1}},{s:me,p:{...p,...world(0,40)},now,c:{},w})
  assert.equal(to(me).at(-1).error,'Sa pole Lapitalus')
  sent.length=0
  handler.farm({farm:{claim:1}},{s:me,p,now,c:{},w})
  assert.equal(to(me).at(-1).mine,1);assert.equal(to(other).at(-1).mine,-1);assert.equal(to(other).at(-1).sets[1].name,'Mari')
  assert.equal(to(away).length,0,'only the city hears')
  const c={}
  handler.farm({farm:{till:0}},{s:me,p,now,c,w})
  handler.farm({farm:{sow:0,crop:'kartul'}},{s:me,p,now:now+50,c,w})
  assert.equal(farm.view('uid-a',now).sets[1].beds[0].k,undefined,'too fast: the second step is not done')
  assert.equal(to(me).at(-1).error,'Oota hetk','but the sender hears why, with the sets');assert.equal(to(me).at(-1).mine,1)
  handler.farm({farm:{sow:0,crop:'kartul'}},{s:me,p,now:now+200,c,w})
  assert.equal(farm.view('uid-a',now).sets[1].beds[0].k,'kartul')
  handler.farm({farm:{skip:1e5}},{s:me,p,now:now+400,c:{},w})
  assert.ok(!ripe(farm.state()[1].beds[0],now+500),'no clock skip on a real server')
  w.testClock=true
  handler.farm({farm:{skip:crops.kartul.grow}},{s:me,p,now:now+600,c:{},w})
  sent.length=0
  handler.farm({farm:{harvest:0}},{s:me,p,now:now+800,c:{},w})
  assert.equal(to(me).at(-1).got.crop,'kartulid');assert.ok(!to(other).some(m=>m.got),'the harvest is the sender\'s')
  for(const bad of [null,1,'x',{},{till:'0'},{sow:0,crop:'x'.repeat(30)},{claim:1.5}])handler.farm({farm:bad},{s:me,p,now:now+9e3,c:{},w})
  handler.farm({farm:{view:true}},{s:me,p:{...p,uid:''},now:now+9e4,c:{},w})
  farmAll(w,now);assert.equal(to(away).length,0)
})

test('B1561 every crop goes to the pantry as an ingredient not sold at the stand, and a recipe uses each',()=>{
  for(const c of Object.values(crops)){
    assert.ok(ingredients[c.crop]?.farm,c.crop);assert.ok(!ingredients[c.crop].price)
    assert.ok(Object.values(recipes).some(r=>r.need[c.crop]),c.crop)
  }
})
