// The page's clock, held (B956): init script for dev/shots.mjs open() ({init: clock}). hold(true) stops it, step(ms) goes on
// by exactly one picture, so a slow machine changes nothing. Used by physics-check.mjs, flight-check.mjs and shove-check.mjs.
export const clock=()=>{
  const window=globalThis
  const now=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),born=Date.now()-now()
  const v=window.__pc={on:false,at:0,skew:0,frames:[],
    hold(on){if(on===v.on)return;if(on){v.at=now()-v.skew;v.on=true}else{v.on=false;v.skew=now()-v.at;const f=v.frames;v.frames=[];for(const g of f)window.requestAnimationFrame(g)}},
    step(ms){v.at+=ms;const f=v.frames;v.frames=[];for(const g of f)g(v.at)}}
  performance.now=()=>v.on?v.at:now()-v.skew
  Date.now=()=>Math.round(born+performance.now())
  window.requestAnimationFrame=f=>v.on?(v.frames.push(f),v.frames.length):raf(()=>f(performance.now()))
}
// Stops the clock and waits for the frame the browser still owes: until that has come there is nothing to step, and on a
// slow computer a whole drive went by without one picture.
export const held=page=>page.evaluate(async()=>{window.__pc.hold(true);for(let i=0;i<400&&!window.__pc.frames.length;i++)await new Promise(r=>setTimeout(r,25))})
