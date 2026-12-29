// B2258: the places where somebody asks for help (public/helper-places.js) tried in the game. The server must run with DEBUG=1.
//   node dev/helpers-check.mjs --url http://127.0.0.1:9150 [--shots dir]
//        stands ten minutes, the clock moved on half a minute at a time, at Balti jaam, the bus station, three stops and right
//        beside two places: nobody may turn up; and by a place somebody else is there when the player comes back
//   … --people 5 --shots dir         pictures of so many people at places far apart, each where they ask
//   … --rooms rows.json --out rooms.json [--from n] [--to n]      what each place has room for (tools/place-helpers.mjs)
import {parseArgs} from 'node:util'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},people:{type:'string'},rooms:{type:'string'},out:{type:'string'},from:{type:'string',default:'0'},to:{type:'string',default:'999'},time:{type:'string',default:'13:00'},size:{type:'string',default:'960x600'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),errors=[]
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch(),{page}=await open(browser,o.url,{size:o.size.split('x').map(Number),season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:true},'helpers')
page.on('pageerror',e=>errors.push(String(e).slice(0,300)))
await page.evaluate(async()=>{
  for(const [k,f] of Object.entries({g:'game',R:'favours-rules',S:'shared-people-rules',H:'helper-rules',C:'care-rules',P:'shared-people',Y:'street-room'}))window[k]=await import('./'+f+'.js')
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('helpers');g.p.input=g.net.now()},300)
  // The page's clock, moved on by later ms.
  const now=g.net.now.bind(g.net);window.later=0;g.net.now=()=>now()+later
})
const jump=async(x,z,wait=2200)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:90000,polling:200});await sleep(wait)}
const end=async()=>{if(errors.length)console.log('page errors: '+[...new Set(errors)].join(' | '));await browser.close();process.exit(process.exitCode||(errors.length?1:0))}

if(o.rooms){
  const rows=JSON.parse(readFileSync(o.rooms)),done=existsSync(o.out)?JSON.parse(readFileSync(o.out)):[]
  for(const r of rows.slice(+o.from,+o.to)){
    if(done.some(d=>d[0]===r[0]&&d[1]===r[1]))continue
    try{
      await jump(r[0],r[1],300)
      const got=await page.evaluate(async([x,z,,kinds])=>{
        const q={x,z},cx=Math.floor((x+150)/100),cz=Math.floor((z+150)/100),place=S.seedOf('c'+cx+','+cz);let f=null
        for(let i=0;i<80&&!f;i++){f=test.favours.fieldAt(q,place);if(!f)await new Promise(r=>setTimeout(r,250))}
        if(!f)return null
        const out=[],spots={},plain=Y.roomIn(f.tile),doors=Y.doorsOf(f.tile)
        for(const kind of kinds){
          let good=0
          for(let n=0;n<5;n++){
            const seed=S.seedOf('c:'+cx+','+cz+':'+n)
            if(R.caring.includes(kind)){const own=S.rolls(seed),same=S.dice(place,20);let first=true;if(window.C.place({kind},f.tile.ways,x,z,()=>first?(first=false,same):own(),plain,0,H.stray,doors))good++}
            else{const p=R.planOf(kind,seed,f);if(p){good++;if(kind==='coffee'||kind==='parked')spots[kind]=p.spots.map(s=>[Math.round(s.x),Math.round(s.z)])}}
          }
          if(good>=4)out.push(kind)
        }
        return [out,spots]
      },r)
      done.push([r[0],r[1],r[2],got?got[0]:[],r[4],got?got[1]:{}]);console.log(done.length,r[4],r[2],got?got[0].join(' '):'no tiles')
    }catch(e){console.log('BAD',r.slice(0,3).join(' '),String(e).split('\n')[0])}
    writeFileSync(o.out,JSON.stringify(done))
  }
  await end()
}
const about=()=>page.evaluate(()=>[...test.care.list,...test.favours.list].filter(c=>!c.end).map(c=>({k:c.k,who:c.who,kind:c.kind,x:c.x,z:c.z,d:Math.hypot(c.x-g.p.x,c.z-g.p.z)})))
// Those who are there now, with some minutes left, one place far from the next.
const there=(left=240e3)=>page.evaluate(left=>S.keysNear('c',0,0,1e6,g.net.now()).map(k=>{const {cx,cz,n}=S.parse(k),q=H.placeAt(cx,cz);return {k,i:q.i,x:q.x,z:q.z,theme:q.theme,first:H.troublesAt(q,n)[0],left:S.endOf('c',cx,cz,n)-g.net.now()}}).filter(q=>q.left>left),left)
if(o.people){
  const all=(await there()).filter(q=>Math.hypot(q.x,q.z)<9000),want=+o.people,seen=new Set();let n=0
  for(const q of all.sort((a,b)=>a.i*37%101-b.i*37%101)){
    if(n>=want)break
    if(seen.has(q.first))continue
    await jump(q.x,q.z,3500);const c=(await about())[0]
    if(!c||seen.has(c.kind))continue
    seen.add(c.kind)
    // Three metres off, looked at once the player stands.
    await page.evaluate(c=>{const e=test.favours.cast.get(c.k),d=3.1;debug.teleport(e?e.at.x-e.n.x*d:c.x+d*.7,e?e.at.z-e.n.z*d:c.z+d*.7)},c)
    await sleep(2500);const at=(await about()).find(q=>q.k===c.k);if(!at){console.log('gone:',c.who);continue}
    await page.evaluate(c=>{g.p.a=Math.atan2(g.p.x-c.x,g.p.z-c.z)+.35},at)
    await sleep(1800);await page.screenshot({path:`${o.shots}/inimene-${++n}.jpg`,type:'jpeg',quality:90});console.log(n,q.theme,c.who,c.kind,Math.round(c.x)+','+Math.round(c.z),'at '+at.d.toFixed(1)+' m')
  }
  await end()
}
// Where one waits. Somebody beside whom nobody turns up in ten minutes, and nobody at all at the stops.
const say=(good,text)=>{console.log((good?'ok   ':'BAD  ')+text);if(!good)process.exitCode=1}
const stops=await page.evaluate(async()=>{
  const L=await import('./rail-stops.js'),B=await import('./coach-rules.js'),b=L.stops[0],t=B.terminals[0],d=await (await fetch('/transit')).json(),near=(x,z)=>d.stops.reduce((m,s)=>Math.hypot(s[0]-x,s[1]-z)<Math.hypot(m[0]-x,m[1]-z)?s:m)
  return [['Balti jaam',b.x,b.z],['bussijaam',t.x,t.z],...[[1306,122],[-2300,2500],[4300,-900]].map(([x,z])=>{const s=near(x,z);return ['peatus '+s[2],s[0]+2,s[1]+2]})]
})
const wait=async(minutes=10)=>{const seen=new Map();for(let s=0;s<minutes*2;s++){await page.evaluate(()=>{later+=30e3});await sleep(650);for(const c of await about())seen.set(c.k,c)}return [...seen.values()]}
for(const [name,x,z] of stops){
  await jump(x,z,1500);const seen=await wait(),near=seen.filter(c=>c.d<60)
  say(!near.length,`${name}: ten minutes, ${near.length} people within 60 m, ${seen.length} farther off`)
}
{ // Beside places: whoever is there may go, nobody comes; round the corner and back, and somebody else is there.
  const list=(await there(60e3)).filter(q=>Math.hypot(q.x,q.z)<7000).slice(0,40);let tried=0
  for(const q of list){
    if(tried===2)break
    await jump(q.x+8,q.z,3000);const first=await about();if(!first.length)continue
    tried++;const seen=await wait(24),later_=seen.filter(c=>!first.some(f=>f.k===c.k))
    say(!later_.length,`beside ${first[0].who} (${q.theme}) for 24 minutes: ${later_.length} new people`)
    let next=null,min=0;for(;min<70&&!next;min+=6){next=(await page.evaluate(([x,z])=>S.keysNear('c',x,z,1,g.net.now())[0],[q.x,q.z]))||null;if(next===first[0].k)next=null;if(!next)await page.evaluate(()=>{later+=360e3})}
    await jump(q.x+400,q.z+400,1500);await jump(q.x+8,q.z,3500);const now=await about()
    say(now.length===1&&now[0].who.split(' ').pop()!==first[0].who.split(' ').pop(),`gone and come back later: ${now.map(c=>c.who+' ('+c.kind+')').join(', ')||'nobody'}`)
  }
}
await end()
