// B1571: Jasper's workshop on Laki: where it stands, the bay, his list and what each car pays, the rare cars and their
// hours, the server's list per identity, the sale that pays and drops the ride, and his voiced lines.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {T} from '../public/art.js'
import {floors} from '../public/clearings.js'
import {built} from '../public/jasper-art.js'
import {inside as within} from '../public/shapes.js'
import {inverse} from '../public/projection.js'
import {frame,world,local,shop,bay,middle,door,apron,spot,board,store,into,owns,inBay,rare,rareId,rareOf,rareName,hours,parked,list,bonus,
  item,tidy,complete,left,match,refuse,lines,voiced,total} from '../public/jasper-rules.js'
import {takes,worth} from '../public/kapajev-rules.js'
import {hulls} from '../public/thing-rules.js'
import {vehicles} from '../public/motion.js'
import {validState} from '../server/state.mjs'
import {jasperStore} from '../server/jasper.mjs'
import {jasper as handler} from '../server/msg/jasper.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {collect,spoken} from '../tools/voice-lines.mjs'

// The houses round the plot (cities.bin, tiles -10,7 and -10,8): the kiosk of Laki 16, a low shed, the hardware store
// (Laki 14, OSM industrial) and the tall block of Laki 16.
const houses=[[[-2987.7,2215.2],[-2995.1,2211.9],[-3000.1,2222],[-3004.1,2219.8],[-3005.8,2223.2],[-3001.8,2225.4],[-3002.3,2227.6],[-2994.9,2230.9]],
  [[-2959,2185.9],[-2961.8,2191.5],[-2941.3,2201.3],[-2939.6,2198],[-2938.5,2195.7]],
  [[-3070.6,2159.2],[-2978.2,2203.9],[-2965.9,2178.2],[-2963.1,2180.4],[-2962,2178.2],[-2954,2181.4],[-2955.1,2184.8],[-2939.1,2192.4],[-2918,2148.7],[-2909.6,2131.9],[-2901.6,2136.3],[-2896.1,2125.1],[-2899.5,2122.9],[-2872.8,2068.1],[-2889.4,2059.3],[-2892.1,2064.9],[-2897.3,2062.7],[-2900,2069.5],[-2895.5,2071.6],[-2910.5,2103],[-2915.6,2099.7],[-2918.4,2106.4],[-2913.3,2109.7],[-2921.6,2126.5],[-2926.7,2124.3],[-2948.4,2169.1],[-2959.3,2163.6],[-2925.4,2093.1],[-2989.8,2062.6],[-2995.4,2073.8],[-3007.9,2068.3],[-3013.5,2078.4],[-3023.2,2074.1],[-3041,2111],[-3045.6,2108.8],[-3050,2117.8],[-3045.4,2120],[-3054.9,2140.1],[-3058.3,2139],[-3062.2,2146.9],[-3059.4,2148],[-3063.8,2158],[-3068.9,2155.8]],
  [[-3031,2312.6],[-3087.5,2285.3],[-3089.2,2288.6],[-3086.3,2289.7],[-3088.5,2294.2],[-3091.4,2293.1],[-3093.6,2298.7],[-3061.7,2314],[-3058.9,2309.5],[-3047.4,2314.9],[-3053,2326.1],[-3058.7,2324],[-3063.7,2335.2],[-3068.2,2344.1],[-3073.9,2342],[-3074.4,2343.1],[-3082.4,2339.8],[-3084.1,2342.1],[-3087.5,2339.9],[-3085.8,2337.6],[-3109.2,2326.7],[-3109.8,2327.8],[-3113.8,2325.6],[-3111,2318.9],[-3143.5,2303.7],[-3143,2301.4],[-3135.2,2285.8],[-3107.2,2300],[-3098.9,2282],[-3097.2,2283.1],[-3059.9,2204.8],[-3026.8,2220],[-3028.5,2223.4],[-3031.8,2231.2],[-3015.8,2240],[-2999.9,2247.6]]]
// Laki's middle line past the plot, the pavement on its west side, the store's drive and the service road to the north.
const laki=[[-2913.1,2183.2],[-2925.3,2210.1],[-2952.6,2266.1],[-2964.2,2290.7]]
const ways=[[[-2976.7,2291.9],[-2975.6,2288.6],[-2963.4,2261.7],[-2936.7,2204.6]],[[-2925.3,2210.1],[-2936.7,2204.6],[-2965.2,2191.6],[-2969.7,2201.6],[-2948.6,2211.4]],
  [[-3021.1,2333.6],[-3022.3,2330.3],[-3027.6,2317],[-3006.4,2275.5],[-2993,2248.7],[-2975.4,2256.3],[-2963.4,2261.7],[-2952.6,2266.1]]]
const toLine=(line,x,z)=>Math.min(...line.slice(1).map((b,i)=>{const a=line[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z)}))
const inPoly=(poly,x,z)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
const toPoly=(poly,x,z)=>inPoly(poly,x,z)?0:toLine([...poly,poly[0]],x,z)
const inBayCar=(type='SUV',id='traffic:9',o={})=>{const q=world(bay.u,(bay.v0+bay.v1)/2);return {id,type,x:q.x,z:q.z,a:into,color:0x445566,...o}}

test('B1571 the workshop stands on Laki in Tallinn, on the empty plot by the hardware store, its door to the road',()=>{
  const [lon,lat]=inverse(middle.x,middle.z)
  assert.ok(lat>59.415&&lat<59.422&&lon>24.675&&lon<24.69,'Laki tn by Kadaka tee: '+lat+' '+lon)
  // The frame runs along Laki: its middle line is v 0 past the plot.
  for(const [x,z] of laki.slice(1,3))assert.ok(Math.abs(local(x,z).v)<.3,JSON.stringify(local(x,z)))
  // The walls, with a metre round them, the apron and the store's pylon are inside no house and off every way.
  const pts=[]
  for(let u=shop.u0-1;u<=shop.u1+1;u+=1)for(let v=shop.v0-1;v<=shop.v1+1;v+=1)pts.push(world(u,v))
  for(const q of pts){for(const h of houses)assert.ok(toPoly(h,q.x,q.z)>1.5,JSON.stringify(local(q.x,q.z)));for(const l of ways)assert.ok(toLine(l,q.x,q.z)>2.5,JSON.stringify(local(q.x,q.z)))}
  const pylon=world(store.u,store.v);for(const h of houses)assert.ok(toPoly(h,pylon.x,pylon.z)>5)
  for(const l of ways)assert.ok(toLine(l,pylon.x,pylon.z)>2.5)
  // The store is its neighbour: its nearest corner within 40 m of the shop.
  assert.ok(toPoly(houses[2],middle.x,middle.z)<40)
  // From the door the road is 16 m (Laki is 10 m wide), the pavement crossed on the way; the apron is open.
  const d=toLine(laki,door.x,door.z);assert.ok(d>14&&d<18,'door to road '+d)
  assert.ok(toLine(laki,apron.x,apron.z)>6)
  assert.ok(owns({x:-3000,z:2100})&&!owns({x:-3000,z:2400})&&owns({x:-3000,z:2100},spot))
})

test('B1571 the tile builds the workshop once, its walls stop a car, the door is open and a car fits the bay',()=>{
  const t={x:-3000,z:2100,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>40}
  const before=built
  for(const f of floors)f(t)
  assert.equal(built,before+1)
  assert.ok(t.keep.some(k=>k[0]===middle.x&&k[2]>=12))
  assert.equal(t.covers.length,1)
  const walls=t.solids.filter(s=>s.h>40+3)
  // The door and the bay are open; the back wall, the sides and the front by the door are not.
  for(const q of [door,world(bay.u,bay.v0),world(bay.u,(bay.v0+bay.v1)/2),world(bay.u,bay.v1),apron])assert.ok(!t.solids.some(s=>within(s,q.x,q.z,.3)),JSON.stringify(local(q.x,q.z)))
  for(const [u,v] of [[2,shop.v1-.1],[shop.u0+.1,22],[shop.u1-.1,22],[shop.u1-.3,shop.v0+.1]]){const q=world(u,v);assert.ok(walls.some(s=>within(s,q.x,q.z,.05)),u+','+v)}
  // The biggest car he buys goes in with room round it; Jasper stands clear of it and of the bench.
  for(const type of ['Wagon','Crossover','SUV']){const [w,l]=hulls[type].size;assert.ok(w+1<shop.door[1]-shop.door[0]&&l<bay.v1-bay.v0+.6,type)}
  assert.ok(Math.abs(local(spot.x,spot.z).u-bay.u)>2.5+hulls.Wagon.size[0]/2)
  assert.ok(!t.solids.some(s=>within(s,spot.x,spot.z,.3)))
  // The board on the back wall, inside the room, facing the door.
  assert.ok(board.v<shop.v1-shop.wall&&board.v>shop.v1-.5&&board.u-board.w/2>shop.door[0])
  const far={x:-3000,z:2400,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>40}
  for(const f of floors)f(far)
  assert.equal(built,before+1)
})

test('B1571 a car stands in the bay nose in or backed in, not across it or outside',()=>{
  assert.ok(inBay(inBayCar()))
  assert.ok(inBay(inBayCar('Car','x',{a:into+Math.PI})))
  assert.ok(inBay(inBayCar('Car','x',{a:into+.3})))
  assert.ok(!inBay(inBayCar('Car','x',{a:into+Math.PI/2})))
  assert.ok(!inBay({...inBayCar(),...apron}))
  assert.ok(!inBay({...inBayCar(),...world(bay.u+3,22)}))
  assert.ok(!inBay(null)&&!inBay({x:NaN,z:0}))
  // Going ahead (−sin a, −cos a) with a = into is from the road into the shop (+v).
  const q=local(middle.x-Math.sin(into),middle.z-Math.cos(into)),o=local(middle.x,middle.z)
  assert.ok(Math.abs(q.v-o.v-1)<1e-3)
})

test('B1571 the list: made-up makes, paid by rarity, more than Kapajev pays for the same car, and a bonus at the end',()=>{
  assert.equal(list.length,9);assert.equal(new Set(list.map(q=>q.id)).size,9)
  for(const q of list){assert.ok(q.name&&q.pay>0&&Object.hasOwn(worth,q.type),q.id);assert.ok(item(q.id)===q)}
  const plain=list.filter(q=>!q.rare),rares=list.filter(q=>q.rare)
  assert.ok(Math.min(...rares.map(q=>q.pay))>Math.max(...plain.map(q=>q.pay)))
  for(const q of plain)assert.ok(q.pay>14*12*worth[q.type],'more than Kapajev for a '+q.type)
  assert.ok(bonus>0&&bonus<=2000,'one earning within the purse cap');for(const q of list)assert.ok(q.pay<=2000)
  assert.equal(total(),list.reduce((s,q)=>s+q.pay,0))
  assert.deepEqual(tidy(['podra','x','karbes','podra',5]),['karbes','podra']);assert.deepEqual(tidy('x'),[])
  assert.ok(complete(list.map(q=>q.id).reverse())&&!complete(['karbes']))
  assert.equal(left(['karbes']).length,8)
})

test('B1571 which car is which item: rare ones first as themselves, patrol cars and bikes never',()=>{
  assert.equal(match(inBayCar('SUV')).id,'podra')
  assert.equal(match(inBayCar('SUV'),['podra']),null)
  assert.equal(refuse(inBayCar('SUV'),['podra']),lines.had)
  assert.equal(match(inBayCar('Van')),null);assert.equal(refuse(inBayCar('Van')),lines.kapajev)
  assert.equal(refuse(inBayCar('Bolt')),lines.no);assert.equal(match(inBayCar('Car','p',{police:true})),null)
  assert.equal(refuse(inBayCar('Car','p',{police:true})),lines.no)
  assert.equal(match(inBayCar('Car','s',{sank:5})),null)
  // The rare Öölind is a sports car: first its own item, then the ordinary one, then nothing.
  const o=inBayCar('Sport',rareId('oolind'))
  assert.equal(match(o).id,'oolind');assert.equal(match(o,['oolind']).id,'tuuli');assert.equal(match(o,['oolind','tuuli']),null)
  // A plain sports car is never the rare one; a Wagon only as the Kuldnokk.
  assert.equal(match(inBayCar('Sport'),['tuuli']),null)
  assert.equal(match(inBayCar('Wagon')),null);assert.equal(match(inBayCar('Wagon',rareId('kuldnokk'))).id,'kuldnokk')
  assert.equal(refuse(inBayCar('Wagon',rareId('kuldnokk')),['kuldnokk']),lines.had)
  assert.equal(rareOf('rare:kajakas'),'kajakas');assert.equal(rareOf('rare:x'),'');assert.equal(rareOf(5),'')
  assert.equal(rareName('rare:oolind'),'Lambaorgini Öölind');assert.equal(rareName('traffic:1'),'')
})

test('B1571 the rare cars: one place each in its own town, only in its hours, a valid shared ride',()=>{
  const towns={kuldnokk:[58.74,58.75,26.38,26.40],oolind:[58.37,58.38,24.48,24.50],kajakas:[58.94,58.95,23.53,23.545]}
  for(const [key,r] of Object.entries(rare)){
    const [lon,lat]=inverse(r.x,r.z),[a,b,c,d]=towns[key]
    assert.ok(lat>a&&lat<b&&lon>c&&lon<d,key+' '+lat+' '+lon)
    const v=parked(key)
    assert.ok(validState('city',{['ride:'+v.id]:v}),key)
    assert.ok(takes(v)&&Object.hasOwn(vehicles,v.type))
    assert.ok(r.where&&r.when&&lines.tips[key])
    // Open for three to five hours of the 24, the rest of the day gone.
    let open=0;for(let m=0;m<1440;m+=10)open+=hours(r,m)
    assert.ok(open>=18&&open<=30,key+' '+open)
  }
  assert.ok(hours(rare.oolind,1400)&&hours(rare.oolind,60)&&!hours(rare.oolind,720))
  assert.ok(hours(rare.kuldnokk,420)&&!hours(rare.kuldnokk,600)&&!hours(rare.kuldnokk,300))
  // The Jõgeva pensioner's yard: in front of his house at Põllu 22, off the house and the street.
  const house=[[96705.2,74786.9],[96696.6,74790.5],[96693.5,74782.9],[96702.6,74779.2]],street=[[96675.72,74811.8],[96720.58,74796.04]]
  const k=rare.kuldnokk
  assert.ok(toPoly(house,k.x,k.z)>3.5&&toPoly(house,k.x,k.z)<6)
  assert.ok(toLine(street,k.x,k.z)>2.75+1.5)
  // A tile keeps each home spot clear.
  const t={x:Math.round(k.x/300)*300,z:Math.round(k.z/300)*300,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>0}
  for(const f of floors)f(t)
  assert.ok(t.keep.some(([x,z])=>x===k.x&&z===k.z))
})

test('B1571 the server keeps the list per identity, pays by rarity, refuses what is not for sale, and pays the bonus once',()=>{
  const dir=mkdtempSync(join(tmpdir(),'jasper-')),file=join(dir,'g.db')
  try{
    const money=moneyStore(file,{MONEY_EARN_BURST:'100000'}),garage=jasperStore(file,money),now=Date.now() // the whole list in one go
    money.open('uid-a','tab-aaaaaaaa',now);money.open('uid-b','tab-bbbbbbbb',now)
    const p={uid:'uid-a',room:'city',x:middle.x,z:middle.z}
    assert.deepEqual(garage.view('uid-a',now).view,{done:[],bonus:false})
    // Not here, not in the bay, someone driving it, not on the list.
    assert.match(garage.sell({...p,x:0},inBayCar(),false,now).error,/töökojas/)
    assert.match(garage.sell(p,{...inBayCar(),...apron},false,now).error,/boksis/)
    assert.equal(garage.sell(p,inBayCar(),true,now).error,lines.out)
    assert.equal(garage.sell(p,inBayCar('Van'),false,now).error,lines.kapajev)
    assert.equal(garage.sell({...p,uid:''},inBayCar(),false,now).error,'Oota, ühendus alles käib')
    assert.equal(money.state('uid-a',now).cash,start)
    // An SUV: €400, struck off; the second SUV is not wanted.
    const r=garage.sell(p,inBayCar('SUV'),false,now)
    assert.equal(r.item,'podra');assert.equal(r.paid,400);assert.equal(r.rare,false);assert.equal(r.money.cash,start+400)
    assert.deepEqual(r.view.done,['podra'])
    assert.equal(garage.sell(p,inBayCar('SUV'),false,now).error,lines.had)
    // Another identity has its own list.
    assert.equal(garage.sell({...p,uid:'uid-b'},inBayCar('SUV'),false,now).item,'podra')
    // Kept over a restart.
    garage.close()
    const again=jasperStore(file,money)
    assert.deepEqual(again.view('uid-a',now).view.done,['podra'])
    // The rest, the rare ones too; the last one pays the bonus, once.
    let cash=start+400
    for(const q of list.filter(q=>q.id!=='podra')){
      const v=q.rare?inBayCar(q.type,rareId(q.rare)):inBayCar(q.type)
      const s=again.sell(p,v,false,now)
      assert.equal(s.item,q.id);assert.equal(s.rare,!!q.rare)
      cash+=q.pay+s.paidBonus
      assert.equal(money.state('uid-a',now).cash,cash)
    }
    assert.equal(cash,start+total()+bonus)
    assert.deepEqual(again.view('uid-a',now),{view:{done:list.map(q=>q.id),bonus:true},money:null,paidBonus:0})
    assert.equal(again.sell(p,inBayCar('Car'),false,now).error,lines.had)
    again.close();money.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('B1571 over the earning caps nothing is struck off; a bonus held back is paid at the next look',()=>{
  const money=moneyStore(':memory:',{MONEY_CREDIT_MAX:'1000'}),garage=jasperStore(':memory:',money),now=Date.now()
  money.open('uid-a','tab-aaaaaaaa',now)
  const p={uid:'uid-a',room:'city',x:middle.x,z:middle.z}
  assert.equal(garage.sell(p,inBayCar('Wagon',rareId('kuldnokk')),false,now).error,lines.broke)
  assert.deepEqual(garage.state('uid-a').done,[])
  money.close();garage.close()
  // A bonus refused by the hourly bucket waits for the next view.
  let allow=true
  const fake={earn:(who,d)=>allow?{cash:d}:null}
  const g=jasperStore(':memory:',fake)
  for(const q of list.slice(0,-1))g.sell(p,q.rare?inBayCar(q.type,rareId(q.rare)):inBayCar(q.type),false,now)
  allow=false
  const last=list.at(-1)
  assert.equal(g.sell(p,inBayCar(last.type,rareId(last.rare)),false,now).error,lines.broke)
  allow=true;const fakeEarn=fake.earn;let n=0
  fake.earn=(who,d)=>{n++;return n===1?{cash:d}:null}
  const s=g.sell(p,inBayCar(last.type,rareId(last.rare)),false,now)
  assert.equal(s.paidBonus,0);assert.equal(g.state('uid-a').bonus,false)
  fake.earn=fakeEarn
  const v=g.view('uid-a',now);assert.equal(v.paidBonus,bonus);assert.equal(v.view.bonus,true)
  assert.equal(g.view('uid-a',now).paidBonus,0)
  g.close()
})

test('B1571 the message handler sells the car in the bay, drops the shared ride and tells the purse',()=>{
  const money=moneyStore(':memory:',{}),garage=jasperStore(':memory:',money),now=Date.now(),sent=[],room=[]
  money.open('uid-a','tab-aaaaaaaa',now)
  const me={money:{tab:'tab-aaaaaaaa'}},other={},driver={id:7}
  const peers=new Map([[me,{id:1,uid:'uid-a'}],[other,{id:2,uid:'uid-b'}]])
  const car=inBayCar('Coupe','traffic:3'),state={rev:4,values:{'ride:traffic:3':car,'ride:x':{...car,id:'x'},crate0:{x:0,z:0,y:0}}}
  const w={garage,money,peers,room:()=>state,send:(s,m)=>sent.push([s,m]),inRoom:(key,m)=>room.push([key,m])}
  const p={id:1,uid:'uid-a',room:'city',x:middle.x,z:middle.z}
  handler.jasper({jasper:{view:true}},{s:me,p,now,c:{},w})
  assert.deepEqual(sent.at(-1)[1].jasper,{done:[],bonus:false,paidBonus:undefined})
  // Somebody online drives it: no sale.
  state.values['ride:traffic:3']={...car,owner:2}
  handler.jasper({jasper:{sell:'traffic:3'}},{s:me,p,now,c:{},w})
  assert.equal(sent.at(-1)[1].jasper.error,lines.out);assert.equal(state.rev,4)
  state.values['ride:traffic:3']={...car,owner:99} // its driver left
  handler.jasper({jasper:{sell:'traffic:3'}},{s:me,p,now:now+1000,c:{},w})
  const m=sent.at(-1)[1].jasper
  assert.deepEqual(m.sold,{item:'porsas',id:'traffic:3',paid:700,rare:false,bonus:0});assert.deepEqual(m.done,['porsas'])
  assert.equal(state.rev,5);assert.ok(!('ride:traffic:3' in state.values)&&state.values['ride:x']&&state.values.crate0)
  assert.equal(room.at(-1)[0],'city');assert.equal(room.at(-1)[1].state,state)
  assert.equal(money.state('uid-a',now).cash,start+700)
  assert.ok(sent.some(([s,o])=>s===me&&o.money?.cash===start+700),'the purse is told')
  // No such ride, junk, too soon, no identity.
  const n=sent.length,c={}
  handler.jasper({jasper:{sell:'traffic:3'}},{s:me,p,now:now+2000,c,w})
  assert.match(sent.at(-1)[1].jasper.error,/boksis/)
  handler.jasper({jasper:{sell:'traffic:3'}},{s:me,p,now:now+2100,c,w})
  assert.equal(sent.length,n+1)
  for(const bad of [null,1,'x',{},{sell:5},{sell:'x'.repeat(99)}])handler.jasper({jasper:bad},{s:me,p,now:now+9e3,c:{},w})
  handler.jasper({jasper:{view:true}},{s:me,p:{...p,uid:''},now:now+9e4,c:{},w})
  assert.equal(sent.length,n+1)
  assert.equal(state.rev,5)
  money.close();garage.close()
})

test('B1571 his lines are short spoken Estonian, each listed once for a man\'s voice',()=>{
  const all=collect(),mine=all.filter(r=>r.speaker==='jasper')
  assert.equal(new Set(voiced).size,voiced.length)
  for(const t of voiced){
    assert.ok(spoken(t),t);assert.ok(t.length<=80,t)
    const r=all.find(r=>r.text===t);assert.ok(r,t);assert.equal(r.voice,'m',t)
  }
  assert.equal(mine.length,voiced.length)
  assert.ok(voiced.includes(lines.kapajev)&&/Kapajev/.test(lines.kapajev))
})
