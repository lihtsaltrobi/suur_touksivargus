// B2067: the sunken square at Vabaduse väljak and the underpass to the other side of Kaarli puiestee.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare} from '../public/grades.js'
import {terrain} from '../public/streets.js'
import * as R from '../public/vabaduse-rules.js'
import {obstacles} from '../public/vabaduse-art.js'
import {inside} from '../public/shapes.js'
import {vabaduseGrades,vabadusePlaza,vabaduseStreets,joinBelow} from '../server/vabaduse.mjs'
import {walkerWays,storey} from '../public/walker-ways-rules.js'

const t={x:600,z:600,grid:Array(289).fill(17),ways:[],grades:prepare(vabaduseGrades(2,2),R.datum)}
const street=(x,z)=>terrain(t,x,z),on=(x,z,y)=>R.floorAt(x,z,y,street(x,z)),asl=v=>v+R.datum
// Walks a line in 5 cm steps, each height asked from the last one as the game does; the heights above the sea.
function walk(points,y){
  const out=[]
  for(let k=1;k<points.length;k++){
    const [a,b]=points[k-1],[u,v]=points[k],l=Math.hypot(u-a,v-b),n=Math.ceil(l/.05)
    for(let i=0;i<=n;i++){y=on(a+(u-a)*i/n,b+(v-b)*i/n,y);out.push(asl(y))}
  }
  return out
}
const jump=list=>{let m=0;for(let i=1;i<list.length;i++)m=Math.max(m,Math.abs(list[i]-list[i-1]));return m}

test('31 steps of 14 cm go down 4.3 m from the square, and one walks them without a jolt',()=>{
  const tops=new Set();for(let s=0;s<=1;s+=.001){const x=550-3*s,z=547.5+26*s;R.look(x,z);tops.add(R.found.tread.toFixed(3))}
  assert.ok(tops.size>=31&&tops.size<=33,tops.size+' heights')
  const way=walk([[552,543],[549,573]]);assert.ok(way[0]>17.5&&way.at(-1)<13.7,way[0]+' -> '+way.at(-1));assert.ok(jump(way)<.05,'jolt '+jump(way))
  // The foot is on a tread not far from the line one walks along.
  for(let z=550;z<570;z+=.1){const y=on(550,z);const top=R.treadAt(550,z,y);if(top!==null)assert.ok(Math.abs(top-y)<.16,z+' '+(top-y))}
})
test('the ramp goes across them at 8.7 %, the ten deep steps are 36 cm each',()=>{
  const ramp=walk([[582.7,532.8],[580.2,534.9],[554.2,567.7],[551.5,571]])
  assert.ok(jump(ramp)<.12,'jolt '+jump(ramp));assert.ok(ramp[0]>17&&ramp.at(-1)<13.8)
  assert.equal(R.TOPS.length,10)
  for(let k=1;k<10;k++)assert.ok(Math.abs(R.TOPS[k]-R.TOPS[k-1]-.363)<.03)
  // From one deep step to the next within a stride, no wall: a scooter hops down them.
  const up=walk([[580,569],[580,538]]);assert.ok(jump(up)<.085,'jolt '+jump(up));assert.ok(up.at(-1)-up[0]>3.5)
})
test('through the passage: down from the square, under the street, up to Roosikrantsi and to the park',()=>{
  const c=[[547.9,571],[547.6,575.1],[546.4,578.9],[542.26,583.04],[538.19,587.58],[520.45,607.48]]
  const south=walk([...c,[518.6,643.9],[518.6,651.2],[523.9,651.2],[525.5,651.2]],on(...c[0]))
  const at=south.findIndex((v,i)=>i&&Math.abs(v-south[i-1])>=.12);assert.ok(at<0,'jolt '+south.slice(at-3,at+3)+' '+at*.05);assert.ok(Math.min(...south)<13.7)
  assert.ok(Math.abs(south.at(-1)-asl(street(525.5,651.2)))<.01,'out on the street');
  const park=walk([...c,[511.24,605.71],[501.2,611],[499.5,611.9]],on(...c[0]))
  assert.ok(jump(park)<.12,'jolt '+jump(park));assert.ok(Math.abs(park.at(-1)-asl(street(499.5,611.9)))<.01)
  // And back again the same way.
  assert.ok(jump(walk([[499.5,611.9],[501.2,611],[511.24,605.71],...c.toReversed()],street(499.5,611.9)))<.12)
})
test('the street over the passage is whole for whoever is on it, or is put there without a height',()=>{
  for(const l of R.legs)if(!l.open)for(let s=-l.before;s<=l.len+l.after;s+=.5)for(const c of [-l.half+.1,0,l.half-.1]){
    const x=l.a[0]+l.dx*s-l.dz*c,z=l.a[1]+l.dz*s+l.dx*c,h=street(x,z)
    if(R.look(x,z)===0||R.found.open)continue
    assert.ok(asl(h)>R.ceilingOf(l,s)+.1,'the ceiling is under the street at '+x+','+z)
    for(const y of [undefined,-Infinity,h,h-1,h+3])assert.equal(on(x,z,y),h)
    assert.ok(on(x,z,h-3)<h-2)
    assert.ok(R.below(x,z,on(x,z,h-3)));assert.ok(!R.below(x,z,h))
  }
  assert.equal(R.floorAt(600,600,1,5),5);assert.equal(R.floorAt(550,560,1,5,false),5)
})
test('its walls leave no gap, and none stands in the way through',()=>{
  const {solids,lids}=obstacles((x,z)=>street(x,z)+R.datum)
  // Rays out from the middle of the way hit a wall within a little more than its half width, but at its ends.
  const hits=(x,z,y,r=.02)=>solids.some(b=>b.h>y+.32&&!(b.base>y+1.8)&&inside(b,x,z,r))
  for(const l of R.legs)for(let s=.3;s<l.len-.3;s+=.2)for(const side of [-1,1]){
    let free=true
    for(let c=0;c<30&&free;c+=.1){
      const x=l.a[0]+l.dx*s-l.dz*side*c,z=l.a[1]+l.dz*s+l.dx*side*c
      if(x>523.7||x<502)break // out at the top of a stair
      R.look(x,z);const y=R.found.walk-R.datum
      if(!R.look(x,z)){assert.ok([.05,.1,.15].some(o=>hits(x-l.dz*side*o,z+l.dx*side*o,y-.2)),'a gap in the wall at '+x.toFixed(1)+','+z.toFixed(1));free=false}
    }
  }
  const way=[[547.9,571],R.mouth,[546.4,578.9],[542.26,583.04],[538.19,587.58],[520.45,607.48],[518.6,643.9],[518.6,651.2],[523.9,651.2]]
  for(let k=1;k<way.length;k++)for(let f=0;f<1;f+=.02){const x=way[k-1][0]+(way[k][0]-way[k-1][0])*f,z=way[k-1][1]+(way[k][1]-way[k-1][1])*f;assert.ok(!hits(x,z,on(x,z,-9),.32),'a wall in the way at '+x+','+z)}
  assert.ok(lids.every(b=>b.base>-2&&Number.isFinite(b.minX)))
})
test('the walls are drawn from corner to corner',()=>{
  // Every end of a wall inside touches another's, or the mouth's, or an opening's.
  const far=[];for(const w of R.walls)for(const p of [w.a,w.b]){if(R.walls.some(o=>o!==w&&[o.a,o.b].some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.12)))continue;far.push(p)}
  for(const [x,z] of far)assert.ok(z<576||x<503||x>523||Math.abs(z-646.3)<.2||Math.abs(x-519.9)<.2,'a loose end at '+x.toFixed(2)+','+z.toFixed(2))
})
test('holes are cut exactly: what is left and what is gone make the whole',()=>{
  const square=[[575,528],[590,528],[590,543],[575,543]];if(R.area(square)<0)square.reverse()
  const {out,inside:hit}=R.without(square,R.pit);assert.ok(hit)
  const gone=R.clip(R.clip(R.clip(square,(x,z)=>z-535.5),x=>586.5-x),()=>1)
  const left=out.reduce((s,r)=>s+Math.abs(R.area(r)),0);assert.ok(left>140&&left<225-0.5*Math.abs(R.area(gone)),left+'')
  for(const h of R.holes)assert.ok(R.area(h)>0)
})
test('walkers have ways under the street, joined to those above, and no road there',()=>{
  const ways=[{line:[[545.3,541],[546,547.7],[546,548.8]],width:2},{line:[[593.5,532.7],[582.7,532.8],[545.3,541]],width:2},{line:[[495.6,615.1],[501.3,611.7]],width:2},{line:[[525.4,641.5],[523.9,651.6],[523.4,657.1]],width:2},
    {line:[[538.5,587.9],[520.5,607],[517.6,646.1]],width:2},{line:[[590.7,590.7],[566.3,587.6],[550.9,585.5],[535.6,583.5]],width:8}]
  const kept=vabaduseStreets(2,2,ways);assert.equal(kept.length,5,'the way of the tunnel is not painted on the street')
  assert.equal(vabaduseStreets(1,2,ways),ways)
  const plaza=joinBelow(vabadusePlaza(2,2),kept),below=R.waysBelow({ways:kept,plaza})
  assert.equal(below.length,4);assert.deepEqual(below[0].line[0],[546,548.8]);assert.deepEqual(below[2].line.at(-1),[524.9,651.6])
  assert.equal(R.waysBelow({ways:kept}).length,0)
  assert.equal(storey(below[2]),2);assert.equal(storey({}),false);assert.equal(storey({bridge:true}),true)
  // Under the carriageway one walks on, over it one would be on asphalt.
  const rules=walkerWays({ways:kept,reach:[],forks:[],medians:[]})
  assert.ok(rules.asphalt(541,584.3,false)>0);assert.equal(rules.asphalt(541,584.3,2),0)
})
test('B2067 the hooks: heights, feet, camera, traffic and old tiles',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('city.js'),/onVabaduse\(X,Z,y,onLinnahall/);assert.match(read('city.js'),/openGround\(t\)/)
  assert.match(read('foot-plant.js'),/stepBelow\(u,v,g\)/);assert.match(read('movement.js'),/headroom\(p\.x,p\.z,p\.y\)/)
  assert.match(read('tile-prep-rules.js'),/tile:10/)
})
