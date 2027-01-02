// B1541: the warm evening sky and the sunlit clouds (sky-rules.js, view.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {skyAt,cloudsAt,duskAt,overcastAt,bodiesAt,bodiesShader,skyShader,mix} from '../public/sky-rules.js'
import {daylightAt,sunDisc,moonDisc} from '../public/clock.js'
import {dayFog} from '../public/light-rules.js'

const rgb=c=>[(c>>16)&255,(c>>8)&255,c&255]
const at=minutes=>daylightAt(minutes)
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('by day the sky is a clear blue over the hazy horizon, with no sunset glow',()=>{
  const s=skyAt({day:at(13*60)})
  const [r,g,b]=rgb(s.zenith);assert.ok(b>200&&b>g&&g>r,'zenith '+s.zenith.toString(16))
  assert.equal(s.horizon,dayFog);assert.equal(s.glowStrength,0)
  assert.equal(duskAt(1),0);assert.equal(duskAt(0),0)
  // B1715: a calm sky, the guide's zenith (docs/art-direction.md) and a middle between it and the horizon.
  const sat=c=>{const v=rgb(c);return (Math.max(...v)-Math.min(...v))/Math.max(...v)}
  assert.equal(s.zenith,0x4a8fd8)
  assert.ok(sat(s.mid)<.4&&sat(s.mid)>sat(s.horizon)&&sat(s.mid)<sat(s.zenith),'mid '+s.mid.toString(16))
})
test('at dusk the horizon is warm orange-pink under a purple middle and a deep blue-purple top',()=>{
  for(const minutes of [20*60+45,21*60,5*60]){
    const s=skyAt({day:at(minutes)}),[hr,hg,hb]=rgb(s.horizon),[mr,mg,mb]=rgb(s.mid),[zr,zg,zb]=rgb(s.zenith)
    assert.ok(hr>200&&hr>hg&&hg>hb,'horizon '+s.horizon.toString(16))
    assert.ok(mb>mr&&mr>mg,'purple middle '+s.mid.toString(16))
    assert.ok(zb>zr&&zr<80&&zb<160,'deep top '+s.zenith.toString(16))
    assert.ok(s.glowStrength>.4)
  }
})
test('at night the sky is dark blue',()=>{
  for(const minutes of [23*60+30,0,2*60]){
    const s=skyAt({day:at(minutes)})
    for(const c of [s.zenith,s.mid,s.horizon]){const [r,g,b]=rgb(c);assert.ok(b>r&&b>g&&Math.max(r,g,b)<100,c.toString(16))}
    assert.equal(s.glowStrength,0)
  }
})
test('the fog is always the colour of the horizon, so far houses fade into the sky',()=>{
  for(let m=0;m<1440;m+=7)for(const cloud of [0,.3,1])for(const flash of [0,1]){
    const s=skyAt({day:at(m),cloud,flash});assert.equal(s.fog,s.horizon)
  }
})
test('an overcast or rainy sky mutes the sunset to grey and hides the glow',()=>{
  const spread=c=>{const v=rgb(c);return Math.max(...v)-Math.min(...v)}
  const clear=skyAt({day:at(20*60+45)}),grey=skyAt({day:at(20*60+45),cloud:.8})
  assert.ok(spread(grey.horizon)<spread(clear.horizon)/3,'horizon '+grey.horizon.toString(16))
  assert.ok(grey.glowStrength<.02)
  const k=cloudsAt({day:at(20*60+45),cloud:.8});assert.ok(spread(k.under)<25,'cloud '+k.under.toString(16))
  // A few fair-weather clouds hardly change it.
  assert.ok(overcastAt(.1)<.1&&overcastAt(.8)>.9)
})
test('the clouds are white by day, lit pink from below only near sunset and dim at night',()=>{
  const day=cloudsAt({day:1});assert.equal(day.top,0xffffff)
  const [dr,,db]=rgb(day.under);assert.ok(db>=dr,'day underside is not warm')
  const dusk=cloudsAt({day:at(20*60+45)}),[ur,ug,ub]=rgb(dusk.under),[tr,,tb]=rgb(dusk.top)
  assert.ok(ur>230&&ur>ub&&ub>ug,'pink underside '+dusk.under.toString(16))
  assert.ok(tb>tr,'lilac top '+dusk.top.toString(16))
  const night=cloudsAt({day:0});for(const c of [night.top,night.side,night.under])assert.ok(Math.max(...rgb(c))<90)
  // Warm undersides (red well above blue) only between 19:50 and 22:10, or 03:50 and 06:10.
  for(let m=0;m<1440;m+=5){
    const [r,,b]=rgb(cloudsAt({day:at(m)}).under)
    if(r-b>20)assert.ok(m>=19*60+50&&m<=22*60+10||m>=3*60+50&&m<=6*60+10,'minute '+m)
  }
})
test('the sky changes without a jump from minute to minute (a city minute is under two real seconds)',()=>{
  const diff=(a,b)=>Math.max(...rgb(a).map((v,i)=>Math.abs(v-rgb(b)[i])))
  for(let m=0;m<1440;m++){
    const a=skyAt({day:at(m)}),b=skyAt({day:at((m+1)%1440)}),c=cloudsAt({day:at(m)}),d=cloudsAt({day:at((m+1)%1440)})
    for(const k of ['zenith','mid','horizon'])assert.ok(diff(a[k],b[k])<=12,k+' at '+m)
    for(const k of ['top','side','under'])assert.ok(diff(c[k],d[k])<=12,k+' at '+m)
  }
})
test('the sun for the sky sinks to the horizon at dusk',()=>{
  const low=sunDisc(20*60+45),noon=sunDisc(780),night=sunDisc(0)
  assert.ok(Math.abs(Math.hypot(low.x,low.y,low.z)-1)<1e-9)
  assert.ok(low.x<-.8&&Math.abs(low.y)<.2,'in the west, low')
  assert.ok(noon.y>.45&&night.y<0)
  assert.equal(mix(0x000000,0xffffff,.5),0x808080)
})
test('B1206: the disc is white and small up high, red and large at the horizon, and overcast hides both bodies',()=>{
  const at2=(h,o={})=>bodiesAt({sunUp:sunDisc(h*60).y,moonUp:moonDisc(h*60).y,day:at(h*60),...o})
  const noon=at2(13),low=at2(20.9)
  assert.ok(low.size>noon.size*1.5);const [r,g,b]=rgb(low.tone);assert.ok(r>240&&r-b>120&&g<170,'red '+low.tone.toString(16))
  assert.ok(Math.min(...rgb(noon.tone))>200);assert.equal(noon.sun,1);assert.equal(noon.moon,0)
  const night=at2(23.5);assert.equal(night.sun,0);assert.ok(night.moon>.95)
  for(const h of [13,23.5]){const grey=at2(h,{cloud:.8});assert.ok(grey.sun<.03&&grey.moon<.03);assert.equal(at2(h,{room:true}).sun+at2(h,{room:true}).moon,0)}
  assert.match(bodiesShader,/vec3 skyBodies\( vec3 d, vec3 c \)/)
  // GLSL leaves smoothstep undefined with its edges the wrong way round.
  for(const [,a,b] of bodiesShader.matchAll(/smoothstep\( (-? ?[\d.]+), (-? ?[\d.]+),/g))assert.ok(+a.replace(' ','')<+b.replace(' ',''),a+' '+b)
})
test('B1257: by day too a cloud has a side turned from the light, none under an overcast sky',()=>{
  assert.ok(cloudsAt({day:1}).shade>.15&&cloudsAt({day:1}).shade<.35);assert.ok(cloudsAt({day:1,cloud:1}).shade<.05)
  const view=read('view.js');assert.match(view,/cloudLight\.value\.set\(way\.x,way\.y,way\.z/);assert.match(read('weather-paint.js'),/dot\( n, cloudLight\.xyz \)/)
})
test('the dome and the clouds use the same gradient, the fog follows it and weather.js no longer tints them',()=>{
  const view=read('view.js'),weather=read('weather.js'),paint=read('weather-paint.js')
  assert.match(skyShader,/vec3 skyAt\( vec3 d \)/)
  assert.ok(view.includes('${skyShader}')&&view.includes('skyAt( vSkyWay )')&&paint.includes('${skyShader}')&&paint.includes('skyAt( vCloudWay )'))
  assert.match(view,/scene\.fog\.color\.setHex\(s\.fog\)/)
  assert.match(view,/toneMapped:false/);assert.match(paint,/toneMapped:false/)
  assert.doesNotMatch(weather,/dome|fog\.color/)
  assert.match(weather,/today\.cloud=f\.cloud;today\.flash=f\.flash/)
})
