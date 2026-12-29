// B1184 (M116): walkers step round one standing or coming in their way, where there is room.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swerve,ease,inWay,keep,most,slide,look} from '../public/give-way-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// A walker at 0,0 going +z: its right is -x.
const go=others=>swerve(0,0,0,0,1,others,null)

test('B1184 only one in its way a few metres ahead counts', () => {
  assert.equal(go([]),null)
  assert.equal(go([{x:0,y:0,z:-2}]),null,'behind');assert.equal(go([{x:0,y:0,z:look+.5}]),null,'too far')
  assert.equal(go([{x:keep+.1,y:0,z:2}]),null,'beside the way');assert.equal(go([{x:0,y:0,z:2,ride:true}]),null,'cars keep to the road')
  assert.equal(go([{x:0,y:5,z:2}]),null,'on a bridge above')
  const self={x:0,y:0,z:1};assert.equal(swerve(0,0,0,0,1,[self],self),null)
})

test('B1184 it passes right of one straight ahead, and on the far side of one a little off its way', () => {
  const [first,other]=go([{x:0,y:0,z:2}])
  assert.ok(first>0&&Math.abs(first-keep)<1e-9&&other<0,'straight ahead: right first, left if there is no room')
  const [l]=go([{x:-.4,y:0,z:2}]);assert.ok(l<0,'one a little to its right (-x): it goes left')
  const [r]=go([{x:.4,y:0,z:2}]);assert.ok(r>0)
  assert.equal(go([{x:-.5,y:0,z:2}])[1],null,'the other side would be too far')
  const near=go([{x:.3,y:0,z:2.5},{x:-.2,y:0,z:1.2}]);assert.ok(near[0]<0,'the nearest one decides')
  for(const x of [-.7,-.3,0,.3,.7])for(const v of go([{x,y:0,z:2}]))if(v!=null)assert.ok(Math.abs(v)<=most)
})

test('B1184 two who meet both keep right and pass apart', () => {
  const a={x:0,y:0,z:0},b={x:.1,y:0,z:2.5}
  const oa=swerve(a.x,a.z,0,0,1,[b],a)[0],ob=swerve(b.x,b.z,0,0,-1,[a],b)[0]
  // a's right is -x, b's (going -z) is +x.
  assert.ok(oa>0&&ob>0&&(b.x+ob)-(a.x-oa)>=keep)
})

test('B1184 the step aside is eased, and a player beside its way is no reason to wait', () => {
  assert.equal(ease(0,.8,.1),slide*.1);assert.equal(ease(.79,.8,.1),.8);assert.equal(ease(.5,0,1),0)
  assert.equal(inWay(0,0,0,1,0,1),true);assert.equal(inWay(0,0,0,1,.8,1),false);assert.equal(inWay(0,0,0,1,0,-1),false);assert.equal(inWay(0,0,0,1,0,2),false)
})

test('B1184 road-art.js steps walkers aside where walls leave room, set up before the way is planned', () => {
  const r=read('road-art.js')
  assert.ok(r.includes("import {swerve,look as giveLook,ease as giveEase,every as giveEvery,inWay} from './give-way-rules.js'"))
  assert.ok(!/(const|let|function)\s+(swerve|giveLook|giveEase|giveEvery|inWay)\b|[,{]\s*(swerve|giveEase|giveEvery|inWay)\s*=/.test(r),'not shadowed')
  const declared=r.indexOf('let offX=0,offZ=0,stepTo=0,stepAt=0,blockedAt=null'),plan=r.indexOf('const plan=()=>{planned=walls.version')
  assert.ok(declared>0&&declared<plan,'declared before plan() can set blockedAt')
  assert.ok(r.includes('stepTo=!pass?0:fits(pass[0])?pass[0]:fits(pass[1])?pass[1]:0')&&r.includes('if(inWay(ax,az,-Math.sin(r),-Math.cos(r),px,pz)){held+=time-last-restLeft;restLeft=0}'))
})
