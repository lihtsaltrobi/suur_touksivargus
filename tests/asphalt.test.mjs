import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {pavement,terrain} from '../public/streets.js'
import {wear,code,decode,chances} from '../public/asphalt-rules.js'

const at=(district,quarter)=>['Harju maakond','Tallinn',district,quarter]
test('B1241: new quarters and main roads wear least, Soviet-era districts most, the same for everyone',()=>{
  const main={name:'Pärnu mnt',width:14,line:[[0,0],[9,9]]},street={name:'Paadi',width:8,line:[[0,0],[9,9]]}
  const fresh=wear(street,at('Kesklinna linnaosa','Sadama asum')),centre=wear(street,at('Kesklinna linnaosa','Kompassi asum'))
  const old=wear(street,at('Lasnamäe linnaosa','Laagna asum')),kopli=wear({...street,name:'Kopli'},at('Põhja-Tallinna linnaosa','Kopli asum'))
  assert.ok(fresh<centre&&centre<old,`${fresh} ${centre} ${old}`)
  assert.ok(wear(main,at('Kesklinna linnaosa','Kompassi asum'))<centre)
  assert.ok(old>.6&&kopli>.6&&fresh<.3)
  assert.equal(wear(street,at('Lasnamäe linnaosa','Laagna asum')),old)
  for(const w of [fresh,centre,old,kopli,wear(null),wear({width:4,line:[[1,2],[3,4]]},at('Lasnamäe linnaosa'))])assert.ok(w>=.02&&w<=.96)
})
test('B1241: the street code survives a float32 vertex attribute and never reads as a pattern',()=>{
  for(const kerbs of [0,1,2,3])for(const w of [0,.02,.37,.5,.96,1]){
    const [v]=new Float32Array([code(w,kerbs)]),d=decode(v)
    assert.ok(v<-.5)
    assert.equal(d.kerbs,kerbs)
    assert.ok(Math.abs(d.wear-Math.min(.96,Math.max(.02,w)))<1e-5)
  }
  assert.equal(decode(0),null)
  assert.equal(decode(3),null) // a sett street's pattern (road-surface.js)
})
test('B1241: patches, frost cracks and alligator cracks grow with wear; a new street is clean',()=>{
  const ws=[.02,.2,.4,.6,.8,.96],c=ws.map(chances)
  for(const k of ['patch','section','trench','transverse','alligator','network','ringed'])
    for(let i=1;i<c.length;i++)assert.ok(c[i][k]>=c[i-1][k],k+' at '+ws[i])
  const fresh=chances(.05),old=chances(.9)
  assert.ok(fresh.patch<.1&&fresh.transverse===0&&fresh.alligator===0&&fresh.section<.1)
  assert.ok(old.patch>.4&&old.transverse>.6&&old.alligator>.9&&old.network>fresh.network)
  for(const v of [...Object.values(fresh),...Object.values(old)])assert.ok(v>=0&&v<=1)
})
test('B1241: a carriageway carries its street code; pavements and the rest keep theirs',()=>{
  for(const edges of [31,31&~12]){
    const t={x:0,z:0,g:new T.Group(),grid:Array(289).fill(0)};t.height=(u,v)=>terrain(t,u,v)
    const road=pavement(t)
    road.add((d,s)=>[d,-s],20,10,8,-Infinity,Infinity,{line:[[0,0],[40,0]],width:8},[0],edges)
    road.finish()
    assert.equal(t.g.children.length,1) // still one mesh, one draw
    const g=t.g.children[0].geometry,{slush,paving}=g.attributes
    let lanes=0
    for(let i=0;i<slush.count;i++){
      const s=slush.getX(i)
      if(Math.abs(s)<=1){lanes++;assert.equal(decode(paving.getX(i))?.kerbs,0)}
      else assert.equal(paving.getX(i),0)
    }
    assert.ok(lanes>0)
  }
})
