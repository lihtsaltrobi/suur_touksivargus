import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {pavement,terrain} from '../public/streets.js'
import {rank,rankOf,lift} from '../public/road-layers.js'
import {wear,code,decode,kerbsOf,kerbed,chances,grates,GRATE,lidFits,LID,GUTTER,EDGE_LINE,DROP,dropFits} from '../public/asphalt-rules.js'
import {pavementOf,COBBLES,bikeWidth} from '../public/ground-detail-rules.js'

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
test('B1278: a gutter only on the sides with a pavement, as streets.js add() draws them',()=>{
  assert.equal(kerbsOf(31),3);assert.equal(kerbsOf(4),1);assert.equal(kerbsOf(8),2);assert.equal(kerbsOf(3|16),0)
  assert.ok(kerbed(1,-1)&&!kerbed(1,1)&&kerbed(2,1)&&!kerbed(2,-1)&&kerbed(3,-1)&&kerbed(3,1))
  // The white edge line stays clear of the gutter.
  assert.ok(EDGE_LINE-.065>GUTTER&&GUTTER>=.3&&GUTTER<=.5)
  // A grate lies in the gutter.
  assert.ok(GRATE.at-GRATE.half[1]>=0&&GRATE.at+GRATE.half[1]<=GUTTER)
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
test('B1278: a drain every 27 m along a kerb, one just past each junction and none in its crossing',()=>{
  const junctions=[{at:0,r:5},{at:300,r:6}]
  for(const side of [-1,1]){
    const list=grates(0,300,side,junctions)
    assert.ok(list.length>=10)
    // About every 20..30 m: a periodic one by the junction gives way to the corner one.
    for(let i=1;i<list.length;i++){const gap=list[i]-list[i-1];assert.ok(gap<=30&&gap>=5,`gap ${gap} at ${list[i]}`)}
    for(const j of junctions){
      assert.ok(list.some(s=>Math.abs(Math.abs(s-j.at)-(j.r*1.3+GRATE.corner))<1e-9),'corner grate')
      // Between the patch and the corner grate lie the zebra and its stop line: nothing else there.
      assert.ok(list.every(s=>Math.abs(s-j.at)>=j.r*1.3+GRATE.corner-1e-9))
    }
  }
  // The two kerbs are out of step, so drains do not line up across the street.
  assert.notDeepEqual(grates(0,300,-1),grates(0,300,1))
})
test('B1278: lids lie in the middle of a lane, never in the gutter, on a lane line or by a junction',()=>{
  assert.ok(lidFits(.5,3.5)) // one lane each way: its middle
  assert.ok(!lidFits(.97,3.5)&&!lidFits(.05,3.5)) // the gutter, the centre line
  assert.ok(lidFits(.25,7)&&lidFits(.75,7)&&!lidFits(.5,7)) // two lanes each way: not on the line between them
  assert.ok(!lidFits(.5,3.5,LID.clear-1)&&lidFits(.5,3.5,LID.clear+1)) // the crossing and stop line past the patch
})
test('B1278: the dropped kerb is a surface piece of the road mesh on the ladder, between the kerb and the asphalt',()=>{
  assert.ok(dropFits())
  assert.equal(rank(DROP.h,'surface'),rankOf.surface)
  assert.ok(DROP.h>.067&&DROP.h<lift.surface)
  // A T junction of 8 m streets gets zebras; where they meet a pavement the kerb drops, in the one road mesh.
  const A={line:[[-100,0],[100,0]],width:8},B={line:[[0,0],[0,100]],width:8}
  const t={x:0,z:0,g:new T.Group(),grid:Array(289).fill(0),ways:[A,B]};t.height=(u,v)=>terrain(t,u,v)
  const s=pavement(t)
  s.crossings();s.finish()
  assert.equal(t.g.children.length,1)
  const g=t.g.children[0].geometry,{slush,rank:ranks,position:p}=g.attributes
  const pads=[...Array(slush.count).keys()].filter(i=>slush.getX(i)>=DROP.code-1e-6&&slush.getX(i)<6.5)
  assert.ok(pads.length>=12)
  for(const i of pads){
    assert.equal(ranks.getX(i),rankOf.surface)
    const m=(slush.getX(i)-DROP.code)/DROP.scale
    assert.ok(m>-1e-4&&m<DROP.flush+DROP.tactile+1e-4,'across '+m)
    assert.ok(p.getY(i)<0||Math.abs(p.getY(i)-DROP.h)<1e-6)
  }
})
// B1646: one street laid in a tile with nothing else round it: the slush and paving of every corner.
function laid(way,tile=[0,0]){
  const t={x:tile[0],z:tile[1],g:new T.Group(),grid:Array(289).fill(0)};t.height=(u,v)=>terrain(t,u,v)
  const road=pavement(t),[x,z]=way.line[0]
  road.add((d,s)=>[x+d,z-s],20,10,way.width,-Infinity,Infinity,way,[0],31)
  road.finish()
  const {slush,paving}=t.g.children[0].geometry.attributes,out=[]
  for(let i=0;i<slush.count;i++)out.push([slush.getX(i),paving.getX(i)])
  return out
}
test('B1646: a main road\'s wide pavement is split for bikes, a side street\'s plain asphalt; the kerb keeps the wear alone',()=>{
  for(const [way,kind,bike] of [[{name:'Narva mnt',width:8,line:[[0,0],[40,0]]},'split',bikeWidth(4)],[{name:'Paadi',width:8,line:[[0,0],[40,0]]},'asphalt',0],
    [{name:'Narva mnt',width:8,line:[[0,0],[40,0]],cycle:[2,2]},'asphalt',0]]){
    let walks=0
    for(const [s,v] of laid(way)){
      if(s>5.25&&s<6){walks++;const c=pavementOf(v);assert.equal(c.kind,kind,way.name);assert.ok(Math.abs(c.bike-bike)<1e-9)}
      if(s>4&&s<4.6)assert.equal(decode(v).kerbs,0)
    }
    assert.ok(walks>0)
  }
})
test('B1646: a cobbled street in Tallinn\'s Old Town takes the cobbles\' pattern, and its pavements cobbles; setts elsewhere stay setts',()=>{
  const lai={name:'Lai',width:7,surface:'sett',line:[[640,-200],[680,-200]]}
  let road=0,walks=0
  for(const [s,v] of laid(lai,[600,-300])){
    if(Math.abs(s)<=1){road++;assert.equal(v,COBBLES)}
    if(s>5.25&&s<6){walks++;assert.equal(pavementOf(v).kind,'cobbles')}
  }
  assert.ok(road>0&&walks>0)
  for(const [s,v] of laid({...lai,line:[[1440,124],[1480,124]]},[1500,0]))if(Math.abs(s)<=1)assert.equal(v,3,'sett')
})
test('B1241: a carriageway carries its street code with its kerbs; B1645: its pavements and kerbs its wear alone',()=>{
  for(const [edges,kerbs] of [[31,3],[31&~8,1],[31&~4,2],[31&~12,0]]){
    const t={x:0,z:0,g:new T.Group(),grid:Array(289).fill(0)};t.height=(u,v)=>terrain(t,u,v)
    const road=pavement(t)
    road.add((d,s)=>[d,-s],20,10,8,-Infinity,Infinity,{line:[[0,0],[40,0]],width:8},[0],edges)
    road.finish()
    assert.equal(t.g.children.length,1) // still one mesh, one draw
    const g=t.g.children[0].geometry,{slush,paving,position:p}=g.attributes
    let lanes=0,walks=0,wear=null
    for(let i=0;i<slush.count;i++)if(Math.abs(slush.getX(i))<=1)wear=decode(paving.getX(i)).wear
    for(let i=0;i<slush.count;i++){
      const s=slush.getX(i)
      if(Math.abs(s)<=1){lanes++;assert.equal(decode(paving.getX(i))?.kerbs,kerbs)}
      else if(s>4&&s<6&&paving.getX(i)!==0){
        // B1645: the pavement is laid by the street's wear, without kerbs or meets. B1646: plain asphalt here (a 1.8 m
        // pavement, ground-detail-rules.js pavementCode), so its kind and bike half add nothing to the code.
        const c=decode(paving.getX(i));if(s>=5)walks++
        assert.equal(c.kerbs,0);assert.equal(c.meets,0);assert.ok(Math.abs(c.wear-wear)<1e-5)
      }else assert.equal(paving.getX(i),0)
      // B1278: the white edge line moved in, clear of the gutter.
      if(s===3&&Math.abs(Math.abs(p.getZ(i))-(4-EDGE_LINE))>.07)assert.ok(Math.abs(p.getZ(i))<.2,'paint at '+p.getZ(i))
    }
    assert.ok(lanes>0);assert.equal(walks>0,kerbs>0)
  }
})
