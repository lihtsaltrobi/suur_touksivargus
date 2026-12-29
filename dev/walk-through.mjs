// B2260: lists what one can walk through at a place: node dev/walk-through.mjs --at x,z[;x,z…] [--url http://127.0.0.1:3000]
import {launch} from './shots.mjs'
const argv=process.argv.slice(2),opt=n=>{const i=argv.indexOf('--'+n);return i<0?undefined:argv[i+1]},url=opt('url')||'http://127.0.0.1:3000'
const {browser}=await launch()
try{
  const page=await browser.newPage({viewport:{width:480,height:300}});page.setDefaultTimeout(90000)
  page.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)))
  await page.goto(url+'/?test');await page.locator('#nickname').fill('Tahke');await page.keyboard.press('Enter')
  await page.waitForFunction(()=>window.test?.w?.net?.online)
  for(const at of (opt('at')||'0,0').split(';')){
    const [x,z]=at.split(',').map(Number)
    const list=await page.evaluate(async([x,z])=>{
      const {w,town}=window.test,{tileReady}=await import('./loading-rules.js');w.warp(x,z,0)
      for(let i=0;i<600;i++){await new Promise(f=>setTimeout(f,100));if(i>8&&town.current(x,z)?.built&&[...town.tiles.values()].filter(t=>Math.hypot(t.x-x,t.z-z)<300).every(t=>tileReady(t)))break}
      await new Promise(f=>setTimeout(f,800));return (await import('./walk-through.js')).throughs({x,z})
    },[x,z])
    console.log('== '+at+': '+list.length);for(const q of list.slice(0,+opt('n')||25))console.log(JSON.stringify(q))
  }
}finally{await browser.close()}
