// B1982: what one picture gives the building of the city (city.js construct(), tile-build-rules.js within()), driven with a clock of
// the test's own: each look at it costs TICK ms, so the work of a step is the number of times it looked.
import test from 'node:test'
import assert from 'node:assert/strict'
import {SHORT} from '../public/build-steps.js'
import {within,isSlow,paceOf,PICTURE,UNDER,PHONE,THIN,MOST,TINY} from '../public/tile-build-rules.js'

// A page to paint on that paints nothing.
const canvas=()=>{const c={width:8,height:8,style:{},addEventListener(){},remove(){},setAttribute(){}},own={canvas:c,measureText:s=>({width:String(s).length*9}),getImageData:(x,y,w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),createPattern:()=>({})}
  const x=new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}});c.getContext=()=>x;return c}
const {city}=await import('../public/city.js'),{T}=await import('../public/art.js'),{G}=await import('../public/game.js')
globalThis.document??={createElement:canvas,createElementNS:canvas,fonts:{ready:Promise.resolve(),status:'loaded',load:async()=>[]},addEventListener(){}}
const TICK=.05,real=performance.now
let clock=0
const wait=()=>new Promise(r=>setImmediate(r))
// A town at x, with streets in each tile, whose pictures take `others` ms besides the building.
function town(t,x){
  clock=1000
  performance.now=()=>clock+=TICK
  t.mock.method(globalThis,'fetch',async()=>({ok:false}))
  t.after(()=>{performance.now=real;G.after=false;for(const q of it.tiles.values())q.controller.abort()})
  const it=city(new T.Group(),[],()=>()=>true)
  G.after=true;it.x=x;it.pictures=[]
  it.picture=(others=12)=>{
    const from=clock;it.update(it.x,60000,clock/1000,[],undefined,true)
    // The data of a new tile is here at once.
    for(const q of it.tiles.values())if(!q.ready&&!q.fed){q.fed=true;q.pending.tile={ways:Array.from({length:8},(_,k)=>({width:7,kind:'residential',name:'T'+k,line:[[q.x-150,q.z-140+k*36],[q.x+150,q.z-140+k*36]]}))};q.ready=q.dirty=true}
    clock+=others;it.build(undefined,clock-from)
    const {used,budget,rushing,settled,slow,on}=it.spent;it.pictures.push({ms:clock-from-others,used,budget,rushing,settled,slow,on});clock+=2
  }
  return it
}
const built=it=>[...it.tiles.values()].filter(q=>q.built).length
async function stand(it){it.rush(true);for(let n=0;n<4000&&built(it)<9;n++){it.picture();if(n%20===0)await wait()}it.rush(false);assert.equal(built(it),9);it.picture();it.pictures.length=0}

test('B1982 no picture of a drive gives the building more than its share and one step, however late the city is',async t=>{
  const it=town(t,60000);await stand(it)
  // 222 m/s, slowing down to 25, every tenth picture held up by something else: what is ahead is always missing.
  let missing=0
  for(let n=0;n<900;n++){
    const v=Math.max(25,222-n*.4),had=clock
    it.picture(n%10===9?160:14)
    it.x+=v*(clock-had)/1000
    if(!it.current(it.x,60000)?.built)missing++
    if(n%20===0)await wait()
  }
  const calm=it.pictures.filter(q=>q.settled&&!q.on),most=Math.max(...calm.map(q=>q.ms))
  assert(calm.length>500,calm.length+' pictures over a city');assert(calm.some(q=>q.budget>4),'it hurried')
  assert(it.pictures.every(q=>!q.slow),'a few long pictures are not a slow machine')
  assert(most<=PICTURE+SHORT+1,'the most in one picture: '+most)
  // Where one stands on what is not there yet, or nothing stands at all, a little more.
  for(const q of it.pictures)assert(q.ms<=(q.settled?UNDER:MOST)+SHORT+1,'in one picture '+q.ms+' '+JSON.stringify(q))
  t.diagnostic(`${missing} of 900 pictures over a missing tile, most ${most.toFixed(1)} ms`)
})
test('B1982 a tile given up is thrown away a little a picture, not in one',async t=>{
  const it=town(t,120000);await stand(it)
  for(const q of it.tiles.values())q.dirty=true
  for(let n=0;n<30;n++)it.picture()
  const hand=it.root.children.find(g=>g.userData.building&&g.children.length)
  assert(hand,'one is half built');const things=hand.children.length
  it.x+=5000;it.picture()
  assert.equal(hand.parent,null,'out of the scene at once');assert.equal(hand.children.length,0);assert(things>0)
  for(const q of it.pictures)assert(q.ms<=(!q.settled?MOST:q.on?UNDER:PICTURE)+SHORT+1,JSON.stringify(q))
})
test('B1982 the share of a picture',()=>{
  assert.equal(within(250),PICTURE);assert.equal(within(3),3);assert.equal(within(24,{used:4}),2);assert.equal(within(24,{used:9}),THIN,'it goes on');assert.equal(within(0),0,'and may wait')
  assert.equal(within(16,{on:true}),UNDER);assert.equal(within(12,{settled:false,used:2}),MOST-2);assert.equal(within(Infinity,{on:true,slow:true}),PHONE)
  assert.equal(within(250,{rushing:true,used:80}),250);assert.equal(within(Infinity,{rushing:true}),Infinity)
  let pace=18;for(let n=0;n<60;n++)pace=paceOf(pace,n%5===0?160:18);assert(!isSlow(pace),'one of five long: '+pace)
  let n=0;pace=16;while(!isSlow(pace)&&n<100){pace=paceOf(pace,80);n++}assert(n>10&&n<40,'a slow machine is known after '+n);assert(isSlow(TINY+1)&&!isSlow(TINY+9,10))
})
