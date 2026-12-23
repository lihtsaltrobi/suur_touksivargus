// B1785: the beach of the Anne canal: the round of the lifeguard, the ways of the animals, the rules of a pat, the models.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {project} from '../public/projection.js'
import {now} from '../public/season.js'
import {frozen} from '../public/sea.js'
import {iced} from '../public/streets.js'
import * as R from '../public/anne-beach-rules.js'
import {load,piece,names,pieces,winterPieces,crocodile,snake,strands,joints,gap,hinge,hips} from '../public/anne-beach-art.js'

const gone=(a,b)=>Math.hypot(a.u-b.u,a.v-b.v),every=(step,fn)=>{for(let t=0;t<R.cycle*3;t+=step)fn(t)}

test('the beach is on the north-east bank of the Anne canal in Tartu, and only that canal freezes over with Šnelli tiik',()=>{
  const [x,z]=project([26.7416,58.3777]) // the middle of the beach on the map
  assert.ok(Math.hypot(R.origin.x-x,R.origin.z-z)<200,Math.hypot(R.origin.x-x,R.origin.z-z)+' m')
  for(const [u,v] of [[3,-7],[-12,4],[0,0]]){const q=R.world(u,v),b=R.local(q.x,q.z);assert.ok(Math.abs(b.u-u)<.01&&Math.abs(b.v-v)<.01)}
  // The canal's far ends, the Emajõgi beside it (118500, 115350) and the Väike-Anne canal past the bridge.
  for(const [a,b] of [[118530,115110],[118640,115060],[119020,115545],[118955,115645]])assert.ok(R.onCanal(a,b),a+','+b)
  for(const [a,b] of [[118500,115340],[118560,115540],[118640,115700],[118995,115690],[119085,115620],[118700,114900],[160,80]])assert.ok(!R.onCanal(a,b),a+','+b)
  const ring=[[118700,115160,118800,115300,118650,115200]],river=[[118480,115300,118520,115420,118490,115420]],pond=[[60,-20,200,60,60,200]]
  const was=now.season
  try{
    now.season='winter';assert.ok(frozen(ring)&&frozen(pond)&&!frozen(river));assert.ok(iced(118700,115160)&&iced(100,100)&&!iced(118490,115340))
    now.season='summer';assert.ok(!frozen(ring)&&!iced(118700,115160))
  }finally{now.season=was}
})
test('a round of four minutes: bathing, the lifeguard comes, the row, out, dry, back; the same for the same clock',()=>{
  assert.equal(R.phases.reduce((s,p)=>s+p[1],0),R.cycle)
  assert.ok(R.cycle>=120&&R.cycle<=600,'every few minutes')
  assert.deepEqual([10,155,170,200,215,235].map(t=>R.stage(t).k),['bath','come','row','out','dry','back'])
  assert.deepEqual(R.stage(17),{...R.stage(17+R.cycle),round:0});assert.equal(R.stage(-1).k,'back')
  every(.5,t=>{const k=R.ashore(t);assert.ok(k>=0&&k<=1);assert.ok(Math.abs(k-R.ashore(t+.5))<.1,'no jump at '+t)})
  assert.equal(R.ashore(100),0);assert.equal(R.ashore(215),1)
})
test('the animals bathe in the water, dry on the shore, and never jump from place to place',()=>{
  for(const ice of [false,true]){
    let last=null
    every(.1,t=>{
      const c=R.crocAt(t,ice),k=R.stage(t).k,w=R.boaWay(ice),nose=w.at(w.along(t))
      if(last){assert.ok(gone(c,last.c)<.12,`croc ${ice} at ${t}: ${gone(c,last.c)}`);assert.ok(Math.abs(c.up-last.c.up)<.12,'up '+t);assert.ok(gone(nose,last.nose)<.12,`boa ${ice} at ${t}`)}
      last={c,nose}
      if(!ice){
        if(k==='bath'||k==='come'||k==='row')assert.ok(c.v<-2.4&&c.v>-6&&nose.v<-2.4&&nose.v>-6,'close to the shore, off the sand')
        if(k==='dry')assert.ok(c.v>.5&&nose.v>.5)
      }else{
        if(k==='bath'&&R.stage(t).s>9||k==='row')for(let s=0;s<2.5;s+=.25){const q=w.at(w.along(t)-s);assert.ok(Math.hypot(q.u-R.hole.u,q.v-R.hole.v)<R.hole.r-.2,'all of the boa in the hole at '+t)}
        if(k==='bath')assert.ok(c.tub&&Math.hypot(c.u-R.tub.u,c.v-R.tub.v)<.3,'in the tub')
        if(k==='dry')assert.ok(!c.tub&&c.up<.01&&Math.hypot(c.u-R.tub.u,c.v-R.tub.v)>R.tub.r+.8,'beside the tub')
      }
    })
  }
})
test('nobody stands in the water, the tub, the hole or each other; the bathers keep their distance',()=>{
  for(const ice of [false,true]){
    const still=[...R.cast(ice),...R.queue(ice)]
    for(const q of still){
      if(ice){assert.ok(gone(q,R.hole)>R.hole.r+.6,q.id);assert.ok(gone(q,R.tub)>R.tub.r+.5,q.id)}
      else assert.ok(q.v>-1.3,'at most ankle deep: '+q.id)
      for(const o of still)if(o!==q)assert.ok(gone(o,q)>.8,q.id+' '+o.id)
    }
    every(1,t=>{
      const g=R.guardAt(t,ice),c=R.crocAt(t,ice),w=R.boaWay(ice),b=w.at(w.along(t))
      for(const q of still)assert.ok(gone(q,g)>1.5,`the lifeguard and ${q.id} at ${t}`)
      if(ice){assert.ok(gone(g,R.tub)>R.tub.r+.6,'round the tub at '+t);assert.ok(gone(g,R.hole)>R.hole.r+1)}
      else assert.ok(g.v>1,'dry feet')
      assert.ok(gone(g,c)>.8,'not on Muki at '+t)
      for(const q of R.queue(ice))for(const a of [c,b])assert.ok(gone(q,a)>5,q.id+' keeps away')
      for(const q of R.cast(ice))for(const a of [c,b])assert.ok(gone(q,a)>1,q.id+' at '+t+': '+gone(q,a))
    })
    const a=R.guardAt(R.starts.row+1,ice),u=R.cast(ice)[0];assert.ok(gone(a,u)<3.2,'the row is had close by')
  }
})
test('what is said: short, by somebody who is there, and every row has the lead in it',()=>{
  for(const ice of [false,true]){
    const who=new Set(['peep',...R.cast(ice).map(q=>q.id),...R.queue(ice).map(q=>q.id)]),heard=new Set()
    for(let t=0;t<R.cycle*8;t+=.25){const l=R.lineAt(t,ice);if(l){assert.ok(who.has(l.who),l.who);assert.ok(l.text.length<=44,l.text);heard.add(l.text)}}
    assert.ok(heard.size>=28,'heard '+heard.size)
    for(const row of R.rows[ice?'ice':'open']){assert.equal(row.length,6);assert.ok(row.some(([w,t])=>w==='uudo'&&/rihma otsas/.test(t)));assert.equal(row[0][0],'peep');assert.ok(5.5*row.length<=33)}
    for(const k of ['uudo','miralda']){
      const asked=new Set();for(let n=0;n<10;n++){const l=R.questions(k,n,ice);assert.equal(l.length,2);assert.notEqual(l[0],l[1]);l.forEach(q=>asked.add(q[0]))}
      assert.ok(asked.size>=4);assert.equal([...asked].length,R.talks[k].ask.filter(q=>!q[2]||ice).length);assert.ok(R.hello(k,3,ice))
    }
  }
})
test('a pat: usually fine, sometimes a nip that never floors anybody; the boa hugs or hisses',()=>{
  let nips=0,hugs=0;const n=6000,said=new Set()
  for(let i=0;i<n;i++){const c=R.patCroc((i+.5)/n),b=R.patBoa((i+.5)/n);nips+=c.nip;hugs+=b.hug;assert.ok(c.text&&b.text);said.add(c.text).add(b.text)}
  assert.ok(nips/n>.1&&nips/n<.25);assert.ok(hugs/n>.4&&hugs/n<.7);assert.equal(said.size,R.croc.good.length+R.croc.nip.length+R.boa.hug.length+R.boa.hiss.length)
  assert.ok(R.patCroc(1).text&&R.patBoa(1).text)
  for(let h=0;h<=100;h++){const d=R.nipHurts(h);assert.ok(d>=0&&d<=5);if(h>0)assert.ok(h-d>0,'alive after a nip at '+h)}
  assert.equal(R.nipHurts(100),R.bite)
})
test('a fright: they dive within a second and come up again; nothing in the scene can hurt them',()=>{
  assert.equal(R.under(-1),0);assert.ok(R.under(1.1)===1&&R.under(R.hideFor-1)===1);assert.equal(R.under(R.hideFor+4),0)
  assert.ok(R.scares('shot',40)&&R.scares('blast',80)&&!R.scares('shot',200)&&!R.scares('nothing',1))
  const src=readFileSync(new URL('../public/anne-beach.js',import.meta.url),'utf8')
  assert.equal(src.match(/locals\.add\(/g).length,1,'only the people are in local-npcs.js')
  assert.doesNotMatch(src,/net\.(send|emit|change)\(/,'no messages of its own')
})
test('the models: every piece is there, of the size asked for, and small',async()=>{
  assert.ok(await load())
  for(const list of [pieces,winterPieces])for(const n of [...list.croc,...list.boa])assert.ok(names().includes(n),n)
  const box=n=>{const lo=[9,9,9],hi=[-9,-9,-9];for(const [,p] of piece(n))for(let i=0;i<p.length;i++){lo[i%3]=Math.min(lo[i%3],p[i]);hi[i%3]=Math.max(hi[i%3],p[i])}return {lo,hi}}
  const c=box('croc'),h=box('head'),b=box('boa')
  assert.ok(Math.abs(c.hi[2]-h.lo[2]-1.3)<.12,'the crocodile '+(c.hi[2]-h.lo[2]));assert.ok(h.lo[2]<-.55,'the nose towards -z')
  assert.ok(Math.abs(b.hi[2]-b.lo[2]-2.5)<.05,'the boa');assert.ok(Math.abs(box('legfl').lo[1])<.02,'feet on the ground')
  const all=names().reduce((s,n)=>s+piece(n).reduce((q,[,p])=>q+p.length/9,0),0);assert.ok(all<4500,'triangles '+all)
  assert.ok(statSync(new URL('../public/models/anne.glb',import.meta.url)).size<100e3)
  // The joints are the ones of the script.
  const py=readFileSync(new URL('../tools/blender/anne.py',import.meta.url),'utf8'),nums=s=>s.match(/-?\.?\d*\.?\d+/g).map(Number)
  const [hx,hy,hz]=nums(py.match(/HINGE = \((.*?)\)/)[1]);assert.deepEqual([hx,hz,-hy],hinge)
  for(const [k,v] of Object.entries(hips)){const [x,y,z]=nums(py.match(new RegExp(`'${k}': \\((.*?)\\)`))[1]);assert.deepEqual([x,z,-y],v)}
})
test('Muki opens its mouth and beats its tail; Sall lies along its spine, the scarf hangs over the ground',async()=>{
  await load()
  const m=crocodile(true),a=m.mesh.geometry.attributes.position.array
  const low=()=>{let y=9;for(let i=0;i<a.length;i+=3)if(a[i+2]<-.5)y=Math.min(y,a[i+1]);return y}
  const tip=()=>{let x=0,z=-9;for(let i=0;i<a.length;i+=3)if(a[i+2]>z){z=a[i+2];x=a[i]}return x}
  m.bend({open:0,tail:0});const shut=low(),straight=tip();m.bend({open:1,tail:.3,t:1,beat:5});assert.ok(low()<shut-.05,'the jaw drops');assert.ok(Math.abs(tip()-straight)>.02)
  assert.ok([...a].every(Number.isFinite))
  const s=snake(false);for(let k=0;k<joints;k++){s.spine[k*3]=k*gap;s.spine[k*3+1]=1}
  s.bend(1);const g=s.mesh.geometry;g.computeBoundingBox()
  assert.ok(g.boundingBox.max.x>2.45&&g.boundingBox.min.x<0,'laid out along +x');assert.ok(g.boundingBox.min.y>.9&&g.boundingBox.max.y<1.1)
  const b=strands([{width:.1,colours:[1,2],parts:8}]);b.hang(0,{x:0,y:1,z:0},{x:2,y:1,z:0},3,()=>.05)
  b.mesh.geometry.computeBoundingBox();assert.ok(b.mesh.geometry.boundingBox.min.y>=.049,'not under the ground')
})
