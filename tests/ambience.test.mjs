// B1331, B1332: the sounds of the place and the hour (ambience-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {callDue,GAP,hear,character,species,ringing,bells,far,reach,dawn,traffic,most,each} from '../public/ambience-rules.js'
import {random} from '../public/tourists-rules.js'

const at=(district,quarter='',more={})=>({minutes:720,season:'summer',rain:0,snow:false,labels:['Harju maakond','Tallinn',district,quarter],sea:Infinity,trees:10,...more})

test('birds sing most at dawn and dusk, not at night, and fall silent in the rain', () => {
  const nomme=m=>hear(at('Nõmme linnaosa','',{minutes:m})).rates.song
  assert.ok(nomme(5.5*60)>nomme(13*60)*1.8&&nomme(20*60)>nomme(13*60)&&nomme(1*60)===0)
  assert.ok(hear(at('Nõmme linnaosa','',{minutes:330,rain:1})).rates.song<nomme(330)*.3)
  // Winter has few songbirds and more crows.
  const w=hear(at('Nõmme linnaosa','',{minutes:330,season:'winter'}))
  assert.ok(w.rates.song<nomme(330)*.4&&w.rates.crow>hear(at('Nõmme linnaosa','',{minutes:330})).rates.crow)
  assert.equal(species(720,'winter',()=>.1),'tit');assert.equal(species(19.5*60,'summer',()=>.1),'blackbird')
})

test('B2314: birds are heard now and then, not all the time', () => {
  const per=(d,m,trees)=>hear(at(d,'',{minutes:m,trees})).rates.song*60
  assert.ok(per('Kesklinna linnaosa',780,0)<1.5,'by day in the centre '+per('Kesklinna linnaosa',780,0))
  assert.ok(per('Nõmme linnaosa',780,20)<8)
  assert.ok(per('Nõmme linnaosa',330,20)>8,'at dawn in the pines they still sing')
})
test('B2315: the watched flocks together call a third as often, never two at once, and each still calls', () => {
  const kinds=[8,5,14,15,9,9],r=random(7),old=kinds.map(e=>({q:r()*e,e})),now=kinds.map(e=>({e,n:0}));let before=0,after=0,last=-99
  for(let t=0;t<3600;t+=.1){
    for(const o of old)if((o.q-=.1)<=0){before++;o.q=o.e*(.6+r()*.8)}
    for(const o of now)if(callDue(o,o.e,.1,t-last,r)){assert.ok(t-last>=GAP-1e-6);after++;o.n++;last=t}
  }
  assert.ok(after<before*.42&&after>before*.2,`${(before/60).toFixed(1)} a minute before, ${(after/60).toFixed(1)} now`)
  assert.ok(now.every(o=>o.n>60),'each is heard more than once a minute')
})
test('each part of town sounds its own: pines in Nõmme, traffic in the centre, sparrows in the Old Town, dogs in the estates', () => {
  const nomme=hear(at('Nõmme linnaosa')),centre=hear(at('Kesklinna linnaosa')),old=hear(at('Kesklinna linnaosa','Vanalinna asum'))
  const lasna=hear(at('Lasnamäe linnaosa','',{minutes:19*60})),country=hear({...at(''),labels:[]})
  assert.ok(nomme.rates.song>centre.rates.song*2&&nomme.rates.woodpecker>0&&centre.rates.woodpecker===0)
  assert.ok(centre.beds.hum>nomme.beds.hum*2&&country.beds.hum<nomme.beds.hum)
  assert.ok(old.rates.sparrow>0&&centre.rates.sparrow===0)
  assert.ok(lasna.rates.dog>centre.rates.dog*3)
  // Trees make a street greener and its birds livelier.
  assert.ok(hear(at('Mustamäe linnaosa','',{trees:25})).rates.song>hear(at('Mustamäe linnaosa','',{trees:0})).rates.song)
  // An unknown quarter is its district, another town its own middle way.
  assert.deepEqual(character(['','Tallinn','Lasnamäe linnaosa','Uus asum']),character(['','Tallinn','Lasnamäe linnaosa','']))
  assert.ok(character(['','Tartu','','']).hum<character(['','Tallinn','Kesklinna linnaosa','']).hum)
})

test('the city hums loudest at rush hour; gulls and waves by the sea; crickets on summer nights, owls in the woods', () => {
  assert.ok(traffic(8.5*60)>traffic(13*60)&&traffic(13*60)>traffic(3*60))
  assert.ok(dawn(5*60)>dawn(13*60))
  const shore=hear(at('Põhja-Tallinna linnaosa','Kalamaja asum',{sea:20})),inland=hear(at('Põhja-Tallinna linnaosa','Kalamaja asum',{sea:250})),far1=hear(at('Põhja-Tallinna linnaosa'))
  assert.ok(shore.beds.waves>.5&&inland.beds.waves===0&&shore.rates.gull>inland.rates.gull&&inland.rates.gull>0&&far1.rates.gull===0)
  const summer=hear(at('Nõmme linnaosa','',{minutes:60})),winter=hear(at('Nõmme linnaosa','',{minutes:60,season:'winter'}))
  assert.ok(summer.beds.crickets>.3&&winter.beds.crickets===0&&hear(at('Nõmme linnaosa')).beds.crickets===0)
  assert.ok(summer.rates.owl>0&&hear(at('Nõmme linnaosa')).rates.owl===0)
  assert.ok(hear(at('Kesklinna linnaosa','',{minutes:60})).beds.crickets<summer.beds.crickets/3)
})

test('the Old Town bells ring at the hours of service, heard only near by, louder closer', () => {
  const town={x:640,z:100}
  const noon=ringing(719,721,town.x,town.z).map(b=>b.name)
  assert.ok(noon.includes('Oleviste')&&noon.includes('Pühavaimu')&&!noon.includes('Nevski'))
  assert.ok(ringing(538,541,300,330).some(b=>b.name==='Nevski'))
  assert.deepEqual(ringing(700,718,town.x,town.z),[])
  assert.deepEqual(ringing(719,721,5000,5000),[])
  // A clock that jumps (a new day, a reload) rings nothing.
  assert.deepEqual(ringing(1430,10,town.x,town.z),[]);assert.deepEqual(ringing(100,800,town.x,town.z),[])
  assert.ok(far(50)>far(400)&&far(reach)===0&&bells.length===5)
  assert.ok(most<=4&&each<=2)
})
