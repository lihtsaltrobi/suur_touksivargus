// B1262 (M202): lights mirrored in the wet road (wet-reflect-rules.js, wet-reflect.js, wet.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {LOBE,RIPPLE,EDGE,REACH,FADE,CAP,F0,STREET,DAY,GAIN,FULL,PAVE,ROWS,SURFACE,SURFACES,WAYS,daylit,strength,mirror,fresnel,lobe,streak,worth,pick,facing,walled,form,code,part,street,rises,glsl,LEVEL,tame,RAISE,raise,nearHalf,farHalf,pack} from '../public/wet-reflect-rules.js'

const near=(a,b,e=1e-9)=>Math.abs(a-b)<=e
test('B1262 the mirror point is where the line to the light\'s image under the road meets the road',()=>{
  // Camera 3 m over the road, a lamp 6 m high 30 m off along +x: a third of the way.
  const m=mirror(0,3,0,30,6,0,0)
  assert.ok(near(m.k,1/3)&&near(m.x,10)&&near(m.z,0)&&near(m.d,10)&&near(m.D,30))
  // Seen from the mirror point the camera and the light are at the same angle over the road (a mirror).
  assert.ok(near(Math.atan2(m.hc,m.d),Math.atan2(m.hs,m.D-m.d)))
  // On a road 2 m up (ground height), off the axis.
  const q=mirror(5,7,5,5+12,5+2,5+16,2)
  assert.ok(near(Math.atan2(q.hc,q.d),Math.atan2(q.hs,q.D-q.d)))
  assert.ok(near((q.x-5)/(q.z-5),12/16))
  // A low lamp's mirror is close to it, a high one's close to the camera.
  assert.ok(mirror(0,3,0,30,.7,0,0).d>mirror(0,3,0,30,8,0,0).d)
  // Nothing under the road or on it.
  assert.equal(mirror(0,3,0,30,0,0,0),null)
  assert.equal(mirror(0,-1,0,30,6,0,0),null)
})
test('B1262 a streak runs from near the camera to the light\'s foot at most, drawn out towards the viewer',()=>{
  const m=mirror(0,3,0,40,6,0,0),s=streak(m,1)
  assert.ok(s.near<m.d&&m.d<s.far&&s.far<=m.D+1e-9)
  // Longer towards the viewer than the cone alone, and the far part longer than the near one at a grazing look.
  assert.ok(s.far-m.d>m.d-s.near)
  assert.ok(s.far-s.near>3*s.width,'far longer than wide')
  // Its ends are EDGE cones from the mirror ray.
  assert.ok(near(Math.atan2(3,s.near)-s.a,EDGE*LOBE,1e-9))
  // A light far down the road lays a streak that reaches its foot.
  const far=streak(mirror(0,3,0,100,1,0,0),1)
  assert.ok(near(far.far,100))
  // A higher light from the same place is mirrored nearer and its streak is shorter on the ground.
  const low=streak(mirror(0,3,0,40,1,0,0),1),high=streak(mirror(0,3,0,40,9,0,0),1)
  assert.ok(high.at<low.at&&high.far-high.near<low.far-low.near)
})
test('B1262 rain roughens the film: a longer, wider streak',()=>{
  const m=mirror(0,3,0,40,6,0,0),dry=streak(m,1,0),rain=streak(m,1,1)
  assert.ok(near(lobe(1),LOBE*(1+RIPPLE)))
  assert.ok(rain.far-rain.near>dry.far-dry.near&&rain.width>dry.width)
})
test('B1262 its strength comes from the wet road and fades with distance',()=>{
  const m=mirror(0,3,0,40,6,0,0)
  assert.equal(streak(m,0),null,'a dry road mirrors nothing')
  assert.ok(near(streak(m,.5).gain,streak(m,1).gain/2),'half as wet, half as strong')
  assert.equal(streak(mirror(0,3,0,REACH+1,6,0,0),1),null,'too far')
  // A light past FADE fades out, to nothing at REACH.
  const at=d=>streak(mirror(0,3,0,d,6,0,0),1)?.gain??0
  assert.ok(at(FADE[0]-5)>at((FADE[0]+FADE[1])/2)&&at((FADE[0]+FADE[1])/2)>0)
  assert.equal(at(REACH),0)
})
test('B1262 by day the streaks are faint, at night full',()=>{
  assert.equal(daylit(0),1)
  assert.ok(near(daylit(1),1-DAY)&&daylit(1)<.3)
  assert.ok(daylit(.5)<1&&daylit(.5)>daylit(1))
})
test('B1262 water reflects far more at a grazing look (Fresnel)',()=>{
  assert.ok(near(fresnel(Math.PI/2),F0))
  assert.ok(near(fresnel(0),1))
  assert.ok(fresnel(.1)>.5&&fresnel(.6)<.1)
  // So the same streak is worth more at a low angle.
  assert.ok(worth(1,1,.1)>worth(1,1,.5))
})
test('B1262 the brightest streaks are kept, at most CAP of them',()=>{
  const list=Array.from({length:CAP+40},(_,i)=>({id:i,worth:(i*37%101)/100}))
  const best=pick(list)
  assert.equal(best.length,CAP)
  for(let i=1;i<best.length;i++)assert.ok(best[i-1].worth>=best[i].worth)
  const dropped=Array.from({length:CAP+40},(_,i)=>(i*37%101)/100).sort((a,b)=>b-a)[CAP]
  assert.ok(best.at(-1).worth>=dropped)
  assert.equal(pick([{worth:1},{worth:2}],5).length,2)
})
test('B1262 a junction light is mirrored only where its face is seen',()=>{
  // A light turned 0 faces +z.
  assert.equal(facing(0,0,10),1)
  assert.equal(facing(0,0,-10),0)
  assert.ok(facing(0,10,0)>0&&facing(0,10,0)<1)
})
test('B1262 by day the wet road mirrors walls across the street and sky along it',()=>{
  // From the middle of a 7 m carriageway, a ray rising 10° across the street meets the wall; along it, the sky.
  const tan=Math.tan(10*Math.PI/180)
  assert.equal(walled(0,3.5,1,tan),1)
  assert.equal(walled(0,3.5,.05,tan),0)
  // A steep ray clears the eaves even across; by the kerb a ray towards it meets the wall sooner than one away.
  assert.equal(walled(0,3.5,1,Math.tan(70*Math.PI/180)),0)
  const t=Math.tan(35*Math.PI/180)
  assert.ok(walled(.9,3.5,1,t)>=walled(.9,3.5,-1,t))
  assert.ok(STREET.wall<1&&STREET.brighter>1)
})
test('B1262 the shaders carry the same numbers',()=>{
  for(const fn of ['reflectLobe','reflectHalf','reflectFresnel'])assert.match(glsl,new RegExp('float '+fn+'\\('))
  assert.ok(glsl.includes(F0.toFixed(4)))
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const wet=src('wet.js')
  assert.ok(wet.includes('STREET.pave')&&wet.includes('STREET.eaves'),'wet.js walls from the same street')
  // The streaks read the same wet spots as the road and are one instanced mesh.
  const r=src('wet-reflect.js')
  assert.match(r,/wetLocal\(uWet\.x,wetSpot\(wetNoise\(/)
  assert.match(r,/new T\.InstancedMesh\(/)
  assert.equal((r.match(/new T\.InstancedMesh\(/g)||[]).length,1)
  // The street lamps and the vehicles' lamps hand theirs in.
  assert.match(src('night.js'),/glint\(x,y,z,undefined,warm,level\)/)
  assert.match(src('lamps.js'),/glint\(at\.x,at\.y,at\.z,road,color,k\)/)
  assert.match(src('features.js'),/import '\.\/wet-reflect\.js'/)
})

// B1641/B1642: the glare toned down, each surface mirroring in its own way, the streak laid on the ground.
test('B1641 the streaks come in slowly with the wet: a hint on a damp winter street, all of it in the rain',()=>{
  // The damp salted winter street (grip-rules.js damp .3 × the winter carriageway's gloss .6, wet-rules.js gates).
  const damp=strength(.3*.6)
  assert.ok(damp>.1&&damp<.3,'a hint: '+damp)
  assert.ok(damp<Math.min(1,.18*3)/2,'well under half of the old 3g curve')
  assert.equal(strength(FULL),1)
  assert.equal(strength(1),1)
  assert.equal(strength(0),0)
  for(let g=0;g<1;g+=.05)assert.ok(strength(g+.05)>=strength(g))
  // By day the sky drowns them as before.
  assert.ok(near(strength(1,1),daylit(1)))
  // A streak is restrained: GAIN and EDGE below what B1262 had.
  assert.ok(GAIN<.8&&EDGE<1.5)
})
test('B1642 asphalt mirrors most; the red lane, tiles and the pavement are short, blurry and faint; snow and grass none',()=>{
  assert.deepEqual(SURFACES,['road','lane','tiles','walk','snow','off'])
  assert.equal(SURFACE.road.gain,1)
  for(const k of ['lane','tiles','walk']){
    assert.ok(SURFACE[k].gain>0&&SURFACE[k].gain<=.4,k+' much less than asphalt')
    assert.ok(SURFACE[k].wide>1&&SURFACE[k].reach<1,k+' wider and shorter')
  }
  assert.equal(SURFACE.snow.gain,0)
  assert.equal(SURFACE.off.gain,0)
  // The same lamp seen from a car (1.3 m) 40 m down the street.
  const m=mirror(0,1.3,0,40,7,0,0),road=streak(m,1,0,'road')
  assert.equal(road.surface,'road')
  for(const k of ['lane','tiles','walk']){
    const s=streak(m,1,0,k)
    assert.ok(s.far-s.near<road.far-road.near,k+' shorter')
    assert.ok(s.spread>road.spread&&s.width/(s.far||1)>road.width/(road.far||1),k+' blurrier across')
    assert.ok(s.gain<road.gain/2,k+' fainter')
  }
  assert.equal(streak(m,1,0,'snow'),null)
  assert.equal(streak(m,1,0,'off'),null)
  assert.equal(streak(m,1,0,'nonsense'),null)
  // Its light falls off within its own length: the ends are EDGE of its along from the mirror ray.
  const w=streak(m,1,0,'walk')
  assert.ok(near(Math.atan2(1.3,w.near)-w.a,EDGE*w.along,1e-9))
  assert.ok(near(w.along,form('walk').along)&&near(form('road').along,LOBE))
})
test('B1642 a way\'s code: red cycle lanes by side, sett and pavers, cycle and foot paths; loose ground none',()=>{
  const line=[[0,0],[0,-100]]
  assert.equal(code({line,width:12}),0)
  assert.equal(code({line,width:12,cycle:[2,0]}),1)
  assert.equal(code({line,width:12,cycle:[0,2]}),2)
  assert.equal(code({line,width:12,cycle:[2,2]}),3)
  assert.equal(code({line,width:12,cycle:[1,1]}),0,'a plain lane is the asphalt itself')
  assert.equal(code({line,width:5,cycle:[2,2]}),0,'too narrow for lanes (streets.js draws none)')
  assert.equal(code({line,width:9,surface:'sett'}),WAYS.paved*4)
  assert.equal(code({line,width:9,surface:'paving_stones',cycle:[2,0]}),WAYS.paved*4+1)
  assert.equal(code({line,width:2.5,bike:[1,1]}),WAYS.cycle*4)
  assert.equal(code({line,width:2}),WAYS.foot*4)
  assert.equal(code({line,width:9,surface:'gravel'}),null)
  assert.equal(code(null),null)
})
test('B1642 what lies across a street: carriageway, red lane by the kerb, pavement, then nothing',()=>{
  const c=code({line:[[0,0],[0,-1]],width:9,cycle:[2,0]}),hw=4.5
  assert.equal(part(0,hw,c),'road')
  assert.equal(part(3.4,hw,c),'lane','the red lane on the right')
  assert.equal(part(4.3,hw,c),'road','the gutter between the lane and the kerb')
  assert.equal(part(-3.4,hw,c),'road','no lane on the left')
  assert.equal(part(6,hw,c),'walk')
  assert.equal(part(-6,hw,c,1),'snow','the pavement under snow')
  assert.equal(part(3.4,hw,c,1),'lane','the lane is cleared')
  assert.equal(part(9,hw,c),'off')
  assert.equal(part(1,hw,WAYS.paved*4),'tiles')
  assert.equal(part(.5,1.25,WAYS.cycle*4),'lane')
  assert.equal(part(2,1.25,WAYS.cycle*4),'off')
  assert.equal(part(.5,1,WAYS.foot*4),'walk')
  assert.equal(part(.5,1,WAYS.foot*4,1),'snow')
})
test('B1642 the street nearest a point, its across measured right of its line as streets.js lays the lanes',()=>{
  // Northbound (towards -z): its right is east (+x), where cycle[0] lies.
  const north={line:[[0,0],[0,-100]],width:9,cycle:[2,0]}
  const s=street([north],3,-50)
  assert.ok(near(s.nx*3+s.nz*-50-s.c,3)&&s.hw===4.5&&s.code===1)
  assert.equal(part(s.nx*3.4+s.nz*-50-s.c,s.hw,s.code),'lane')
  assert.equal(part(s.nx*-3.4+s.nz*-50-s.c,s.hw,s.code),'road')
  // The nearer of two ways; none past a pavement's reach; gravel none.
  const east={line:[[-50,-20],[50,-20]],width:7}
  assert.equal(street([north,east],10,-21).way,east)
  assert.equal(street([north],4.5+PAVE+1,-50),null)
  assert.equal(street([{line:[[0,0],[0,-100]],width:9,surface:'gravel'}],0,-50),null)
  assert.equal(street([],0,0),null)
})
test('B1642 the shader\'s reflectGain is part() with each surface\'s gain',()=>{
  // The GLSL function run as JavaScript.
  const body=glsl.match(/float reflectGain\(float across,float hw,float c,float snow\)\{([\s\S]*?)\n\}/)[1]
    .replace(/\bfloat /g,'let ').replace(/\babs\(/g,'Math.abs(').replace(/\bfloor\(/g,'Math.floor(').replace(/\bmod\(/g,'mod(')
  const gain=new Function('across','hw','c','snow','const mod=(a,b)=>a-b*Math.floor(a/b);'+body)
  const codes=[0,1,2,3,4,5,6,7,8,12]
  for(const c of codes)for(const hw of [1,1.25,4.5,7])for(let a=-12;a<=12;a+=.13)for(const snow of [0,1])
    assert.ok(near(gain(a,hw,c,snow),SURFACE[part(a,hw,c,snow)].gain,1e-4),`c ${c} hw ${hw} a ${a} snow ${snow}`)
})
test('B1641 a streak lies on the ground row by row, not as one quad floating over a sagging road',()=>{
  assert.ok(ROWS>=6)
  assert.deepEqual(rises(0,0,Array(ROWS-1).fill(0)),Array(ROWS-1).fill(0))
  // A road sagging 0.9 m in the middle between ends 1 m apart in height.
  const h=Array.from({length:ROWS-1},(_,i)=>{const t=(i+1)/ROWS;return t-3.6*t*(1-t)})
  const up=rises(0,1,h)
  assert.equal(up.length,ROWS-1)
  assert.ok(up.every(v=>v<0),'every inner row edge comes down onto the road')
  assert.ok(near(Math.min(...up),-.9,1e-9))
  const r=readFileSync(new URL('../public/wet-reflect.js',import.meta.url),'utf8')
  assert.match(r,/new T\.PlaneGeometry\(1,1,1,ROWS\)/)
  assert.match(r,/world\.y\+=dot\(rise0,/)
  // The depth offset pulls it no more than a pixel's slope nearer, not through the foot of a bus.
  assert.match(r,/polygonOffsetFactor:-1,/)
  // Every pixel dimmed to its own surface; every per-streak attribute kept when the culling packs them.
  assert.match(r,/reflectOn\(vWorld\.xz,vStreet,uSnow,soft\)/)
  assert.match(r,/registerEffects\(mesh,\.\.\.extra\)/)
  assert.match(r,/extra=\[shape,forms,streets,nearer,farther,rise0,rise1\]/)
})

// B1742: overdone streaks cut off by straight edges.
const source=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
test('B1742 a streak\'s strength is its own: a stronger lamp does not make it stronger, and it never burns out',()=>{
  assert.equal(tame(.5),1,'a dim light as it is')
  for(const most of [1,2,5])assert.ok(near(most*tame(most),LEVEL))
  // The brightest pixel of one streak on a soaked road, in the screen's own values, stays under half.
  const s=streak(mirror(0,2.6,0,40,7,0,0),strength(1)),peak=LEVEL*s.gain*fresnel(s.a),screen=1.055*peak**(1/2.4)-.055
  assert.ok(screen>.2&&screen<.5,'peak '+screen)
  const damp=streak(mirror(0,2.6,0,40,7,0,0),strength(.3))
  assert.ok(damp.gain<s.gain/3,'a damp road only a hint')
  const r=source('wet-reflect.js')
  assert.match(r,/tame\(Math\.max\(/)
  // a + b - ab instead of a + b.
  assert.match(r,/blendSrc:T\.OneFactor,blendDst:T\.OneMinusSrcColorFactor/)
})
test('B1742 the lamps\' pools are drawn before the streaks, which they multiplied up to four times',()=>{
  const pools=+source('lamps.js').match(/export const POOLS=([\d.]+)/)[1],streaks=+source('wet-reflect.js').match(/mesh\.renderOrder=([\d.]+)/)[1]
  assert.ok(pools<streaks&&pools>2)
  assert.match(source('lamps.js'),/mesh\.renderOrder=offset\?POOLS:3/)
})
test('B1742 where a street bends the asphalt under the streak\'s halves is still asphalt',()=>{
  // North for 40 m, then a turn of 45° to the right; the camera 20 m before the bend, a lamp past it.
  const bend={line:[[0,0],[0,-40],[40,-80]],width:8},at=(x,z)=>street([bend],x,z)
  const m=mirror(-3,2.6,-20,14,5,-58,0),s=streak(m,1),h0=nearHalf(s),h1=farHalf(s),l=Math.hypot(17,38),point=d=>[17/l*d-3,-20-38/l*d]
  assert.ok(s.near<h0&&h0<s.at&&s.at<h1&&h1<s.far)
  const own=at(...point(s.at)),others=[own,at(...point(h0)),at(...point(h1))].filter(Boolean)
  const gain=(st,[x,z])=>SURFACE[part(st.nx*x+st.nz*z-st.c,st.hw,st.code)].gain
  let one=0,three=0,all=0
  for(let d=s.near;d<=s.far;d+=.5){
    const q=point(d),st=at(...q)
    if(!st||gain(st,q)<1)continue
    all++;if(gain(own,q)<1)one++;if(Math.max(...others.map(o=>gain(o,q)))<1)three++
  }
  assert.ok(all>10&&one>3&&three<one/2,`${one} and ${three} of ${all} cut`)
})
test('B1742 the shader fades a streak out at its ends and unpacks its streets',()=>{
  assert.match(glsl,/float reflectEnd\(float along\)/)
  assert.match(source('wet-reflect.js'),/\*reflectEnd\(along\)\*/)
  for(const c of [0,3,7,12])for(const hw of [1,4.5,60]){const v=pack(hw,c);assert.equal(Math.floor(v/64),c);assert.ok(near(v-Math.floor(v/64)*64,hw))}
  assert.equal(pack(1e5,0),60)
})
test('B1742 the streak\'s depth is raised a little, never over a car\'s body',()=>{
  assert.ok(near(raise(0),RAISE.least)&&raise(20)>raise(5))
  for(let d=0;d<200;d+=5)assert.ok(raise(d)<=.2)
})

test('B1982: the ways looked at by their boxes first give the same street as all of them gone through', () => {
  let r=5;const rand=()=>(r=(r*9301+49297)%233280)/233280
  const ways=Array.from({length:60},(_,i)=>{let x=rand()*300,z=rand()*300,a=rand()*6;return {width:2+rand()*10,surface:i%9?'asphalt':'gravel',
    line:Array.from({length:2+i%6},()=>{a+=rand()-.5;return [x+=Math.cos(a)*20,z+=Math.sin(a)*20]})}})
  const slow=(x,z)=>{
    let best=Infinity,out=null
    for(const w of ways)for(let k=1;k<w.line.length;k++){
      const [a,b]=w.line[k-1],[c,d]=w.line[k],dx=c-a,dz=d-b,l=dx*dx+dz*dz||1,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l)),u=x-a-dx*f,v=z-b-dz*f,gap=Math.sqrt(u*u+v*v)-w.width/2
      if(gap<best&&gap<(w.width>=4?PAVE:.1)){const s=Math.sqrt(l);best=gap;out={way:w,nx:-dz/s,nz:dx/s,c:-dz/s*a+dx/s*b,hw:w.width/2}}
    }
    if(out)out.code=code(out.way)
    return out?.code==null?null:out
  }
  let some=0
  for(let i=0;i<4000;i++){const x=rand()*340-20,z=rand()*340-20,s=street(ways,x,z);assert.deepEqual(s,slow(x,z));if(s)some++}
  assert.ok(some>800,'on a street '+some)
  // A tile whose list of ways has grown is looked at anew.
  ways.push({width:8,line:[[900,0],[900,50]]});assert.equal(street(ways,901,20).way,ways[60])
})
