// B2050: a picture and a measurement of every window and view of the game, to repeat after each change of the look.
//   node dev/ui-shots.mjs --url http://127.0.0.1:8940 --size desk|phone|land|pad [--only menu,atlas] [--out .debug/ui] [--list]
//   node dev/ui-shots.mjs --report [--out .debug/ui]     the table (ui.json) and one sheet a size from what was taken
// desk: 1440x900; phone: 390x844 by touch; land: the same phone on its side; pad: 1440x900 with a made-up gamepad, its focus moved once (docs/ui.md).
// One browser a run; the server needs DEBUG=1. What is drawn on a canvas is not measured, but for the size of the big map's letters.
import {parseArgs} from 'node:util'
import {mkdirSync,readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {launch,open} from './shots.mjs'
import {judge,rank} from './ui-rules.mjs'
import {views} from './ui-views.mjs'
import {look,LARGE} from './ui-look.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8940'},size:{type:'string',default:'desk'},only:{type:'string'},out:{type:'string',default:'.debug/ui'},list:{type:'boolean'},report:{type:'boolean'}}})
const out=resolve(o.out),sleep=ms=>new Promise(r=>setTimeout(r,ms)),dims={desk:[1440,900],pad:[1440,900],phone:[390,844],land:[844,390]}
if(o.list){for(const v of views)console.log(v.id.padEnd(16),v.name);process.exit()}
mkdirSync(out,{recursive:true})

// In the page: every text, control, corner and colour of the window on top, or of the whole picture when none is open.
function measure(){
  const shown=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&+s.opacity>.05&&!e.closest('[hidden]')&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight}
  const open=[...document.querySelectorAll('dialog[open]')],top=open.find(d=>d.matches(':modal'))||open.at(-1)||null
  const joining=document.body.classList.contains('joining'),root=top||(joining?document.getElementById('join'):document.body)
  const rgba=s=>{const m=s.match(/[\d.]+/g);return m?m.slice(0,4).map(Number):[0,0,0,0]}
  const texts=[],taps=[],radii=new Set(),colors=new Set();let out=0
  const inScroll=e=>{for(let q=e.parentElement;q&&q!==document.body;q=q.parentElement)if(/auto|scroll/.test(getComputedStyle(q).overflowX+getComputedStyle(q).overflowY)&&(q.scrollHeight>q.clientHeight+2||q.scrollWidth>q.clientWidth+2))return q;return null}
  for(const e of [root,...root.querySelectorAll('*')]){
    if(!shown(e))continue
    if(document.fullscreenElement)break
    const s=getComputedStyle(e),r=e.getBoundingClientRect(),k=e.offsetHeight?r.height/e.offsetHeight:1,box=inScroll(e),b=box?.getBoundingClientRect()
    if(b&&(r.bottom<b.top+4||r.top>b.bottom-4||r.right<b.left+4||r.left>b.right-4))continue
    const own=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim())
    const bg=rgba(s.backgroundColor);if((bg[3]??1)>.05&&e!==document.body){colors.add(s.backgroundColor);if(s.borderTopLeftRadius!=='0px')radii.add(s.borderTopLeftRadius)}
    if(own.length||e.matches('input:not([type=range],[type=radio],[type=checkbox]),select,textarea')){
      const g=document.createRange();let q=r;if(own.length){g.selectNodeContents(own[0]);q=g.getBoundingClientRect()}
      if(q.width<1||q.right<0||q.left>innerWidth||q.bottom<0||q.top>innerHeight)continue
      colors.add(s.color)
      const cut=/hidden|clip/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+1
      if(!box&&(q.left<-1||q.right>innerWidth+1||q.top<-1||q.bottom>innerHeight+1))out++
      texts.push({t:(own.map(n=>n.textContent.trim()).join(' ')||e.placeholder||'').slice(0,40),size:parseFloat(s.fontSize)*(k||1),weight:+s.fontWeight,color:rgba(s.color),cut,x:q.left,y:q.top,w:q.width,h:q.height})
    }
    if(e.matches('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=radio]')&&s.pointerEvents!=='none'){
      const l=e.matches('input')&&e.closest('label')||e,f=l.getBoundingClientRect();taps.push({w:Math.round(f.width),h:Math.round(f.height),t:(e.getAttribute('aria-label')||e.textContent||e.name||'').trim().slice(0,30)})
    }
  }
  // The big map writes on its canvas, in the screen's own pixels (big-map.js): names of 16 px, streets' of 13.
  const big=root.querySelector('#big');if(big&&shown(big))for(let i=0;i<20;i++)texts.push({t:'kaardi kiri',size:16,weight:900,color:[255,255,255],cut:false,canvas:true,x:0,y:0,w:0,h:0})
  const f=(top||(joining?root:null))?.getBoundingClientRect()
  return {texts,taps,radii:radii.size,colors:colors.size,out,area:f?Math.round(100*f.width*f.height/innerWidth/innerHeight):0,window:top?.id||''}
}
// The ground each text stands on, read from a picture of the same moment with the letters taken away.
async function grounds(tool,png,texts){
  return tool.evaluate(async([src,texts])=>{
    const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0)
    return texts.map(t=>{
      const l=Math.max(0,Math.floor(t.x)),y=Math.max(0,Math.floor(t.y)),w=Math.min(i.width-l,Math.ceil(t.w)),h=Math.min(i.height-y,Math.ceil(t.h));if(t.canvas||w<1||h<1)return null
      const d=x.getImageData(l,y,w,h).data,s=[0,0,0];for(let k=0;k<d.length;k+=4)for(let j=0;j<3;j++)s[j]+=d[k+j];return s.map(v=>v*4/d.length)
    })
  },['data:image/png;base64,'+png.toString('base64'),texts])
}
const bare='*{color:transparent!important;-webkit-text-stroke-color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}::placeholder{color:transparent!important}'

async function take(){
  const {browser,renderer}=await launch(),phone=o.size==='phone'||o.size==='land',size=dims[o.size],file=join(out,o.size+'.json')
  if(!size)throw Error('--size desk, phone, land or pad')
  const rows=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{},tool=await browser.newPage(),list=views.filter(v=>(!o.only||o.only.split(',').includes(v.id))&&(o.size!=='pad'||v.pad!==false)&&!(v.size&&v.size!==o.size))
  const wrap={newPage:async a=>(await browser.newContext(phone?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const shoot=async(page,v)=>{
    const m=await page.evaluate(measure),png=await page.screenshot({path:join(out,o.size+'-'+v.id+'.png')})
    const tag=await page.addStyleTag({content:bare}),back=await page.screenshot();await tag.evaluate(e=>e.remove())
    const g=await grounds(tool,back,m.texts);m.texts.forEach((t,i)=>t.ground=g[i])
    rows[v.id]={...judge(m,phone),window:m.window,least:m.texts.filter(t=>t.size<12).slice(0,6).map(t=>t.t),cutText:m.texts.filter(t=>t.cut).slice(0,6).map(t=>t.t)}
    writeFileSync(file,JSON.stringify(rows,null,1));return png
  }
  try{
    // The welcome screen, before anybody has joined.
    const early=list.filter(v=>v.before)
    if(early.length&&o.size!=='pad'){
      const page=await wrap.newPage({viewport:{width:size[0],height:size[1]}});await page.goto(o.url+'/?test');await page.locator('#nickname').waitFor();await sleep(5000)
      for(const v of early){try{await v.before(page);await sleep(1200);await shoot(page,v);console.log('ok   '+v.id)}catch(e){console.log('BAD  '+v.id+': '+e.message.split('\n')[0])}}
      await page.context().close()
    }
    const rest=list.filter(v=>!v.before);if(!rest.length)return
    const {page}=await open(wrap,o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},o.size)
    await page.evaluate(async()=>{
      window.g=await import('./game.js');window.hudm=await import('./hud.js');const c=await import('./cutscene.js')
      window.__calm=true;setInterval(()=>{if(!window.__calm)return;if(c.active())c.stop('shots');g.stats.health=g.p.health=100;if(!window.__chase)g.w.wanted=0},200)
      g.p.name='Mari';g.stats.money=4200;try{localStorage.setItem('tutorial','999')}catch{}
    })
    await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:120000,polling:300});await sleep(2500)
    if(o.size==='pad')await page.evaluate(()=>{const b=Array.from({length:17},()=>({pressed:false,touched:false,value:0}));window.__pad={id:'Made-up Pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:b};navigator.getGamepads=()=>[window.__pad,null,null,null]})
    const push=async i=>{await page.evaluate(i=>{__pad.buttons[i].pressed=true;__pad.buttons[i].value=1},i);await sleep(150);await page.evaluate(i=>{__pad.buttons[i].pressed=false;__pad.buttons[i].value=0},i);await sleep(250)}
    for(const v of rest){
      try{
        await page.evaluate(async src=>{
          const own=(0,eval)('('+src+')');await own()
        },v.open.toString())
        await sleep(v.wait||900)
        if(v.then)await v.then(page)
        if(o.size==='pad'){await push(13);await push(15)}
        const need=v.needs&&!await page.evaluate(q=>!!document.querySelector(q)&&!document.querySelector(q).hidden,v.needs)
        if(need){console.log('BAD  '+v.id+': '+v.needs+' did not come up');delete rows[v.id]}
        else{await shoot(page,v);console.log('ok   '+v.id)}
      }catch(e){console.log('BAD  '+v.id+': '+e.message.split('\n')[0])}
      await page.evaluate(async src=>{
        if(src)await (0,eval)('('+src+')')()
        window.__chase=false;try{g.ui.hush()}catch{}
        g.phoneApp?.close?.();for(const d of document.querySelectorAll('dialog[open]'))d.close()
        if(g.w.game)test.exit()
      },v.close?.toString()).catch(e=>console.log('     closing '+v.id+': '+e.message.split('\n')[0]))
      await sleep(300)
    }
  }finally{writeFileSync(file,JSON.stringify(rows,null,1));await browser.close()}
}
async function report(){
  const read=k=>existsSync(join(out,k+'.json'))?JSON.parse(readFileSync(join(out,k+'.json'),'utf8')):{},d=read('desk'),p=read('phone'),a=read('pad')
  const rows=rank(views.filter(v=>d[v.id]||p[v.id]).map(v=>({id:v.id,name:v.name,desk:d[v.id],phone:p[v.id],pad:a[v.id]})))
  writeFileSync(join(out,'ui.json'),JSON.stringify(rows,null,1))
  const cell=j=>j?[j.smallest,j.small+'/'+j.texts,j.tight+'/'+j.taps,j.dim,j.cut+'+'+j.out,j.sizes,j.radii,j.colors].join(' | '):'– | – | – | – | – | – | – | –'
  console.log('| bad | window | size | smallest | <12 px | <44 px | dim | cut+out | sizes | radii | colours |\n|'+'---|'.repeat(11))
  for(const r of rows){for(const k of ['desk','phone'])if(r[k])console.log(`| ${r.bad} | ${r.name} | ${k} | ${cell(r[k])} |`)}
  const {browser}=await launch(),page=await browser.newPage(),files=readdirSync(out)
  for(const [k,w,cols] of [['desk',360,5],['phone',180,10],['pad',360,5]]){
    const list=rows.filter(r=>files.includes(k+'-'+r.id+'.png'));if(!list.length)continue
    await page.setViewportSize({width:cols*(w+10)+10,height:800})
    await page.setContent('<style>body{margin:0;padding:5px;background:#10131a;display:flex;flex-wrap:wrap;font:700 13px Arial;color:#fff}figure{margin:5px;width:'+w+'px}img{width:100%;display:block}figcaption{padding:4px 0}</style>'+
      list.map(r=>'<figure><img src="data:image/png;base64,'+readFileSync(join(out,k+'-'+r.id+'.png')).toString('base64')+'"><figcaption>'+r.bad+' · '+r.name+'</figcaption></figure>').join(''))
    await page.screenshot({path:join(out,'sheet-'+k+'.jpg'),type:'jpeg',quality:82,fullPage:true});console.log(join(out,'sheet-'+k+'.jpg'))
  }
  // The sheet to show: from worst to best by eye (ui-look.mjs), the first ones on both screens, readable on a phone.
  const img=(k,id)=>files.includes(k+'-'+id+'.png')?'<img src="data:image/png;base64,'+readFileSync(join(out,k+'-'+id+'.png')).toString('base64')+'">':''
  await page.setViewportSize({width:1080,height:900})
  await page.setContent('<style>body{margin:0;padding:14px;background:#141d2d;color:#fff;font:600 23px/1.3 DM Sans,Arial}h1{font-size:42px;margin:4px 0 14px}h2{font-size:34px;margin:22px 0 8px;line-height:1.2}h2 b{color:#ffca28}h2 small{display:block;font-size:24px;font-weight:600}.w{display:grid;grid-template-columns:770px 272px;gap:10px;align-items:start}img{width:100%;display:block}.w img+img{height:481px;object-fit:cover;object-position:top}.r{display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px 12px;margin-top:26px;font-size:21px}.r b{color:#ffca28;font-size:24px}p{margin:6px 0 0}</style><h1>Tänased aknad, halvimast parimani</h1>'+
    look.map(([ids,name,why],i)=>i<LARGE?'<h2><b>'+(i+1)+'. '+name+'</b><small>'+why+'</small></h2><div class=w>'+img('desk',ids[0])+img('phone',ids[0])+'</div>':(i===LARGE?'<div class=r>':'')+'<div>'+img('desk',ids[0])+'<p><b>'+(i+1)+'. '+name+'.</b> '+why+'</p></div>').join('')+'</div>')
  await page.screenshot({path:join(out,'sheet-now.jpg'),type:'jpeg',quality:84,fullPage:true});console.log(join(out,'sheet-now.jpg'))
  const told=new Set(look.flatMap(l=>l[0])),none=views.filter(v=>!told.has(v.id)).map(v=>v.id);if(none.length)console.log('not in ui-look.mjs: '+none.join(', '))
  await browser.close()
}
await (o.report?report():take())
