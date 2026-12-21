// B1541: the warm evening sky and the sunlit clouds (sky-rules.js, view.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {skyAt,cloudsAt,duskAt,overcastAt,sunInSky,skyShader,mix} from '../public/sky-rules.js'
import {daylightAt,sunWay} from '../public/clock.js'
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
test('the sun for the sky sinks to the horizon at dusk round the compass of the light',()=>{
  const way=sunWay(20*60+45),low=sunInSky(way,at(20*60+45)),noon=sunInSky(sunWay(780),1),night=sunInSky(sunWay(0),0)
  assert.ok(Math.abs(Math.hypot(low.x,low.y,low.z)-1)<1e-9)
  assert.ok(low.x<-.8&&Math.abs(low.y)<.2,'in the west, low')
  assert.ok(noon.y>.45&&night.y<0)
  assert.equal(mix(0x000000,0xffffff,.5),0x808080)
})
test('the dome and the clouds use the same gradient, the fog follows it and weather.js no longer tints them',()=>{
  const view=read('view.js'),weather=read('weather.js')
  assert.match(skyShader,/vec3 skyAt\( vec3 d \)/)
  assert.ok(view.includes('${skyShader}')&&view.includes('skyAt( vSkyWay )')&&view.includes('skyAt( cloudWay )'))
  assert.match(view,/scene\.fog\.color\.setHex\(s\.fog\)/)
  assert.match(view,/toneMapped:false/)
  assert.doesNotMatch(weather,/dome|fog\.color/)
  assert.match(weather,/today\.cloud=f\.cloud;today\.flash=f\.flash/)
})
