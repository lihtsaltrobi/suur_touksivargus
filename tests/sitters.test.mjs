// B2064: whoever sits in a room sits the right way round: with the back to the chair's back, or at a bench or stool facing
// the table. The seats are the ones the rooms give their people (staff.js, diners.js), the furniture is what the room built.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {built} from './helpers/rooms.mjs'
const {solid}=await import('../public/city.js'),{furnish}=await import('../public/places.js'),{room}=await import('../public/shop-art.js')
const {shops}=await import('../public/shop-rules.js'),{plans,placePlan,placeRoles,shopSpots}=await import('../public/staff-rules.js')
const {layouts,shopLayout}=await import('../public/diners-rules.js')

// Their backs stand at -z of the piece, so one sits looking along its +z (measured on the models below).
const backed=['chair','officechair','shellchair','armchair','sofa','booth'],plain=['bench','plankbench','stool'],tables=['officedesk','cafe','cafetable','pubtable','planktable','dining','table','desk']
const sits=list=>(list||[]).filter(s=>s&&(s.sit!=null||s.y!=null))
function check(name,w,seats){
  let n=0
  for(const s of seats){
    const fx=-Math.sin(s.a),fz=-Math.cos(s.a),near=set=>w.kit.filter(k=>set.includes(k.name)).map(k=>({e:k.e,name:k.name,d:Math.hypot(k.e[12]-s.x,k.e[14]-s.z)})).sort((a,b)=>a.d-b.d)[0]
    const at=`${name}: the one at ${s.x.toFixed(2)}, ${s.z.toFixed(2)}`,c=near([...backed,...plain]),t=near(tables)
    if(!c||c.d>.75)continue // the sauna's own shelves
    n++
    if(backed.includes(c.name))assert.ok((fx*c.e[8]+fz*c.e[10])/Math.hypot(c.e[8],c.e[10])>.9,at+' sits backwards on the '+c.name)
    if(t&&t.d<1.9)assert.ok((fx*(t.e[12]-s.x)+fz*(t.e[14]-s.z))/t.d>.5,at+' has the back to the '+t.name)
  }
  return n
}
test('the chairs have their backs at -z',async()=>{
  const F=await import('../public/furniture-model.js');await F.want()
  for(const name of backed){
    const m=F.model(name);let top=0,z=0,n=0
    for(let i=0;i<m.n;i++)top=Math.max(top,m.pos[i*3+1])
    for(let i=0;i<m.n;i++)if(m.pos[i*3+1]>top*.75){z+=m.pos[i*3+2];n++}
    assert.ok(z/n<-.1,name+' '+z/n)
  }
})
test('all who sit in the rooms sit the right way round',async()=>{
  let n=0
  for(const id of readdirSync(new URL('../public/plugins/',import.meta.url))){
    const m=await import('../public/plugins/'+id+'/index.js'),w=await built(w=>{try{m.enter(w)}finally{try{m.exit()}catch{/* half built without a page */}}})
    n+=check(id,w,w.hired.flatMap(h=>sits([h.staff,...h.spots||[]])))
  }
  assert.ok(n>=7,'the broker, the clients and those who wait: '+n)
  for(const s of shops)if(s.room)n+=check(s.id,await built(w=>room(w,s,solid)),[...sits(shopSpots[s.id]),...(layouts[shopLayout[s.id]]||[]).flatMap(t=>t.seats)])
  for(const kind of ['toitlustus',...Object.keys(placeRoles).filter(k=>!['toitlustus','pood'].includes(k))]){
    const place={id:5,name:'X',kind,type:'X'},plan=plans[placePlan(place)]
    n+=check(kind,await built(w=>furnish(w,place,null)),kind==='toitlustus'?layouts.place.flatMap(t=>t.seats):sits([plan.staff,...plan.spots]))
  }
  assert.ok(n>120,'seats looked at: '+n)
})
