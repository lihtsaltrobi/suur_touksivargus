// B2100: stands at every place of public/birds-rules.js and looks: are the birds there, on the right ground, in the open, near enough to
// be seen, and does the server count them? Ends with 1 when one is not. Needs a DEBUG=1 server (the clock is set there).
//   node dev/birds-check.mjs --url http://127.0.0.1:8570 [--only kurg,kakk6] [--shots .debug/birds] [--touch]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {places,kinds,about} from '../public/birds-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8570'},only:{type:'string'},shots:{type:'string'},touch:{type:'boolean'}}})
const only=o.only?.split(','),list=places.filter(q=>!only||only.includes(q.id)||only.includes(q.kind));if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch();let bad=0
const groups=new Map();for(const q of list){const k=kinds[q.kind],season=(k.mode==='swim'?['summer','spring','winter']:['summer','winter','spring']).find(n=>k.seasons.includes(n)),h=[13,23,8].find(h=>about(q.kind,{h,season})),key=season+' '+String(h).padStart(2,'0')+':00';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q)}
for(const [key,qs] of groups){
  const [season,time]=key.split(' '),page=await open({newPage:async a=>(await browser.newContext(a)).newPage()},o.url,{size:[960,540],season,time,weather:'clear','no-freeze':true,hud:true},'birds').then(r=>r.page||r)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.sleep=ms=>new Promise(r=>setTimeout(r,ms));window.film=async()=>{for(let i=0;i<60&&window.__cut?.stop;i++){try{window.__cut.stop()}catch{}await sleep(200)}};window.settle=async()=>{for(let i=0;i<240;i++){await sleep(250);if(debug.ready()&&!debug.landing&&!test.loading?.active)return}}})
  await page.evaluate(([h,season])=>test.birds.pin(h,season),[parseInt(time),season])
  for(const q of qs){
    const r=await page.evaluate(async ({q,shy,mode,len})=>{
      const g=window.g,far=mode==='soar'?q.r+60:Math.max(shy*1.35+q.r,len<.35?9+q.r*.6:18)
      // From the side where one stands on dry open ground and sees them.
      let s=null,best=null
      const at=async a=>{debug.teleport(q.x+Math.cos(a)*far,q.z+Math.sin(a)*far);await settle();for(let i=0;i<24&&!test.birds.spots(q.id);i++)await sleep(250);return test.birds.spots(q.id)}
      const aim=b=>{const dx=b.x-g.p.x,dz=b.z-g.p.z,d=Math.hypot(dx,dz);g.p.a=Math.atan2(-dx,-dz);g.G.pitch=.126-Math.atan2(b.y+.25-(g.p.y+1.6),d);return d}
      for(let k=0;k<8;k++){
        s=await at(k*Math.PI/4+.3);if(!s)continue
        const off=Math.hypot(g.p.x-q.x-Math.cos(k*Math.PI/4+.3)*far,g.p.z-q.z-Math.sin(k*Math.PI/4+.3)*far)
        if(g.town.water(g.p.x,g.p.z)||off>9)continue
        await film();for(const b of document.querySelectorAll('#choose button'))if(/Hiljem/.test(b.textContent))b.click();await sleep(5000);const was=test.nature.view('bird')?.seen[q.kind]?.n||0
        if(!g.G.bino)dispatchEvent(new KeyboardEvent('keydown',{code:'Digit8',bubbles:true}))
        for(let i=0;i<60;i++){s=test.birds.spots(q.id);const h=test.birds.hid(q.id),b=s?.find((b,i)=>b.visible&&!h[i])||s?.find(b=>b.visible);if(b)aim(b);await sleep(60);if(test.birds.held?.done)break}
        const held=test.birds.held;await sleep(900)
        best={k,off,held,d:s?.[0]&&Math.round(Math.hypot(s[0].x-g.p.x,s[0].z-g.p.z)),n:s?.length,counted:(test.nature.view('bird')?.seen[q.kind]?.n||0)>was||held?.done}
        if(held?.done)break
        dispatchEvent(new KeyboardEvent('keydown',{code:'Digit8',bubbles:true}))
      }
      const grounds=s?.map(b=>({water:g.town.water(b.x,b.z),in:[...g.town.tiles.values()].some(t=>t.solids.some(l=>l.line&&b.x>l.minX&&b.x<l.maxX&&b.z>l.minZ&&b.z<l.maxZ&&b.y<l.h))}))
      return {best,grounds,seen:test.nature.view('bird')?.seen[q.kind]||null,money:g.stats.money}
    },{q,shy:kinds[q.kind].shy,mode:kinds[q.kind].mode,len:kinds[q.kind].len})
    const mode=kinds[q.kind].mode,wrong=!r.best?'ei leidnud kohta':!r.best.held?.done?'ei saa pilti':!r.seen?'server ei lugenud':mode==='swim'&&r.grounds?.some(x=>!x.water)?'part kuival':mode==='walk'&&r.grounds?.some(x=>x.water)?'vees':''
    if(wrong)bad++
    console.log((wrong?'VIGA ':'ok   ')+q.id.padEnd(14)+(wrong||'')+' '+JSON.stringify({best:r.best&&{k:r.best.k,off:+r.best.off.toFixed(1),d:r.best.d,n:r.best.n},wet:r.grounds?.filter(x=>x.water).length,house:r.grounds?.filter(x=>x.in).length,seen:r.seen?.n,money:r.money}))
    if(o.shots){await page.screenshot({path:o.shots+'/'+q.id+'.jpg',type:'jpeg',quality:84});await page.evaluate(async()=>{if(g.G.bino)dispatchEvent(new KeyboardEvent('keydown',{code:'Digit8',bubbles:true}));await sleep(300)});await page.screenshot({path:o.shots+'/'+q.id+'-eye.jpg',type:'jpeg',quality:84})}
    else await page.evaluate(()=>{if(g.G.bino)dispatchEvent(new KeyboardEvent('keydown',{code:'Digit8',bubbles:true}))})
  }
  await page.context().close()
}
await browser.close();console.log(bad?bad+' kohta vajab parandamist':'KORRAS · '+list.length+' kohta');process.exit(bad?1:0)
