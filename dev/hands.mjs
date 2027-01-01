// What plays in the checks: fingers on the keys, on the glass, or on a made-up controller (pad-hand.mjs). The page has window.g = game.js.
import {hand as padHand} from './pad-hand.mjs'
// The three hands. drive(gas −1…1, wheel −1…1 (+ left)), use(): what E does, view(): the camera.
export const keysHand=page=>{
  const down=new Set(),set=async(k,on)=>{if(on===down.has(k))return;on?down.add(k):down.delete(k);await page.keyboard[on?'down':'up'](k)};let n=0
  return {digital:true,async drive(gas,wheel,fine=false){n=(n+1)%6;const w=fine?Math.abs(wheel)>.05?Math.sign(wheel):0:Math.abs(wheel)>.06&&n/6<Math.abs(wheel)*1.3?Math.sign(wheel):0;await set('KeyW',gas>0);await set('KeyS',gas<0);await set('KeyA',w>0);await set('KeyD',w<0)},
    async rest(){for(const k of [...down])await set(k,false)},use:()=>page.keyboard.press('KeyE',{delay:60}),view:()=>page.keyboard.press('KeyG',{delay:60}),
    async walk(a,on){await page.evaluate(a=>{g.p.a=a},a);await set('KeyW',on)}}
}
export const thumbs=async page=>{
  const cdp=await page.context().newCDPSession(page),pts=new Map(),size=page.viewportSize(),hub={x:110,y:size.height-95}
  const send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...pts].map(([id,q])=>({id,x:q.x,y:q.y}))})
  const put=async(id,q)=>{const was=pts.get(id);if(q){pts.set(id,q);if(!was)await send('touchStart');else if(was.x!==q.x||was.y!==q.y)await send('touchMove')}else if(was){pts.delete(id);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const at=pts.get(1);if(pts.size){if(at)pts.set(1,hub);await send('touchStart');if(at){pts.set(1,at);await send('touchMove')}}}} // one finger up: all, and the others down again, the wheel's where it began
  const mid=async t=>{const b=await page.locator('#pad button',{hasText:t}).first().boundingBox();return b&&{x:b.x+b.width/2,y:b.y+b.height/2}};let gas,brake
  return {async drive(g,wheel){gas??=await mid('Gaas');brake??=await mid('Pidur');if(!pts.has(1))await put(1,hub);await put(1,{x:Math.round(hub.x-wheel*52),y:hub.y});await put(2,g>0?gas:null);await put(3,g<0?brake:null)},
    async rest(){for(const k of [3,2,1])await put(k,null);gas=brake=undefined},async use(){await page.locator('#pad .act').first().tap()},async view(){await page.locator('#pad button',{hasText:/kaamera|Peegel|vaade/i}).first().tap()},
    async walk(a,on){await page.evaluate(a=>{g.p.a=a},a);if(on){if(!pts.has(1))await put(1,hub);await put(1,{x:hub.x,y:hub.y-50})}else await put(1,null)}}
}
export const stickHand=page=>{const q=padHand(page);return {pad:q,async drive(gas,wheel){await q.axes([-wheel,0]);await q.set('RT',gas>0?1:0);await q.set('LT',gas<0?1:0)},async rest(){await q.rest()},use:()=>q.press('X',90,200),view:()=>q.press('left',90,200),async walk(a,on){await page.evaluate(a=>{g.p.a=a},a);await q.axes([0,on?-1:0])}}}
