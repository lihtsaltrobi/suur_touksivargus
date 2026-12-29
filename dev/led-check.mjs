// B2202: the LED posts of Vabaduse väljak: two players see the same colours at the same moment, one who asks for less motion sees them
// stand still, by day they are not drawn. --film out.mp4 (needs ffmpeg) films the waves in their own speed: blue-white to mixed colours, into the Ukrainian
// flag, and the Estonian one. Needs a DEBUG=1 server.
//   node dev/led-check.mjs --url http://127.0.0.1:9100 [--film out.mp4] [--cam x,y,z,yaw,pitch]
import {parseArgs} from 'node:util'
import {spawn} from 'node:child_process'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},film:{type:'string'},cam:{type:'string',default:'541,5.4,520,-1.45,-.10'}}})
const {browser}=await launch(),bad=[],errors=[],say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)},sleep=ms=>new Promise(r=>setTimeout(r,ms))
const [x,y,z,yaw,pitch]=o.cam.split(',').map(Number)
const look=async(name,time)=>{ // the player stands behind the camera of the film
  const {page}=await open(browser,o.url,{size:o.film?[1280,720]:[640,400],season:'winter',time,weather:'clear','no-freeze':true,hud:false},name)
  page.on('pageerror',e=>errors.push(e.message))
  await page.evaluate(([x,z])=>debug.teleport(x,z),[x-6,z+4]);await page.waitForFunction(()=>debug.ready()&&!test.loading.active,null,{timeout:150000,polling:300});return page
}
const read=page=>page.evaluate(async()=>{const g=await import('./game.js');await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {t:g.net.now()/1000,mix:test.led.mix,turn:test.led.turn,drawn:!!test.led.mesh?.visible}})
try{
  const a=await look('Mari','22:30')
  await a.waitForFunction(()=>test.led.mesh,null,{timeout:20000})
  if(o.film){
    await a.evaluate(async v=>{const g=await import('./game.js');g.onFrame(1e6,()=>{g.camera.position.set(v[0],v[1],v[2]);g.camera.rotation.set(v[4],v[3],0,'YXZ');g.camera.fov=55;g.camera.updateProjectionMatrix();g.camera.updateMatrixWorld()})},[x,y,z,yaw,-pitch])
    const fps=20,ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','24','-movflags','+faststart',o.film],{stdio:['pipe','inherit','inherit']})
    for(const [kind,from,to] of [['',70,90],['',192,208],['estonia',16,24]])for(let k=0;k<(to-from)*fps;k++){
      await a.evaluate(([kind,t])=>{test.led.show(kind);test.led.at(t);return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},[kind,from+k/fps])
      ff.stdin.write(await a.screenshot({type:'jpeg',quality:92}))
    }
    ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('film '+o.film)
  }else{
    const b=await look('Jaan','22:30'),far=(p,q,round)=>{const d=Math.abs(p-q)%round;return Math.min(d,round-d)}
    let most=0;for(let i=0;i<6;i++){
      const [p,q]=await Promise.all([read(a),read(b)]),d=p.t-q.t;most=Math.max(most,far(p.turn[0]-d*Math.PI/4,q.turn[0],Math.PI*2),...p.mix.map((v,k)=>Math.abs(v-q.mix[k])-.3*Math.abs(d)));await sleep(700)
    }
    say(most<.35,`two players see the same: ${most.toFixed(2)} of a turn's 6.28 apart at most, by the server's clock`)
    const p=await read(b);await sleep(1500);const q=await read(b);say(p.drawn&&p.turn[0]!==q.turn[0],'the wave moves')
    await b.emulateMedia({reducedMotion:'reduce'});await sleep(300);const r=await read(b);await sleep(1500);const s=await read(b)
    say(!r.turn[0]&&!s.turn[0]&&r.mix.join()===s.mix.join()&&Math.max(...r.mix)===1,'less motion: it stands still, mix '+r.mix)
    await a.close();await b.close();const c=await look('Mats','13:00');await sleep(1500);say(!(await read(c)).drawn,'by day nothing of it is drawn')
  }
  say(!errors.length,'no errors on the page '+errors.slice(0,3).join(' | '))
}finally{await browser.close()}
console.log(bad.length?bad.length+' BAD':'KORRAS');process.exit(bad.length?1:0)
