import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Sheet} from '../public/old-farm-kit.js'
import * as K from '../public/old-village-kit.js'
import * as V from '../public/vabaohu-place.js'

test('B1802: every house, mill and thing of the kit can be drawn, none is too heavy',()=>{
  let all=0
  for(const h of V.houses)for(const snow of [false,true]){const s=new Sheet();K.building(s.frame(h.x,0,h.z,h.a),h,.6,snow);assert.ok(s.triangles>200&&s.triangles<5000,h.id+' '+s.triangles);assert.ok(s.at.every(Number.isFinite)&&s.colours.every(Number.isFinite),h.id);if(!snow)all+=s.triangles
    let low=Infinity,far=0;for(let i=0;i<s.at.length;i+=3){low=Math.min(low,s.at[i+1]);far=Math.max(far,Math.hypot(s.at[i]-h.x,s.at[i+2]-h.z))}assert.ok(low<=-.55,h.id+' floats');assert.ok(far<Math.hypot(h.l/2,h.d/2)+4,h.id)}
  assert.ok(all<130000,'all houses '+all)
  for(const m of V.mills){const s=new Sheet();K.mill(s.frame(0,0,0,0),m);K.sails(s,m.sail);assert.ok(s.triangles<1600&&s.at.every(Number.isFinite),m.id);assert.ok(V.hub(m).y>m.sail*.6,m.id)}
  for(const [f,a] of [['waterwheel',[1.75,.95]],['sweepWell',[V.bigWell]],['swingFrame',[]],['swingBoard',[]],['coneHut',[2.3,4.6]],['boat',[]],['table',[]],['outhouse',[]],['washing',[]],['milkStand',[]],['saloon',[]],['beds',[8,5]]]){const s=new Sheet();K[f](s.frame(0,0,0,0),...a);assert.ok(s.triangles>8&&s.triangles<900&&s.at.every(Number.isFinite),f+' '+s.triangles)}
  for(const f of ['dryWall','lathFence','highFence','rails','net']){const s=new Sheet();K[f](s,[[0,0],[10,0],[14,6]],()=>2);assert.ok(s.triangles>20&&s.triangles<900,f+' '+s.triangles)}
})
