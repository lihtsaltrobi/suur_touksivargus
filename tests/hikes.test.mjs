// B2321: the trails: every data file is whole, its line is walkable from end to end, the deck and the tower carry a foot everywhere, and what is kept of a walk.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/hike-rules.js'
import {files} from '../public/hike-list.js'
import {books} from '../public/nature-rules.js'
import {BOG} from '../public/landcover-rules.js'
import * as K from '../public/old-farm-kit.js'

test('five trails, each from a data file with words a player can read',()=>{
  assert.ok(files.length>=5);assert.equal(new Set(files.map(f=>f.id)).size,files.length)
  for(const t of R.trails){
    assert.ok(t.length>1500&&t.length<9000,t.id+' '+t.length)
    assert.ok(t.boards.length>=5,t.id);assert.ok(t.say.length<160)
    for(const b of t.boards){
      assert.ok(b.title.length<=28,b.title);assert.ok(b.text.length>60&&b.text.length<=230,t.id+' '+b.title+' '+b.text.length);assert.doesNotMatch(b.title+b.text,/[–—:]{2}|—/)
      assert.ok(t.near(b.x,b.z).d<3.2,'a board stands by the trail');if(b.book)assert.ok(books[b.book[0]].rules.kinds[b.book[1]],b.book.join())
    }
    for(const u of [-1.3,0,1.3])assert.ok(t.near(t.head.x+Math.cos(t.head.a)*u,t.head.z-Math.sin(t.head.a)*u).d>1.3,t.id+': the board at the head leaves the way free')
    assert.ok(t.marks.length>=8);assert.equal(new Set(t.boards.map(b=>b.title)).size,t.boards.length)
    for(const [what,book] of [['birds','bird'],['beasts','beast']])for(const [kind] of t[what]||[]){assert.ok(books[book].rules.kinds[kind],kind);const q=books[book].rules.places.find(q=>q.kind===kind&&q.trail===t.id);assert.ok(q);assert.ok(t.near(q.x,q.z).d<125,t.id+' '+kind+' is seen from the trail, '+Math.round(t.near(q.x,q.z).d)+' m')}
  }
})
test('no step of a trail is longer than its map allows, its stretches cover all of it',()=>{
  for(const t of R.trails){
    assert.equal(t.spans[0].a,0);assert.ok(Math.abs(t.spans.at(-1).b-t.length)<1e-6)
    for(let i=1;i<t.spans.length;i++)assert.equal(t.spans[i].a,t.spans[i-1].b)
    for(const q of t.pieces)assert.ok(q.l<=R.STEP+.01||t.tower?.link.includes(q),t.id+' '+q.l)
  }
})
const hills=(x,z)=>3+Math.sin(x/40)+.6*Math.cos(z/27)
test('the deck carries a foot all along its boards, over ground and water, and nowhere beside them',()=>{
  for(const t of R.trails)for(let d=0;d<t.length;d+=37){
    const q=t.place(d),h=R.hikesAt(Math.round(q.x/300)*300,Math.round(q.z/300)*300);assert.ok(h,t.id)
    if(t.kindAt(d)!=='boards')continue
    const r=h.raised??=R.raise(h,hills,()=>null),y=R.carries(r,q.x,q.z);assert.ok(y!==null,t.id+' at '+d);assert.ok(y>=hills(q.x,q.z)+R.UP-.08&&y<hills(q.x,q.z)+R.UP+.5)
    const wet=R.raise(h,hills,()=>9);assert.ok(R.carries(wet,q.x,q.z)>=9+R.OVER-1e-9)
  }
  const v=R.trailOf('viru'),q=v.place(1700),h=R.hikesAt(Math.round(q.x/300)*300,Math.round(q.z/300)*300),r=R.raise(h,hills,()=>null);assert.equal(R.carries(r,q.x-q.dz*6,q.z+q.dx*6),null)
  assert.equal(R.hikesAt(0,0),null)
})
test('a tower is climbed flight by flight and no step of it is higher than a stair',()=>{
  for(const t of R.trails.filter(t=>t.tower)){
    const w=t.tower,r=R.STAIR.run/2,land=r+R.STAIR.land/2;let y=0,n=0
    const go=(u0,v0,u1,v1)=>{for(let i=0;i<=40;i++){const u=u0+(u1-u0)*i/40,v=v0+(v1-v0)*i/40,h=Math.max(...R.towerHeights(w,u,v).filter(h=>h<=y+.6));assert.ok(Math.abs(h-y)<.31,t.id+' '+[u,v,y,h]);y=h;n++}}
    const mid=f=>(w.laneAt(f.lane)[0]+w.laneAt(f.lane)[1])/2
    for(const f of w.flights){go(-land*f.dir,mid(f),land*f.dir,mid(f));const next=w.flights[f.k+1];if(next)go(land*f.dir,mid(f),land*f.dir,mid(next))}
    const e=w.flights.at(-1);go(land*e.dir,mid(e),land*e.dir,0);go(land*e.dir,0,0,0);assert.ok(Math.abs(y-w.floor)<1e-9&&n>80)
    assert.ok(w.link[0].l<30);assert.ok(t.near(w.x,w.z).d>w.front,'it stands beside the trail')
  }
})
test('walked: in any order, all of it, and a clean book of it',()=>{
  const t=R.trailOf('viru');let been='';for(let d=t.length;d>=0;d-=5){const q=t.place(d);been=R.walked(t,been,q.x+1,q.z)}
  assert.ok(R.whole(t,been));assert.equal(R.share(t,''),0);assert.equal(R.walked(t,'',0,0),'0'.repeat(R.legs(t)))
  assert.deepEqual(R.clean({viru:{been:'1x',done:1,read:[0,99,'a',0]},nope:{}}),{viru:{been:'0'.repeat(R.legs(t)),done:false,read:[0]}})
})
test('a bog cell of the cover becomes bog, a wood stays; the map\'s own boardwalk is ours',()=>{
  const q=R.trailOf('viru').place(1700),x=Math.round(q.x/300)*300,z=Math.round(q.z/300)*300,h=R.hikesAt(x,z),g=R.bogCover('7'.repeat(450)+'1'.repeat(450),h,x-150,z-150,BOG,[1])
  assert.equal(g.length,900);assert.ok(g.slice(0,450).includes(String(BOG)));assert.ok(!g.slice(450).includes(String(BOG)))
  const a=R.trailOf('viru').place(1690),b=R.trailOf('viru').place(1700);assert.ok(R.ours({width:2,bridge:true,line:[[a.x,a.z],[b.x,b.z]]},h));assert.ok(!R.ours({width:2,bridge:true,line:[[a.x+30,a.z],[b.x+30,b.z]]},h));assert.ok(!R.ours({width:7,bridge:true,line:[[a.x,a.z],[b.x,b.z]]},h))
})
test('the one boardwalk of the kit: across, along, wide and under snow',()=>{
  const of=o=>{const s=new K.Sheet();K.boardwalk(s,[[0,0],[20,5]],()=>0,.22,o);assert.ok(s.at.every(Number.isFinite));return s.triangles}
  assert.ok(of({lay:'along'})<of({}));assert.ok(of({snow:true})>of({}))
})
