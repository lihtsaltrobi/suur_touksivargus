// B2076: homes furnished in a style: every home for sale, Korter 62 and homes one builds, in all four styles.
import test from 'node:test'
import assert from 'node:assert/strict'
import {listings,roomOf} from '../public/plugins/maakler/rules.js'
import {catalog,room,fresh,wire,readLayout,limitOf,canPlace,bounds,facesOf,high} from '../public/plugins/home/layout.js'
import {homeStyles,styleIds,furnished,zonesOf,inZone,walk,packageOf,worth,styleShots,stylePhoto} from '../public/plugins/home/styles.js'
import {countPaid,priceOf} from '../public/plugins/home/price-rules.js'
import {looks,lookOf} from '../public/portal-rules.js'
import {old} from '../dev/style-photos.mjs'
import {existsSync} from 'node:fs'
const rooms=[...listings.filter(l=>!l.house).map(l=>[l.id,roomOf(l)]),['korter',room]]
const like=(t,...list)=>list.includes(t)||list.includes(catalog[t].piece)
const beds=['bed','singlebed','bunk','canopybed','taxibed'],seats=['sofa','armchair','chair','rocker','cafe','dining']
test('every home in every style: valid by the rules the server uses, ways and doors free, windows not behind tall things, and what a home needs',()=>{
  for(const [id,rm] of rooms)for(const style of styleIds){
    const at=id+' '+style,l=furnished(rm,style),S=homeStyles[style]
    assert.equal(l.wall,S.wall,at);assert.equal(l.floor,S.floor,at);assert.ok(l.items.length>=12&&l.items.length<=limitOf(rm),at+': '+l.items.length)
    const back=readLayout(JSON.parse(JSON.stringify(wire(l))),rm);assert.ok(back,at);assert.equal(back.items.length,l.items.length,at);assert.equal((back.aside||[]).length,0,at)
    assert.ok(walk(l.items,rm),at+': one cannot walk through')
    for(const f of facesOf(rm))for(const [a,b2] of f.holes||[])for(const o of l.items){
      if((catalog[o.t].at||'floor')!=='floor'||high(o.t)<1.3)continue
      const b=bounds(o),side=f.r%2?'z':'x',near=f.r%2?Math.abs(o.x-f.at)-b.w/2:Math.abs(o.z-f.at)-b.d/2,half=f.r%2?b.d/2:b.w/2
      if(near<.35)assert.ok(o[side]+half<=a+.04||o[side]-half>=b2-.04,at+': '+o.t+' before a window')
    }
    const kinds=l.items.map(o=>o.t);assert.ok(kinds.some(t=>like(t,...beds)),at+': no bed');assert.ok(kinds.some(t=>like(t,'stove')),at+': no stove');assert.ok(kinds.some(t=>like(t,...seats)),at+': no seat')
    for(const z of zonesOf(rm).filter(z=>/magamistuba|lastetuba/.test(z.kind)&&!z.open))assert.ok(l.items.some(o=>inZone(o,z)&&like(o.t,...beds)),at+': '+z.kind+' has no bed')
  }
})
test('the same home comes out the same each time, and its price is what its pieces cost in the list',()=>{
  for(const [id,rm] of rooms.slice(0,12))for(const style of styleIds){
    const a=furnished(rm,style);assert.deepEqual(furnished(rm,style),a);const p=packageOf(rm,style,id)
    assert.deepEqual(p.layout,a);assert.equal(p.price,Object.entries(countPaid(a)).reduce((s,[t,n])=>s+n*priceOf(t),0));assert.equal(worth(a),p.price);assert.ok(p.price>200)
  }
})
test('one room anew: the others stay as they are, and the walls too',()=>{
  for(const [id,rm] of rooms.filter(([,r])=>zonesOf(r).length>1).slice(0,14)){
    const zones=zonesOf(rm),base=furnished(rm,'pohja')
    zones.forEach((z,only)=>{const l=furnished(rm,'luksus',{only,base}),kept=base.items.filter(o=>!inZone(o,z));for(const o of kept)assert.ok(l.items.includes(o),id+' '+only+' '+o.t);assert.equal(l.wall,base.wall);assert.ok(readLayout(wire(l),rm).items.length===l.items.length);assert.ok(walk(l.items,rm))})
  }
})
test('homes one built oneself, of any size',()=>{
  for(const [w,d] of [[5,4],[6,6],[8,5],[11,9],[18,14]])for(const style of styleIds){
    const rm={...room,width:w,depth:d,spawn:{x:0,z:d/2-1.1}},l=furnished(rm,style)
    assert.ok(l.items.length>5,w+'×'+d+' '+style);assert.ok(walk(l.items,rm));l.items.forEach((o,i)=>assert.ok(canPlace(o,l.items.filter((q,j)=>j!==i),rm),o.t))
  }
})
test('the listing: plain, empty and four styles; the pictures are of today’s rules',()=>{
  assert.deepEqual(looks.map(q=>q[0]),['','tuhi',...styleIds]);const l=listings[0]
  assert.equal(lookOf(l,'').price,0);assert.equal(lookOf(l,'tuhi').items.length,0);assert.equal(lookOf(l,'luksus').price,packageOf(roomOf(l),'luksus',l.id).price)
  for(const s of styleIds)for(const [c,k] of Object.entries(styleShots))for(const kind of k)assert.ok(existsSync(new URL('../public'+stylePhoto(s,c,kind).split('?')[0],import.meta.url)))
  assert.deepEqual(old(),[],'node dev/style-photos.mjs')
})
