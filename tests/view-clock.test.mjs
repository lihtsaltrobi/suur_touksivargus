// B1635: the town's view clock (public/view-clock-rules.js) slows with slow motion and catches the server clock up.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {follow,most,least,cap} from '../public/view-clock-rules.js'

// Run a scene at a frame rate: seconds of slow motion at a speed, then full speed. Returns the view time
// (server seconds minus lag) after each frame, and the lag.
function run(hz,slowFor,speed,total){
  let lag=0,t=0
  const views=[]
  for(let i=0;i<Math.round(total*hz);i++){
    t+=1/hz;lag=follow(lag,1/hz,i<Math.round(slowFor*hz)?speed:1);views.push(t-lag)
  }
  return {lag,views}
}

test('in slow motion the town runs at the slow speed',()=>{
  const {lag,views}=run(60,1,.25,1)
  assert.ok(Math.abs(lag-.75)<1e-9)
  assert.ok(Math.abs(views.at(-1)-.25)<1e-9)
})

test('after it the view catches up, never runs backwards and never faster than 1+most',()=>{
  for(const hz of [30,60,144]){
    const {lag,views}=run(hz,2,.2,12)
    assert.equal(lag,0,hz+' Hz caught up')
    for(let i=1;i<views.length;i++){
      const v=(views[i]-views[i-1])*hz
      assert.ok(v>=0&&v<=1+most+1e-9,hz+' Hz frame '+i+' speed '+v)
    }
  }
})

test('the frame rate does not change the result much',()=>{
  const a=run(30,1.5,.3,3).lag,b=run(144,1.5,.3,3).lag
  assert.ok(Math.abs(a-b)<.02,a+' vs '+b)
})

test('a full-speed frame without lag does nothing; the lag is capped; a small lag closes at least at least-speed',()=>{
  assert.equal(follow(0,.016,1),0)
  assert.equal(follow(cap,1,0),cap)
  assert.ok(Math.abs(follow(.001,.005,1)-(.001-.005*least))<1e-12||follow(.001,.005,1)===.0005)
  assert.equal(follow(.3,0,.2),.3)
})

test('the town and the rides read the view clock',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(src('main.js'),/town\.update\(p\.x,p\.z,viewNow\(\)\/1000/)
  for(const f of ['busride.js','ferry.js'])assert.doesNotMatch(src(f),/town\.update\([^)]*net\.now\(\)/,f)
  assert.match(src('features.js'),/import '\.\/view-clock\.js'/)
})
