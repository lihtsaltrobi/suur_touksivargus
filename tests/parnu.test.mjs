// B1594: Pärnu by the season (parnu-rules.js): the crowd and its Finnish tourists by season and place, the beach,
// the winter restaurant owners, the Finns' talk and the made-up names.
import test from 'node:test'
import assert from 'node:assert/strict'
import {zones,crowd,finnShare,pairShare,walkers,busy,finn,dress,promenade,river,spas,bar,sunbathers,kiosk,kioskOpen,
  owners,restaurants,moan,daytime,lines,brand,ask,answer,shore,length,chatLines} from '../public/parnu-rules.js'
import {parnu,finns} from '../public/parody-names.js'
import {parody} from '../server/parody.mjs'
import {personality,begin,reply,end} from '../public/talk.js'
import {spots} from '../public/chats-rules.js'
import {phrase,random,tongues} from '../public/tourists-rules.js'
import {collect} from '../tools/voice-lines.mjs'

const seasons=['winter','spring','summer','autumn']
const beach=shore(400,30),prom=shore(400,0),spa=spas[0],old={x:-12250,z:117540},tallinn={x:600,z:120}
const mean=f=>{let n=0;for(let i=0;i<4000;i++)n+=f(i);return n/4000}

test('the parts of Pärnu: beach, riverside, old town and spas; nothing outside the town',()=>{
  assert.ok(zones(beach.x,beach.z).beach&&zones(prom.x,prom.z).beach)
  assert.ok(zones(...river[2]).river&&zones(old.x,old.z).centre&&zones(spa.x,spa.z).spa)
  assert.equal(zones(tallinn.x,tallinn.z),null)
  for(const s of seasons){
    assert.equal(crowd(tallinn.x,tallinn.z,s),1);assert.equal(finnShare(tallinn.x,tallinn.z,s),0);assert.equal(pairShare(tallinn.x,tallinn.z,s),null)
    for(let i=0;i<200;i++)assert.equal(walkers(tallinn.x+i,tallinn.z,40+i,s,i),1,'one walker a stretch outside Pärnu')
    assert.equal(busy(tallinn.x,tallinn.z,s),18)
  }
})

test('summer is crowded by the sea, winter empty but for the spas; spring and autumn between',()=>{
  const at=(q,s)=>crowd(q.x,q.z,s)
  assert.ok(at(beach,'summer')>=2&&at(beach,'winter')<.1)
  assert.ok(at(beach,'spring')<at(beach,'summer')&&at(beach,'spring')>at(beach,'winter'))
  assert.ok(at(beach,'autumn')<at(beach,'summer')&&at(beach,'autumn')>at(beach,'winter'))
  assert.ok(crowd(...river[2],'summer')>1.5&&at(old,'summer')>1.5)
  // In winter the spas are the busiest places, and the town is emptier than anywhere else in the country.
  assert.ok(at(spa,'winter')>at(old,'winter')&&at(spa,'winter')>at(beach,'winter'))
  assert.ok(at(old,'winter')<1&&crowd(-12900,118900,'winter')<1)
  // Walkers a stretch: many on the long beach stretches in summer, nearly none there in winter.
  const summer=mean(i=>walkers(prom.x,prom.z,120,'summer',i)),winter=mean(i=>walkers(prom.x,prom.z,120,'winter',i))
  assert.ok(summer>4&&summer<=5,'summer '+summer);assert.ok(winter<.1,'winter '+winter)
  const spaWinter=mean(i=>walkers(spa.x,spa.z,60,'winter',i)),oldWinter=mean(i=>walkers(old.x,old.z,60,'winter',i))
  assert.ok(Math.abs(spaWinter-1)<.01&&oldWinter>.25&&oldWinter<.45,spaWinter+' '+oldWinter)
  assert.ok(busy(prom.x,prom.z,'summer')>18&&busy(prom.x,prom.z,'winter')===18)
})

test('about half the summer crowd by the sea is Finnish, decided once per walker',()=>{
  const share=(q,s)=>mean(i=>finn('300,600,'+i,q.x,q.z,s)?1:0)
  const b=share(beach,'summer');assert.ok(b>.4&&b<.6,'beach '+b)
  const r=share({x:river[2][0],z:river[2][1]},'summer');assert.ok(r>.4&&r<.6,'river '+r)
  assert.ok(share(beach,'winter')<.15&&share(spa,'winter')>share(old,'winter'))
  assert.equal(share(tallinn,'summer'),0)
  for(let i=0;i<50;i++){
    const id='0,0,'+i
    assert.equal(finn(id,beach.x,beach.z,'summer'),finn(id,beach.x,beach.z,'summer'))
    assert.equal(walkers(prom.x,prom.z,90,'summer',i),walkers(prom.x,prom.z,90,'summer',i))
    assert.deepEqual(dress({gear:0},id,'summer'),dress({gear:0},id,'summer'))
  }
  // Caps, sun hats and bobble hats; some in a blue and white scarf.
  const looks=Array.from({length:400},(_,i)=>dress({gear:0},'x'+i,'winter'))
  assert.ok(looks.every(q=>[1,3].includes(q.gear))&&looks.filter(q=>q.gear===1).length>200)
  assert.ok(looks.some(q=>q.scarf===2)&&looks.some(q=>!q.scarf))
  assert.ok(Array.from({length:200},(_,i)=>dress({},'y'+i,'summer').gear).some(g=>g===6))
})

test('sunbathers lie on the sand in summer only, the same for everyone',()=>{
  const near=s=>sunbathers(s,beach.x,beach.z,100)
  assert.ok(near('summer').length>30);assert.equal(near('winter').length,0)
  assert.ok(near('spring').length<near('summer').length/4)
  assert.deepEqual(near('summer'),near('summer'))
  for(const q of near('summer')){
    assert.ok(Math.hypot(q.x-beach.x,q.z-beach.z)<=100)
    assert.ok(['back','front','sit','stand'].includes(q.kind))
  }
  assert.equal(sunbathers('summer',tallinn.x,tallinn.z,100).length,0)
  assert.ok(length>700&&kioskOpen('summer')&&!kioskOpen('winter')&&zones(kiosk.x,kiosk.z).beach)
})

test('restaurant owners sigh only in winter, by day',()=>{
  assert.deepEqual(owners('winter',12*60),restaurants)
  for(const s of ['spring','summer','autumn'])for(let m=0;m<1440;m+=30)assert.deepEqual(owners(s,m),[])
  assert.deepEqual(owners('winter',22*60),[]);assert.deepEqual(owners('winter',6*60),[])
  assert.ok(daytime(9*60)&&!daytime(18*60)&&daytime(-11*60))
  assert.ok(lines.et.moan.includes('Kliente pole…')&&lines.et.moan.includes('Kliente pole… Suvel olid soomlased.'))
  let said=0
  for(let t=0;t<600;t++){const l=moan(restaurants[0],t);if(l){said++;assert.ok(lines.et.moan.includes(l))}assert.equal(moan(restaurants[0],t),l)}
  assert.ok(said>60&&said<300,'now and then: '+said)
})

test('Finnish lines are in the fi block only, short, and the Estonian voices leave them out',()=>{
  const fi=[...lines.fi.hello,...lines.fi.chat,...lines.fi.cold,...Object.values(lines.fi.ask).flat(),...Object.values(lines.fi.answer).flat(2),
    ...lines.fi.refuse,...lines.fi.angry,...lines.fi.leave,...lines.fi.hurt]
  for(const l of fi)assert.ok(l.trim()===l&&l.length>1&&l.length<=44,l)
  for(const w of ['Missä on karaokebaari?','Onko täällä longeroa?','Kippis!','Pärnu on kesäpääkaupunki!'])assert.ok(lines.fi.chat.includes(w),w)
  assert.equal(lines.fi.dirs.length,8)
  assert.deepEqual(Object.keys(lines),['fi','et'])
  const voiced=new Set(collect().map(r=>r.text))
  for(const l of fi)assert.ok(!voiced.has(l),'not voiced: '+l)
  assert.ok(voiced.has('Kliente pole… Suvel olid soomlased.'))
  assert.equal(chatLines('winter'),lines.fi.cold);assert.equal(chatLines('summer'),lines.fi.chat)
})

test('the bar and the drink are made up, no real bar, brand or song',()=>{
  const shown=parody({id:156832,kind:'ooklubi',name:'Coco Loco Karaoke Baar'},true)
  assert.equal(shown.name,'Karaoke Kokko-Lokko');assert.equal(bar.name,shown.name)
  assert.equal(brand,'Lonkku Longero');assert.ok(finns.brands.some(b=>b.name===brand))
  const real=['coco loco','alex maja','hartwall','original long drink','koff','karhu','olvi','lapin kulta','saku','le coq','alko',
    'napue','koskenkorva','finlandia','pingviin','balbiino','premia','tallink','viking','eckerö','helsinki','tervise paradiis']
  const all=JSON.stringify(parnu).toLowerCase()
  for(const r of real)assert.ok(!all.includes(r),r)
})

test('E on a Finn: a Finnish question, Estonian replies and a Finnish answer pointing to the bar',()=>{
  const q=personality('-41,396,7','fi')
  assert.equal(q.lang,'fi')
  const kinds=new Set()
  for(let count=0;count<4;count++){
    const s=begin(q,{count})
    kinds.add(s.quest)
    assert.ok(Object.values(lines.fi.ask).flat().map(l=>l.replace('{brand}',brand)).includes(s.say),s.say)
    assert.equal(s.choices.length,3);assert.ok(s.choices.every(c=>!/[{}]/.test(c.text)))
    const a=reply(s,0,{bar:{dist:'340\u00a0m',dir:0}})
    assert.ok(a.done&&a.choices.length===0&&!/[{}]/.test(a.say))
    if(s.quest==='karaoke')assert.ok(a.say.includes('Kokko-Lokko'),a.say)
    assert.ok(reply(s,1).done&&reply(s,2).say!==reply(s,1).say)
  }
  assert.deepEqual([...kinds].sort(),['karaoke','longero'])
  assert.ok(begin(q,{wanted:true}).done&&lines.fi.refuse.includes(begin(q,{wanted:true}).say))
  assert.ok(lines.fi.leave.includes(end(begin(q),'away').say))
  const over={...begin(q),done:true};assert.equal(answer(over,0),over)
  // An ordinary walker still talks as before.
  assert.ok(begin(personality('0,0,1')).choices.length===3&&!begin(personality('0,0,1')).quest)
})

test('pairs: Finnish ones in summer Pärnu and beside the beach promenade, none there in winter, unchanged elsewhere',()=>{
  const on=()=>12,tile=(x,z,ways)=>({x,z,ways})
  const beachTile=tile(-12300,118800,[{line:promenade.slice(1,5),width:2}])
  const summer=spots(beachTile,on,'summer'),winter=spots(beachTile,on,'winter')
  assert.ok(summer.length>=3,'summer pairs '+summer.length);assert.equal(winter.length,0)
  assert.equal(spots(beachTile,on).length,0,'no season, no footway pairs')
  const street=k=>({line:[[-12600+k*3,117300+k*40],[-11900+k*3,117300+k*40]],width:8,kind:'residential'})
  const town=tile(-12300,117600,Array.from({length:12},(_,k)=>street(k)))
  const all=spots(town,on,'summer')
  assert.ok(all.filter(s=>s.lang==='fi').length>all.length*.2,'Finnish pairs in summer')
  const ways=Array.from({length:12},(_,k)=>({line:[[0,k*40],[290,k*40]],width:8,kind:'residential'}))
  assert.deepEqual(spots(tile(150,150,ways),on,'summer'),spots(tile(150,150,ways),on))
  // Their mumble is Finnish: first-syllable stress, no sh or ch, the same for the same seed.
  const said=phrase('fi',random(3),110)
  assert.deepEqual(phrase('fi',random(3),110),said)
  assert.ok(said.syllables[0].level===1&&said.syllables.every(s=>s.c!=='sh'&&s.c!=='ch'))
  assert.ok(tongues.fi.vowels.length===8)
})
