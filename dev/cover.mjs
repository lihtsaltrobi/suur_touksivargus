// B1987: the game's cover, a sheet of comic panels made from the running game (docs/cover.md). The panels and where they
// stand are data in dev/cover-shots.mjs; the figures, light and weather are staged by the trailer's own tools
// (dev/trailer.mjs, trailer-page.js), dev/cover-ink.js draws. All at once:
//   DEBUG=1 PORT=8760 node server.mjs                             the game
//   node dev/cover.mjs --url http://127.0.0.1:8760                everything: both covers, the wide one also to public/
// Step by step, with one browser that stays open (`node dev/trailer.mjs serve --cover --url …`):
//   node dev/trailer.mjs still a,b [--w 700]                      a panel as the game shows it, to find the view
//   node dev/trailer.mjs panels a,b|tall|wide|all                 the panels' passes to <out>/pass
//   node dev/trailer.mjs draw tall|wide [--only a] [--w 300]   the cover (or one panel) to <out>, from the passes
//   node dev/trailer.mjs close
// <out> is --out or TRAILER_OUT, else .debug/cover here and .debug/trailer there.
import {spawn,spawnSync} from 'node:child_process'
import {copyFileSync,existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

export const commands=({out,opt,names,bySeason,page,season,open,fresh,version,take})=>{
  const dir=join(out,'pass'),index=join(dir,'about.json'),about=()=>existsSync(index)?JSON.parse(readFileSync(index,'utf8')):{}
  const covers=()=>page().evaluate(async v=>Object.fromEntries(Object.entries((await import('/__trailer/'+v+'-shots.js')).covers).map(([k,c])=>[k,c.panels.map(q=>q.name)])),version())
  return {
    async panels(l){
      await fresh();mkdirSync(dir,{recursive:true})
      const all=await covers(),word=l[1]||'all',want=word==='all'?[...new Set(Object.values(all).flat())]:word.split(',').flatMap(n=>all[n]||[n]),lines=[]
      for(const s of bySeason(await names(want.join(',')))){
        if(s.season!==season())await open(s.season)
        take(()=>{});const t0=Date.now()
        const r=await page().evaluate(n=>page.film(n,{at:[0],blur:12}),s.name),q=await page().evaluate(()=>window.__passes)
        for(const k of ['colour','paint','shape','far'])writeFileSync(join(dir,`${s.name}.${k}.png`),Buffer.from(q[k],'base64'))
        writeFileSync(index,JSON.stringify({...about(),[s.name]:{names:q.names,W:q.W,H:q.H}}))
        lines.push(`${s.name}: ${q.W} x ${q.H}, ${((Date.now()-t0)/1000).toFixed(1)} s ${q.names.slice(1).join(' ')} ${r.note||''}`)
      }
      take(null);return {lines}
    },
    async draw(l){
      await fresh();await page().unroute('**/__trailer/pass/**').catch(()=>{})
      await page().route('**/__trailer/pass/**',r=>r.fulfill({contentType:'image/png',body:readFileSync(join(dir,r.request().url().split('/pass/')[1].split('?')[0]))}))
      const lines=[],only=opt(l,'only')
      for(const name of (l[1]||'tall,wide').split(',')){
        const got=[];take(b=>got.push(b));const t0=Date.now()
        await page().evaluate(async([v,name,about,o])=>{const m=await import('/__trailer/'+v+'-ink.js'),{covers}=await import('/__trailer/'+v+'-shots.js');await m.sheet(covers[name],about,{quality:covers[name].quality,...o})},[version(),name,about(),{only:only?only.split(','):null,width:+opt(l,'w',0),...opt(l,'q')?{quality:+opt(l,'q')}:{}}])
        take(null);const file=join(out,`cover-${name}${only?'-'+only.split(',')[0]:''}${opt(l,'w')?'-'+opt(l,'w'):''}.jpg`);writeFileSync(file,Buffer.concat(got));lines.push(`${file} ${(statSync(file).size/1024).toFixed(0)} kB, ${((Date.now()-t0)/1000).toFixed(1)} s`)
      }
      return {lines}
    },
  }
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const argv=process.argv.slice(2),opt=(n,d)=>{const i=argv.indexOf('--'+n);return i<0?d:argv[i+1]}
  const here=dirname(fileURLToPath(import.meta.url)),url=opt('url','http://127.0.0.1:8760'),out=resolve(opt('out',process.env.TRAILER_OUT||join(here,'..','.debug','cover')))
  const tool=[join(here,'trailer.mjs')],env={...process.env,TRAILER_OUT:out}
  const serve=spawn(process.execPath,[...tool,'serve','--cover','--url',url,'--out',out],{env,stdio:['ignore','pipe','inherit']})
  await new Promise((done,bad)=>{serve.stdout.on('data',d=>{process.stdout.write(d);if(/^ready/m.test(d))done()});serve.on('exit',c=>bad(Error('the browser ended: '+c)))})
  const ask=(...a)=>{const r=spawnSync(process.execPath,[...tool,...a],{env,stdio:'inherit'});if(r.status)throw Error(a.join(' '))}
  try{ask('panels','tall,wide');ask('draw','tall,wide');copyFileSync(join(out,'cover-wide.jpg'),join(here,'..','public','cover.jpg'));console.log('public/cover.jpg')}
  finally{serve.removeAllListeners('exit');spawnSync(process.execPath,[...tool,'close'],{env})}
}
