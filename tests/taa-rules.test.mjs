// B1315: temporal anti-aliasing: modes and defaults per graphics setting, the jitter sequence, the turning screen-door
// pattern, the blend and the neighbourhood clip, when the history is thrown away (taa-rules.js); and the wiring in
// taa.js, bloom.js, fade-art.js and grove.js.
import test from 'node:test'
import {finer,nearest,tells,larger,mip} from '../public/taa-rules.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {modes,labels,storeKey,LOW,known,defaultFor,active,temporal,samplesFor,halton,SAMPLES,sequence,jitter,ndc,
  DITHER,DITHER_STEP,ditherFrame,blend,blendFor,steady,recall,calmer,pack,unpack,clamp,sharpen,kernel,toYCoCg,fromYCoCg,clip,box,cut,reset} from '../public/taa-rules.js'
import {LOW as bloomLow} from '../public/bloom-rules.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const near=(a,b,e=1e-9)=>Math.abs(a-b)<=e

test('three modes with labels under their own key; TAA by default, plain MSAA from the low graphics setting up', () => {
  assert.deepEqual(modes,['msaa','taa','both'])
  assert.deepEqual(labels,{msaa:'MSAA',taa:'TAA',both:'TAA + MSAA'})
  assert.equal(storeKey,'aa')
  assert.equal(LOW,bloomLow)
  for(const m of modes)assert.equal(known(m),m)
  for(const v of [null,undefined,'','TAA','off','fxaa'])assert.equal(known(v),null)
  assert.equal(defaultFor(0),'taa');assert.equal(defaultFor(1),'taa')
  assert.equal(defaultFor(2),'msaa');assert.equal(defaultFor(5),'msaa')
  assert.equal(active(null,0),'taa');assert.equal(active('junk',3),'msaa')
  // A choice wins on any setting.
  assert.equal(active('taa',4),'taa');assert.equal(active('msaa',0),'msaa');assert.equal(active('both',2),'both')
  assert.deepEqual(modes.map(temporal),[false,true,true])
  // TAA alone drops the multisampled picture, with MSAA it keeps the canvas's 4×.
  assert.deepEqual(modes.map(samplesFor),[4,0,4])
})

test('the jitter is Halton 2,3: low discrepancy, inside the pixel, centred, cycling', () => {
  assert.equal(halton(1,2),.5);assert.equal(halton(2,2),.25);assert.equal(halton(3,2),.75)
  assert.ok(near(halton(1,3),1/3));assert.ok(near(halton(2,3),2/3));assert.ok(near(halton(3,3),1/9))
  assert.equal(halton(0,2),0)
  assert.ok(SAMPLES>=8&&SAMPLES<=16)
  const s=sequence()
  assert.equal(s.length,SAMPLES)
  for(const [x,y] of s){assert.ok(x>-.5&&x<.5);assert.ok(y>-.5&&y<.5)}
  // Distinct offsets whose mean is near the pixel's middle.
  assert.equal(new Set(s.map(v=>v.join())).size,SAMPLES)
  const mean=s.reduce((m,[x,y])=>[m[0]+x/SAMPLES,m[1]+y/SAMPLES],[0,0])
  assert.ok(Math.abs(mean[0])<.07&&Math.abs(mean[1])<.07,String(mean))
  // Each half of the pixel gets half of them on each axis.
  assert.equal(s.filter(([x])=>x<0).length,SAMPLES/2)
  assert.ok(Math.abs(s.filter(([,y])=>y<0).length-SAMPLES/2)<=1)
  assert.deepEqual(jitter(1),s[1]);assert.deepEqual(jitter(SAMPLES+3),s[3]);assert.deepEqual(jitter(-1),s[SAMPLES-1])
  // In normalised device coordinates: 2 units across the picture.
  assert.deepEqual(ndc([.5,-.25],1000,500),[.001,-.001])
  assert.deepEqual(ndc([.5,.5],0,0),[1,1])
})

test('the screen-door pattern turns each frame with TAA on and stands still off', () => {
  assert.equal(DITHER,SAMPLES);assert.ok(DITHER_STEP>5&&DITHER_STEP<6)
  for(const f of [0,1,7,100])assert.equal(ditherFrame(f,false),0)
  assert.deepEqual([1,2,7,8,17].map(f=>ditherFrame(f,true)),[1,2,7,0,1])
  assert.equal(ditherFrame(-1,true),7)
  // The turned noise (as the shaders work it out) gives each pixel thresholds spread over 0..1 across the cycle, so
  // a share v of the pixels is shown on average: no pixel stays always in or always out.
  const ign=(x,y,f)=>{const a=(x+DITHER_STEP*f)*.06711056+(y+DITHER_STEP*f)*.00583715;return ((52.982*(a-Math.floor(a)))%1+1)%1}
  for(const [x,y] of [[0,0],[13,7],[640,360],[1919,1079]]){
    const t=Array.from({length:DITHER},(_,f)=>ign(x,y,f))
    for(const v of [.25,.5,.75]){const shown=t.filter(n=>n<v).length/DITHER;assert.ok(Math.abs(shown-v)<=.25,`${x},${y} ${v}: ${shown}`)}
  }
})

test('the blend: a tenth of the new frame at first, less for a calm pixel, more as the history moves, never all of it', () => {
  assert.equal(blendFor(0),blend.shares[0]);assert.equal(blend.shares[0],.1)
  assert.equal(blend.shares.length,steady.calm+1)
  for(let i=1;i<blend.shares.length;i++)assert.ok(blend.shares[i]<blend.shares[i-1])
  assert.equal(blendFor(0,3),blend.shares[3]);assert.ok(blend.shares[3]<.01)
  assert.equal(blendFor(0,3,true),.1,'a surprise is let in as before')
  assert.ok(blendFor(1,3)>=.1,'in motion no less than a tenth, or the resampling softens it')
  assert.ok(blendFor(4)>blendFor(1))
  assert.equal(blendFor(1e6),blend.most);assert.ok(blend.most<1)
  assert.equal(blendFor(NaN),.1);assert.equal(blendFor(-3),.1)
  assert.ok(clamp.gamma>=1&&clamp.gamma<=1.5)
  assert.ok(sharpen>0&&sharpen<.3)
  // The sharpening keeps the brightness.
  assert.ok(near(kernel(sharpen).reduce((a,b)=>a+b,0),1))
})

test('YCoCg round trip; the history is clipped towards the neighbours, kept when inside their box', () => {
  for(const c of [[0,0,0],[1,1,1],[.2,.5,.9],[1,0,0]]){
    const back=fromYCoCg(toYCoCg(c));c.forEach((v,i)=>assert.ok(near(back[i],v,1e-12)))
  }
  assert.deepEqual(toYCoCg([1,1,1]),[1,0,0])
  // A grey neighbourhood: a red ghost from a car that drove away is pulled back to it.
  const grey=Array.from({length:9},(_,i)=>toYCoCg([.4+i*.005,.4+i*.005,.4+i*.005])),b=box(grey)
  const ghost=toYCoCg([.9,.1,.1]),kept=clip(ghost,b.mean,b.extent)
  for(let i=0;i<3;i++)assert.ok(Math.abs(kept[i]-b.mean[i])<=b.extent[i]+1e-5)
  assert.ok(Math.abs(kept[1])<.05,'the red is gone')
  // The averaged stipple of a fade lies between the two models' colours, inside their box: kept as it is.
  const stipple=Array.from({length:9},(_,i)=>toYCoCg(i%2?[.2,.3,.4]:[.6,.5,.4])),s=box(stipple),blendOf=toYCoCg([.4,.4,.4])
  assert.deepEqual(clip(blendOf,s.mean,s.extent),blendOf)
  // A bright line one pixel wide, outside its dark neighbours' box: its history, right as it is, stays (B1318).
  const line=box([...Array(8).fill([.2,0,0]),[.9,0,0]]),own=[.9,0,0]
  assert.ok(clip(own,line.mean,line.extent)[0]<.6);assert.deepEqual(clip(own,line.mean,line.extent,own),own)
  // A trifle of colour outside a grey box takes no brightness with it.
  assert.equal(clip([.7,.02,0],[.5,0,0],[.3,0,0])[0],.7)
  // A flat neighbourhood has no spread: the history becomes the mean.
  const flat=box(Array(9).fill([.5,0,0]))
  assert.deepEqual(flat.extent,[0,0,0])
  clip([.7,.1,0],flat.mean,flat.extent).forEach((v,i)=>assert.ok(near(v,flat.mean[i],1e-5)))
})

// One pixel through frames(i) = its brightness in frame i, as the shader does it (the clamp left out).
function follow(frames,n,start=frames(0),calm=0,seen=0){
  let h=start;const out=[]
  for(let i=0;i<n;i++){
    const d=frames(i)-h,r=recall(seen,i%SAMPLES,d);seen=r.seen
    calm=calmer(calm,r.surprise,r.large,i)
    h+=blendFor(0,calm,r.surprise)*d;out.push({h,calm,...r})
  }
  return {out,h,calm,seen}
}
const range=a=>Math.max(...a)-Math.min(...a)

test('B1318: a still pixel comes to rest, whatever part of the offsets shows the wire or the edge', () => {
  for(const shown of [[1],[1,5],[0,2,4,6],[0,1,2,3],[0,2,3,4,5,6,7]])for(const [a,b] of [[.1,.9],[.8,.2],[.5,.55]]){
    const f=i=>shown.includes(i%SAMPLES)?a:b,{out,calm}=follow(f,400),tail=out.slice(-10)
    assert.equal(calm,steady.calm,shown+' '+a);assert.ok(tail.every(o=>!o.surprise))
    assert.ok(range(tail.map(o=>o.h))<4/255,`${shown} ${a}: ${range(tail.map(o=>o.h))*255}`)
    const mean=(shown.length*a+(SAMPLES-shown.length)*b)/SAMPLES
    assert.ok(Math.abs(tail[0].h-mean)<.02,'the share the offsets show')
  }
  // As it was: a tenth in every frame.
  let h=.5;const old=[];for(let i=0;i<200;i++){h+=.1*((i%8<4?.1:.9)-h);old.push(h)}
  assert.ok(range(old.slice(-10))>30/255)
})

test('B1318: what really changes is followed as fast as before', () => {
  const rest=follow(i=>i%SAMPLES===1?.2:.8,400)
  // A walker steps in front: the first frame is a surprise and leaves no calm.
  const walker=follow(()=>.3,30,rest.h,rest.calm,rest.seen)
  assert.ok(walker.out[0].surprise&&walker.out[0].large);assert.equal(walker.out[0].calm,0)
  assert.ok(Math.abs(walker.h-.3)<.05)
  // A raindrop of one frame shows with its full tenth.
  const wall=follow(()=>.4,400),drop=follow(i=>i===3?.9:.4,20,wall.h,wall.calm,wall.seen)
  assert.ok(drop.out[3].h-.4>.049);assert.ok(Math.abs(drop.h-.4)<.02)
  // All the offsets on one side of the history: it is wrong, however evenly they repeat.
  let seen=0,r;for(let k=0;k<SAMPLES;k++){r=recall(seen,k,.05);seen=r.seen}
  assert.ok(r.surprise&&!r.known);assert.equal(seen,(steady.seen-1)/2)
  r=recall(steady.seen-1,3,-.05);assert.ok(r.surprise&&!r.known)
  // Known: the same side at the same offset, others not.
  assert.ok(recall(1,0,.3).known);assert.ok(!recall(1,0,-.3).known);assert.ok(!recall(0,0,.3).known)
})

test('B1318: the memory fits one half float exactly', () => {
  for(const seen of [0,1,3280,steady.seen-1])for(let calm=0;calm<=steady.calm;calm++){
    const h=pack(seen,calm)
    assert.ok(h>=0x400&&h<0x7c00,'a normal number, no infinity');assert.deepEqual(unpack(h),{seen,calm})
  }
  assert.deepEqual(unpack(0),{seen:0,calm:0})
  assert.equal(calmer(3,false,true,0),0);assert.equal(calmer(3,true,false,1),2);assert.equal(calmer(0,true,false,1),0)
  assert.equal(calmer(0,false,false,8),1);assert.equal(calmer(1,false,false,8),1);assert.equal(calmer(1,false,false,16),2)
  assert.equal(calmer(3,false,false,0),3)
})

test('the history is thrown away on a new size, setting, mode or room, a gap, a teleport or a cut', () => {
  const a={width:960,height:600,level:0,mode:'taa',room:'city',x:0,y:2,z:0,dx:0,dy:0,dz:-1,t:10}
  assert.equal(reset(null,a),'first')
  assert.equal(reset(a,{...a,t:10.016,z:-.3}),'')
  // A fast car at 10 frames a second, a quick turn of the head: kept.
  assert.equal(reset(a,{...a,t:10.1,z:-6}),'')
  const turned=Math.PI/6
  assert.equal(reset(a,{...a,t:10.016,dx:-Math.sin(turned),dz:-Math.cos(turned)}),'')
  assert.equal(reset(a,{...a,width:961}),'size')
  assert.equal(reset(a,{...a,height:599}),'size')
  assert.equal(reset(a,{...a,level:1}),'level')
  assert.equal(reset(a,{...a,mode:'both'}),'mode')
  assert.equal(reset(a,{...a,room:'game'}),'room')
  assert.equal(reset(a,{...a,t:10+cut.seconds+.01}),'gap')
  assert.equal(reset(a,{...a,t:NaN}),'gap')
  assert.equal(reset(a,{...a,t:10.016,x:cut.metres+1}),'jump')
  assert.equal(reset(a,{...a,t:10.016,dx:-1,dz:0}),'turn')
})

test('wired: taa.js nudges the camera, resolves against the history, the row in the Controls panel; bloom.js runs it', () => {
  const taa=src('taa.js'),bloom=src('bloom.js')
  assert.match(taa,/from '\.\/taa-rules\.js'/)
  for(const n of ['jitter','ndc','ditherFrame','blend','clamp','sharpen','reset','samplesFor'])assert.match(taa,new RegExp('\\b'+n+'\\b'))
  assert.match(taa,/Silumine/)
  assert.match(taa,/setting\(\{id:'aa',tab:'graafika'/)
  // The projection is put back after the city is drawn; the history is half-float where it can be.
  assert.match(taa,/projectionMatrix\.copy\(saved\)/)
  assert.match(taa,/HalfFloatType/)
  // Catmull-Rom history, YCoCg variance clip.
  assert.match(taa,/catmull\(prev\)/);assert.match(taa,/clamp\(old,min\(mean-gamma\*sd,now\),max\(mean\+gamma\*sd,now\)\)/)
  // B1318: the pixels' memory in the history's alpha, only of what stays where it is; the shader's own numbers.
  assert.match(taa,/packHalf2x16/);assert.match(taa,/if\(moved<calmest\)\{seen=/)
  for(const n of ['least','surprise','large','seen','calm','trust'])assert.ok(taa.includes('steady.'+n),n)
  // B1319: the nearest depth of all nine.
  assert.doesNotMatch(taa,/x\*y==0/)
  // The sharpening stays within the five pixels' range: no halo round a wire.
  assert.match(taa,/clamp\(c\*\(1\.\+4\.\*amount\)-amount\*\(e\+w\+n\+s\),lo,hi\)/)
  assert.match(bloom,/from '\.\/taa\.js'/)
  assert.match(bloom,/begin\(size\.x,size\.y,full\.x,full\.y\)/)
  assert.match(bloom,/unjitter\(\)/)
  assert.match(bloom,/resolve\(/)
  // The plain draw stays 4× multisampled (B1316), since B1707 through plain.js rather than the canvas's own.
  assert.match(bloom,/idle\(\);plain\(renderer,scene,camera\);return\}/)
})

test('wired: the fades turn their pattern with the shared uniform; the shadows keep theirs still', () => {
  const fade=src('fade-art.js'),grove=src('grove.js')
  assert.match(fade,/export const dither=\{value:0\}/)
  assert.match(fade,/fadeFrame/)
  assert.match(fade,/instanced\(s,false\)/)
  assert.match(grove,/import \{noise,turning\} from '\.\/fade-art\.js'/)
  assert.match(grove,/turning\(s\)/)
  assert.match(src('taa.js'),/dither\.value=ditherFrame\(/)
  assert.match(src('taa.js'),/dither\.value=mip\.by=0/)
})

test('B2447: a screen with more pixels than are drawn gets a finer history, and the eight nudges fill it',()=>{
  assert.equal(finer(1,1),1);assert.equal(finer(1.6,3),1.5);assert.equal(finer(1.6,2),1.25);assert.equal(finer(1.6,1.62),1,'a hair finer is not worth it')
  assert.equal(finer(1.6,3,false),1,'not without the TAA');assert.equal(finer(1.6,0),1,'an Xbox draws its own pixels already')
  // Every fine pixel: some nudge shows a point near its middle, and the nearest point is never more than half a pixel off each way.
  for(let n=0;n<12;n++)for(let m=0;m<12;m++){
    const at=(n+.5)/1.5,down=(m+.5)/1.5;let most=0,sum=0
    for(let f=0;f<8;f++){
      const [x,y]=jitter(f),a=nearest(at,x),b=nearest(down,y)
      assert.ok(Math.abs(a.off)<=.5&&Math.abs(b.off)<=.5)
      const k=tells(a.off,b.off,1.5);most=Math.max(most,k);sum+=k
    }
    assert.ok(most>.85,`pixel ${n},${m}: ${most}`);assert.ok(sum/8>.5&&sum/8<1.5,`pixel ${n},${m}: mean ${sum/8}`)
  }
  assert.equal(tells(.4,.4,1),1,'the same size: as before')
})
test('B2447: surfaces are read from larger copies as the history is finer, and from the usual without it',()=>{
  assert.equal(larger(1,false),0);assert.equal(larger(1),-mip.more);assert.ok(Math.abs(larger(1.5)+mip.more+.585)<.001)
})
