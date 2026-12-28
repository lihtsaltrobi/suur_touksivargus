// B2050: the chosen direction for the game's menus, A "Linn on menüü", as a page that works (dev/ui-mock), and parts.html with
// every shared part of public/window-ui.js. Not part of the game.
//   node dev/ui-mock.mjs [--port 8941]                      http://127.0.0.1:8941/a.html and /parts.html; arrows, Enter, Q and E, Esc
//   node dev/ui-mock.mjs --shots .debug/mock [--only parts]  a picture of every view, 1440x900, 390x844 and 360x740, and a sheet of a.html
import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
import {dirname,join,resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
const {values:o}=parseArgs({options:{port:{type:'string',default:'8941'},shots:{type:'string'},only:{type:'string',default:'a,parts'}}})
const here=dirname(fileURLToPath(import.meta.url)),roots=[join(here,'ui-mock'),join(here,'..','public')]
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.svg':'image/svg+xml'}
const server=createServer((req,res)=>{
  const path=decodeURIComponent(new URL(req.url,'http://x').pathname)
  for(const root of roots){
    const file=resolve(root,'.'+(path==='/'?'/a.html':path));if(!file.startsWith(root+sep))continue
    try{const body=readFileSync(file);res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','cache-control':'no-store'});return res.end(body)}catch{}
  }
  res.writeHead(404);res.end()
})
await new Promise(r=>server.listen(+o.port,'127.0.0.1',r))
if(!o.shots)console.log(`http://127.0.0.1:${o.port}/a.html  http://127.0.0.1:${o.port}/parts.html`)
else{
  const {launch}=await import('./shots.mjs'),out=resolve(o.shots),{browser}=await launch(),bad=[],about='<b>A · Linn on menüü.</b> Mäng käib edasi, menüü seisab linna peal.';mkdirSync(out,{recursive:true})
  const views=[['menu','view=menu&entry=1'],['seaded','view=seaded&tab=graafika&row=0'],['kaamera','view=seaded&tab=kaamera&row=2'],['klahvid','view=seaded&tab=klahvid&row=0'],['sisselogimine','view=seaded&tab=heli&row=1&login'],['kaart','view=kaart'],['telefon','view=telefon']],parts=[['read','tab=read'],['nupud','tab=nupud'],['tekst','tab=tekst'],['vaike','small']]
  try{
    for(const m of o.only.split(',')){
      for(const [size,w,h] of [['arvuti',1440,900],['telefonis',390,844],['kitsas',360,740],['lame',844,390]]){
        const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500,reducedMotion:'reduce'}),page=await context.newPage()
        page.on('pageerror',e=>bad.push(m+' '+e.message));page.on('response',r=>{if(r.status()>=400)bad.push(m+' '+r.url())})
        for(const [name,query] of m==='parts'?parts:views){
          await page.goto(`http://127.0.0.1:${o.port}/${m}.html?${query}`);await page.waitForFunction(()=>window.ready&&document.fonts.status==='loaded')
          await page.screenshot({path:join(out,`${m}-${size}-${name}.png`)})
          // The mockup keeps its own rules: letters of 12 px at least, 44 px for a finger, nothing over the edge.
          const wrong=await page.evaluate(phone=>[...document.querySelectorAll('body *')].flatMap(e=>{
            const r=e.getBoundingClientRect(),s=getComputedStyle(e),own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()),out=[]
            if(r.width<2||r.height<2||s.visibility==='hidden')return out
            const t=e.textContent.trim().slice(0,24)
            if(own&&!e.closest('svg')&&parseFloat(s.fontSize)<12)out.push('small '+t)
            if(own&&(r.left<-2||r.right>innerWidth+2||r.bottom>innerHeight+2)&&!e.closest('.scroll,.win-body'))out.push('over the edge '+t)
            if(phone&&e.matches('button,.win-arrow')&&Math.min(r.width,r.height)<43.5)out.push('tight '+Math.round(r.width)+'x'+Math.round(r.height)+' '+t)
            return out
          }),w<500)
          if(wrong.length)console.log(m,size,name,[...new Set(wrong)].join(' | '))
        }
        await context.close()
      }
      if(m!=='a')continue
      const page=await browser.newPage({viewport:{width:1080,height:900}}),img=(s,n)=>'<img src="data:image/png;base64,'+readFileSync(join(out,`${m}-${s}-${n}.png`)).toString('base64')+'">'
      await page.setContent('<style>body{margin:0;padding:10px;background:#0b0e16;display:grid;gap:10px}.w{display:grid;gap:10px}h1{font:900 34px/1.2 DM Sans,Arial;color:#fff;margin:6px 4px}h1 b{color:#ffca28}.p{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}img{width:100%;display:block}</style><h1>'+about+'</h1><div class=w>'+['menu','seaded','kaart','telefon'].map(n=>img('arvuti',n)).join('')+'</div><div class=p>'+['menu','seaded','kaart','telefon'].map(n=>img('telefonis',n)).join('')+'</div>')
      await page.screenshot({path:join(out,m+'-leht.jpg'),type:'jpeg',quality:86,fullPage:true});await page.close();console.log(join(out,m+'-leht.jpg'))
    }
  }finally{await browser.close();server.close()}
  if(bad.length){console.log('BAD '+[...new Set(bad)].join('\n'));process.exitCode=1}
}
