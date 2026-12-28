// B1960: the trailer's camera and recorder. The film is made picture by picture, not in real time: the page's own clock
// (performance.now, Date.now, the frames, the longer timers) stands still and goes on by exactly 1/30 s for each picture, so
// the speed of the machine does not matter. The shots are data in dev/trailer-shots.mjs, played by dev/trailer-page.js in
// the running game; both are read anew at every command. One browser, headless and muted, on the real graphics card.
//   DEBUG=1 PORT=8527 node server.mjs                              the game, with elevation data (docs/trailer.md)
//   node dev/trailer.mjs serve --url http://127.0.0.1:8527         the browser; stays until `close`
//   node dev/trailer.mjs still a,b [--at 0.1,0.5,0.9] [--w 640]    pictures of those shots and one sheet of them
//   node dev/trailer.mjs film a,b|all [--draft] [--blur 4]         each shot to <out>/shots/<name>.mp4 (without sound)
//   node dev/trailer.mjs eval "code" | eval --file f.js            page code; test, debug and page (trailer-page.js) are there
//   node dev/trailer.mjs sound                                     <out>/sound.wav, made in the page (dev/trailer-sound.js)
//   node dev/trailer.mjs cut [--draft]                             the shots, texts and sound to <out>/treiler.mp4
//   node dev/trailer.mjs kaadrid [--draft] [--every 0.5]            <out>/kaadrid.jpg, a picture a shot, or <out>/iga.jpg, one each so many seconds
//   node dev/trailer.mjs close
// serve --cover plays the pictures of the game's cover instead (dev/cover.mjs, docs/cover.md), serve --film the chapters of
// the film (dev/film/film.mjs, docs/film.md).
import {createServer,request} from 'node:http'
import {spawn,spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,existsSync,unlinkSync,copyFileSync,rmSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {launch} from './shots.mjs'

const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here),stateFile=join(root,'.debug','trailer.json')
const argv=process.argv.slice(2),cmd=argv[0]
const opt=(l,n,d)=>{const i=l.indexOf('--'+n);return i<0?d:l[i+1]===undefined||l[i+1].startsWith('--')?true:l[i+1]}
const out=resolve(opt(argv,'out',process.env.TRAILER_OUT||join(root,'.debug','trailer')))
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const film=argv.includes('--film'),fps=film?24:30 // B1999

// ---- The page's clock: goes on by itself, or only as step() says.
const clock=()=>{
  const now=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),later=window.setTimeout.bind(window),never=window.clearTimeout.bind(window)
  const born=Date.now()-now(),v=window.__vt={on:false,at:0,skew:0,frames:[],timers:new Map(),n:1e9,real:now,later,
    hold(on){
      if(on===v.on)return
      if(on){v.at=now()-v.skew;v.on=true}
      else{v.on=false;v.skew=now()-v.at;const f=v.frames;v.frames=[];for(const g of f)window.requestAnimationFrame(g)
        for(const [id,t] of v.timers){v.timers.delete(id);later(t.f,Math.max(0,t.due-v.at),...t.args)}}
    },
    step(ms){
      v.at+=ms
      for(const [id,t] of [...v.timers].sort((a,b)=>a[1].due-b[1].due))if(t.due<=v.at){v.timers.delete(id);try{t.f(...t.args)}catch(e){console.error(e)}}
      const f=v.frames;v.frames=[];for(const g of f)try{g(v.at)}catch(e){console.error(e)}
    }}
  performance.now=()=>v.on?v.at:now()-v.skew
  Date.now=()=>Math.round(born+performance.now())
  window.requestAnimationFrame=f=>v.on?(v.frames.push(f),v.frames.length):raf(()=>f(performance.now()))
  window.setTimeout=(f,ms=0,...args)=>v.on&&ms>30&&typeof f==='function'?(v.timers.set(++v.n,{f,due:v.at+ms,args}),v.n):later(f,ms,...args)
  window.clearTimeout=id=>v.timers.delete(id)||never(id)
}

// ---- One command to the open browser.
async function ask(list){
  const s=JSON.parse(readFileSync(stateFile,'utf8'))
  // Not fetch: that gives up after five minutes without an answer.
  const text=await new Promise((done,bad)=>{const q=request({host:'127.0.0.1',port:s.port,method:'POST',headers:{'x-token':s.token}},r=>{let b='';r.setEncoding('utf8').on('data',d=>b+=d).on('end',()=>done(b))});q.on('error',bad);q.end(JSON.stringify(list))})
  const a=JSON.parse(text);if(!a.ok)throw Error(a.error);return a
}
const ff=(args,o={})=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8',maxBuffer:1e9,...o});if(r.status)throw Error('ffmpeg: '+r.stderr);return r}

async function serve(){
  const url=opt(argv,'url','http://127.0.0.1:8527').replace(/\/$/,''),token=randomBytes(16).toString('hex'),errors=[]
  const {browser,renderer}=await launch({});console.log(renderer)
  let page=null,season=null,version=0,sink=null
  const files={'page.js':'trailer-page.js','shots.js':'trailer-shots.mjs','sound.js':'trailer-sound.js','cards.js':'trailer-cards.js','line.js':'trailer-line.mjs','film.js':'trailer-shots.mjs','ink.js':'cover-ink.js'}
  const cover=opt(argv,'cover');if(cover)files['shots.js']='cover-shots.mjs' // B1987
  const reel=film?(await import('./film/serve.mjs')).reel({here,files,out,ptk:opt(argv,'ptk','01')}):null // B1999: which chapter, its voices and its folder
  async function open(want){
    if(page)await page.close()
    const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
    page=await ctx.newPage();page.setDefaultTimeout(180000)
    page.on('pageerror',e=>errors.push(e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    await page.addInitScript(clock);await page.addInitScript(n=>{window.__fps=n},fps)
    await page.addInitScript(s=>{try{localStorage.setItem('season',s);localStorage.setItem('graphics','high');localStorage.setItem('debug-open','0');localStorage.setItem('music','off');localStorage.setItem('renderer','webgl')}catch{}},want)
    await page.route('**/__trailer/**',r=>{const n=r.request().url().split('/__trailer/')[1].split('?')[0],f=files[n.split('-').pop()]
      if(reel?.voice(n))return r.fulfill(reel.voice(n))
      if(/^voice-\d\d\.ogg$/.test(n))return r.fulfill({contentType:'audio/ogg',body:readFileSync(join(here,'trailer-voice',n.slice(6)))}) // B1988
      return f&&existsSync(resolve(here,f))?r.fulfill({contentType:'text/javascript',body:readFileSync(resolve(here,f),'utf8').replaceAll('__V__',String(version))}):r.abort()})
    await page.exposeBinding('__frame',(_,b)=>sink?.(Buffer.from(b,'base64')))
    for(let tries=3;;){
      await page.goto(url+'/?test');await page.locator('#nickname').fill('Treiler');await page.locator('#join button[type=submit]').click()
      if(await page.waitForFunction(()=>window.test?.w?.net?.online&&window.debug?.ready,null,{timeout:120000}).then(()=>true,()=>false))break
      if(--tries<=0)throw Error('could not join '+url+' (a DEBUG=1 server?)')
    }
    season=want;await fresh().catch(e=>console.log(e.message));console.log('joined',want)
  }
  // The trailer's own code again, from the disk; the game's modules stay.
  async function fresh(){
    version++
    return page.evaluate(async v=>{window.page?.leave?.();window.page=await import('/__trailer/'+v+'-page.js');await window.page.enter();return Object.values(window.page.shots).map(({name,season='summer',secs})=>({name,season,secs}))},version)
  }
  const dirOf=()=>reel?reel.dir():out
  const names=async word=>{const all=await fresh();return !word||word==='all'?all:word.split(',').map(n=>all.find(s=>s.name===n)||(()=>{throw Error('no shot '+n)})())}
  const bySeason=l=>[...l].sort((a,b)=>(a.season!==season)-(b.season!==season)||a.season.localeCompare(b.season))
  const run={
    async eval(l){await fresh();const f=opt(l,'file'),src=f?readFileSync(f,'utf8'):l[1];return {value:await page.evaluate(`(async()=>{${/\breturn\b|;|\n/.test(src)?src:'return ('+src+')'}})()`)??null}},
    async season(l){await open(l[1]);return {lines:[l[1]]}},
    async still(l){
      const list=await names(l[1]),at=String(opt(l,'at','0.05,0.5,0.95')).split(',').map(Number),w=+opt(l,'w',640),dir=join(dirOf(),'stills'),lines=[];mkdirSync(dir,{recursive:true})
      for(const s of bySeason(list)){
        if(s.season!==season)await open(s.season)
        const t0=Date.now(),got=[];sink=b=>got.push(b)
        const r=await page.evaluate(([n,at,w,blur])=>page.film(n,{at,w,blur}),[s.name,at,w,+opt(l,'blur',0)||0]);sink=null
        got.forEach((b,i)=>writeFileSync(join(dir,`${s.name}-${i}.jpg`),b))
        for(let i=got.length;i<12;i++)rmSync(join(dir,`${s.name}-${i}.jpg`),{force:true})
        lines.push(`${s.name}: ${got.length} pictures, ${((Date.now()-t0)/1000).toFixed(1)} s ${r.note||''}`);s.n=got.length
      }
      const rows=list.map(s=>({name:s.name,files:Array.from({length:s.n},(_,i)=>join(dir,`${s.name}-${i}.jpg`))})),file=join(dir,'sheet.jpg')
      await sheet(rows,Math.max(...rows.map(r=>r.files.length)),file);lines.push(file);return {lines}
    },
    async film(l){
      const list=await names(l[1]),draft=!!opt(l,'draft'),blur=+opt(l,'blur',draft?1:0)||0,dir=join(dirOf(),draft?'draft':'shots'),lines=[];mkdirSync(dir,{recursive:true})
      for(const s of bySeason(list)){
        if(s.season!==season)await open(s.season)
        const t0=Date.now(),file=join(dir,s.name+'.mp4')
        const enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','-','-an','-c:v','libx264','-preset','fast','-crf',draft?'23':'13','-pix_fmt','yuv420p','-color_range','tv','-vf','scale=in_range=full:out_range=tv',file],{stdio:['pipe','ignore','inherit']})
        const done=new Promise(r=>enc.on('exit',r));let n=0
        sink=b=>{n++;enc.stdin.write(b)}
        const r=await page.evaluate(([n,o])=>page.film(n,o),[s.name,{w:draft?960:0,blur}]);sink=null
        enc.stdin.end();const code=await done
        const line=`${s.name}: ${n} pictures, ${((Date.now()-t0)/1000).toFixed(1)} s, ffmpeg ${code} ${r.note||''}`;lines.push(line);console.log(line)
      }
      return {lines}
    },
    async sound(){
      await fresh();const parts=[];sink=b=>parts.push(b)
      const r=await page.evaluate(async v=>(await import('/__trailer/'+v+'-sound.js')).render(),version);sink=null
      mkdirSync(dirOf(),{recursive:true});writeFileSync(join(dirOf(),'sound.wav'),Buffer.concat(parts));return {lines:[JSON.stringify(r)]}
    },
    async cards(l){ // the texts and the phone's frame as pictures with alpha, one folder
      await fresh();const dir=join(out,'cards');mkdirSync(dir,{recursive:true})
      const list=await page.evaluate(async v=>(await import('/__trailer/'+v+'-cards.js')).all(),version)
      for(const c of list)writeFileSync(join(dir,c.name+'.png'),Buffer.from(c.png,'base64'));return {lines:list.map(c=>c.name)}
    },
    async sheet(l){const {rows,cols,file}=JSON.parse(readFileSync(l[1],'utf8'));await sheet(rows,cols,file);return {lines:[file]}},
    async close(){setTimeout(async()=>{await browser.close();try{unlinkSync(stateFile)}catch{}process.exit(0)},50);return {lines:['closed']}},
  }
  // Pictures in rows, each with its name, at most 1800 px wide.
  async function sheet(rows,cols,file){
    const p=await browser.newPage(),data=rows.map(r=>({name:r.name,src:r.files.map(f=>existsSync(f)?'data:image/jpeg;base64,'+readFileSync(f).toString('base64'):null)}))
    const b=await p.evaluate(async([rows,cols])=>{
      const cw=Math.floor(1800/cols),im=await Promise.all(rows.flatMap(r=>r.src.map(async s=>{if(!s)return null;const i=new Image();i.src=s;await i.decode();return i})))
      const ch=Math.round(cw*9/16)+20,lines=rows.reduce((n,r)=>n+Math.max(1,Math.ceil(r.src.length/cols)),0),c=document.createElement('canvas');c.width=cw*cols;c.height=ch*lines
      const g=c.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,c.width,c.height);let k=0,y=0
      for(const r of rows){r.src.forEach((_,i)=>{const m=im[k++],x=i%cols*cw,yy=y+Math.floor(i/cols)*ch;if(m){const s=Math.min((cw-4)/m.width,(ch-22)/m.height);g.drawImage(m,x+2,yy+20,m.width*s,m.height*s)}
        g.fillStyle='#ffca28';g.font='bold 14px Arial';g.fillText(Array.isArray(r.name)?r.name[i]||'':i?'':r.name,x+4,yy+15,cw-8)});y+=Math.max(1,Math.ceil(r.src.length/cols))*ch}
      return c.toDataURL('image/jpeg',.86).split(',')[1]
    },[data,cols]);await p.close();mkdirSync(dirname(file),{recursive:true});writeFileSync(file,Buffer.from(b,'base64'))
  }
  await open(String(opt(argv,'season','summer')))
  if(cover)Object.assign(run,(await import('./cover.mjs')).commands({here,out,opt,names,bySeason,page:()=>page,season:()=>season,open,fresh,version:()=>version,take:f=>{sink=f}}))
  let queue=Promise.resolve()
  const server=createServer((req,res)=>{
    if(req.headers['x-token']!==token){res.writeHead(403).end();return}
    let body='';req.on('data',d=>body+=d).on('end',()=>{queue=queue.then(async()=>{
      errors.length=0;let a
      try{const l=JSON.parse(body);reel?.take(l);if(!run[l[0]])throw Error('no command '+l[0]);a={ok:true,...await run[l[0]](l)}}catch(e){a={ok:false,error:String(e.stack||e).slice(0,1500)}}
      a.errors=[...new Set(errors)].slice(0,6);res.end(JSON.stringify(a))
    })})
  })
  server.requestTimeout=0;server.listen(0,'127.0.0.1',()=>{mkdirSync(dirname(stateFile),{recursive:true});writeFileSync(stateFile,JSON.stringify({pid:process.pid,port:server.address().port,token}));console.log('ready')})
  browser.on('disconnected',()=>process.exit(1))
}

if(cmd==='serve')serve().catch(e=>{console.error(e);process.exit(1)})
else if(cmd==='cut'||cmd==='kaadrid'){
  const m=await import(pathToFileURL(join(here,'trailer-cut.mjs')).href),draft=!!opt(argv,'draft')
  if(cmd==='cut')console.log(m.cut({out,draft}).join('\n'))
  else{ // one picture a shot, or with --every one each so many seconds, on one sheet
    const every=+opt(argv,'every',0),film=join(out,draft?'rough.mp4':'treiler.mp4'),list=m.pictures(film,join(out,'pictures'),every),cols=every?8:5,file=join(out,every?'iga.jpg':'kaadrid.jpg'),rows=[]
    for(let i=0;i<list.length;i+=cols){const q=list.slice(i,i+cols);rows.push({name:q.map(p=>p.name),files:q.map(p=>p.f)})}
    const plan=join(out,'sheet.json');writeFileSync(plan,JSON.stringify({rows,cols,file}));console.log((await ask(['sheet',plan])).lines.join('\n'))
  }
}
else if(cmd)ask([...argv,...argv.includes('--out')?[]:[]]).then(a=>{if(a.lines)console.log(a.lines.join('\n'));if('value' in a)console.log(typeof a.value==='string'?a.value:JSON.stringify(a.value,null,1));for(const e of a.errors)console.error('[page]',e)},e=>{console.error(e.message);process.exit(1)})
else console.log(readFileSync(fileURLToPath(import.meta.url),'utf8').split('\n').filter(l=>l.startsWith('//')).slice(0,16).join('\n'))
