// B2065: Uksematt, the portal of homes for sale: every home has a listing with its own words, plan and pictures, the search
// and the comparison are right, and the pictures are of the homes as they are now.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {listings,byId,plan} from '../public/plugins/maakler/rules.js'
import {shotsOf,roomNames,photo,thumb,photoKey,search,prices,sizes,sorts,readKept,flip,compareMost,traits,facts,line,compare,drawing,perM2,floorsOf} from '../public/portal-rules.js'
import {roomCams} from '../dev/home-photo-rules.mjs'
import {homes} from '../public/luxury-rules.js'
import {houseCams} from '../dev/house-photo-rules.mjs'

const kept=JSON.parse(readFileSync(new URL('../dev/home-photos.json',import.meta.url))),valid=id=>Object.hasOwn(byId,id)
test('the pictures are of the homes as they are now: node dev/home-photos.mjs takes the missing and the old ones',()=>{
  const old=[]
  let bytes=0
  for(const l of listings){
    const kinds=shotsOf(l);assert.ok(kinds.length>=4&&kinds.length<=(l.house?10:6),l.id+' '+kinds)
    for(const k of kinds)assert.ok(roomNames[k],k)
    // A home that has no pictures yet shows its plan; one whose pictures show another home is a mistake.
    if(kept[l.id]&&kept[l.id].key!==photoKey(l))old.push(l.id)
    if(!kept[l.id])continue
    for(const k of kept[l.id].kinds){
      const f=new URL('../public'+photo(l,k).split('?')[0],import.meta.url)
      assert.ok(existsSync(f),l.id+' '+k);const n=statSync(f).size;bytes+=n;assert.ok(n>3000&&n<160000,l.id+' '+k+' '+n)
    }
  }
  assert.deepEqual(old,[]);assert.ok(Object.keys(kept).length>=48)
  assert.ok(bytes<14e6,'all pictures '+bytes)
})
test('the photographer stands inside the room and looks down into it',()=>{
  for(const l of listings){
    if(l.house){const c=houseCams(l.house);for(const k of shotsOf(l))assert.equal(c[k]?.filter(Number.isFinite).length,6,l.id+' '+k);continue} // B2074
    const cams=roomCams(l);for(const k of shotsOf(l))if(!['maja','kant'].includes(k)){
      const c=cams[k];assert.ok(c,l.id+' '+k)
      assert.ok(Math.abs(c[0])<l.w/2&&Math.abs(c[2])<l.d/2&&c[1]<2.8&&c[4]<c[1]&&c.every(Number.isFinite),l.id+' '+k+' '+c)
    }
  }
})
test('the search: town, price, size, rooms, garage and the order',()=>{
  assert.equal(search(listings).length,listings.length)
  const a=search(listings,{city:'Tallinn',price:3000,size:30,rooms:3,sort:'kallis'})
  assert.ok(a.length);for(const l of a)assert.ok(l.city==='Tallinn'&&l.price<=3000&&l.m2>=30&&l.rooms>=3)
  assert.deepEqual(a.map(l=>l.price),a.map(l=>l.price).sort((x,y)=>y-x))
  for(const l of search(listings,{rooms:1}))assert.equal(l.rooms,1)
  assert.equal(search([{...byId.rapla,garage:2},byId.pikk],{garage:true}).length,1)
  assert.ok(search(listings,{sort:'ruut'}).every((l,i,all)=>!i||l.price/l.m2>=all[i-1].price/all[i-1].m2))
  for(const [v] of prices)assert.ok(search(listings,{price:v}).length);for(const [v] of sizes)assert.ok(search(listings,{size:v}).length);assert.equal(sorts.length,4)
})
test('favourites and the comparison are kept, and rubbish in the browser store is not',()=>{
  assert.deepEqual(readKept(null,valid),{fav:[],cmp:[]});assert.deepEqual(readKept('{oops',valid),{fav:[],cmp:[]})
  assert.deepEqual(readKept(JSON.stringify({fav:['pikk','nope','pikk'],cmp:listings.map(l=>l.id)}),valid),{fav:['pikk'],cmp:listings.slice(0,3).map(l=>l.id)})
  assert.deepEqual(flip(['a'],'a'),[]);assert.deepEqual(flip(['a','b','c'],'d',compareMost),['a','b','c'])
  const rows=compare([byId.pikk,byId.kristiine]),price=rows.find(r=>r.name==='Hind')
  assert.ok(price.cells[1].best&&!price.cells[0].best);assert.ok(rows.find(r=>r.name==='Suurus').cells[0].best);assert.ok(!rows.find(r=>r.name==='Garaaž').cells.some(c=>c.best))
})
test('every home has words, facts and a plan with its rooms and furniture inside the walls',()=>{
  const said=new Set()
  for(const l of listings){
    const t=traits(l,listings);assert.ok(t.good.length&&t.bad.length&&t.good.length<=3&&t.bad.length<=3,l.id);said.add(JSON.stringify(t))
    for(const [k,v] of facts(l))assert.ok(k&&v&&!/undefined|NaN/.test(v),l.id+' '+k+' '+v)
    assert.match(line(l),l.house?/^\d+ m² · \d+ tuba · garaaž \d+ autole$/:/^\d+ m² · \d+ tuba · \d+\/\d+ korrus$/);assert.ok(perM2(l)>0)
    const q=drawing(l),out=s=>s.x<-l.w/2-.2||s.z<-l.d/2-.2||s.x+s.w>l.w/2+.2||s.z+s.d>l.d/2+.2
    if(l.house){assert.ok(floorsOf(l).length===homes[l.house].floors.length&&floorsOf(l).every((n,f)=>{const d=drawing(l,undefined,f);return n&&d.rooms.length>=(f?1:5)&&d.furniture.length>5&&![...d.rooms,...d.walls,...d.furniture].some(out)}),l.id);continue}
    assert.equal(q.rooms.length,plan(l).zones.filter(z=>z.kind!=='köögiNurk').length);assert.ok(![...q.rooms,...q.walls,...q.furniture].some(out),l.id)
  }
  assert.ok(said.size>=12,'different homes say different things: '+said.size)
})
test('the pictures are asked for in an opened listing only; the list has a small one of each home as its card comes into view',()=>{
  const s=readFileSync(new URL('../public/portal.js',import.meta.url),'utf8'),at=s.indexOf('function gallery'),end=s.indexOf('function deal')
  assert.ok(at>0&&!s.slice(0,at).includes('R.photo(')&&!s.slice(end).includes('R.photo('))
  assert.equal(s.split('R.thumb(').length,2);assert.ok(s.includes('dataset.src=R.thumb(l)')&&s.includes('IntersectionObserver'))
  for(const l of listings)if(kept[l.id]){const f=new URL('../public'+thumb(l).split('?')[0],import.meta.url);assert.ok(existsSync(f)&&statSync(f).size<30000,l.id)}
})
