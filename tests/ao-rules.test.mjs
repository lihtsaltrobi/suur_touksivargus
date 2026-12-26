// B1213 + B1214: the ambient occlusion's modes, default per graphics setting, radius and falloff, far fade and the
// protection of directly lit pixels (ao-rules.js); and that ao.js and bloom.js use them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {modes,labels,storeKey,LOW,known,defaultFor,active,looks,look,far,fade,falloff,weight,pixels,most,least,half,
  shade,shield,shielded,applied,glow,edge,near,share,lum,bias,low,DEPTH,opened,sunny} from '../public/ao-rules.js'
import {LOW as contactLow} from '../public/contact-rules.js'
import {LOW as bloomLow,storeKey as bloomKey} from '../public/bloom-rules.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('three modes with Estonian labels, kept under their own key', () => {
  assert.deepEqual(modes,['off','moderate','strong'])
  assert.deepEqual(labels,{off:'Väljas',moderate:'Mõõdukas',strong:'Tugev'})
  assert.equal(storeKey,'ao');assert.notEqual(storeKey,bloomKey)
  for(const m of modes)assert.equal(known(m),m)
  for(const v of [null,undefined,'','Off','on','1'])assert.equal(known(v),null)
})

test('moderate by default, off from the low graphics setting up where the contact shadows remain; a choice wins', () => {
  assert.equal(LOW,contactLow);assert.equal(LOW,bloomLow)
  assert.equal(defaultFor(0),'moderate');assert.equal(defaultFor(1),'moderate')
  assert.equal(defaultFor(2),'off');assert.equal(defaultFor(5),'off')
  assert.equal(active(null,0),'moderate');assert.equal(active('junk',3),'off')
  assert.equal(active('strong',4),'strong');assert.equal(active('off',0),'off')
})

test('strong reaches further and darker with more taps; radii in metres within 0.5-1.5', () => {
  assert.equal(look('off'),null);assert.equal(look('nope'),null)
  const m=look('moderate'),s=look('strong')
  m.radius=99;assert.notEqual(looks.moderate.radius,99,'a copy')
  for(const l of Object.values(looks)){
    assert.ok(l.radius>=.5&&l.radius<=1.5)
    assert.ok(l.intensity>0&&l.intensity<=1&&l.power>=1)
    assert.ok(Number.isInteger(l.slices)&&Number.isInteger(l.steps))
  }
  assert.ok(s.radius>looks.moderate.radius&&s.intensity>=looks.moderate.intensity&&s.power>looks.moderate.power)
  assert.ok(s.slices*s.steps>looks.moderate.slices*looks.moderate.steps)
  // The cost stays bounded: at most 32 depth taps per half-size pixel.
  for(const l of Object.values(looks))assert.ok(l.slices*l.steps*2<=32)
})

test('the falloff counts a sample fully near, softly less towards the radius and not at all beyond', () => {
  for(const r of [1,1.4]){
    const f=falloff(r)
    assert.equal(weight(0,f),1);assert.equal(weight(r*.3,f),1)
    assert.ok(Math.abs(weight(r,f))<1e-9);assert.equal(weight(r*2,f),0)
    const mid=weight(r*.7,f);assert.ok(mid>0&&mid<1)
    assert.ok(weight(r*.6,f)>weight(r*.8,f))
  }
})

test('it fades out far off, before the fog and the horizon', () => {
  assert.equal(fade(0),1);assert.equal(fade(far.from),1);assert.equal(fade(far.to),0);assert.equal(fade(1000),0)
  const m=fade((far.from+far.to)/2);assert.ok(m>0&&m<1)
  assert.ok(far.to<=150&&far.from<far.to)
})

test('the radius on screen shrinks with distance, is capped near the camera and dropped when tiny', () => {
  const p11=1/Math.tan(59/2*Math.PI/180),hh=540
  const a=pixels(1,10,p11,hh),b=pixels(1,20,p11,hh)
  assert.ok(Math.abs(a/b-2)<1e-9)
  assert.equal(pixels(1,.2,p11,hh),most)
  assert.equal(pixels(1,500,p11,hh),0);assert.ok(pixels(1,100,p11,hh)>=least)
  assert.equal(pixels(1,0,p11,hh),0);assert.equal(pixels(1,NaN,p11,hh),0)
})

test('half size rounds up and never reaches zero', () => {
  assert.deepEqual(half(1920,1080),[960,540]);assert.deepEqual(half(1365,767),[683,384]);assert.deepEqual(half(1,1),[1,1])
})

test('the shade: open stays 1, hidden darkens by the intensity, far off fades back to 1', () => {
  const m=looks.moderate
  assert.equal(shade(1,m),1)
  assert.ok(Math.abs(shade(0,m)-(1-m.intensity))<1e-9)
  assert.ok(shade(.5,looks.strong)<shade(.5,m))
  assert.equal(shade(0,m,0),1)
})

test('only the sky\'s share is occluded: a sunlit surface keeps the sun, a shaded one or the night none', () => {
  const sky={sky:1,ground:.7,up:1}
  assert.equal(share(sky,{sun:0,facing:1,lit:1}),1,'no sun')
  assert.equal(share(sky,{sun:3,facing:1,lit:0}),1,'in the sun\'s shadow')
  assert.equal(share(sky,{sun:3,facing:-.5,lit:1}),1,'turned away from the sun')
  const noon=share(sky,{sun:3,facing:.8,lit:1});assert.ok(noon>.2&&noon<.4)
  // A wall facing sideways gets half sky, half ground light; a ceiling the ground's.
  assert.ok(Math.abs(share({sky:1,ground:.6,up:0},{sun:1,facing:1,lit:1})-.8/1.8)<1e-9)
  assert.ok(share({sky:1,ground:.6,up:-1},{sun:0,facing:0,lit:0})===1)
  // Partly lit (a soft shadow edge) lies between.
  const half=share(sky,{sun:3,facing:.8,lit:.5});assert.ok(half>noon&&half<1)
  // No light at all: occluded as if all ambient.
  assert.equal(share({sky:0,ground:0,up:1},{sun:0,facing:1,lit:1}),1)
  assert.ok(Math.abs(lum([1,1,1])-1)<1e-9)
})

test('lights the pass cannot see keep their light: lamps, windows and signs never darken, a night lamp pool barely', () => {
  const night=shield(0),day=shield(1),dusk=shield(.5)
  for(const c of [[1,1,1],[1,.85,.55],[1,.1,.15],[.98,.98,.9]]){
    assert.equal(shielded(c,night),1);assert.equal(shielded(c,day),1)
    assert.equal(applied(c,0,night),1)
  }
  // At night a wall lit only by the sky keeps the whole occlusion; a lamp pool on the pavement keeps most light.
  assert.equal(shielded([.2,.22,.3],night),0)
  const pool=[.85,.72,.5];assert.ok(shielded(pool,night)>=.8)
  assert.ok(applied(pool,.4,night)>.85)
  // By day the sun's share is worked out exactly (share), so the colour only keeps the lights themselves.
  assert.equal(shielded([.75,.7,.62],day),0)
  assert.ok(dusk.most<night.most&&dusk.most>day.most)
  assert.ok(shield(0,true).most>0&&shield(0,true).most<1);assert.deepEqual(shield(NaN),shield(1))
  assert.ok(glow[0]<glow[1]&&glow[1]<=1)
})

test('the factor is the occlusion where nothing is lit, scaled by the sky\'s share, and never brightens', () => {
  const s=shield(.6)
  assert.ok(Math.abs(applied([.05,.05,.05],.6,s)-.6)<1e-9)
  assert.ok(Math.abs(applied([.05,.05,.05],.6,s,.5)-.8)<1e-9)
  assert.equal(applied([.05,.05,.05],.6,s,0),1)
  for(const c of [[0,0,0],[.2,.3,.4],[.6,.6,.6],[1,1,1]])for(const a of [0,.5,1]){
    const v=applied(c,a,s);assert.ok(v>=a-1e-9&&v<=1)
  }
})

test('the angle bias is small; markings a few cm up do not occlude, a kerb does', () => {
  assert.ok(bias>0&&bias<.1)
  assert.ok(low[0]>=.02&&low[0]<low[1]&&low[1]<=.1)
})

test('the blur and the upsampling keep neighbours at about the same depth only', () => {
  assert.equal(near(10,10),1)
  assert.ok(near(10,10.2)>0)
  assert.equal(near(10,12),0)
  assert.equal(near(2,2+edge.metres+edge.share*2+.01),0)
  assert.ok(near(100,103)>0,'a step on the far ground is still the same surface')
})

test('ao.js: row in the Controls panel, the rules wired into its shaders and bloom.js applies it in its last pass', () => {
  const ao=src('ao.js'),bloom=src('bloom.js')
  assert.match(ao,/Varjutus nurkades/)
  assert.match(src('style.css'),/#controlsSettings \.ao button/)
  assert.match(ao,/from '\.\/ao-rules\.js'/)
  for(const n of ['far','falloff','most','least','half','shield','glow','edge','bias','low','lum'])assert.match(ao,new RegExp('\\b'+n+'\\b'))
  // No time in the noise: the pattern stays put, nothing flickers.
  assert.doesNotMatch(ao,/uniform float (time|frame)/)
  // The sun's share from its own shadow map, compared on sampling as three.js's PCF shadows are.
  assert.match(ao,/sampler2DShadow sunShadow/);assert.match(ao,/shadow\.matrix/)
  assert.match(bloom,/from '\.\/ao\.js'/)
  assert.match(bloom,/DepthTexture/)
  assert.match(bloom,/occlude\(city/)
  // Both off: straight to the screen as before (B1982: unless between.js halves the frames and wants the depth).
  assert.match(bloom,/mode==='off'&&ao==='off'&&!aa&&!fog&&!halved&&!soft&&!isWebGPU\(renderer\)\)\{[^}]*plain\(renderer,scene,camera\)/)
})

test('B1769: shade is darker deep in it, brighter by the sun, about as bright on the whole',()=>{
  const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e)
  near(opened(0),DEPTH.deep);near(opened(1),DEPTH.open)
  for(let i=0;i<10;i++)assert.ok(opened((i+1)/10)>opened(i/10))
  assert.ok(Math.abs(opened(.5)-1)<.05)
  assert.ok(Math.abs(opened(0,.5)-(1+opened(0))/2)<1e-9);assert.equal(opened(0,0),1);assert.equal(opened(1,0),1)
})
test('B1769: the depth goes with the sun: all of it on a clear day, none by night, some when the sun is weak',()=>{
  assert.equal(sunny(3.5,.65),1);assert.equal(sunny(0,.2),0);assert.equal(sunny(1,0),0)
  assert.ok(sunny(.078,.226)<.1);const weak=sunny(.4,.65);assert.ok(weak>0&&weak<1)
})
test('B1769: it reads the farthest shadow map, leaves sunlit places alone and never draws without a map bound',()=>{
  const ao=src('ao.js');assert.match(src('csm.js'),/export const farthest=/)
  assert.match(ao,/mix\(openShade\(at,n,turn,dist\),1\.,max\(sunLit,box\)\)/)
  assert.match(ao,/u\.farShadow\.value=open\?wideMap:empty/);assert.match(ao,/u\.sunShadow\.value=shadowed\?map:empty/)
})
