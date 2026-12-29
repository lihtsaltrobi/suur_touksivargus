// B2075: the second furniture collection (tools/blender/home_items.py): sizes, corners, colours, and that nothing floats.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {homePieces} from '../public/home-pieces.js'
import {pieces} from '../public/furniture-rules.js'
import {catalog,styles} from '../public/plugins/home/items.js'
import {HIGH,room,snap,hang,facesOf,canPlace,whyNot,high,lift,terraceOf,windowsOf} from '../public/plugins/home/layout.js'
import {listings,roomOf} from '../public/plugins/maakler/rules.js'
import {read,extend,place,want,ready,without} from '../public/furniture-model.js'
import {T,group,batch} from '../public/art.js'

const dir=new URL('../public/models/',import.meta.url),packs=[...new Set(Object.values(homePieces).map(p=>p.pack))],models=new Map()
for(const p of packs){const b=readFileSync(new URL('home-'+p+'.glb',dir));assert.ok(b.length<340e3,p+' is '+b.length);for(const [k,m] of read(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)))models.set(k,m)}
extend(homePieces)
const span=(m,k)=>{let a=1/0,b=-1/0;for(let i=k;i<m.pos.length;i+=3){a=Math.min(a,m.pos[i]);b=Math.max(b,m.pos[i])}return [a,b]}

test('the packs hold the pieces of the table, in its sizes and colours, with few corners',()=>{
  assert.deepEqual([...models.keys()].sort(),Object.keys(homePieces).sort());assert.deepEqual(readdirSync(dir).filter(f=>f.startsWith('home-')).sort(),packs.map(p=>'home-'+p+'.glb').sort())
  for(const [k,p] of Object.entries(homePieces)){
    assert.ok(!pieces[k],k+' is in both collections');const m=models.get(k),n=m.index.length/3
    assert.ok(n<=2700,k+' has '+n+' triangles')
    assert.deepEqual(m.area.map(a=>a.name).sort(),Object.keys(p.colours).sort(),k)
    const [x,y,z]=[0,1,2].map(i=>span(m,i))
    // Its middle is the middle of its place, and it stands on 0: so nothing floats over the floor or before the wall.
    for(const [q,size] of [[x,p.size[0]],[z,p.size[2]]]){assert.ok(Math.abs(q[0]+q[1])<.02,k+' is off its middle');assert.ok(Math.abs(q[1]-q[0]-size)<.03,k)}
    assert.ok(Math.abs(y[0])<.013,k+' starts at '+y[0]);assert.ok(Math.abs(y[1]-p.size[1])<.03,k)
  }
  assert.ok(Object.values(homePieces).reduce((s,p)=>s+models.get(Object.keys(homePieces).find(k=>homePieces[k]===p)).index.length/3,0)/models.size<1100,'on average')
})
test('every item is in a size a home has room for, stands where it belongs and has a look',()=>{
  for(const [t,c] of Object.entries(catalog)){
    assert.ok(styles[c.style],t)
    const h=high(t);assert.ok(h<=HIGH-.2,t+' is '+h+' high');assert.ok(c.w<=2.65&&c.d<=2.5,t);assert.ok(c.at!=='top'||c.w<=.65&&c.d<=.55&&h<=.75,t+' is too big for a table')
    if(homePieces[t]){const [w,y,d]=homePieces[t].size;assert.ok(c.w>=w-.001&&c.d>=d-.001&&(c.top||c.flat||c.h>=y-.001),t+' is bigger than its place')}
    if(c.top)assert.ok(c.top<=1.2&&Math.abs(c.top-(models.get(t)?span(models.get(t),1)[1]:c.top))<.02,t+': the things on it would float or sink')
    const at=()=>{
      if(c.at==='wall'){for(const f of facesOf(room))for(let u=f.lo;u<f.hi;u+=.5){const q=hang(t,f,u,1.6);if(!whyNot(q,[],room))return q}return null}
      if(c.at==='top')return null
      for(let x=-4;x<5;x+=.5){const q=snap(t,0,x,-1);if(canPlace(q,[]))return q}
    }
    if(c.at!=='top'&&!c.out){const q=at();assert.ok(q,t+' has no place in Korter 62');if(c.at==='wall')assert.ok(q.y>=.05&&q.y+h<=HIGH);if(c.at==='ceiling')assert.ok(Math.abs(lift(q)+h-HIGH)<.02,t+' does not reach the ceiling')}
  }
})
test('B2075: curtains go before a window or the glass wall, garden things on a terrace, and nothing else hangs on glass',()=>{
  const homes=listings.filter(l=>!l.house).map(roomOf),open=homes.filter(terraceOf),curtains=Object.keys(catalog).filter(t=>catalog[t].window),outs=Object.keys(catalog).filter(t=>catalog[t].out)
  const bare=new Set();assert.ok(curtains.length>=4&&outs.length>=6&&open.length>=8)
  for(const rm of [room,...homes])for(const t of curtains){
    const all=facesOf(rm).filter(f=>f.holes?.length||f.glass).flatMap(f=>{const l=[];for(let u=f.lo;u<=f.hi;u+=.5)l.push([f,hang(t,f,u,1)]);return l})
    for(const [f,q] of all){if(f.holes)assert.ok(windowsOf(rm).some(x=>Math.abs(x-q.x)<.01));assert.ok(q.y>=.05&&Math.abs(q.y+high(t)-catalog[t].window)<.03)}
    // In a few homes a partition meets the wall right beside the window.
    if(!all.some(([,q])=>!whyNot(q,[],rm))){bare.add(rm);assert.ok(all.every(([,q])=>/Vahesein/.test(whyNot(q,[],rm))),t+' '+rm.width)}
    assert.match(whyNot(hang(t,facesOf(rm).find(f=>f.r===1),0,1),[],rm),/akna ette/)
  }
  assert.ok(bare.size<=6,'homes where some curtain has no place: '+bare.size)
  for(const rm of open){
    const z=terraceOf(rm),glass=facesOf(rm).find(f=>f.glass);assert.match(whyNot(hang('bogpicture',glass,glass.lo+1,1.6),[],rm),/Klaasile/)
    for(const t of outs){
      let ok=0;for(let x=z.x-z.w/2;x<z.x+z.w/2;x+=.5)for(let q=z.z-z.d/2;q<z.z+z.d/2;q+=.5)for(const r of [0,1])ok+=canPlace(snap(t,r,x,q,rm),[],rm)
      assert.ok(ok,t+' has no place on the terrace of '+rm.width);assert.match(whyNot(snap(t,0,0,2,rm),[],rm),/terrassile/)
    }
  }
  for(const t of outs)assert.match(whyNot(snap(t,0,0,-1),[],room),/selles kodus/)
})
test('a pack comes when its first piece is put down; till then what is here stands, and a box when it cannot be had',async()=>{
  await want();assert.equal(ready('living'),false)
  const g=group(new T.Group());place(g,'sofa',{x:3});place(g,'fireplace',{});batch(g)
  const mesh=g.children[0],n=mesh.geometry.index.count;assert.ok(n>0,'the sofa at once');assert.equal(ready('kitchen'),false,'only the pack that is wanted')
  await want('living');assert.ok(mesh.geometry.index.count>n,'then the fire');assert.equal(ready('kitchen'),false)
  without(()=>{const k=group(new T.Group());place(k,'fireplace',{});batch(k);assert.equal(k.children[0].geometry.index.count,36)})
})
