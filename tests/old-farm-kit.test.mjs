import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as K from '../public/old-farm-kit.js'
import * as V from '../public/vargamae-place.js'

const flat=()=>0
const up=s=>{let n=0;for(let i=0;i<s.at.length;i+=9){const [ax,,az,bx,,bz,cx,,cz]=s.at.slice(i,i+9);if((bz-az)*(cx-ax)-(bx-ax)*(cz-az)>0)n++}return n/s.triangles}
test('B1801: every part of the kit gives whole corners with their colours and stays small',()=>{
  const parts={fence:s=>K.poleFence(s,[[0,0],[30,0]],flat),stones:s=>K.stoneFence(s,[[0,0],[10,0]],flat),pile:s=>K.stonePile(s,0,0,flat),well:s=>K.well(s.frame(3,0,4,1)),wood:s=>K.wood(s),cart:s=>K.cart(s),stack:s=>K.stack(s),
    trough:s=>K.trough(s),plough:s=>K.plough(s),bench:s=>K.bench(s),ditch:s=>K.ditch(s,[[0,0],[20,0]],flat),bank:s=>K.bank(s,[[0,0],[20,0]],()=>.8,flat),walk:s=>K.boardwalk(s,[[0,0],[20,5]],flat),rye:s=>K.field(s,[0,0,20,10],flat,'rye'),potato:s=>K.field(s,[0,0,20,10],flat,'potato'),path:s=>K.path(s,[[0,0],[9,3]],flat)}
  for(const [name,make] of Object.entries(parts)){
    const s=new K.Sheet();make(s);assert.ok(s.triangles>3&&s.triangles<7000,name+' '+s.triangles);assert.equal(s.at.length,s.colours.length)
    assert.ok(s.at.every(Number.isFinite)&&s.colours.every(v=>v>=0&&v<1.9),name)
  }
  for(const name of ['ditch','bank','walk','path']){const s=new K.Sheet();parts[name](s);if(name!=='walk')assert.equal(up(s),1,name+' faces up')}
})
test('B1801: a house is closed under its roof and turns like rotation.y',()=>{
  for(const h of V.houses){
    const s=new K.Sheet();K.house(s.frame(100,5,200,h.a),h);assert.ok(s.triangles<5200,h.id+' '+s.triangles)
    let top=0,far=0;for(let i=0;i<s.at.length;i+=3){top=Math.max(top,s.at[i+1]-5);far=Math.max(far,Math.hypot(s.at[i]-100,s.at[i+2]-200))}
    assert.ok(top>h.h+h.rise-.2&&top<h.h+h.rise+1,h.id+' '+top);assert.ok(far<Math.hypot(h.l,h.d)/2+1.6,h.id)
    for(const [side,d,kind] of h.open){const l='sn'.includes(side)?h.l:h.d,w={window:.45,hatch:.3,door:.6,gate:1.5}[kind];assert.ok(d>w&&d<l-w,h.id+' '+side+d);assert.ok(kind!=='gate'||h.h>=2)}
  }
  const s=new K.Sheet().frame(0,0,0,Math.PI/2);s.put([1,0,0],[1,1,1],1);assert.ok(Math.hypot(s.at[0],s.at[2]+1)<1e-9)
})
test('B1801: walls and roofs look outwards',()=>{
  const s=new K.Sheet();K.wall(s.frame(),...K.corners(10,6).s,0,2,'log');let out=0
  for(let i=0;i<s.at.length;i+=9){const p=s.at.slice(i,i+9),ax=p[3]-p[0],ay=p[4]-p[1],bx=p[6]-p[0],by=p[7]-p[1];if(ax*by-ay*bx>1e-9)out++}
  assert.ok(out/s.triangles>.55)
})
test('B1964: snow lies whole on every roof, with fewer triangles, and the smoke comes out clear of the thatch',()=>{
  for(const h of V.houses){
    const make=snow=>{const s=new K.Sheet();K.house(s.frame(0,0,0,0),h,.6,snow);return s},s=make(true),bare=make(false)
    assert.ok(s.triangles<bare.triangles,h.id+' '+s.triangles+' '+bare.triangles)
    // What looks up over the eaves is white, but for the poles that hold the ridge.
    let white=0,all=0
    for(let i=0;i<s.at.length;i+=9){const p=s.at.slice(i,i+9),u=[p[3]-p[0],p[4]-p[1],p[5]-p[2]],v=[p[6]-p[0],p[7]-p[1],p[8]-p[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],size=Math.hypot(...n)
      if(n[1]<size*.4||Math.max(p[1],p[4],p[7])<h.h+.05||size<1)continue
      all+=size;if(s.colours[i]>.6)white+=size}
    assert.ok(all>0&&white/all>.98,h.id+' '+white/all)
  }
  for(const [id,u] of [['saun',-1.7],['saun',1.5],['tagapere',3.7],['eespere',-6.2]]){
    const h=V.house(id),q=V.seep(id,u),c=Math.cos(h.a),s=Math.sin(h.a),out=(q.x-h.x)*s+(q.z-h.z)*c
    assert.ok(out>h.d/2+K.OVER,id);assert.ok(q.up<K.eave(h)&&q.up>.5,id+' '+q.up)
  }
})
