// B1197: the city lives by the clock (daypart-rules.js): the parts of the day, who is out on a street when, which
// places are open and lively, the café chairs, the groups and taxis by the bars at night and the dawn deliveries.
import test from 'node:test'
import assert from 'node:assert/strict'
import {daypart,nameOf,roleMix,roleFor,roles,isOpen,hoursOn,hoursText,lively,music,chairs,contextAt,quarter,telliskivi,
  nightGroup,taxis,delivery,slotOf,eveOf} from '../public/daypart-rules.js'
import {people} from '../public/shoppers-rules.js'

const at=h=>h*60
const WED=3,FRI=5,SAT=6,SUN=7
const fields=['walkers','traffic','shops','nightlife','kids','deliveries','commute','parks']
const raekoja={x:637.7,z:117.8},lasnamae={x:6416,z:-692}

test('every part of the day has its name and its levels between 0 and 1',()=>{
  for(const day of [1,2,3,4,5,6,7])for(let m=0;m<1440;m+=10){
    const d=daypart(m,day)
    assert.ok(['night','dawn','morning-rush','day','evening-rush','evening','late'].includes(d.name),d.name)
    for(const k of fields)assert.ok(d[k]>=0&&d[k]<=1,k+' '+d[k]+' at '+m+' day '+day)
  }
  assert.equal(nameOf(at(8),WED),'morning-rush');assert.equal(nameOf(at(12),WED),'day');assert.equal(nameOf(at(17),WED),'evening-rush')
  assert.equal(nameOf(at(3.5),WED),'night');assert.equal(nameOf(at(6),WED),'dawn');assert.equal(nameOf(at(23.5),WED),'late')
  // No rush at the weekend; after a big night the late part runs on till four.
  assert.equal(nameOf(at(8),SAT),'dawn');assert.equal(nameOf(at(17),SAT),'day');assert.equal(nameOf(at(3),SAT),'late');assert.equal(nameOf(at(3),WED),'night')
  assert.equal(eveOf(at(1),SAT),FRI,'a night belongs to the evening before')
})

test('the curves: rush hours on weekdays, empty small hours, kids after school, bars at night, deliveries at dawn',()=>{
  const w=h=>daypart(at(h),WED),s=h=>daypart(at(h),SAT)
  assert.ok(w(8).commute>.9&&w(17.5).commute>.75&&w(12).commute<.3,'commute peaks')
  assert.ok(s(8).commute<.4,'little commuting on Saturday')
  assert.ok(w(3).walkers<.12&&w(12).walkers>.8,'the small hours are empty')
  assert.ok(w(15).kids>.8&&w(11).kids===0&&s(15).kids<.3,'school kids on weekday afternoons')
  assert.ok(w(23.5).nightlife>.25&&daypart(at(23.5),FRI).nightlife>.9&&w(12).nightlife===0,'bars by night, most on Friday')
  assert.ok(daypart(at(2.5),SAT).nightlife>daypart(at(2.5),WED).nightlife,'Friday night runs on longer than Tuesday night')
  assert.ok(w(6).deliveries>.9&&w(12).deliveries===0&&daypart(at(6),SUN).deliveries<.25,'deliveries at dawn, few on Sunday')
  assert.ok(w(19.5).parks>.9&&w(13).parks<.2,'the parks fill in the evening')
  assert.ok(w(12).shops>.9&&w(3).shops===0&&daypart(at(12),SUN).shops<w(12).shops,'shops by day, fewer on Sunday')
})

test('who is out: the role mix by the hour and the place',()=>{
  const street={stop:true,shops:true},school={school:true},park={park:true},bars={bars:true,quarter:true}
  const mix=(h,day,ctx)=>roleMix(at(h),day,ctx)
  for(const h of [0,3,7,12,15,18,21,23]){const m=mix(h,WED,street);assert.ok(Math.abs(roles.reduce((s,r)=>s+m[r],0)-1)<1e-9)}
  const top=m=>roles.reduce((a,b)=>m[a]>=m[b]?a:b)
  assert.equal(top(mix(8,WED,street)),'commuter','commuters in the morning rush')
  assert.equal(top(mix(12,WED,street)),'shopper','shoppers by day')
  assert.ok(mix(12,WED,street).parent>.1,'parents with prams by day')
  assert.equal(top(mix(15,WED,school)),'kid','school kids near a school on a weekday afternoon')
  assert.equal(mix(15,WED,street).kid,0,'no school kids away from the schools')
  assert.ok(mix(15,SAT,school).kid<mix(15,WED,school).kid/5,'hardly any by the school on a Saturday')
  const eve=mix(19.5,WED,park)
  assert.ok(eve.jogger+eve.dogwalker>.5,'joggers and dog walkers in the park in the evening')
  assert.equal(top(mix(23.5,FRI,bars)),'reveller','revellers by the bars late at night')
  assert.ok(mix(3,WED,{}).reveller<.05,'not in a plain street')
  assert.ok(mix(6,WED,street).sweeper>.15,'street sweepers at dawn')
  assert.equal(mix(3,WED,street).shopper,0)
})

test('a walker\'s role is the same for everybody, keeps through a half hour and the shares follow the mix',()=>{
  const ctx={stop:true,shops:true}
  for(let i=0;i<50;i++)assert.equal(roleFor('300,0,'+i,at(8.1),WED,ctx),roleFor('300,0,'+i,at(8.4),WED,ctx))
  assert.equal(slotOf(at(8.1)),slotOf(at(8.4)))
  const count=(h,day,c)=>{const n={};for(let i=0;i<4000;i++){const r=roleFor('0,0,'+i,at(h),day,c);n[r]=(n[r]||0)+1}return n}
  const morning=count(8,WED,ctx),m=roleMix(at(8.25),WED,ctx)
  assert.ok(Math.abs(morning.commuter/4000-m.commuter)<.03,'drawn shares follow the mix '+morning.commuter)
  const late=count(23.5,SAT,{bars:true,quarter:true})
  assert.ok(late.reveller>late.commuter*3)
})

test('opening hours: shops by day, bars and clubs at night, past midnight into the next day',()=>{
  const clothes={kind:'pood',shop:'riided'},grocery={kind:'pood',shop:'toit'},alko={kind:'pood',shop:'alko'},kiosk={kind:'pood',shop:'kiosk'}
  const bar={kind:'toitlustus',type:'baar ja pubi'},club={kind:'ooklubi',type:'ööklubi'},cafe={kind:'toitlustus',type:'kohvik'}
  const hotel={kind:'majutus'},allNight={kind:'toitlustus',type:'kohvik',name:'Puhvet 24h'}
  assert.ok(isOpen(clothes,at(12),WED)&&!isOpen(clothes,at(8),WED)&&!isOpen(clothes,at(20),WED))
  assert.ok(isOpen(clothes,at(16.5),SAT)&&!isOpen(clothes,at(17.5),SAT)&&isOpen(clothes,at(12),SUN)&&!isOpen(clothes,at(17),SUN))
  assert.ok(isOpen(grocery,at(21.5),SUN)&&!isOpen(grocery,at(23),WED))
  assert.ok(!isOpen(alko,at(9.5),WED)&&isOpen(alko,at(10),WED)&&!isOpen(alko,at(22),SAT),'alcohol 10–22')
  assert.ok(isOpen(kiosk,at(7.2),WED)&&!isOpen(kiosk,at(7.2),SAT))
  assert.ok(isOpen(bar,at(23.5),WED)&&isOpen(bar,at(1.5),4)&&!isOpen(bar,at(2.5),4),'Wednesday night till two')
  assert.ok(isOpen(bar,at(3.5),SAT),'Friday night till four')
  assert.ok(!isOpen(bar,at(10),WED))
  assert.ok(!isOpen(club,at(23.5),1)&&!isOpen(club,at(23.5),2)&&isOpen(club,at(23.5),FRI)&&isOpen(club,at(4.5),SUN)&&!isOpen(club,at(5.5),SUN))
  assert.ok(!isOpen(club,at(21),SAT),'clubs open at 23')
  assert.ok(isOpen(cafe,at(8.5),WED)&&!isOpen(cafe,at(21),WED))
  for(const m of [0,300,720,1200])assert.ok(isOpen(hotel,m,WED)&&isOpen(allNight,m,SUN))
  assert.equal(hoursText(clothes,WED),'10–19');assert.equal(hoursText(club,2),'täna suletud');assert.equal(hoursText(hotel,WED),'ööpäev läbi')
  assert.deepEqual(hoursOn(bar,FRI),[14,28])
})

test('which places are lively when, the music at the door and the café chairs',()=>{
  const bar={kind:'toitlustus',type:'baar ja pubi'},club={kind:'ooklubi',type:'ööklubi'},cafe={kind:'toitlustus',type:'kohvik'},shop={kind:'pood',shop:'riided'}
  assert.ok(lively(bar,at(23.5),FRI)>.8&&lively(club,at(1),SAT)>.8,'bars and clubs late on Friday')
  assert.equal(lively(cafe,at(23.5),FRI),0);assert.equal(lively(shop,at(23.5),FRI),0)
  assert.ok(lively(cafe,at(12.5),WED)>.6&&lively(shop,at(12),WED)>.8)
  assert.equal(lively(club,at(12),SAT),0)
  assert.equal(music(club,at(23.5),SAT),1);assert.ok(music(bar,at(22),WED)>.4);assert.equal(music(bar,at(15),WED),0);assert.equal(music(cafe,at(12),WED),0)
  assert.equal(chairs(cafe,at(12),WED),'out');assert.equal(chairs(cafe,at(23),WED),'stacked');assert.equal(chairs(cafe,at(7),WED),'stacked')
  assert.equal(chairs(bar,at(21),WED),'out');assert.equal(chairs(bar,at(23),WED),'stacked','the terrace goes in at 22 while the bar stays open')
  assert.equal(chairs(shop,at(12),WED),null)
})

test('the night quarters: groups and taxis by the busy bars of the Old Town and Telliskivi, vans at dawn',()=>{
  assert.ok(quarter(raekoja.x,raekoja.z)&&quarter(telliskivi.x,telliskivi.z)&&!quarter(lasnamae.x,lasnamae.z))
  const bar={kind:'toitlustus',type:'baar ja pubi'},club={kind:'ooklubi',type:'ööklubi'}
  const doorsAt=(x,z,place)=>Array.from({length:60},(_,i)=>({x:x+i*3.1,z:z+(i%7)*2.3,a:0,places:[place]}))
  const old=doorsAt(raekoja.x,raekoja.z,bar),far=doorsAt(lasnamae.x,lasnamae.z,bar),clubs=doorsAt(telliskivi.x,telliskivi.z,club)
  const groups=(list,h,day)=>list.filter(d=>nightGroup(d,at(h),day)>0).length
  assert.ok(groups(old,23.5,FRI)>20&&groups(clubs,1,SAT)>20,'many in the quarters on a Friday night')
  assert.equal(groups(far,23.5,FRI),0,'none in Lasnamäe');assert.equal(groups(old,14,FRI),0,'none by day')
  for(const d of old)assert.ok([0,3,4,5].includes(nightGroup(d,at(23.5),FRI)))
  const cabs=(list,h,day)=>list.reduce((s,d)=>s+taxis(d,at(h),day),0)
  assert.ok(cabs(old,23.5,FRI)>10&&cabs(old,12,FRI)===0&&cabs(far,23.5,FRI)===0)
  const shops=Array.from({length:200},(_,i)=>({x:i*7.3,z:i*1.7,a:0,places:[{kind:'pood',shop:i%2?'toit':'pagar'}]}))
  const vans=h=>shops.filter(d=>delivery(d,at(h),WED)).length
  assert.ok(vans(6)>30&&vans(13)===0&&vans(23)===0,'deliveries at dawn '+vans(6))
  assert.equal(delivery({x:0,z:0,places:[{kind:'pood',shop:'riided'}]},at(6),WED),false,'not to a clothes shop')
  // The group stands on the pavement outside the door through shoppers-rules.js, in a ring facing its middle.
  const door={x:raekoja.x,z:raekoja.z,a:0,places:[bar]}
  let got=[]
  for(let i=0;i<40&&!got.length;i++){door.x=raekoja.x+i*3.1;got=people(door,{minutes:at(23.5),day:FRI,season:'summer'},{old:1.4},()=>false).filter(q=>q.kind==='group')}
  assert.ok(got.length>=3)
  const cx=got.reduce((s,q)=>s+q.x,0)/got.length,cz=got.reduce((s,q)=>s+q.z,0)/got.length
  for(const q of got)assert.ok(Math.cos(Math.atan2(cx-q.x,cz-q.z)-(q.a+Math.PI))>.8,'facing the middle')
})

test('a walker\'s context: stops, shops, schools, parks, bars',()=>{
  const X=lasnamae.x,Z=lasnamae.z
  const c=contextAt(X,Z,{places:[{x:X+30,z:Z,kind:'pood'},{x:X+100,z:Z,kind:'toitlustus',type:'baar ja pubi'}],stops:[[X+20,Z+20]],schools:[['school',X+200,Z]],trees:9})
  assert.deepEqual(c,{stop:true,shops:true,school:true,park:true,bars:true,quarter:false})
  assert.deepEqual(contextAt(lasnamae.x,lasnamae.z),{stop:false,shops:false,school:false,park:false,bars:false,quarter:false})
  assert.ok(contextAt(267,-6).park,'Toompark')
})
