// B1982: pictures are left out while the graphics card has enough before it (public/card-lag.js), on made-up cards.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lag,card,may,given,done} from '../public/card-lag-rules.js'

// needs(k): ms the card takes for picture k. hz: the screen; work: the game's own ms in a frame; before: ms the browser takes to pass the
// orders on, beside the card's work; tell: ms until the page hears of it.
// held false: as it was: Chrome asks on until `browser` pictures are out and then not before all of them are done.
function play(needs,{hz=60,work=8,seconds=6,held=true,before=0,tell=2,answers=true,browser=6}={}){
  const s=card(),T=1000/hz,shown=[],ends=[],drawn=[];let free=0,k=0,most=0,stopped=0
  for(let i=0;i*T<seconds*1000;i++){
    const now=i*T;if(now<stopped)continue
    while(held&&answers&&ends.length&&ends[0].at+tell<=now){const e=ends.shift();done(s,e.n,e.at+tell)}
    if(held&&!may(s,now))continue
    const at=now+work,n=held?given(s,at):0
    free=Math.max(free,at+before)+needs(k++);shown.push(free);drawn.push(now);ends.push({at:free,n})
    const out=shown.filter(t=>t>at).length;most=Math.max(most,out)
    if(!held&&out>=browser)stopped=free
  }
  const gaps=l=>l.slice(1).map((t,i)=>t-l[i])
  return {frames:drawn.length,most,held:s.held,state:s,times:drawn,gaps:gaps(drawn),longest:Math.max(...gaps(drawn)),wait:Math.max(...shown.map((t,i)=>t-drawn[i])),later:Math.max(...shown.slice(12).map((t,i)=>t-drawn[i+12]))}
}
test('on a card that keeps up not one picture is left out, on any screen',()=>{
  for(const hz of [30,50,60,75,120,144,240])for(const share of [.2,.5,.8,.97])for(const work of [2,Math.min(14,900/hz)]){
    const T=1000/hz,r=play(()=>T*share,{hz,work});assert.equal(r.held,0,`${hz} Hz, ${share} of it, ${work} ms of our own`);assert.equal(r.longest<T*1.01,true)
  }
  assert.equal(play(()=>15,{before:14}).held,0,'one told of late')
  let n=0;const rough=play(k=>(n=(n*7+3)%11,6+n)) // 6 to 16 ms, uneven
  assert.equal(rough.held,0)
})
test('a card that is far too slow gets as many pictures as before, but evenly',()=>{
  const was=play(()=>50,{held:false}),is=play(()=>50)
  assert.ok(was.longest>200&&Math.min(...was.gaps)<17,'five at once, then a long wait')
  assert.ok(is.frames>=was.frames-3,`${is.frames} of ${was.frames}`)
  const calm=is.gaps.slice(6);assert.ok(Math.max(...calm)<67.5&&Math.min(...calm)>33,'each at the card\'s pace: '+calm.slice(0,8).map(Math.round))
  assert.ok(is.most<=4);assert.ok(is.wait<was.wait/1.8,'and what is seen is younger')
  for(const ms of [70,110,200]){const r=play(()=>ms);assert.ok(r.frames>=6000/ms-1&&Math.max(...r.gaps.slice(6))<ms+34,ms+' ms');assert.ok(r.most<=4)}
  const rough=play(k=>40+k*7919%20);assert.ok(rough.frames>=118&&Math.max(...rough.gaps.slice(6))<67.5,'uneven work')
})
test('a card that is just too slow stays at work all the time',()=>{
  for(const hz of [60,144])for(const ms of [17.5,18,20,24,30])for(const before of [0,10]){
    const r=play(()=>ms,{hz,before});assert.ok(r.frames>=6000/ms*.97,`${hz} Hz ${ms} ms: ${r.frames} of ${Math.round(6000/ms)}`);assert.ok(r.later<lag.room+ms+8+before+2,`${hz} Hz ${ms} ms waits ${r.later}`);const gap=Math.max(...r.gaps.slice(12)) // (it has to learn first what this card takes)
    assert.ok(gap<ms+26,`${hz} Hz ${ms} ms: ${gap}`)
  }
})
test('after one stall of the card a few pictures are left out and nothing is behind any more',()=>{
  const r=play(k=>k===100?150:9)
  assert.ok(r.held>0&&r.held<=9,'held '+r.held);assert.ok(r.most<=4)
  const later=r.gaps.slice(110);assert.ok(Math.max(...later)<17)
  assert.ok(play(k=>k===100?28:9).held<=1,'a small one costs one picture at most')
})
test('no answer: a picture a second at the worst, then none is held; the first answer sets it right',()=>{
  const r=play(()=>9,{answers:false,seconds:10})
  assert.ok(r.longest<=lag.silent+20);assert.ok(r.times.filter(t=>t<4000).length>30&&r.gaps.slice(-300).every(g=>g<17),'as if this was not here')
  assert.ok(r.state.out.length<=lag.most)
  done(r.state,r.state.first+r.state.out.length-1,10000);assert.equal(r.state.quiet,0);assert.equal(r.state.out.length,0)
  // An answer that comes long after it was given up does not count for a later picture.
  const s=card(),a=given(s,0);given(s,1);assert.equal(may(s,500),false);assert.equal(may(s,2000),true)
  given(s,2000);given(s,2001);done(s,a,2050);assert.equal(s.out.length,2);assert.equal(may(s,2100),false)
})
test('it stands in the loop where only the drawing is left out, and the pace is counted from picture to picture',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('main.js'),/if\(!\(G\.stop>now\)&&!G\.covered&&cardFree\(start\)\)\{paint\(start\);runDrawn\(\);handed\(\)\}/)
  assert.match(read('quality.js'),/if\(G\.passed\)return[^\n]*\n\s*const now=performance\.now\(\),ms=now-before;before=now/)
  assert.match(read('pace.js'),/if\(G\.passed\)\{[^\n]*return\}[^\n]*\n\s*const now=/)
  assert.match(read('card-lag.js'),/isWebGPU\(renderer\)&&inChromium\(\)/)
})
