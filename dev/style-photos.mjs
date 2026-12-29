// B2076: the pictures of the furnishing styles (public/styles/), taken in the game itself: for each class of home the rooms of one
// home in every style (styles.js styleShots), and a small one of each style for the choice. A listing shows them as examples; the
// exact furniture of that home is on its plan.
//   node dev/style-photos.mjs [--url http://127.0.0.1:8700] [--only pohja,luksus]      --check: whether they are of today's rules, no browser
import {parseArgs} from 'node:util'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {byId,roomOf} from '../public/plugins/maakler/rules.js'
import {furnished,styleIds,styleShots,zonesOf,inZone} from '../public/plugins/home/styles.js'
import {catalog,wire} from '../public/plugins/home/layout.js'
import {roomCams,FOV} from './home-photo-rules.mjs'
const dir=new URL('../public/styles/',import.meta.url),indexFile=new URL('./style-photos.json',import.meta.url)
// The home that stands for its class, the room of the small picture, and where a camera of one's own shows more than the rules' one.
export const homes={peldik:'mahtra',keskmine:'kalamaja',luksus:'penthouse'}
// One room is taken from two corners, over what stands there.
export const own={'peldik-tuba':[-2.2,2,1.9,.7,.75,-1.5],'peldik-nurk':[-1.4,1.8,-1.85,1.2,.7,.9]}
export const others={'keskmine-lastetuba':'endla'}
export const keyOf=(style,cls)=>createHash('sha1').update(JSON.stringify([homes[cls],others,...[homes[cls],...Object.entries(others).filter(([k])=>k.startsWith(cls)).map(([,v])=>v)].map(id=>{const l=furnished(roomOf(byId[id]),style);return [l,l.items.map(o=>catalog[o.t].colours||0)]})])).digest('hex').slice(0,12)
// A long terrace is looked at along its rail, where most of its things stand.
function along(l,layout){
  const rm=roomOf(l),q=zonesOf(rm).find(q=>q.kind==='terrass'),here=layout.items.filter(o=>inZone(o,q)),long=q.w>q.d
  const mass=(at)=>here.reduce((s,o)=>{const d=Math.abs((long?o.x:o.z)-at);return s+(d<2.4?catalog[o.t].w*catalog[o.t].d*(1-d/3):0)},0)
  const best=here.map(o=>long?o.x:o.z).sort((a,b)=>mass(b)-mass(a))[0],mid=long?q.x:q.z,side=best>mid?-1:1,at=best+side*3.6
  return long?[at,2,q.z,best,.6,q.z]:[q.x,2,at,q.x,.6,best]
}
const index=existsSync(indexFile)?JSON.parse(readFileSync(indexFile,'utf8')):{}
export const old=()=>styleIds.flatMap(s=>Object.keys(styleShots).filter(c=>index[s+'-'+c]!==keyOf(s,c)||!styleShots[c].every(k=>existsSync(new URL(s+'-'+c+'-'+k+'.webp',dir)))||!existsSync(new URL(s+'.webp',dir))).map(c=>s+'-'+c))
if(process.argv[1]?.endsWith('style-photos.mjs')){
  const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8700'},only:{type:'string'},check:{type:'boolean'}}})
  if(o.check){const l=old();console.log(l.length?'Stiilipildid on vanad: '+l.join(', '):'KORRAS');process.exit(l.length?1:0)}
  const {launch,open}=await import('./shots.mjs'),{browser}=await launch(),sleep=ms=>new Promise(r=>setTimeout(r,ms))
  const {page}=await open(browser,o.url,{size:[960,600],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:false},'stiilid')
  mkdirSync(dir,{recursive:true})
  await page.evaluate(async FOV=>{
    window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100},200)
    const r=test.renderer,cam=test.camera,render=r.render.bind(r);window.lens=null
    r.render=(s,c)=>{
      const v=window.lens;if(c!==cam||!v)return render(s,c)
      const me=g.G.actors?.get('me'),was=me?.visible;if(me)me.visible=false
      cam.fov=FOV;cam.position.set(v[0],v[1],v[2]);cam.lookAt(v[3],v[4],v[5]);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
      const x=render(s,c);if(me)me.visible=was;return x
    }
    window.webp=async(png,w,h,q)=>{const b=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))])),k=document.createElement('canvas'),c=k.getContext('2d');k.width=w;k.height=h;c.imageSmoothingQuality='high';c.drawImage(b,0,0,w,h);return k.toDataURL('image/webp',q).split(',')[1]}
  },FOV)
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:60000});await sleep(1200)
  let bytes=0,first=true
  const put=async(name,png,w,h,q)=>{const b=Buffer.from(await page.evaluate(([p,w,h,q])=>webp(p,w,h,q),[png,w,h,q]),'base64');bytes+=b.length;writeFileSync(new URL(name+'.webp',dir),b)}
  for(const style of o.only?.split(',')||styleIds)for(const [cls,kinds] of Object.entries(styleShots)){
    let at=null,cams
    for(const kind of kinds){
      const id=others[cls+'-'+kind]||homes[cls]
      if(id!==at){
        const l=byId[at=id],layout=furnished(roomOf(l),style);cams=roomCams(l,layout)
        await page.evaluate(([id,layout])=>{const m=test.plugins.find(q=>q.id==='maakler');window.lens=null;if(g.w.game)test.exit();m.pickGuest({id,host:'Uksemati',layout});test.enter(m)},[id,wire(layout)]);await sleep(first?4000:1300);first=false
      }
      await page.evaluate(c=>{window.lens=c},own[cls+'-'+kind]||kind==='terrass'&&along(byId[id],furnished(roomOf(byId[id]),style))||cams[kind]);await sleep(450)
      const png=(await page.screenshot()).toString('base64');await put(style+'-'+cls+'-'+kind,png,800,500,.72)
      if(cls==='keskmine'&&kind==='elutuba')await put(style,png,320,200,.72)
    }
    index[style+'-'+cls]=keyOf(style,cls)
  }
  await browser.close();writeFileSync(indexFile,JSON.stringify(index)+'\n')
  console.log('KORRAS · '+(bytes/1024).toFixed(0)+' kB')
}
