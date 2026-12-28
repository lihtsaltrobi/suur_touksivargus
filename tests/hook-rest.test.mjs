// B1982: a frame hook that says it has nothing to do (rest-rules.js) is left out for some pictures, and asked at once when
// the player is somewhere or in something else, a key is pressed, or what it waits for wakes it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {onFrame,runFrame,runSome,runKey,share,testObject,seldom,afar,inTime,G,LIMIT} from '../public/game.js'
import {LEAST,MOST,MARGIN,JUMP,rest,pause} from '../public/rest-rules.js'

const p={x:0,z:0,room:'city',ride:''},w={game:null},town={changes:0};share({p,w,town})
const n={idle:0,busy:0,turn:0},told=[];let on=false,throwing=false
const wake=onFrame(1,()=>{n.idle++;return on?undefined:seldom})
onFrame(2,()=>{n.busy++})
onFrame(3,dt=>{n.turn++;told.push(dt);return on?undefined:seldom},{turn:true})
const go=(k,dt=.25)=>{for(let i=0;i<k;i++)runFrame(dt)},reset=()=>{n.idle=n.busy=n.turn=0;told.length=0}

test('one with nothing to do is asked every so many pictures, the rest in each',()=>{
  go(400);assert.equal(n.busy,400);go(MOST+1);while(n.idle+n.turn&&testObject().hooks.resting<2)go(1);assert.equal(testObject().hooks.resting,2);reset();go(400)
  assert.ok(n.idle>=400/(MOST+1)&&n.idle<=400/(LEAST+1)+2,n.idle)
  assert.ok(told.every(dt=>dt===.25),'nobody is owed the time it had nothing to do in')
  for(let i=0;i<600;i++)assert.ok(rest(i)>=LEAST&&rest(i)<=MOST)
  assert.ok(new Set(Array.from({length:8},(_,i)=>rest(i))).size===8,'they do not come back all at once')
})
test('another room, game, ride, seat, craft, a key or being put elsewhere asks it in that very picture',()=>{
  const at={x:0,z:0}
  for(const change of [()=>p.room='mall',()=>w.game={},()=>p.ride='Car',()=>p.seat={with:3},()=>G.heli={},()=>G.boat={},()=>G.passenger={},()=>p.x+=JUMP+1,()=>p.z-=JUMP+1,()=>p.dead=5,()=>town.changes++,()=>runKey({code:'KeyE'}),wake]){
    go(1);if(n.idle===0)go(MOST+1);reset();go(1);reset();change();go(1);assert.equal(n.idle,1,String(change))
  }
  go(1);reset();p.x+=JUMP-1;runKey({code:'KeyW',repeat:true});go(1);assert.equal(n.idle,0,'driving on, or a key held, wakes nobody')
  Object.assign(p,{room:'city',ride:'',seat:undefined,dead:0,...at});w.game=null;G.heli=G.boat=G.passenger=null
})
test('it runs in every picture again as soon as it has something to do, and turns stay as they were',()=>{
  on=true;wake();go(MOST+1);reset();go(20);assert.equal(n.idle,20);assert.equal(n.turn,20)
  const {turns}=testObject();turns.force(true);go(1);reset();go(40);assert.ok(n.turn>=19&&n.turn<=21);assert.equal(n.idle,40)
  turns.force(null);on=false;go(1)
})
test('one that comes later, one that throws, and a picture cut into pieces',t=>{
  t.mock.method(console,'error',()=>{});t.mock.method(console,'warn',()=>{})
  let late=0,bad=0,after=0
  onFrame(1.5,()=>{late++});onFrame(1.6,()=>{bad++;throw new Error('no')});onFrame(1.7,()=>{after++;return throwing})
  go(LIMIT+5);assert.equal(late,LIMIT+5);assert.equal(after,LIMIT+5);assert.equal(bad,LIMIT)
  reset();while(!runSome(.25,()=>false));assert.equal(n.idle,1);assert.equal(n.busy,1)
})
test('far enough away means that nobody is there before it is asked again',()=>{
  assert.equal(afar(100+MARGIN+1,100),seldom);assert.equal(afar(100+MARGIN-1,100),undefined);assert.equal(afar(NaN,100),undefined)
  assert.ok(MARGIN>50*.05*MOST) // metres at 50 m/s in pictures of 50 ms
})
test('one that looks now and then is asked when it is due, not before and not long after',()=>{
  let t=0,next=0;const looks=[],asked=[]
  onFrame(5,dt=>{t+=0;asked.push(t);if(t<next)return inTime(next-t);looks.push(t);next=t+.5;return inTime(.5)})
  for(let i=0;i<240;i++){t+=1/60;runFrame(1/60)}
  for(let i=1;i<looks.length;i++){const gap=looks[i]-looks[i-1];assert.ok(gap>=.5-1e-9&&gap<.5+2/60,gap)}
  assert.ok(looks.length>=7,looks.length);assert.ok(asked.length<=looks.length*6,'some four times a half second, not thirty: '+asked.length)
  assert.equal(inTime(0),undefined);assert.equal(inTime(-3),undefined);assert.equal(inTime(NaN),undefined)
  assert.equal(inTime(9),seldom);assert.equal(pause(0),MOST);assert.equal(pause(3),rest(3),'said once, meant once')
})
test('whoever says so has the words for it',()=>{
  const dir=new URL('../public/',import.meta.url);let n=0
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.js')&&!['game.js','rest-rules.js'].includes(f))){
    const s=readFileSync(new URL(f,dir),'utf8').replace(/\/\/[^\n]*/g,''),uses=['seldom','afar','inTime'].filter(k=>new RegExp('\\b'+k+'\\b').test(s))
    if(!uses.length||!/onFrame\(/.test(s))continue
    n++;const from=s.match(/import \{([^}]*)\} from '\.\/game\.js'/)?.[1].split(',').map(q=>q.trim())||[]
    for(const k of uses)assert.ok(from.includes(k),f+' has no '+k)
    if(/afar\([^\n]*(?<![\w.])distance\(/.test(s))assert.ok(from.includes('distance')||/(const|function) distance\b|import \{[^}]*\bdistance\b/.test(s),f+' has no distance')
  }
  assert.ok(n>50,n)
})
test('a wake between a new hook and the next picture, when the row is not laid yet, throws nothing (B2012)',()=>{
  go(1);onFrame(1.5,()=>{}) // a module that comes late: the row is laid anew in the next picture
  wake();reset();go(1);assert.equal(n.idle,1)
})
