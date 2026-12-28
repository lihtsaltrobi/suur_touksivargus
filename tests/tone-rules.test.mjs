// B1303 + B1304: the tone mapping choice: soft (B1573, default), Filmic (AgX), ACES, off (tone-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {modes,labels,known,fallback,storeKey,mappings,gains,saturation,exposureFor,patch,aces,agx,metered} from '../public/tone-rules.js'
import {exposureAt,roll} from '../public/light-rules.js'

const enc=v=>v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055
const hue=([r,g,b])=>{const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;if(!d)return 0
  const h=hi===r?((g-b)/d)%6:hi===g?(b-r)/d+2:(r-g)/d+4;return (h*60+360)%360}

test('four modes with Estonian labels, the soft roll-off by default, anything unknown falls back to it', () => {
  assert.deepEqual(modes,['soft','filmic','aces','off'])
  assert.deepEqual(labels,{soft:'Tavaline',filmic:'Filmic',aces:'ACES',off:'Väljas'})
  assert.equal(fallback,'soft');assert.equal(storeKey,'toneMap')
  for(const m of modes)assert.equal(known(m),m)
  for(const v of [null,undefined,'','ACES','agx','neutral',' soft',1])assert.equal(known(v),'soft',String(v))
})

test('each mode is a three.js r182 tone mapping', () => {
  assert.equal(T.REVISION,'182')
  for(const m of modes)assert.equal(typeof T[mappings[m]],'number',mappings[m])
  assert.equal(mappings.filmic,'AgXToneMapping');assert.equal(mappings.aces,'ACESFilmicToneMapping')
  assert.equal(mappings.soft,'CustomToneMapping');assert.equal(mappings.off,'LinearToneMapping')
})

test('the soft and off modes keep B1573\'s exposure; the others are tuned by day, night and in rooms', () => {
  for(const day of [0,.25,.5,1])for(const room of [false,true]){
    assert.equal(exposureFor('soft',day,room),exposureAt(day,room))
    assert.equal(exposureFor('off',day,room),exposureAt(day,room))
  }
  assert.equal(exposureFor('aces',1),+(exposureAt(1)*gains.aces.day).toFixed(4))
  assert.equal(exposureFor('aces',0),gains.aces.night)
  assert.equal(exposureFor('aces',1,true),gains.aces.room)
  assert.ok(exposureFor('aces',0)>exposureFor('aces',1)/exposureAt(1),'ACES gets more at night for its darker toe')
  const half=exposureFor('filmic',.5);assert.ok(half>Math.min(exposureFor('filmic',0),exposureFor('filmic',1))-1e-9&&half<Math.max(exposureFor('filmic',0),exposureFor('filmic',1))+1e-9)
  for(const m of modes)for(const d of [0,1])assert.ok(exposureFor(m,d)>.8&&exposureFor(m,d)<1.6,m+d)
  assert.equal(exposureFor('nonsense',1),exposureFor('soft',1))
  for(const m of modes)assert.ok(saturation[m]>.7&&saturation[m]<1.3)
})

test('the colour is given back inside three.js\'s own ACES and AgX, nothing else in the chunk changes', () => {
  const chunk=T.ShaderChunk.tonemapping_pars_fragment,{chunk:out,done}=patch(chunk)
  assert.deepEqual(done.sort(),['aces','filmic'].filter(m=>saturation[m]!==1).sort())
  for(const name of ['LinearToneMapping','NeutralToneMapping','CustomToneMapping','ReinhardToneMapping']){
    const f=s=>s.match(new RegExp('vec3 '+name+'\\( vec3 color \\) \\{[\\s\\S]*?\\n\\}'))?.[0]
    assert.equal(f(out),f(chunk),name)
  }
  assert.equal((out.match(/return color;/g)||[]).length-(chunk.match(/return color;/g)||[]).length,done.includes('aces')?1:0)
  assert.equal(patch('no tone mapping here').chunk,'no tone mapping here')
  assert.deepEqual(patch('x').done,[])
})

test('mid grey stays near mid grey and white stays white in every curve at its day exposure', () => {
  const grey=[.18,.18,.18]
  const out={soft:roll(grey,exposureFor('soft',1)),aces:aces(grey,exposureFor('aces',1)),filmic:agx(grey,exposureFor('filmic',1))}
  for(const [m,c] of Object.entries(out)){
    assert.ok(Math.abs(enc(c[1])-enc(.18*1.1))<.06,m+' '+enc(c[1]))
    assert.ok(Math.max(...c)-Math.min(...c)<.01,m+' stays grey')
  }
  for(const f of [aces,agx]){const w=f([20,20,20],1);assert.ok(w.every(v=>v>.95),String(w))}
})

test('the bright end rolls off: a hot lamp is not clipped to one flat value, and a dark colour keeps its hue', () => {
  const lamp=[6,2.4,.6]
  for(const f of [aces,agx]){
    const a=f(lamp,1),b=f(lamp.map(v=>v*1.5),1)
    assert.ok(a.every(v=>v<=1)&&b.every(v=>v<=1))
    assert.ok(a[2]<a[0],'still warm '+a)
    assert.ok(Math.abs(hue(a.map(enc))-hue(lamp))<40,'orange stays orange '+hue(a.map(enc)))
  }
  const dark=[.05,.02,.01]
  for(const f of [aces,agx])assert.ok(Math.abs(hue(f(dark,1))-hue(dark))<25,f.name)
})

test('the screen meter: mean luma and saturation of RGBA bytes', () => {
  assert.deepEqual(metered(new Uint8Array([255,255,255,255])),{luma:1,saturation:0})
  assert.deepEqual(metered(new Uint8Array([255,0,0,255,0,0,0,255])),{luma:.1063,saturation:.5})
  assert.ok(Number.isNaN(metered(new Uint8Array(0)).luma))
})

test('the wiring: chosen in the Controls panel, kept, applied to the renderer and its exposure', () => {
  const tone=readFileSync(new URL('../public/tone.js',import.meta.url),'utf8')
  assert.match(tone,/localStorage\.getItem\(storeKey\)/);assert.match(tone,/localStorage\.setItem\(storeKey,mode\)/)
  assert.match(tone,/renderer\.toneMapping=toneMapping\(\)/);assert.match(tone,/setting\(\{id:'tone',tab:'graafika'/)
  const main=readFileSync(new URL('../public/main.js',import.meta.url),'utf8')
  assert.match(main,/patch\(T\.ShaderChunk\.tonemapping_pars_fragment\)\.chunk/);assert.match(main,/renderer\.toneMapping=toneMapping\(\)/)
  assert.ok(main.indexOf('rolloff)')<main.indexOf('patch(T.ShaderChunk'),'the roll-off is in before the patch')
  assert.match(readFileSync(new URL('../public/view.js',import.meta.url),'utf8'),/renderer\.toneMappingExposure=exposureFor\(toneMode\(\),seen,room\)/)
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/tone\.js'/)
  // The water is lit scenery: the same curve as the shore. The sky dome stays its own colour in every mode.
  const sea=readFileSync(new URL('../public/sea.js',import.meta.url),'utf8')
  assert.ok(sea.indexOf('#include <tonemapping_fragment>')>0&&sea.indexOf('#include <tonemapping_fragment>')<sea.indexOf('#include <colorspace_fragment>'))
  assert.match(readFileSync(new URL('../public/view.js',import.meta.url),'utf8'),/fog:false,depthWrite:false,toneMapped:false/)
})
