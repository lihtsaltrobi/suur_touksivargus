import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {search,parse,rank,townOf,from,house} from '../public/address-search.js'
import {fare,ride,taxis} from '../public/taxi.js'

const towns=[['Tallinn',0,0,462120],['Tartu',117951,115110,102414],['Pärnu',-12268,117232,43528]]
const index={towns,places:[['Rüütli kohvik',-12100,117300]],streets:[
  ['Narva mnt',0,0,1300,100,'3 1290 110|5 1379 106|5a 1390 100'],
  ['Narva mnt',1,0,117900,114700,'5 117985 114756'],
  ['Rüütli',2,0,-12183,117488],
  ['Rüütli',0,0,-200,300,'1 -210 290'],
  ['Tartu mnt',0,0,1600,400,'2 1610 410'],
  ['Liiva tee',0,12,-8047,2058]
]}

test('the query splits into street, house number and town',()=>{
  assert.deepEqual(parse('Narva maantee 5a',['Tartu']),{street:'narva mnt',number:'5a',town:''})
  assert.deepEqual(parse('Rüütli 5, Pärnu'),{street:'ruutli',number:'5',town:'parnu'})
  assert.deepEqual(parse('rüütli tn 5 pärnu',['Pärnu']),{street:'ruutli',number:'5',town:'parnu'})
  // A town alone stays the search text, and a street called after a number keeps it.
  assert.deepEqual(parse('Tartu',['Tartu']),{street:'tartu',number:'',town:''})
  assert.deepEqual(parse('1. mai',[]),{street:'1 mai',number:'',town:''})
  assert.deepEqual([rank('Narva mnt','narva mnt'),rank('Narva mnt','narva'),rank('Vana-Narva','narva'),rank('Kanarvaku','narva'),rank('Kalda','narva')],[0,1,2,3,9])
})

test('a house number finds the house at the kerb, nearer towns first',()=>{
  const r=search(index,'narva mnt 5',{x:0,z:0})
  assert.deepEqual(r.slice(0,2).map(o=>[o.kind,o.name,o.town,o.x,o.z]),[['house','Narva mnt 5','Tallinn',1379,106],['house','Narva mnt 5','Tartu',117985,114756]])
  // From Tartu the Tartu one comes first.
  assert.equal(search(index,'Narva mnt 5',{x:117000,z:115000})[0].town,'Tartu')
  assert.equal(search(index,'narva mnt 5A, tallinn')[0].name,'Narva mnt 5a')
  assert.deepEqual(search(index,'narva mnt 5, tartu').map(o=>o.town),['Tartu'])
})

test('without the house number the street middle is offered and says so',()=>{
  const [r]=search(index,'Rüütli 5, Pärnu')
  assert.deepEqual([r.kind,r.name,r.town,r.x,r.z],['street','Rüütli','Pärnu',-12183,117488])
  assert.match(r.note,/Majanumbreid pole/)
  assert.match(search(index,'Rüütli 7, Tallinn')[0].note,/Maja 7 pole kaardil/)
  assert.deepEqual(house('1 -210 290|12b 3 4','12B'),{no:'12b',x:3,z:4})
})

test('a town comes before streets of its name, places last, and far streets name their town',()=>{
  const r=search(index,'Tartu')
  assert.deepEqual(r.map(o=>o.kind+':'+o.name),['town:Tartu','street:Tartu mnt'])
  assert.deepEqual(search(index,'rüütli',{x:-12000,z:117000}).map(o=>o.kind+':'+o.town),['street:Pärnu','street:Tallinn','place:'])
  assert.equal(search(index,'liiva')[0].town,'12 km Tallinnast')
  assert.equal(from('Tartu',3),'3 km Tartust')
  assert.deepEqual(townOf(towns,118500,115000),[1,0])
  assert.deepEqual(search(index,'x'),[])
})

test('the packed street index finds real Tallinn houses and Pärnu streets',()=>{
  const {streets}=JSON.parse(gunzipSync(readFileSync(new URL('../server/street-index.json.gz',import.meta.url))))
  const real={towns:JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url)))).towns,streets}
  const office=search(real,'Toompuiestee 35')[0]
  assert.equal(office.kind,'house');assert.ok(Math.hypot(office.x,office.z)<60)
  assert.equal(search(real,'Ülikooli 18, Tartu')[0].town,'Tartu')
  assert.equal(search(real,'Rüütli, Pärnu')[0].town,'Pärnu')
})

test('long rides are priced by distance',()=>{
  assert.deepEqual([fare(4999),fare(5000),fare(6000),fare(185000)],[52,53,53,179])
  for(let m=0;m<200000;m+=777)assert.ok(fare(m+777)>=fare(m))
  // To another town the roads may stop up to 3 km short; in town 300 m stays the limit.
  const long={points:[[0,0],[10000,0]],metres:10000}
  assert.deepEqual(ride(long,{x:10000,z:1500}),{why:'',quote:fare(10000+1500*1.3),tail:1500})
  assert.match(ride({points:[[0,0],[1000,0]],metres:1000},{x:1000,z:500}).why,/Sihtkohta tee ei vii/)
})

test('K on a long ride gets out at the pin for the full fare',()=>{
  const ctx=new Proxy({},{get:()=>()=>({})})
  globalThis.document={createElement:()=>({getContext:()=>ctx,width:0,height:0})}
  try{
    const p={x:0,z:2,a:0,ride:''},stats={money:250},notes=[]
    const town={tiles:new Map([['0,0',{ways:[{line:[[-400,0],[400,0]],width:7}]}]])}
    const root={add(){},remove(){}}
    const cab=taxis({p,stats,town,floor:()=>0,root,toast:t=>notes.push(t),ready:()=>''})
    // The map's way: along the street in town, the long road out of it.
    cab.router={way:(a,b)=>b.x>5000?{points:[[a.x,a.z],[10000,0]],metres:10000-a.x,ferry:false}:{points:[[a.x,a.z],[b.x,b.z]],metres:Math.hypot(b.x-a.x,b.z-a.z),ferry:false},loaded:()=>false,show(){}}
    cab.set(10000,1500)
    assert.equal(cab.why,'')
    const quote=cab.quote
    assert.equal(cab.order(),'')
    for(let i=0;i<3000&&cab.phase==='come';i++)cab.tick(.1)
    assert.equal(cab.phase,'wait')
    cab.board()
    assert.ok(cab.riding)
    const at=cab.skip()
    assert.equal(cab.phase,'');assert.equal(p.ride,'')
    assert.ok(Math.hypot(at.x-10000,at.z-1500)<.01,JSON.stringify(at))
    assert.equal(stats.money,250-quote)
    assert.match(notes.at(-1),/Kiirkerisid · Kohal · Taksosõit €/)
    assert.equal(cab.skip(),null)
  }finally{delete globalThis.document}
})
test('B1982: a way the map has found already is the taxi\'s too, and none is looked for again',()=>{
  const town={tiles:new Map()},root={add(){},remove(){}},p={x:0,z:2,a:0,ride:''};let asked=0
  const cab=taxis({p,stats:{money:9},town,floor:()=>0,root,toast(){},ready:()=>''}),found={points:[[0,0],[1000,0]],metres:1000,ferry:false}
  cab.router={way(){asked++;return found},loaded:()=>true,show(){}}
  cab.set(1000,30);assert.equal(asked,1);const {quote,why}=cab
  cab.unset();cab.set(1000,30,{x:0,z:2},found);assert.equal(asked,1);assert.deepEqual([cab.quote,cab.why],[quote,why])
  cab.set(1000,30,{x:0,z:2},null);assert.equal(asked,1);assert.ok(cab.why,'no way: it says so')
})
