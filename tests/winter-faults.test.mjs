// B2006: snow on the Old Town's roofs, scrub that is no field of boulders, stones by the water, a driver in a tram's cab.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {now} from '../public/season.js'
now.season='winter'
globalThis.location??={search:'',href:'http://localhost/'}
const T=await import('../public/vendor/three.module.min.js')
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(_,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>({}),set:()=>true})})}
const {snowy,cover}=await import('../public/winter.js')
const {unpack}=await import('../public/oldtown-rules.js')
const {shrubs,SCRUB}=await import('../public/tree-rules.js')
const {boulders,stony,BANK}=await import('../public/boulders-rules.js')
const {softAt}=await import('../public/shore-rules.js')

test('the snow lies on the colour of the roof, not under it, where red tiles made it red',()=>{
  cover.snow.value=1
  for(const kind of ['roof','tiles']){
    const m=snowy(new T.MeshStandardMaterial({vertexColors:true}),kind),s={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader}
    m.onBeforeCompile(s)
    const snow=s.fragmentShader.indexOf('snowWhite,uSnow'),colour=s.fragmentShader.indexOf('#include <color_fragment>')
    assert.ok(snow>colour&&colour>0,kind)
  }
})
test('every slope of the Old Town looks up, whichever way the data winds it',async()=>{
  const {oldTown}=await import('../public/oldtown.js')
  const {tiles}=JSON.parse(gunzipSync(readFileSync(new URL('../server/oldtown.json.gz',import.meta.url))))
  const town=oldTown(),root=new T.Group();let down=0,data=0
  for(const h of Object.values(tiles)[1].map(unpack)){town.draw(h);for(let i=0;i<h.roofs.length;i+=10){const [,a,,b,c,,d,e,,f]=h.roofs.slice(i,i+10);if((d-b)*(e-a)-(c-a)*(f-b)<-1)data++}}
  town.finish(root)
  const roofs=root.children.filter(m=>m.isMesh&&!m.geometry.attributes.grime);assert.ok(roofs.length>0&&data>50,'the data has them the other way: '+data)
  let up=0
  for(const m of roofs){const n=m.geometry.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)>.3)up++;else if(n.getY(i)<-.3)down++}
  assert.ok(up>1000&&down<up*.02,up+' up, '+down+' down') // the undersides of a spire's knob
})
test('scrub packed in rows stands in thickets, a hedge and a single shrub stay',()=>{
  const rows=[];for(let i=0;i<20;i++)for(let j=0;j<20;j++)rows.push([1200.3+i*10,-1150.7+j*10])
  const out=shrubs(rows)
  assert.deepEqual(out,shrubs(rows),'the same for all');assert.ok(out.length>120&&out.length<480,String(out.length))
  assert.ok(out.every(p=>p[2]==='bush'&&p[3]>=SCRUB.size[0]&&p[3]<=SCRUB.size[1]))
  // Off the rows: no line holds more than a few, and some open ground of 20 m has none.
  const lines=new Map();for(const [,z] of out){const k=Math.round(z*2);lines.set(k,(lines.get(k)||0)+1)}
  assert.ok(Math.max(...lines.values())<=8)
  let open=0;for(let x=1210;x<1390;x+=20)for(let z=-1140;z<-960;z+=20)if(!out.some(p=>Math.abs(p[0]-x)<10&&Math.abs(p[1]-z)<10))open++
  assert.ok(open>=5,'open ground '+open)
  const hedge=Array.from({length:12},(_,i)=>[500+i*5,300]),kept=shrubs([...hedge,[900,900]])
  assert.deepEqual(kept.map(p=>[p[0],p[1]]),[...hedge,[900,900]]);assert.ok(kept.every(p=>p[3]<=SCRUB.trimmed[1]))
})
test('boulders lie along the water of the bank east of Linnahall and nowhere else',()=>{
  assert.ok(stony(1050,-1350)&&stony(1350,-1350));assert.ok(!stony(4650,-3150)&&!stony(-3150,-450),'Pirita and Stroomi are sand')
  const shore=x=>x-1230,list=boulders(1050,-1350,shore) // land east of x 1230
  assert.ok(list.length>120,String(list.length));assert.deepEqual(list,boulders(1050,-1350,shore))
  assert.ok(list.every(q=>shore(q.x)>=-BANK.out&&shore(q.x)<=BANK.up&&q.x>=1050&&q.x<1350&&q.z<-1050))
  const by=(a,b)=>list.filter(q=>shore(q.x)>=a&&shore(q.x)<b).length
  assert.ok(by(0,3)>by(5,8)*1.3,'thickest at the line');assert.equal(boulders(1050,-1350,()=>null).length,0)
  assert.equal(boulders(1050,-1350,shore,()=>false).length,0)
  assert.equal(softAt(1240,-1180),1,'a bank');assert.equal(softAt(1100,-1090),0,'Linnahall\'s quay')
})
test('a tram\'s front panes carry the cab with its driver, the saloon\'s and the rear ones do not, near and far',async()=>{
  const {built,ready}=await import('../public/transit-model.js'),{GLASS,LIT,CABIN,DRIVER}=await import('../public/car-shine-rules.js');await ready
  for(const [kind,last] of [[4,2],['old',1]]){
    const look=geo=>{
      const {color:c,position:p}=geo.attributes;let cab=0,front=0,lit=0
      for(let i=0;i<c.count;i++){
        const k=Math.floor(c.getX(i)/2);if(k===LIT)lit++
        if(k!==GLASS)continue
        const v=Math.floor(c.getZ(i)/2),u=Math.floor(c.getY(i)/2);assert.ok(c.getZ(i)-2*v<1)
        if(v>=DRIVER.flag){
          cab++;if(p.getZ(i)<-4)front++
          const from=v%128*CABIN.along-CABIN.ahead,to=Math.floor(v/128)%128*CABIN.along-CABIN.ahead,belt=u%64*CABIN.step,top=Math.floor(u/64)*CABIN.step
          assert.ok(from<-4.2&&to>-3.6&&to<-2.9&&belt>1&&top>2.3,[from,to,belt,top].join());assert.ok(p.getZ(i)<to+.01)
        }
      }
      return {cab,front,lit}
    }
    const a=built(new T.Group(),kind,0),z=built(new T.Group(),kind,last)
    for(const geo of [a.mesh.geometry,a.far[0]]){const q=look(geo);assert.ok(q.cab>60&&q.front>20&&q.lit>20,kind+JSON.stringify(q))}
    assert.equal(look(z.mesh.geometry).cab,0)
  }
})
