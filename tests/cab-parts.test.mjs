// B2114: the parts round a lorry's cab: its mesh and joints, the radio, the steering wheel on the table, the buttons of a pad and a phone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cabShape,paneShape,JOINTS,J,SCREEN,HANDS} from '../public/cab-art.js'
import {stations,onAir,nextStation,road,line,TURN,PLAY} from '../public/cab-radio-rules.js'
import {isWheel,steps,watch,found,driving,read,optional} from '../public/wheel-device-rules.js'
import {streetKey,streetMark} from '../public/pad-street-rules.js'
import {B} from '../public/pad-buttons.js'
import {layout,CHIPS} from '../public/touch-rules.js'

test('the cab is one mesh of moderate size, every corner on a joint there is, with light of its own',()=>{
  const S=cabShape();for(const _ of S.light());
  const n=S.pos.length/3;assert.equal(S.nor.length,n*3);assert.equal(S.col.length,n*3);assert.equal(S.how.length,n*4)
  assert.ok(n/3<20000,'triangles: '+n/3)
  const used=new Set();for(let i=0;i<n;i++){used.add(S.how[i*4]);assert.ok(S.how[i*4+1]>=0&&S.how[i*4+1]<=1);assert.ok([0,1,2,3].includes(S.how[i*4+3]))}
  assert.deepEqual([...used].sort((a,b)=>a-b),JOINTS.map((_,i)=>i),'every joint moves something')
  for(const list of [S.pos,S.nor,S.col])assert.ok(list.every(Number.isFinite))
  assert.ok(HANDS.length===2&&J.handL!==J.handR&&SCREEN.y1>SCREEN.y0)
})
test('the panes: the dash and the two mirrors, each with its whole picture',()=>{
  const q=paneShape(),which=new Map();for(let i=0;i<q.uv.length;i+=3){const k=q.uv[i+2];which.set(k,[...(which.get(k)||[]),q.uv[i]+','+q.uv[i+1]])}
  assert.deepEqual([...which.keys()].sort(),[0,1,2]);for(const c of which.values())assert.deepEqual([...new Set(c)].sort(),['0,0','0,1','1,0','1,1'])
})
test('the radio goes from station to station and off, plays, then talks, and never all at the same time',()=>{
  const seen=[];let i=-1;do{i=nextStation(i);seen.push(i)}while(i>=0);assert.deepEqual(seen,[0,1,2,-1])
  assert.equal(new Set(stations.map(s=>s.name)).size,3)
  for(const [k,s] of stations.entries()){
    for(const q of Object.values(s.songs)){let n=0;for(let b=0;b<256;b++)for(const e of q.events(b)){n++;assert.ok(e.v&&e.g>0&&[].concat(e.n??0).every(Number.isFinite),s.id)}assert.ok(n>60,s.id)}
    const keys=new Set();for(let t=1e6;t<1e6+TURN*4;t+=1){const q=onAir(k,t);keys.add(q.key);assert.equal(q.talks,t-q.from>=PLAY);assert.ok(t>=q.from&&t<q.from+TURN)}
    assert.ok(keys.size>=4)
  }
  for(let t=0;t<TURN*3;t++)assert.ok(stations.filter((_,k)=>onAir(k,t).talks).length<=1)
})
test('the news of the road is true, and there is none when there is nothing to say',()=>{
  assert.deepEqual(road({}),[]);assert.match(road({rain:.6,later:0})[0],/jääb järele/);assert.match(road({rain:.6,later:.6,snow:true})[0],/lund/);assert.match(road({later:.5})[0],/Varsti/)
  assert.match(road({minutes:8.5*60})[0],/tipptund/);assert.deepEqual(road({minutes:8.5*60,weekend:true}),[]);assert.match(road({left:52000,to:'Tartusse'})[0],/Tartusse: jäänud on 52 kilo/)
  for(let n=0;n<12;n++)assert.match(line(n%3,n,{rain:.5}),/^\p{L}+: „.+“$/u)
})
const g29={id:'G29 Driving Force Racing Wheel (Vendor: 046d)',mapping:'',connected:true,axes:[0,0,0,0,0,0],buttons:Array(25).fill(0)}
test('a wheel is told from a controller',()=>{
  assert.ok(isWheel(g29));assert.ok(isWheel({id:'USB thing',mapping:'',axes:[0,0,0],buttons:[0,0]}))
  assert.ok(!isWheel({...g29,mapping:'standard'}));assert.ok(!isWheel({id:'Some gamepad',mapping:'',axes:[0,0],buttons:Array(14).fill(0)}));assert.ok(!isWheel(null))
})
test('the wheel and the pedals are found by moving them once, a pedal that rests at 1 too',()=>{
  const axes=[0,0,0,0],map={id:'x'},play=(id,moves,buttons=[0,0])=>{const s=watch();let r=null;for(const set of moves){Object.assign(axes,set.axes||{});const b=set.buttons||buttons;for(let i=0;i<Math.round((set.s||.1)/.05)&&!r;i++)r=found(s,id,axes,b,.05)}map[id]=r;return r}
  assert.deepEqual(play('steer',[{s:.3},{axes:{0:-.5}},{axes:{0:-.98}},{axes:{0:-.4}},{axes:{0:.02},s:1}]),{axis:0,rest:.02,to:-.98})
  assert.equal(play('steer',[{s:.2},{axes:{0:-1}},{axes:{0:1}},{axes:{0:0},s:1}]).to,-1,'the way it went first is left')
  axes[0]=0;play('steer',[{s:.3},{axes:{0:-.98}},{axes:{0:.02},s:1}])
  // The throttle says 0 until it is touched, goes to -1 and rests at 1.
  assert.deepEqual(play('gas',[{s:.2},{axes:{2:.4}},{axes:{2:-1},s:.6},{axes:{2:1},s:1}]),{axis:2,rest:1,to:-1})
  assert.equal(play('brake',[{s:.2},{axes:{3:-1},s:.2},{axes:{3:-.9},s:.2}]),null,'pressed is not done')
  axes[3]=0;assert.deepEqual(play('brake',[{s:.2},{axes:{3:.9}},{axes:{3:-1},s:.6},{axes:{3:1},s:1}]),{axis:3,rest:1,to:-1})
  assert.deepEqual(play('up',[{s:.1},{buttons:[0,1],s:.1},{buttons:[0,0],s:.1}]),{button:1})
  assert.deepEqual(driving(map,[.02,0,1,1]),{side:0,gas:0,brake:0})
  const left=driving(map,[-.98,0,-1,1]);assert.equal(left.side,-1);assert.equal(left.gas,1);assert.equal(left.brake,0)
  assert.ok(driving(map,[.3,0,1,-1]).side>.3);assert.equal(driving(map,[0,0,1,-1]).brake,1)
  assert.deepEqual(read(JSON.stringify(map)).steer,map.steer);assert.equal(read('{}'),null);assert.equal(read('x'),null);assert.equal(read(null),null)
  assert.deepEqual(steps.map(s=>s[0]).filter(s=>!optional(s)),['steer','gas','brake'])
})
test('a controller: the sticks pressed are the indicators, ▲ and ▼ the gears, but the cruise control has them first',()=>{
  const k=(i,o)=>streetKey(i,'drive',o)
  assert.equal(k(B.l3,{lorry:true}),'KeyQ');assert.equal(k(B.r3,{lorry:true}),'KeyT');assert.equal(k(B.up,{lorry:true}),'Digit0')
  assert.equal(k(B.up,{lorry:true,gears:true}),'ShiftLeft');assert.equal(k(B.down,{lorry:true,gears:true}),'KeyZ');assert.equal(k(B.up,{lorry:true,gears:true,cruise:true}),'BracketRight')
  assert.equal(k(B.l3,{}),null);assert.ok(streetMark('drive','Q',{lorry:true,xbox:true}))
})
test('a phone: two gear buttons only when they are changed by hand, the lorry’s chips first',()=>{
  const s={mode:'drive',room:'',fists:true,armed:true,prompt:null}
  assert.ok(!layout({...s}).chips.some(c=>c.id==='retard'));const l=layout({...s,lorry:{gears:false,retard:0}});assert.ok(!l.main.some(b=>b.id==='gearup'));assert.deepEqual(l.chips.map(c=>c.id),['left','right','retard']);assert.ok(l.chips.length<=CHIPS)
  assert.deepEqual(layout({...s,lorry:{gears:true}}).main.slice(-2).map(b=>b.key),['ShiftLeft','KeyZ']);assert.ok(!layout({...s,wreck:true,lorry:{gears:true}}).main.length)
})
