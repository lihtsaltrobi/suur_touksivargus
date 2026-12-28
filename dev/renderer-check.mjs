// B2007: WebGPU as a choice and the safe way back, in the running game (docs/webgpu-migration.md): the setting in the
// settings, the device taken away on purpose while walking and in a car (beside an ordinary reload in the same
// state, so it shows what a reload keeps), a start that hangs or crashed, an address that insists, an Xbox.
//   node dev/renderer-check.mjs --url http://127.0.0.1:8860 [--shots dir] [--only setting,phone,none,walk,car,hang,crash,address,xbox]
// Needs a DEBUG=1 server and a browser with WebGPU (PLAYWRIGHT_PATH).
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch} from './shots.mjs'
import {sit} from './test-street.mjs'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8860'},shots:{type:'string'},only:{type:'string'}}})
const {browser}=await launch({webgpu:true}),bad=[],sleep=ms=>new Promise(r=>setTimeout(r,ms))
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const picture=async(page,name)=>{if(o.shots)await page.screenshot({path:`${o.shots}/${name}.jpg`,type:'jpeg',quality:92})}

// A tab of a new browser. first: what is kept in it before the game's first load (once, so that a reload finds what the
// game itself wrote). Counts its loads of the page and of the WebGPU module.
async function tab(name,first={},{agent,init}={}){
  const context=await browser.newContext({viewport:{width:1280,height:720},...agent&&{userAgent:agent}}),page=await context.newPage()
  page.setDefaultTimeout(150000)
  const t={page,name,loads:0,modules:0,errors:[],close:()=>context.close()}
  page.on('request',r=>{const u=new URL(r.url());if(r.isNavigationRequest()&&r.frame()===page.mainFrame())t.loads++;if(u.pathname.endsWith('three.webgpu.min.js'))t.modules++})
  page.on('pageerror',e=>t.errors.push(e.message))
  await page.addInitScript(first=>{
    if(!sessionStorage.getItem('check')){for(const [k,v] of Object.entries({season:'summer','debug-clock':'13:00','debug-weather':'clear','debug-open':'0',...first}))localStorage.setItem(k,v);sessionStorage.setItem('check','1');sessionStorage.setItem('resume-test','1')}
    // The debug tools add ?at= to the address, and window.test is only there with ?test alone.
    if(/[&?]at=/.test(location.search))history.replaceState(null,'',location.pathname+location.search.replace(/&at=[^&]*/,'').replace(/^\?test=/,'?test'))
    window.asked=0;const g=navigator.gpu,ask=g?.requestAdapter?.bind(g);if(g)g.requestAdapter=(...a)=>{window.asked++;return ask(...a)}
  },first)
  if(init)await page.addInitScript(init)
  return t
}
const playing=async(page,ms=150000)=>{
  for(const end=Date.now()+ms;;await sleep(400)){ // while it loads again there is no page to ask
    if(await page.evaluate(async()=>{const g=await import('/game.js');return !!(g.net?.online&&g.G.begun&&g.renderer)}).catch(()=>false))break
    if(Date.now()>end)throw Error('the game did not begin')
  }
  await page.evaluate(async()=>{(await import('/cutscene.js')).stop?.('check')})
}
async function join(t,query='?test'){
  await t.page.goto(o.url+'/'+query)
  await t.page.locator('#nickname').fill('Kontroll');await t.page.locator('#join button[type=submit]').click()
  await playing(t.page)
}
const state=page=>page.evaluate(async()=>{
  const {p,w,G,stats,renderer}=await import('/game.js'),{choice}=await import('/renderer.js'),{live}=await import('/jobs.js')
  return {use:choice.use,gpu:!!renderer.isWebGPURenderer,kept:localStorage.getItem('renderer'),mark:localStorage.getItem('rendererStart'),
    x:+p.x.toFixed(1),z:+p.z.toFixed(1),ride:p.ride||null,health:Math.round(stats.health),ammo:stats.ammo,grenades:stats.grenades,money:stats.money,wanted:Math.round((w.wanted||0)*10)/10,
    parcel:live.run?(live.run.picked?'käes':'võetud'):null,goal:!!w.trip?.goal,calls:renderer.info.render.frame}
})
const notice=(t,text)=>t.page.waitForFunction(text=>{const e=document.querySelector('#toast');return !e.hidden&&e.textContent.includes(text)},text,{timeout:40000,polling:100}).then(()=>true,()=>false)
// The game goes on drawing: the frame counter moves and nobody asks for WebGPU.
const runs=async page=>{const a=(await state(page)).calls;await sleep(1500);return (await state(page)).calls-a}
// H, again until the panel is there.
const settings=async page=>{for(let i=0;i<20&&!await page.locator('#settings[open]').count();i++){await page.keyboard.press('KeyH');await sleep(800)}await page.locator('.win-tabs [data-tab=graafika]').click();await sleep(300)}
// B2040: the line Joonistaja, and the button that loads the game again.
const drawer='[data-setting=renderer]',change=async page=>{await page.locator(drawer+' .win-arrow').last().click();await page.locator('#settings .win-btn.go').click()}
// The mark of the start goes a moment after the picture has come.
const unmarked=page=>page.waitForFunction(()=>localStorage.getItem('rendererStart')===null,null,{timeout:60000,polling:200}).then(()=>true,()=>false)

const parts={
  async setting(){
    const t=await tab('setting');await join(t);const {page}=t
    let s=await state(page);say(s.gpu&&s.kept===null&&t.modules===1&&t.loads===1,'an ordinary start on a computer: WebGPU, nothing kept');say(await unmarked(page),'the start is over: its mark is gone')
    await settings(page);await page.locator(drawer).waitFor({timeout:15000})
    say(/^Joonistaja\s+‹?\s*WebGPU/.test(await page.locator(drawer).innerText()),await page.locator(drawer).innerText());await picture(page,'setting-webgl')
    await picture(page,'setting-webgpu')
    await change(page);await page.waitForEvent('load');await playing(page)
    s=await state(page);say(!s.gpu&&s.kept==='webgl'&&t.loads===2,'chosen: WebGL after one reload')
    await page.reload();await playing(page);say(!(await state(page)).gpu,'and on the next visit')
    await settings(page);await page.locator(drawer).waitFor({timeout:15000})
    await change(page);await page.waitForEvent('load');await playing(page)
    s=await state(page);say(s.gpu&&s.kept==='webgpu'&&t.loads===4,'and back to WebGPU');return t
  },
  // Where WebGPU has not been tried it does not start by itself.
  async phone(){
    const t=await tab('phone',{},{agent:'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'});await join(t)
    const s=await state(t.page);say(!s.gpu&&t.modules===0&&await t.page.evaluate(()=>window.asked)===0,'a phone: WebGL, the module not loaded, no adapter asked for');return t
  },
  // A computer whose browser gives no adapter: WebGL without a word.
  async none(){
    const t=await tab('none',{},{init:()=>{if(navigator.gpu)navigator.gpu.requestAdapter=async()=>null}});await join(t)
    const s=await state(t.page);say(!s.gpu&&s.kept===null&&s.mark===null&&t.loads===1&&!await t.page.evaluate(()=>/WebGPU/.test(document.querySelector('#toast')?.textContent||'')),'no adapter: WebGL on the same load, nothing kept, nothing said');return t
  },
  async walk(){return lose('walk',false)},
  async car(){return lose('car',true)},
  // The browser never answers, or the last start never ended.
  async hang(){
    const t=await tab('hang',{renderer:'webgpu'},{init:()=>{if(navigator.gpu)navigator.gpu.requestAdapter=()=>new Promise(()=>{})}});await join(t)
    const s=await state(t.page);say(!s.gpu&&s.mark===null&&t.loads===1&&s.kept!=='webgpu','no answer to the adapter: WebGL on the same load, kept '+s.kept);say(await notice(t,'WebGPU'),'and says so');return t
  },
  async crash(){
    const t=await tab('crash',{renderer:'webgpu',rendererStart:'{"left":0,"away":false}'});await join(t)
    const s=await state(t.page);say(!s.gpu&&s.kept==='webgl'&&s.mark===null&&t.modules===0,'the last start never ended: WebGL, the module not loaded');say(await notice(t,'WebGPU ei läinud käima'),'and says so');await picture(t.page,'crash-notice');return t
  },
  async address(){
    const t=await tab('address');await join(t,'?test&renderer=webgpu');say((await state(t.page)).gpu,'the address starts WebGPU')
    await t.page.evaluate(async()=>(await import('/game.js')).renderer.backend.device.destroy());await t.page.waitForEvent('load');await playing(t.page);await sleep(8000)
    let s=await state(t.page);say(!s.gpu&&t.loads===2&&/renderer=webgpu/.test(t.page.url()),'lost: one reload, WebGL, though the address still says webgpu')
    await t.page.reload();await playing(t.page);s=await state(t.page);say(!s.gpu&&t.loads===3,'and after another reload by hand');return t
  },
  async xbox(){
    const t=await tab('xbox',{renderer:'webgpu'},{agent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0'});await join(t)
    await settings(t.page);await t.page.locator('[data-setting=graphics]').waitFor({timeout:15000});await sleep(2000)
    const s=await state(t.page);say(!s.gpu&&t.modules===0&&await t.page.locator(drawer+'.off').count()===1&&await t.page.evaluate(()=>window.asked)===0,'an Xbox with webgpu kept: WebGL, the line says why, the adapter never asked for');return t
  }
}
// The same state twice: an ordinary reload, then the device lost. What differs is this row's fault.
async function lose(name,car){
  const t=await tab(name,{renderer:'webgpu'});await join(t);const {page}=t
  say((await state(page)).gpu,name+': WebGPU');await unmarked(page)
  await page.keyboard.press('KeyJ');await sleep(1500) // a parcel to deliver
  const prepare=async()=>{
    await page.evaluate(async()=>{const {stats,w,p}=await import('/game.js');stats.health=63;w.trip?.choose?.({x:p.x+900,z:p.z+300,label:'Kontroll',kind:'place'})})
    if(car)await page.evaluate(sit,['Car',...await page.evaluate(async()=>{const {p}=await import('/game.js');return [p.x,p.z,p.a]}),'kontroll'])
    await page.keyboard.down('KeyW');await sleep(1700)
  }
  const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),told=s=>{const {use,kept,mark,calls,gpu,...r}=s;return JSON.stringify(r)}
  await prepare();const before=await state(page);await page.evaluate(async()=>{(await import('/resume.js')).beforeReload().then(()=>location.reload())});await page.waitForEvent('load');await page.keyboard.up('KeyW');await playing(page);await sleep(2500)
  const plain=await state(page);console.log('     before        ',told(before));console.log('     update button ',told(plain),near(before,plain).toFixed(1)+' m')
  await prepare();await picture(page,name+'-webgpu');const b2=await state(page),loads=t.loads
  const from=Date.now();await page.evaluate(async()=>{(await import('/game.js')).renderer.backend.device.destroy()});await page.waitForEvent('load');const gone=Date.now()-from;await page.keyboard.up('KeyW')
  await playing(page);const back=Date.now()-from;const heard=await notice(t,'WebGPU katkes');await picture(page,name+'-webgl');await sleep(2500)
  const after=await state(page);console.log('     before        ',told(b2));console.log('     device lost   ',told(after),near(b2,after).toFixed(1)+' m')
  say(!after.gpu&&after.kept==='webgl'&&t.loads===loads+1,`${name}: the device lost, playing in WebGL after one reload (${gone} ms to the reload, ${back} ms to play)`)
  say(gone<6000,name+': the reload does not wait');say(heard,name+': the notice is seen');say(near(b2,after)<(car?25:12),name+': in the same place, '+near(b2,after).toFixed(1)+' m')
  const same=['ammo','grenades','parcel','goal','ride'].filter(k=>after[k]!==plain[k]);say(!same.length,name+': keeps what an ordinary reload keeps'+(same.length?', but not '+same:''))
  say(await runs(page)>5,name+': it goes on drawing');await sleep(4000);say(t.loads===loads+1,name+': no further reload');return t
}
for(const k of o.only?o.only.split(','):Object.keys(parts)){
  let t;try{t=await parts[k]();for(const e of new Set(t.errors))console.log('     page error:',e.slice(0,200))}catch(e){say(false,k+': '+e.message.slice(0,400))}
  for(const c of browser.contexts())await c.close()
}
await browser.close()
console.log(bad.length?bad.length+' BAD':'all well');process.exit(bad.length?1:0)
