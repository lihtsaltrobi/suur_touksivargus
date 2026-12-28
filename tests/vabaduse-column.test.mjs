// B2078: the Victory Column's side of Vabaduse väljak: the wide stair, the ditch under it and the old stair to Harjumägi.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare} from '../public/grades.js'
import {terrain} from '../public/streets.js'
import * as R from '../public/vabaduse-rules.js'
import * as C from '../public/vabaduse-column-rules.js'
import {barriers,seats,lamps,panes} from '../public/vabaduse-column-art.js'
import {inside} from '../public/shapes.js'
import {gate} from '../public/autod-rules.js'
import {vabaduseGrades,vabadusePlaza,vabaduseStreets,vabaduseSquare,vabaduseStops} from '../server/vabaduse.mjs'
import {walkerWays} from '../public/walker-ways-rules.js'

const t={x:600,z:600,grid:Array(289).fill(17),ways:[],grades:prepare(vabaduseGrades(2,2),R.datum)}
const street=(x,z)=>terrain(t,x,z),on=(x,z,y)=>R.floorAt(x,z,y,street(x,z)),asl=v=>v+R.datum,above=(x,z)=>asl(street(x,z))
const {solids,lids}=barriers(above)
const hits=(x,z,y,r=.3)=>solids.some(b=>b.h>y+.32&&!(b.base>y+1.8)&&inside(b,x,z,r))
function walk(points,y){
  const out=[]
  for(let k=1;k<points.length;k++){
    const [a,b]=points[k-1],[u,v]=points[k],l=Math.hypot(u-a,v-b),n=Math.ceil(l/.05)
    for(let i=0;i<=n;i++){const x=a+(u-a)*i/n,z=b+(v-b)*i/n;y=on(x,z,y);assert.ok(!hits(x,z,y),'something in the way at '+x.toFixed(2)+','+z.toFixed(2));out.push(asl(y))}
  }
  return out
}
const jump=list=>{let m=0;for(let i=1;i<list.length;i++)m=Math.max(m,Math.abs(list[i]-list[i-1]));return m}

test('the wide stair: 21 steps of 15 cm over 16.4 m, walked up and down without a jolt',()=>{
  const tops=new Set();for(let u=C.FROM+.01;u<C.DOWN;u+=.01){R.look(...C.at(u,8));tops.add(R.found.tread.toFixed(3))}
  assert.equal(tops.size,22);assert.ok(Math.abs(C.WIDE-16.4)<.1);assert.ok(C.RISE>.14&&C.RISE<.155)
  for(const v of [.6,4,8,12,15.8]){
    const up=walk([C.at(9,v),C.at(-1.5,v)],street(...C.at(9,v)))
    assert.ok(jump(up)<.05,v+': jolt '+jump(up));assert.ok(up[0]<18.2&&up.at(-1)>21.1)
    for(let i=1;i<up.length;i++)assert.ok(up[i]>up[i-1]-.06,'always up');assert.ok(jump(walk([C.at(-1.5,v),C.at(9,v)]))<.05)
  }
  for(let u=0;u<C.DOWN-.02;u+=.05){const y=on(...C.at(u,5)),top=R.treadAt(...C.at(u,5),y);assert.ok(top!==null&&Math.abs(top-y)<.19,u+' '+(top-y))}
})
test('the old stair to Harjumägi: 40 steps, four landings, walked on both sides of the handrail',()=>{
  assert.equal(C.flights.reduce((s,f)=>s+f.steps,0),40)
  for(const f of C.flights)assert.ok((f.h1-f.h0)/f.steps>.135&&(f.h1-f.h0)/f.steps<.165,'a rise of '+(f.h1-f.h0)/f.steps)
  for(const c of [-.8,1.2]){
    const up=walk([C.on(-1.5,c),C.on(C.LONG+1.5,c)],street(...C.on(-1.5,c)));assert.ok(jump(up)<.1,'jolt '+jump(up));assert.ok(up[0]<18.1&&up.at(-1)>24)
    assert.ok(jump(walk([C.on(C.LONG+1.5,c),C.on(-1.5,c)]))<.1)
  }
})
test('one goes under the wide stair and over it, each on his own floor',()=>{
  const low=walk([[524.6,482],[524.6,488],C.at(3,8),[521,505.5],[520,509]],14.5-R.datum);assert.ok(Math.max(...low)<14.9&&jump(low)<.05)
  const p=C.at(3,8),up=on(...p,undefined);assert.ok(asl(up)>19.5);assert.equal(on(...p,up),up);assert.equal(on(...p,-Infinity),up)
  const down=on(...p,-.3);assert.ok(asl(down)<14.8);assert.ok(R.below(...p,down)&&!R.below(...p,up));assert.ok(R.headroom(...p,down)-down>2)
  assert.equal(R.headroom(...p,up),Infinity)
  assert.ok(lids.some(b=>inside(b,...p,0)&&b.base>down+2&&b.h<up))
})
const down=(x,z,y)=>R.look(x,z)===1||R.below(x,z,y)
test('nobody falls into the ditch or is shut in it: the steps by the museum and the slope are its only ways',()=>{
  // From cell to cell of 25 cm: over what is under 45 cm high, down from anywhere, past nothing solid. Whoever climbs
  // onto the retaining wall from the hill behind it (half a metre) can jump down from it, as there.
  const step=.25,X0=495,Z0=465,W=180,H=280,at=k=>[X0+(k%W)*step,Z0+Math.floor(k/W)*step]
  const walls=[],flood=(x,z,y)=>{
    const seen=new Map(),queue=[[Math.round((z-Z0)/step)*W+Math.round((x-X0)/step),y]],doors=new Set()
    while(queue.length){
      const [k,h]=queue.pop();if(seen.has(k))continue
      const [a,b]=at(k);seen.set(k,h)
      for(const d of [1,-1,W,-W]){
        const n=k+d;if(n<0||n>=W*H||Math.abs(n%W-k%W)>1||seen.has(n))continue
        const [u,v]=at(n);if(hits(u,v,h,.25))continue
        const g=on(u,v,h);if(g>h+.45){if(g>h+1&&down(a,b,h))walls.push([a,b,h,u,v]);continue}
        const was=down(a,b,h),is=down(u,v,g)
        if(was!==is){const door=u>526.8&&v<476.5?'steps':u<503.5&&v>524?'slope':is&&asl(h)>20.2?'over the top of the wall':'';if(!door)assert.fail((is?'one falls in':'one gets out')+' at '+u+','+v+' '+asl(h).toFixed(2)+' -> '+asl(g).toFixed(2));doors.add(door)}
        queue.push([n,g])
      }
    }
    return {seen,doors}
  }
  const out=flood(533,500,street(533,500));assert.deepEqual([...out.doors].filter(d=>!d.startsWith('over')).sort(),['slope','steps'])
  const inn=flood(524.6,482,14.45-R.datum);assert.ok(inn.doors.has('steps'));assert.ok(inn.seen.size>10000,'and out on the square')
  assert.ok(flood(515,522,12.95-R.datum).doors.has('slope'))
  // The game lifts whoever steps onto higher ground: where a wall of more than a metre rises, something solid stands.
  for(const [a,b,h,u,v] of walls)assert.fail('nothing solid before the wall at '+u+','+v+' from '+a+','+b+' '+asl(h).toFixed(2))
})
test('the walls stop whoever walks at them down there',()=>{
  for(const [x,z,dx,dz] of [[526,482,1,0],[526,482,-1,0],[526,506,1,0],[520,508,-1,0],[526,511,1,0],[515,521,-1,-.6],[515,521,.5,1],[524,494,1,.3],[522,492,-1,-.3],[526,478.5,0,-1]]){
    let y=on(x,z,14.4-R.datum),a=x,b=z,k=0;assert.ok(asl(y)<15)
    for(;k<400&&!hits(a+dx*.05,b+dz*.05,y,.3);k++){a+=dx*.05;b+=dz*.05;y=on(a,b,y);assert.ok(asl(y)<17,'through the wall at '+a.toFixed(1)+','+b.toFixed(1))}
    assert.ok(k<400)
  }
})
test('the holes and the ground fit: nothing of the ground stands over what is cut into it',()=>{
  for(const h of C.holes){assert.ok(R.area(h)>0);assert.equal(R.holes.includes(h),true)}
  // Along the edges of the wide stair the ground ends level with it.
  for(let v=.3;v<16;v+=.5){assert.ok(Math.abs(above(...C.at(C.FROM-.05,v))-C.TOP)<.12,'top '+v+' '+above(...C.at(C.FROM-.05,v)));assert.ok(Math.abs(above(...C.at(C.DOWN+.05,v))-C.FOOT)<.12,'foot '+v)}
  assert.ok(R.taken(...C.at(3,8)));assert.ok(!R.taken(560,500));assert.ok(!C.planters.some(p=>R.taken(...p)),'the trees stay in their planters')
})
test('server and players: the same heights from the same file, whatever the tile asked first',()=>{
  // The server's tile carries the ground, the shapes are the page's own; no flight of these two is left in the grades.
  const grades=vabaduseGrades(2,2);assert.ok(!grades.some(g=>g.walk&&g.line.some(([x,z])=>R.look(x,z)===3)))
  const wire=JSON.parse(JSON.stringify(grades)),other={...t,grades:prepare(wire,R.datum)}
  for(let x=498;x<532;x+=.7)for(let z=466;z<532;z+=.7){const h=on(x,z);assert.equal(R.floorAt(x,z,undefined,terrain(other,x,z)),h);assert.equal(on(x,z,h),h)}
})
test('walkers have ways over the square and up both stairs, none painted on its stones',()=>{
  const ways=[{line:[[528.7,471],[500.9,472.4]],width:2},{line:[[526.1,495.6],[519.3,493.4]],width:2},{line:[[528.3,487.7],[526.1,495.6],[523.9,503.4],[517.1,501.2],[528.3,487.7]],width:2},{line:[[498.1,481.4],[494.7,479.2]],width:2},
    {line:[[536,468.7],[536.4,498.8],[536,572]],width:2},{line:[[519.1,476.7],[529.3,479.9]],width:2}]
  const {ways:kept,plaza}=vabaduseSquare(vabadusePlaza(2,2),vabaduseStreets(2,2,ways)),all=R.waysBelow({ways:kept,plaza}),flat=all.filter(w=>!w.below)
  assert.equal(kept.length,1,'only the way to the garage is a street');assert.equal(flat.length,3)
  for(const w of flat)for(let k=1;k<w.line.length;k++)for(let f=k>1||w.line.length<4?0:.6;f<=1;f+=.02){const x=w.line[k-1][0]+(w.line[k][0]-w.line[k-1][0])*f,z=w.line[k-1][1]+(w.line[k][1]-w.line[k-1][1])*f;assert.ok(!hits(x,z,on(x,z),.25),'a wall on the way at '+x.toFixed(1)+','+z.toFixed(1))}
  assert.ok(walkerWays({ways:kept,reach:[],forks:[],medians:[]}))
})
test('the garage gate is free, the shelter is off the cycle track, people sit and lamps burn',()=>{
  for(let a=0;a<6.28;a+=.2)for(const r of [0,2,4])assert.ok(!hits(gate.x+Math.cos(a)*r*.6,gate.z+Math.sin(a)*r,street(gate.x,gate.z)),'at the gate')
  const [[x,z]]=vabaduseStops(2,2,[[566.5,580.5,'Vabaduse väljak',1,1]]);const [track]=vabaduseStreets(2,2,[{line:[[620.2,587],[600.3,583.9],[588.5,582],[536.1,574.6]],width:2.9,bike:[3,1]}])
  let d=9;for(let k=1;k<track.line.length;k++)for(let f=0;f<=1;f+=.05)d=Math.min(d,Math.hypot(track.line[k-1][0]+(track.line[k][0]-track.line[k-1][0])*f-x,track.line[k-1][1]+(track.line[k][1]-track.line[k-1][1])*f-z))
  assert.ok(d>1.45+.35,'the stop is '+d.toFixed(2)+' m from the middle of the track')
  assert.ok(seats(above).length>20);assert.equal(lamps(above).length,10);assert.equal(panes(above).filter(p=>p.stair).length,12)
})
