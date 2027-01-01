// B2276: an island's work played for real by dev/ferry-check.mjs --then id,id: from the harbour along the roads at the wheel, on foot to who
// asks, and the work itself with the keys or the controller, no jump anywhere.
import {along,dense} from './haul-pilot.mjs'
import {way,rightOf,long,entry} from './road-way.mjs'
import {byId} from '../public/island-work-rules.js'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
// The corners of a road's line rounded over some metres, as one drives them; its ends stay. A point each two metres.
const rounded=(l,n=4)=>{for(let k=0;k<2;k++)l=l.map((q,i)=>{const m=Math.min(n,i,l.length-1-i);let x=0,z=0;for(let j=i-m;j<=i+m;j++){x+=l[j][0];z+=l[j][1]}return [x/(2*m+1),z/(2*m+1)]});return l}
// c: {page, h (the hand), see, until, say, pic, pad} of ferry-check.
export async function play(c,id){
  const {page,h,see,until,say,pic,pad}=c,w=byId[id],far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  const islands=()=>page.evaluate(()=>{const i=test.islands,r=i.run;return {id:r?.w.id||'',n:r?.n||0,held:!!r?.held,aboard:!!r?.aboard,left:r?.left||0,to:r&&{x:i.target().x,z:i.target().z},money:g.stats.money,hitch:g.p.hitch||null,at:Object.fromEntries([...i.here].map(([k,o])=>[k,{x:o.g.position.x,z:o.g.position.z}]))}})
  // What is on the road ahead, in metres, and how fast it goes: cars, people and animals of the page.
  const ahead=()=>page.evaluate(()=>{const was=window.__was||=new Map(),now=performance.now();let best=99,v=0,on=false,free=true;const q=g.p,s=Math.sin(q.a),k=Math.cos(q.a);for(const t of g.town.tiles.values())for(const c of t.cars||[]){const o=c.actor?.position;if(!o||c.stolen||Math.hypot(o.x-q.x,o.z-q.z)>80)continue;const w=was.get(c)||was.set(c,{x:o.x,z:o.z,t:now,v:0}).get(c);if(now-w.t>250){w.v=Math.hypot(o.x-w.x,o.z-w.z)/(now-w.t)*1000;w.x=o.x;w.z=o.z;w.t=now}const dx=o.x-q.x,dz=o.z-q.z,f=-dx*s-dz*k,r=dx*k-dz*s;const meets=Math.cos(c.actor.rotation.y-q.a)<-.3;if(f>-4&&f<55&&r<-1.2&&r>-6&&Math.abs(o.y-q.y)<3&&(meets||f<16))free=false;if(f>0&&f<70&&Math.abs(r)<(meets?f<25?2.4:1.5:2)&&Math.abs(o.y-q.y)<3&&f-4.5<best){best=f-4.5;v=w.v;on=meets}}return {d:best,v,on,free}})
  async function ride(to,{top=16,near=12,stop=()=>false}={}){
    let p=await see();const road=await way(p,to,Math.max(1500,far(p,to)*2));if(!road)return 'no road'
    const end=road.at(-1);if(to.r&&Math.hypot(end[0]-to.x,end[1]-to.z)>.5)road.push([to.x,to.z]) // a stop beside the road: off it, as far as needed
    const line=rounded(dense(rightOf(road,1.6))),s={i:0};let still=0,back=0,wait=0,past=0,moved=Date.now(),tries=0,tried={x:0,z:0},n=0,a={d:99,v:0},t=Date.now(),told=t;const most=long(road)/6*1000+120000
    console.log('     '+(long(road)/1000).toFixed(1)+' km to '+(to.name||id))
    // Onto the line where it is nearest.
    {let b=Infinity;for(let i=0;i<Math.min(line.length,40);i++){const d=Math.hypot(line[i][0]-p.x,line[i][1]-p.z);if(d<b){b=d;s.i=i}}}
    while(Date.now()-t<most){
      p=await see();if(!p.ride){await pic('kukkus');await h.rest();return 'fell off at '+p.x.toFixed(0)+','+p.z.toFixed(0)}
      if(/romu/.test(p.prompt)){await pic('romu');await h.rest();return 'a wreck at '+p.x.toFixed(0)+','+p.z.toFixed(0)}
      if(far(p,to)<near||stop(p)){await h.rest();for(let i=0,v;i<90&&Math.abs(v=(await see()).speed)>.4;i++){await h.drive(v>0?-1:1,0);await sleep(35)}await h.rest();return ''}
      if(n++%4===0)a=await ahead()
      // Behind something that stands: round it on the left once nobody comes there, and the next time by the verge; for one that comes, a little back.
      wait=a.d<14&&Math.abs(p.speed)<.5&&a.v<.5?wait+1:0
      if(wait>25&&a.on){wait=0;console.log('     makes room for one that comes at '+p.x.toFixed(0)+','+p.z.toFixed(0));await h.drive(-1,0);await sleep(1900);await h.drive(1,0);await sleep(150);await h.rest();await sleep(3500);a=await ahead();continue}
      // Still there after long: a picture of it, back, and past it whoever comes.
      if(Math.abs(p.speed)>=.5)moved=Date.now();const long=Date.now()-moved>25000;if(long){moved=Date.now();console.log('     stands long: '+JSON.stringify(a));await pic('seisab');await h.drive(-1,0);await sleep(1700);await h.rest();await sleep(400)}
      if(long||wait>45&&a.free){if(far(p,tried)>40){tries=0;back=0;tried={x:p.x,z:p.z}}const aside=[3.5,5.5,-4,7,-6][tries++%5];wait=0;past=Date.now()+9000;console.log('     round what stands on the road at '+p.x.toFixed(0)+','+p.z.toFixed(0)+' · '+a.d.toFixed(1)+' m ahead');await pic('ees');for(let i=s.i+1;i<Math.min(line.length-2,s.i+14);i++){const [x,z]=line[i],[u,v]=line[i+1],l=Math.hypot(u-x,v-z)||1,m=aside*Math.min(1,(i-s.i)/3,(s.i+14-i)/4);line[i]=[x+(v-z)/l*m,z-(u-x)/l*m]}}
      const clear=past>Date.now()?4:a.on?Math.max(0,(a.d-5)*.5):Math.max(0,a.v+(a.d-9)*.5)
      const d=along(line,p,s,{top:Math.min(top,clear),ahead:3.5,grip:2})
      if(d.left<2&&far(p,to)<250){await h.rest();for(let i=0,v;i<90&&Math.abs(v=(await see()).speed)>.4;i++){await h.drive(v>0?-1:1,0);await sleep(35)}await h.rest();return ''}
      // Against something: back a little and on.
      still=Math.abs(p.speed)<.25&&(a.d>14||past>Date.now())?still+1:0
      if(still>45){if(++back>24){await h.rest();return 'stands at '+p.x.toFixed(1)+','+p.z.toFixed(1)}await pic('kinni');console.log('     back a little at '+p.x.toFixed(0)+','+p.z.toFixed(0)+' '+p.line.slice(0,50));await h.drive(-1,back%2?.5:-.5);await sleep(1500);await h.rest();await sleep(300);still=0;continue}
      if(Date.now()-told>60000){told=Date.now();console.log('     '+((told-t)/1000).toFixed(0)+' s, left '+(d.left/1000).toFixed(1)+' km, '+p.speed.toFixed(0)+' m/s at '+p.x.toFixed(0)+','+p.z.toFixed(0))}
      await h.drive(d.gas,d.wheel);await sleep(35)
    }
    await h.rest();return 'time, '+p.x.toFixed(0)+','+p.z.toFixed(0)
  }
  // On foot straight there, round what stands in the way.
  async function foot(to,near=1.6,ms=90000){
    ms=Math.max(ms,far(await see(),to)*700)
    let was=null,still=0,turn=0,side=1
    for(const t=Date.now();Date.now()-t<ms;){
      const p=await see();if(far(p,to)<near){await h.walk(p.a,false);return ''}
      still=was&&far(p,was)<.04?still+1:0;was=p;if(still>6){turn=16;side=-side;still=0
        // Somebody on the street wants to talk: no, thanks.
        if(await page.evaluate(()=>/kõnni eemale/.test(document.body.innerText))){await h.walk(p.a,false);if(pad)await pad.press('B',90,300);else await page.keyboard.press('x',{delay:60});await sleep(500);turn=0}}
      await h.walk(Math.atan2(p.x-to.x,p.z-to.z)+(turn-->0?side*1.35:0),true);await sleep(70)
    }
    const p=await see();await h.walk(p.a,false);return 'stands at '+p.x.toFixed(1)+','+p.z.toFixed(1)
  }
  const prompted=(re,ms=4000)=>until(`${re}.test(document.querySelector('#prompt')?.textContent||'')`,ms)
  const pick=async()=>{await sleep(700);await pic(id+'-jutt');if(pad)await pad.press('A',90,300);else await page.keyboard.press('1',{delay:60});await sleep(600)}
  const off=async()=>{c.parked=await see();for(let i=0;i<4&&(await see()).ride;i++){await h.use();await sleep(1300)}return !(await see()).ride}
  const on=async(type,q)=>{const why=await foot(q,1.5);await prompted(/Istu/.toString(),3000);await pic(id+'-'+type);if(/ratastele/.test((await see()).prompt)){await h.use();await sleep(900)}await h.use();return (await until(`g.p.ride==='${type}'`,5000))?'':why||'no '+type+' · '+(await see()).prompt}

  console.log('---- '+w.island+' · '+w.title)
  // Back to the car from the work before.
  if(!(await see()).ride){for(const q of c.out?.length?[c.out[0],c.out.at(-1)]:[])await foot(q,1.4,60000)
    await foot(c.parked,2.2);await prompted('/Istu|autosse|Sõida/');await h.use();say('back in the car',await until(`!!g.p.ride`,6000),(await see()).prompt)}
  let why=await ride(w.at,{near:14});say('by road to '+w.who,!why,why);await pic(id+'-kohal')
  say('out of the car',await off());await sleep(800);const who=(await islands()).at[id];say(w.who+' stands there',!!who)
  const path=await entry(w.at);for(const q of path.length?[path[0],path[path.length>>1]]:[])await foot(q,1.2,30000)
  c.out=path.reverse();why=await foot(who||w.at,1.9);say('E talks with '+w.who,await prompted(/Räägi/.toString()),why||(await see()).prompt);await h.use();await pick();let q=await islands();say('the work is on',q.id===id,(await see()).line)
  const money=q.money
  if(w.mode==='carry'){
    for(let k=0;k<w.n;k++){why=await foot(w.from,1.8);if(!(await prompted('/'+w.verb+'/')))break;await h.use();await sleep(500);if(k===1)await pic(id+'-kannab');why=await foot(w.to,1.8);if(!(await prompted('/'+w.put+'/')))break;await h.use();await sleep(500)}
  }else if(w.mode==='visit'){
    for(let k=0;k<w.points.length;k++){q=await islands();if(!q.to)break;why=await foot(q.to,1.9,150000);if(!(await prompted('/'+w.verb+'/')))break;await h.use();await sleep(500);if(k===1)await pic(id+'-'+k)}
  }else{
    const type=w.mode==='drive'?'Sidecar':'Bike',spot=await page.evaluate(([t,x,z])=>{let b=null,d=60;for(const s of g.town.tiles.values())for(const r of s.rides)if(r.type===t&&Math.hypot(r.x-x,r.z-z)<d){d=Math.hypot(r.x-x,r.z-z);b={x:r.x,z:r.z}}return b},[type,w.at.x,w.at.z])
    why=spot?await on(type,spot):'none stands there';say('on the '+type,!why,why)
    if(w.mode==='drive'){say('she sits in the boat',await until(`test.islands.run?.aboard&&g.p.hitch?.at===1`,5000),JSON.stringify((await islands()).hitch));await sleep(900);await pic(id+'-korvis')}
    // Thrown off in the traffic: on again, as anybody would; who rode along waits there and gets in once more.
    const go=async(o,tries=5)=>{let why='';for(;tries--;){why=await ride(o,{top:w.mode==='drive'?15:9,near:o.r*(o.r>30?.85:.7)});if(!/^fell/.test(why))return why;console.log('     '+why+' · '+(await see()).line);await sleep(3000);const r=await page.evaluate(t=>{let b=null,d=40;for(const r of g.G.rides)if(r.type===t&&Math.hypot(r.x-g.p.x,r.z-g.p.z)<d){d=Math.hypot(r.x-g.p.x,r.z-g.p.z);b={x:r.x,z:r.z}}return b},type);if(!r)return why;const no=await on(type,r);if(no)return no;if(w.mode==='drive')say('she gets in again',await until(`test.islands.run?.aboard`,6000),(await see()).line)}return why}
    for(let k=0;k<w.points.length;k++){const o=w.points[k];why=await go(o);await until(`!test.islands.run||test.islands.run.n>${k}`,4000);q=await islands();say('at '+o.name,!why&&(q.n>k||!q.id),why||(await see()).line);await pic(id+'-'+(k+1));if(why)break}
  }
  await sleep(700);q=await islands();say('the work is done and paid',!q.id&&q.money>money,why||'€'+(q.money-money)+' '+(await page.evaluate(()=>document.querySelector('#toast')?.innerText||'')));await pic(id+'-valmis')
  return {ride,foot,off,islands}
}
