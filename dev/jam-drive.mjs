// B2337: a lorry with a trailer driven out of Muuga harbour and back with the keys, through the traffic: how long each way took, how
// long it stood at most and what stood before it.
//   node dev/jam-drive.mjs --url http://127.0.0.1:9170 [--times 3] [--far 1300] [--time 12:00] [--shots dir] [--ride Rig] [--webgpu] [--most 60]
// The driver (dev/haul-pilot.mjs) keeps to its lane, waits behind who is before it and never goes round anybody. At the far end the
// lorry is turned round by hand. Ends with 1 when it stood longer than --most s anywhere, or did not get there.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {why} from './jam-why.mjs'
import {along,dense} from './haul-pilot.mjs'
import {byId} from '../public/haul-places.js'
import {offset} from '../public/taxi.js'
import {legs} from '../tools/haul-ways.mjs'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:9170'},times:{type:'string',default:'3'},far:{type:'string',default:'1300'},time:{type:'string',default:'12:00'},shots:{type:'string'},ride:{type:'string',default:'Rig'},webgpu:{type:'boolean'},most:{type:'string',default:'60'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),far=+o.far
const cut=(l,m)=>{let s=0,i=1;for(;i<l.length&&s<m;i++)s+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);return l.slice(0,i)}
const out=dense(offset(cut((await legs(byId.muuga,byId.juri))[0].points,far),1.75)),home=dense(offset(cut((await legs(byId.juri,byId.muuga))[0].points.toReversed(),far).toReversed(),1.75))
const {browser}=await launch({webgpu:o.webgpu});let bad=0
if(o.shots)mkdirSync(o.shots,{recursive:true})
try{
  const {page,errors,info}=await open(browser,o.url,{size:[1080,640],season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:true,...o.webgpu&&{renderer:'own'}},'veok')
  console.log(info.renderer)
  await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.w.wanted=0;g.p.input=Math.round(g.net.clock())},200)})
  await why(page)
  const down=new Set(),key=async(k,on)=>{if(on===down.has(k))return;on?down.add(k):down.delete(k);await page.keyboard[on?'down':'up'](k)}
  const see=()=>page.evaluate(()=>{
    const q=g.p,s=Math.sin(q.a),c=Math.cos(q.a);let ahead=99,who=''
    for(const t of g.town.tiles.values())for(const v of t.cars){const a=v.actor.position,dx=a.x-q.x,dz=a.z-q.z,f=-dx*s-dz*c,r=dx*c-dz*s,d=v.actor.rotation.y-q.a,l=/Rig|Timber|Truck/.test(v.type)?4:2.4,on=Math.abs(Math.cos(d))*l+Math.abs(Math.sin(d))
      if(!v.stolen&&a.y>-50&&f>0&&f<45&&Math.abs(r)<(Math.cos(d)<-.3?1.4:2.2)&&Math.abs(a.y-q.y)<3&&f-on-4<ahead){ahead=f-on-4;who=[v.type,v.id,'turned '+d.toFixed(1),'right '+r.toFixed(1),(v.speed||0).toFixed(1)+' m/s'].join(' ')}}
    for(const t of test.trucks.list){if(t.mine)continue;for(const b of t.pieces){const dx=b.x-q.x,dz=b.z-q.z,f=-dx*s-dz*c,r=dx*c-dz*s;if(f>0&&f<45&&Math.abs(r)<2.3&&f-6.4<ahead){ahead=f-6.4;who='trailer of '+t.id}}}
    return {ahead,who,x:q.x,z:q.z,a:q.a,speed:q.speed||0,ride:q.ride,v:{speed:q.speed||0}}
  })
  for(let n=0;n<+o.times*2;n++){
    const line=n%2?home:out,[a,b]=[line[0],line[4]],yaw=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))
    await page.evaluate(([x,z])=>debug.teleport(x,z),a);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:150000,polling:300})
    await page.evaluate(([x,z,a,ride])=>{Object.assign(g.p,{ride,color:0x2f6db3,x,z,a,speed:0,y:g.floor(x,z,g.p.y+2)+.1})},[...a,yaw,o.ride]);await sleep(4000)
    const s={},t0=Date.now();let still=0,most=0,where='',was=Date.now(),i=0,v,shot=0,end='did not get there'
    while(Date.now()-t0<700000){
      v=await see();const now=Date.now(),dt=(now-was)/1000;was=now
      const c=along(line,v,s,{top:Math.min(12,Math.sqrt(3*Math.max(0,v.ahead-2.5)))})
      if(c.left<4){end='';break}
      if(Math.abs(v.speed)<.3){still+=dt;if(still>most){most=still;where=`${v.x.toFixed(0)},${v.z.toFixed(0)} ${v.who}`}
        if(o.shots&&shot<3&&still>12*(shot+1)){if(shot===0)console.log(n,JSON.stringify(v),'keys',[...down].join());if(shot===2)console.log((await page.evaluate(([x,z])=>__round(x,z,45),[v.x,v.z])).map(q=>JSON.stringify(q)).join('\n'));await page.screenshot({path:`${o.shots}/seisab-${n}-${shot++}.jpg`,type:'jpeg',quality:85})}
        if(still>300){end='stood for good';break}}
      else still=0
      i=(i+1)%6;await key('KeyW',c.gas>0);await key('KeyS',c.gas<0);const w=Math.abs(c.wheel)>.06&&i/6<Math.abs(c.wheel)*1.3?Math.sign(c.wheel):0;await key('KeyA',w>0);await key('KeyD',w<0)
      await sleep(30)
    }
    for(const k of [...down])await key(k,false)
    if(end||most>+o.most)bad++
    console.log(n%2?'back':'out ',((Date.now()-t0)/1000).toFixed(0)+' s','stood at most '+most.toFixed(0)+' s',where,end&&'VIGA '+end+' '+[v.x,v.z].map(Math.round))
  }
  if(errors.length)console.log('page errors',errors.slice(0,4))
}finally{await browser.close()}
console.log(bad?'VIGA '+bad:'KORRAS');process.exit(bad?1:0)
