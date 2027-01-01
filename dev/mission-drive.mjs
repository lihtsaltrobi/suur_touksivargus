// B2394: the part with the lights (public/mission-lights.js) as a player does it, for dev/mission.mjs: on foot to a vehicle in the yard, into it, driven onto its mark and
// straightened there, out of it and to the next. Every move is a real key, a finger on the stick or the controller; only the head is turned while on foot.
import {markOf,stands,ofShore} from '../public/mission-lights.js'
import {headingTo} from '../public/facing.js'
import {turned} from '../public/mind-rules.js'
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),OUT=4.5
// [steer: 1 left … -1 right, gas: 1 … -1] for one in a vehicle at o on the way to mark i.
export function wheel(d,i,o){
  const m=markOf(d,i),on=stands(d,i,{...o,up:true}),l=Math.hypot(m.x-o.x,m.z-o.z),[al,si]=d.marks[i],pre=ofShore(d,si,al-Math.max(0,Math.min(16,l*.55)))
  const e=turned(headingTo(o,l>5?pre:m)-o.a),f=Math.cos(headingTo(o,m)-o.a)*l,v=o.speed;let steer=0,gas=0
  if(l>3.2)steer=Math.abs(e)>.07?Math.sign(e):0;else{const k=turned(m.a-o.a);if(Math.abs(v)>.5&&Math.abs(k)>.1)steer=Math.sign(k)}
  const top=l>30?9:l>12?5:2.2
  if(f<.9&&l<4||on===2)gas=Math.abs(v)>.4?-Math.sign(v):0;else if(v<top-.6)gas=1;else if(v>top+1.5)gas=-1
  return [steer,gas]
}
// how: {real, cdp, pad, tapAt, middle}: the hands of the page. One call goes on for about a second.
export async function park(me,d,{cdp,pad,tapAt,middle}){
  const {page}=me
  const hold=async(steer,gas)=>{
    if(pad)return page.evaluate(([x,y])=>{const b=(i,v)=>Object.assign(__pad.buttons[i],{pressed:v>0,touched:v>0,value:v});__pad.axes[0]=x;__pad.axes[1]=0;b(7,y>0?.8:0);b(6,y<0?.8:0)},[-steer*.8,gas])
    if(cdp){const on=steer||gas;if(!on&&!me.wheel)return;const at={x:84-steer*45,y:764-gas*50,id:1};if(on)await cdp.send('Input.dispatchTouchEvent',{type:me.wheel?'touchMove':'touchStart',touchPoints:[me.wheel?at:{x:84,y:764,id:1}]});else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      if(on&&!me.wheel)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[at]});me.wheel=!!on;return}
    for(const [k,on] of [['KeyA',steer>0],['KeyD',steer<0],['KeyW',gas>0],['KeyS',gas<0]])if(on!==!!(me.held??={})[k]){me.held[k]=on;await page.keyboard[on?'down':'up'](k)}
  }
  const tap=async()=>{await hold(0,0);if(pad)await pad.press('X',220,700);else if(cdp){const q=await middle('[data-key="KeyE"]');if(q)await tapAt(...q);await sleep(900)}else{await page.keyboard.down('KeyE');await sleep(130);await page.keyboard.up('KeyE');await sleep(900)}}
  for(const end=Date.now()+1000;Date.now()<end;){
    const o=await page.evaluate(()=>{g.G.promptAt=0;return {x:g.p.x,z:g.p.z,a:g.p.a,ride:g.p.ride,speed:g.p.speed||0,s:test.mission.view?.s,m:test.party.view?.m||1,label:g.G.action?.label||''}})
    const left=(o.s?.lit||[]).map((on,i)=>on?-1:i).filter(i=>i>=0),i=left[(o.m-1)%left.length]
    if(o.ride){
      await page.evaluate(()=>{window.goal=null;window.wish=''})
      if(!left.length)return hold(0,0)
      if(o.s.by.includes(o.m)){await tap();return}
      // Askew on the mark and still: back, and once more.
      const l=Math.hypot(markOf(d,i).x-o.x,markOf(d,i).z-o.z);if(me.back>0){me.back--;await hold(0,me.back>3?-1:0);await sleep(60);continue}
      const [steer,gas]=wheel(d,i,o);if(!gas&&Math.abs(o.speed)<.5&&l<5&&stands(d,i,{...o,up:true})!==2){me.askew=(me.askew||0)+1;if(me.askew>6){me.askew=0;me.back=34}}else me.askew=0
      await hold(steer,gas);await sleep(60);continue
    }
    await hold(0,0);if(!left.length){await page.evaluate(()=>{window.goal=null;window.wish=''});return}
    const c=d.yard[i];if(Math.hypot(c.x-o.x,c.z-o.z)<OUT&&/^(Istu|Võta)/.test(o.label)){await page.evaluate(()=>{window.goal=null;window.wish=''});await me.walk();await tap();return}
    await page.evaluate(c=>{window.goal={...c,near:1,ride:false}},{x:c.x,z:c.z});await me.walk();await sleep(120)
  }
}
