// B2198: the sea away from Tallinn in the running game: at each shore, is there water before one, does one swim in it, and do a boat and the big yacht find a
// place? node dev/sea-check.mjs http://127.0.0.1:8572 [folder] [--only name,name]
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {project} from '../public/projection.js'
import {seaThere} from '../server/shore.mjs'
const argv=process.argv.slice(2),k=argv.indexOf('--only'),only=k<0?null:argv.splice(k,2)[1].split(','),[url='http://127.0.0.1:8572',out='.debug/sea']=argv;mkdirSync(out,{recursive:true})
const places=[['parnu',24.4975,58.3735],['haapsalu',23.5290,58.9600],['kuressaare',22.4790,58.2440],['virtsu',23.5110,58.5740],['sorve',22.0560,57.9105],['kihnu',23.9900,58.1450],['narvajoesuu',28.0350,59.4630],['paldiski',24.0600,59.3480],['kardla',22.7500,59.0050]].filter(q=>!only||only.includes(q[0]))
const {browser}=await launch(),bad=[],sleep=ms=>new Promise(r=>setTimeout(r,ms))
const side=await open({newPage:async a=>(await browser.newContext(a)).newPage()},url,{size:[1280,720],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'Meri'),page=side.page||side
page.on('pageerror',e=>console.log('PAGE',e.message.slice(0,200)))
await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())window.__cut.stop('check');g.p.input=g.net.now()},300)})
for(const [name,lon,lat] of places){
  // Dry ground a little way from open water, looking at it.
  const [X,Z]=project([lon,lat]);let spot=null
  for(let r=0;r<1500&&!spot;r+=10)for(let q=0;q<36&&!spot;q++){
    const a=q*Math.PI/18,x=X+Math.sin(a)*r,z=Z+Math.cos(a)*r;if(seaThere(x,z))continue
    for(let n=0;n<24;n++){const b=n*Math.PI/12,s=Math.sin(b),c=Math.cos(b);if(!seaThere(x-s*8,z-c*8)&&[20,40,80,160,300].every(d=>seaThere(x-s*d,z-c*d))){spot={x,z,a:b};break}}
  }
  if(!spot){console.log('✗',name,'no shore');bad.push(name);continue}
  await page.evaluate(({x,z,a})=>{debug.teleport(x,z);g.p.yaw=a},spot)
  await page.waitForFunction(({x,z})=>debug.ready()&&!debug.landing&&!test.loading?.active&&[...test.town.tiles.values()].filter(t=>t.built&&t.grid&&Math.hypot(t.x-x,t.z-z)<430).length>=5,spot,{timeout:120000,polling:300}).catch(()=>console.log('  slow',name))
  await sleep(2500)
  await page.evaluate(({a})=>{g.p.yaw=a;g.p.pitch=-.05},spot);await sleep(700)
  await page.screenshot({path:`${out}/${name}-rand.jpg`,type:'jpeg',quality:85})
  const found=await page.evaluate(({x,z,a})=>{const s=Math.sin(a),c=Math.cos(a),v=q=>q&&{d:Math.round(q.d),x:Math.round(q.x),z:Math.round(q.z)};return {water:[20,60,150].map(d=>g.town.water(x-s*d,z-c*d)),kala:v(test.own.place('kala')),jaht:v(test.own.place('merineitsi'))}},spot)
  // And in: 45 m out.
  await page.evaluate(({x,z,a})=>debug.teleport(x-Math.sin(a)*45,z-Math.cos(a)*45),spot);await sleep(2500)
  const swim=await page.evaluate(()=>({swims:!!g.p.swimming,y:+g.p.y.toFixed(2),fps:Math.round(g.G.fps||0)}))
  await page.screenshot({path:`${out}/${name}-vees.jpg`,type:'jpeg',quality:85})
  const ok=found.water.every(Boolean)&&swim.swims&&found.kala&&found.jaht
  console.log(ok?'✓':'✗',name,JSON.stringify(found),JSON.stringify(swim));if(!ok)bad.push(name)
}
console.log(bad.length?'BAD '+bad.join(' '):'ALL GOOD');await browser.close();process.exit(bad.length?1:0)
