import test from 'node:test'
import assert from 'node:assert/strict'
import {own,lampLevel,windowsLit,townGlow,rise,dusk,dawn,facadeRows,windowSeed,windowLit,SHOP,DARK,HALO,POOL,poolLevel,glowMoved,GLOW_STEP,GLOW} from '../public/night-rules.js'
import {STRIP} from '../public/housing-rules.js'
const STRIPS=27 // facades.js STRIPS
import {daylightAt} from '../public/clock.js'

const seeds=Array.from({length:60},(_,i)=>own(i*17.3,i*-5.1))
const burning=m=>seeds.filter(s=>lampLevel(m,s)>0).length
test('street lamps are dark by day, come on one by one at dusk and burn all night',()=>{
  for(const m of [400,720,1000,1200])assert.equal(burning(m),0,m)
  let was=0;for(let m=dusk;m<=dusk+45;m+=5){const n=burning(m);assert.ok(n>=was);was=n}
  assert.ok(burning(dusk+10)>3&&burning(dusk+10)<40);assert.equal(was,seeds.length)
  for(const m of [1300,1439,0,120,dawn-1])for(const s of seeds)assert.equal(lampLevel(m,s),1)
  for(const s of seeds)for(let m=0;m<1440;m+=.25)if(daylightAt(m)===0&&m!==0)assert.ok(lampLevel(m,s)>=.4)
})
test('a lamp flickers, warms up and stays on',()=>{
  const v=[];for(let t=.01;t<6;t+=.1)v.push(lampLevel(dusk+t,0))
  assert.ok(Math.min(...v.slice(0,10))<.1&&Math.max(...v.slice(0,10))>.3)
  for(let i=13;i<v.length;i++)assert.ok(v[i]>=v[i-1]);assert.equal(v.at(-1),1)
})
test('windows: most in the evening, few in the small hours, none by day, and no jumps',()=>{
  const h=m=>windowsLit(m)
  assert.deepEqual(h(720),{home:0,shop:0,office:0});assert.ok(h(1290).home>.5&&h(180).home<.1&&h(300).home>h(180).home&&h(1260).shop>.7)
  let was=h(0);for(let m=1;m<=1440;m++){const now=h(m);for(const k of ['home','shop','office'])assert.ok(Math.abs(now[k]-was[k])<.03,k+m);was=now}
})
// B1540
test('windows come on with the dusk, not before: none in daylight, a few as it dims, most once it is dark',()=>{
  for(let m=360;m<=1200;m+=10)for(const v of Object.values(windowsLit(m)))assert.equal(v,0,String(m))
  const dusk=[1215,1230,1245,1260,1290].map(m=>windowsLit(m).home)
  for(let i=1;i<dusk.length;i++)assert.ok(dusk[i]>dusk[i-1],dusk.join())
  assert.ok(dusk[0]<.1&&dusk.at(-1)>.5,dusk.join())
  assert.ok(windowsLit(300).home>0&&windowsLit(300).home<.15,'some get up before the dawn')
})
test('offices are lit in the evening and dark in the small hours; homes stay fuller at night',()=>{
  const s=m=>windowsLit(m)
  assert.ok(s(1260).office>.4,'evening '+s(1260).office)
  assert.ok(s(1260).office>s(1320).office&&s(1320).office>s(1380).office&&s(1380).office>s(180).office)
  for(const m of [0,60,120,180,240])assert.ok(s(m).office<=.04&&s(m).office<s(m).home,String(m))
  assert.ok(s(1320).home>.5&&s(180).home<.1&&s(180).home>0,'more in the evening, fewer late at night')
  assert.ok(s(1320).shop>s(180).shop&&s(180).shop>0,'some shop windows burn all night')
})
test('each row of the facade atlas says what lights it; walls without windows stay dark',()=>{
  const rows=facadeRows(STRIPS)
  assert.equal(rows.length,STRIPS)
  for(const r of rows)assert.ok(r.length===4&&r.slice(0,3).every(v=>v>=0&&v<=1.2)&&Number.isInteger(r[3])&&r[3]>=1,String(r))
  assert.deepEqual(rows[6],SHOP);assert.deepEqual(rows[7],DARK);assert.deepEqual(rows[STRIP.balcony],DARK)
  assert.ok(rows[4][2]===1&&rows[4][0]===0&&rows[4][3]===2,'office towers: office lights, two windows a bay')
  assert.ok(rows[STRIP.panel9][0]>rows[STRIP.battens][0],'a panel block is fuller than a villa')
  assert.equal(rows[STRIP.curtain][3],4)
})
test('a window is lit or dark the same every time; the lit share follows the share asked for',()=>{
  for(const [c,r] of [[0,1],[3,77],[19,900],[-7,5]]){assert.equal(windowSeed(c,r),windowSeed(c,r));const v=windowSeed(c,r);assert.ok(v>=0&&v<1)}
  assert.equal(windowLit(2,0,1),false,'roofs and awnings (room 0) never')
  const count=share=>{let n=0;for(let r=1;r<=900;r++)for(let c=0;c<12;c++)n+=windowLit(c,r,share);return n/(900*12)}
  for(const share of [.05,.2,.55])assert.ok(Math.abs(count(share)-share)<.03,share+' '+count(share))
  // Raising the share only adds windows: none goes dark as more come on, so the evening fills in one by one.
  for(let r=1;r<200;r++)for(let c=0;c<8;c++)if(windowLit(c,r,.2))assert.ok(windowLit(c,r,.4))
  // Neighbours differ: not a whole storey or column at once.
  const row=Array.from({length:16},(_,c)=>windowLit(c,321,.5));assert.ok(row.some(Boolean)&&!row.every(Boolean))
})
test('the sky glows all round inside a town and towards it from the country',()=>{
  const list=[['A',0,0,9000,1]]
  assert.ok(Math.abs(townGlow(0,-1,0,0,list)-townGlow(0,1,0,0,list))<.01&&townGlow(0,-1,0,0,list)>.6)
  const to=townGlow(0,-1,0,30000,list),away=townGlow(0,1,0,30000,list)
  assert.ok(to>.1&&away<to*.02,[to,away].join())
  assert.ok(townGlow(0,-1,0,60000,list)<to);assert.equal(townGlow(0,-1,0,200000,list),0)
  assert.ok(townGlow(0,-1,0,30000,list,1)>to,'clouds reflect it')
  assert.ok(rise(0)>rise(.3)&&rise(.8)<.01&&rise(-.2)===0&&rise(.3,1)>rise(.3,0))
})
test('B1641 a lamp\'s halo and its pool on snow stay short of the screen\'s full',()=>{
  // Was 1.5 m and .9: the bloom (bloom-rules.js) spread a wide halo round every lamp at dusk.
  assert.ok(HALO.size<1.5&&HALO.level<.9&&HALO.level>.5&&HALO.grow>0)
  assert.equal(poolLevel(0),POOL.level)
  assert.ok(Math.abs(poolLevel(1)-POOL.level*POOL.snow)<1e-12)
  assert.ok(poolLevel(.5)<poolLevel(0)&&poolLevel(.5)>poolLevel(1))
  // White snow (winter.js snowWhite, about .84) under a full lamp's pool: less over the top than before.
  assert.ok(.84+poolLevel(1)<.84+.4)
})

test('B1982 the town glow is worked out again before the eye could tell: less than one step of the screen', () => {
  const was={x:NaN,z:NaN,cloud:0,level:0};assert.equal(glowMoved(was,0,0,.5,.1),true);assert.equal(glowMoved(was,1,-2,.5,.1),false)
  assert.equal(glowMoved(was,GLOW_STEP,0,.5,.1),true);assert.equal(glowMoved(was,GLOW_STEP,0,.505,.1),true);assert.equal(glowMoved(was,GLOW_STEP,0,.505,.103),true)
  let worst=0;const list=[['A',0,0,1500,.3],['B',4000,3000,9000,1]]
  for(let x=-9000;x<=9000;x+=250)for(let k=0;k<8;k++){
    const a=k*Math.PI/4,dx=Math.sin(a),dz=Math.cos(a),s=GLOW_STEP
    worst=Math.max(worst,GLOW.dusk*Math.abs(townGlow(dx,dz,x,500,list,.5)-townGlow(dx,dz,x+s,500+s,list,.5)),
      Math.abs(GLOW.dusk*townGlow(dx,dz,x,500,list,.5)-(GLOW.dusk-.002)*townGlow(dx,dz,x,500,list,.504)))
  }
  assert.ok(worst<1/255,'a step of '+worst)
})
