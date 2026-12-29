// B2067: over the sunken square at Vabaduse väljak and through the underpass with real keys: on foot, running and on wheels,
// down the broad steps, the ramp and the deep concrete steps, through the passage to both ways up and back, with the feet
// and the camera held against the shapes every frame; a second player's page has to see the first at the same height;
// the walkers and the traffic above and below are watched meanwhile. Needs a DEBUG=1 server.
//   node dev/vabaduse-check.mjs --url http://127.0.0.1:8252 [--shots dir] [--size 390x844] [--only foot,run,Bolt,Bike,Skate,Car,passage,jump,two,people,column,climbers,pairs]
// B2078: column: the Victory Column's side: up and down both stairs on foot and running, through the ditch under the wide
// one, the same heights on a second page; climbers: the walkers on both stairs.
// B2173: pairs: for 75 s nobody who walks beside another goes more than 0.2 m across their way in one picture, once they have been in it for 0.3 s (who comes into it is first drawn where they rested).
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},only:{type:'string'},size:{type:'string',default:'960x600'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),does=k=>!o.only||o.only.split(',').includes(k)
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
async function join(name,size){
  const {page}=await open(browser,o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},name)
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,200))})
  await page.evaluate(async name=>{
    window.g=await import('./game.js');window.R=await import('./vabaduse-rules.js');g.p.name=name
    setInterval(()=>{if(window.__cut?.active())window.__cut.stop('test');g.p.input=g.net.now()},200)
    // Steers towards each place of the way in turn; the keys do the walking. Kept every frame: time, place, feet, floor,
    // in the air, the camera, and what is wrong with it.
    window.follow=way=>{window.way=way.map(q=>[...q]);window.track=[];window.best=Infinity;window.still=0
      const step=()=>{if(!window.way)return;const {p}=g;if(way.length&&window.way.length){
        const [x,z]=window.way[0],d=Math.hypot(p.x-x,p.z-z);if(d<(p.ride?1.8:.6)){window.way.shift();window.best=Infinity;window.still=0}
        else{if(d<window.best-.05){window.best=d;window.still=performance.now()}else window.still||=performance.now();const want=Math.atan2(p.x-x,p.z-z);if(p.ride){let da=want-p.a;da=Math.atan2(Math.sin(da),Math.cos(da));p.a+=Math.max(-.07,Math.min(.07,da))}else p.a=want}}
        if(p.ride&&p.speed>window.fast)p.speed=window.fast
        const c=g.camera.position,over=R.headroom(p.x,p.z,p.y),floor=g.floor(p.x,p.z,p.y),in1=R.below(c.x,c.z,c.y),roof=in1?R.found.ceiling-R.datum:Infinity,land=g.town.height(c.x,c.z,p.y+1)
        let wrong=''
        if(over<Infinity&&c.y>over+.05&&!R.look(c.x,c.z))wrong='above the ceiling'
        else if(c.y<land-.05)wrong='under the ground'
        else if(in1&&c.y>roof-.05)wrong='in the ceiling'
        else if(over<Infinity&&!R.look(c.x,c.z))wrong='behind the wall'
        track.push([performance.now(),p.x,p.z,p.y,floor,g.G.grounded===false||g.G.air>0?1:0,wrong,c.x,c.y,c.z,p.y+(g.G.actors.get('me')?.body?.position.y||0)]);requestAnimationFrame(step)};step()}
  },name)
  return page
}
const size=o.size.split('x').map(Number),a=await join('Mari',size)
const picture=async(name,page=a)=>{if(o.shots)await page.screenshot({path:`${o.shots}/${name}.jpg`,type:'jpeg',quality:92})}
async function put(x,z,ride='',y=null,page=a){
  await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:150000,polling:300})
  await page.evaluate(([x,z,ride,y])=>{const {p,G,floor}=g;p.ride='';Object.assign(p,{x,z,y:floor(x,z,y??undefined)+.09,speed:0});G.vy=G.kick=0;p.ride=ride;if(ride){G.rideId='check';p.power=1;if(ride==='Bolt')p.charge=1}},[x,z,ride,y]);await sleep(400)
}
async function go(name,way,{keys=['KeyW'],ride='',fast=5,seconds=90,y=null,shot=null,most=.3,behind=3,during=null}={}){
  await put(...way[0],ride,y)
  await a.evaluate(([way,fast])=>{window.fast=fast;follow(way)},[way,fast]);for(const k of keys)await a.keyboard.down(k)
  const end=Date.now()+seconds*1000;let left=9,stuck=false,n=0
  while(Date.now()<end){await sleep(120);const s=await a.evaluate(()=>[way.length,way.length&&still?performance.now()-still:0,g.G.keys.size]);left=s[0];if(!left)break
    if(!s[2]){for(const k of keys)await a.keyboard.up(k);for(const k of keys)await a.keyboard.down(k);await a.evaluate(()=>{window.still=performance.now()});continue}
    if(during)await during()
    if(s[1]>4000){stuck=true;break}
    if(shot&&++n%8===0)await picture(shot+'-'+n/8)}
  for(const k of keys)await a.keyboard.up(k)
  const {t,at,rode,near}=await a.evaluate(async()=>{const t=track;window.way=null;const S=await import('./shapes.js'),{p,G}=g;return {t,at:[p.x,p.z,p.y+R.datum].map(n=>+n.toFixed(2)),rode:p.ride,near:G.walls.filter(b=>b.h>p.y+.32&&S.inside(b,p.x,p.z,.7)).map(b=>[b.x,b.z,b.w,b.d,b.h,b.base].map(n=>+n?.toFixed(1)))}})
  // Jitter: the feet go up and down against the way they were going, more than a centimetre, with no steps to blame.
  let turns=0,jump=0,dir=0,body=0;const wrong={}
  for(let i=1;i<t.length;i++){const d=t[i][3]-t[i-1][3];jump=Math.max(jump,Math.abs(d));if(t[i][0]-t[i-1][0]<40)body=Math.max(body,Math.abs(t[i][10]-t[i-1][10]));if(Math.abs(d)>.012){const s=Math.sign(d);if(dir&&s!==dir)turns++;dir=s}if(t[i][6])(wrong[t[i][6]]??=[]).push(t[i])}
  const off=t.filter(q=>!q[5]).map(q=>q[3]-q[4]),hop=Math.max(...t.map(q=>q[3]-q[4]))
  say(!left&&!stuck&&rode===ride,`${name}: ${left?'STOPPED at ':'there, '}${at} ${rode||''} ${((t.at(-1)[0]-t[0][0])/1000).toFixed(0)} s, ${t.length} frames, feet ${Math.min(...off).toFixed(2)}..${Math.max(...off).toFixed(2)} m over the floor, ${hop>.35?'highest hop '+hop.toFixed(2)+' m, ':''}most in one frame ${jump.toFixed(2)} m, the figure drawn ${body.toFixed(2)} m, ${turns} turns up/down`)
  if(left)console.log('     beside it: '+JSON.stringify(near))
  if(jump>most){const i=t.findIndex((q,i)=>i&&Math.abs(q[3]-t[i-1][3])===jump);say(false,name+': a jolt of '+jump.toFixed(2)+' m at '+[t[i-1],t[i]].map(q=>q.slice(1,5).map(n=>n.toFixed(2))).join(' -> '))}
  for(const [k,l] of Object.entries(wrong))say(l.length<behind,`${name}: the camera ${k} in ${l.length} frames, first at feet ${l[0].slice(1,4).map(n=>n.toFixed(2))}, camera ${l[0].slice(7).map(n=>n.toFixed(2))}`)
  return !left
}
const steps=[[552,541],[550,556],[548,571]],ramp=[[585.5,531.5],[581.5,533.6],[554.5,567.4],[550,571.5]],deep=[[573,537.5],[572,545],[570,572]]
const c=[[548,571.5],[547.6,575.1],[546.4,578.9],[542.26,583.04],[538.19,587.58],[520.45,607.48]],south=[...c,[518.6,643.5],[518.6,651.2],[523.6,651.2],[525.6,651.2]],park=[...c,[511.24,605.71],[501.2,611],[498,612.6]]
try{
  if(does('foot')){await go('down the broad steps',steps,{shot:'steps'});await go('up the broad steps',steps.toReversed());await go('down the ramp',ramp);await go('up the ramp',ramp.toReversed())
    await go('down the deep steps',deep);await go('up the deep steps',deep.toReversed(),{shot:'deep'});await go('along a deep step onto the ramp',[[583.6,557],[571,559.5],[562,561]])}
  if(does('run')){await go('ran down the broad steps',steps,{keys:['KeyW','ShiftLeft'],most:.4});await go('ran up the broad steps',steps.toReversed(),{keys:['KeyW','ShiftLeft'],most:.4})}
  if(does('passage')){
    await go('through to Roosikrantsi',south,{shot:'south'});await go('and back',south.toReversed(),{shot:'back'})
    await go('through to the park',park,{shot:'park'});await go('and back from the park',park.toReversed(),{shot:'parkback'})}
  for(const ride of ['Bolt','Bike','Skate','Car'])if(does(ride)){
    await go(ride+' down the broad steps',steps,{ride,most:.5});await go(ride+' down the ramp',ramp,{ride});await go(ride+' up the ramp',ramp.toReversed(),{ride})
    await go(ride+' down the deep steps',deep,{ride,most:.5,shot:ride==='Bolt'?'hop':null})
    if(ride==='Bolt')await go('Bolt down the deep steps at 25 km/h',deep,{ride,fast:7,most:.6})
    if(ride==='Bolt')await go('Bolt through the passage to Roosikrantsi',south,{ride})}
  if(does('jump')){
    await put(530,597,'',-9);const over=await a.evaluate(()=>R.headroom(g.p.x,g.p.z,g.p.y)-g.p.y);let top=0
    await a.keyboard.down('KeyW');await a.keyboard.down('Space')
    for(let k=0;k<40;k++){await sleep(60);top=Math.max(top,await a.evaluate(()=>g.p.y+1.8-(R.look(g.p.x,g.p.z)?R.found.ceiling-R.datum:99)))}
    await a.keyboard.up('Space');await a.keyboard.up('KeyW')
    const y=await a.evaluate(()=>[g.p.x,g.p.y+R.datum,g.p.z,R.below(g.p.x,g.p.z,g.p.y)])
    say(over>2&&top<.05&&y[3],`jumping and climbing in the passage: the head ${(-top).toFixed(2)} m under the ceiling at the most, still in it at ${y.slice(0,3).map(n=>n.toFixed(1))}`)
    await a.evaluate(()=>{const [x,z]=[530,597];Object.assign(g.p,{x,z,y:g.town.height(x,z)+.09})});await sleep(600)
    const s=await a.evaluate(()=>[g.p.y,g.town.height(g.p.x,g.p.z),g.p.x,g.p.z]);say(Math.abs(s[0]-s[1])<.2,'on the street over the passage one stands on the street: '+s.map(n=>n.toFixed(2)))}
  if(does('two')){
    const b=await join('Jüri',[640,400]);await put(545,568,'',null,b)
    const id=await a.evaluate(()=>g.net.id),off=[]
    const watch=async()=>{const [me,he]=await Promise.all([a.evaluate(()=>[g.p.x,g.p.z,g.p.y]),b.evaluate(id=>{const q=g.playerOf?.(id)??g.net.players?.get?.(id);const o=g.G.actors.get(id);return q?[q.x,q.z,q.y,o?.position.y??NaN,R.look(q.x,q.z)?R.found.tread-R.datum:NaN]:null},id)]);if(he)off.push([Math.hypot(me[0]-he[0],me[1]-he[1]),me[2]-he[2],he[3]-he[2],...me])}
    await go('watched down the steps and through',[...steps,...south.slice(1)],{during:watch});await picture('two',b)
    const far=off.map(q=>Math.abs(q[1])).sort((x,y)=>x-y)
    say(off.length>20&&far[Math.floor(far.length*.95)]<.25,`the other player's page had them at the same height ${off.length} times: 95 % within ${far[Math.floor(far.length*.95)]?.toFixed(2)} m (they move on meanwhile), drawn ${Math.min(...off.map(q=>q[2])).toFixed(2)}..${Math.max(...off.map(q=>q[2])).toFixed(2)} m from it`)
    const h=await Promise.all([a,b].map(p=>p.evaluate(()=>{const o=[];for(let x=499;x<588;x+=1.7)for(let z=534;z<655;z+=1.7)for(const y of [undefined,-1.2,.6])o.push(+g.town.height(x,z,y).toFixed(4));return o})))
    say(h[0].length===h[1].length&&h[0].every((v,i)=>v===h[1][i]),`both pages have the same ground at ${h[0].length} asked heights`);await b.close()}
  if(does('people')){
    await put(545,569);await a.evaluate(()=>{const last=new Map(),s=window.seen={below:new Set(),pit:new Set(),jolt:0,off:0,sunk:0,cars:0,over:new Set(),deep:0,n:0,worst:null}
      const look=()=>{if(!window.seen)return;s.n++
        for(const t of g.town.tiles.values()){for(const w of t.walkers){const q=w.actor.position;if(q.y<-50||!R.look(q.x,q.z)){last.delete(w);continue}
          const y=q.y-.08,f=g.town.height(q.x,q.z,y+.3);if(R.found.open)s.pit.add(w.id);else if(R.below(q.x,q.z,q.y))s.below.add(w.id)
          const d=Math.abs(y-f);if(d>s.off){s.off=d;s.worst=[w.id,q.x,q.y,q.z,f]}const l=last.get(w);if(l){const m=Math.hypot(q.x-l[0],q.z-l[2]),j=Math.abs(q.y-l[1]);if(m<.5){if(w.actor.userData.unseen===true)s.hidden=Math.max(s.hidden||0,j);else if(j>s.jolt)s.jolt=j}}last.set(w,[q.x,q.y,q.z])}
        for(const c of t.cars){const q=c.actor.position;if(q.y<-50||!R.look(q.x,q.z)||R.found.open)continue;s.over.add(c.id);const l=g.town.height(q.x,q.z);if(q.y<l-.4)s.deep++
          const k=last.get(c);if(k&&Math.hypot(q.x-k[0],q.z-k[2])<1.5)s.cars=Math.max(s.cars,Math.abs(q.y-k[1]));last.set(c,[q.x,q.y,q.z])}}
        requestAnimationFrame(look)};look()})
    for(let k=0;k<9;k++){await sleep(5000);if(k%3===2)await picture('people-'+k)}
    const s=await a.evaluate(()=>{const s=seen;window.seen=null;return {...s,below:s.below.size,pit:s.pit.size,over:s.over.size}})
    say(s.below>0&&s.pit>0&&s.off<.35&&s.jolt<.3,`45 s of walkers: ${s.pit} on the steps, ${s.below} in the passage, at most ${s.off.toFixed(2)} m off the floor, ${s.jolt.toFixed(2)} m in one frame (${(s.hidden||0).toFixed(2)} m for one out of the picture, who is moved seldom) ${s.off>.2?JSON.stringify(s.worst):''}`)
    say(s.over>0&&!s.deep&&s.cars<.15,`traffic over the passage: ${s.over} vehicles, ${s.deep} frames under the street, at most ${s.cars.toFixed(2)} m up or down in one frame`)}
  if(does('column')){
    const wide=[[531,497.5],[526.6,496.2],[519,493.7],[514,492]],old=[[531,470.2],[528.3,469.7],[501,471.5],[499,471.6]],under=[[531.5,474.7],[528,474.7],[525.8,474.7],[525.7,476.1],[527.7,476.3],[527.2,478.6],[525.5,481],[524.8,488],[520.5,502.5],[519,508]]
    await go('up the wide stair',wide,{shot:'wide'});await go('down the wide stair',wide.toReversed());await go('ran up the wide stair',wide,{keys:['KeyW','ShiftLeft']});await go('ran down it',wide.toReversed(),{keys:['KeyW','ShiftLeft'],most:.4})
    await go('up the old stair',old,{shot:'old'});await go('down the old stair',old.toReversed());await go('ran down the old stair',old.toReversed(),{keys:['KeyW','ShiftLeft'],most:.4})
    await go('down by the museum and under the wide stair',under,{shot:'under',behind:5}/* the narrow turn at the museum's door */);await go('and out again',under.toReversed())
    const b=await join('Jüri',[640,400]);await put(531,490,'',null,b)
    const h=await Promise.all([a,b].map(p=>p.evaluate(()=>{const o=[];for(let x=498;x<531;x+=.9)for(let z=466;z<531;z+=.9)for(const y of [undefined,-.3,6])o.push(+g.town.height(x,z,y).toFixed(4));return o})))
    say(h[0].every((v,i)=>v===h[1][i]),`both pages have the same ground at ${h[0].length} asked heights by the column`);await b.close()}
  if(does('climbers')){
    await go('to where one sees both stairs',[[536,492],[529.6,480]]);await a.evaluate(()=>{const last=new Map(),s=window.seen={on:new Set(),seen:new Set(),jolt:0,off:0,n:0,worst:null,log:[]}
      const look=()=>{if(!window.seen)return;s.n++;for(const t of g.town.tiles.values())for(const w of t.walkers){const q=w.actor.position;if(q.y<-50||R.look(q.x,q.z)!==3){last.delete(w);continue}
        const f=g.town.height(q.x,q.z,q.y+.3),d=Math.abs(q.y-.08-f);const was=last.get(w);if(was&&Math.hypot(q.x-was[0],q.z-was[2])>=.4){s.hops=(s.hops||0)+1;w.hopped=performance.now()} // a slow picture, or one out of the picture who is moved seldom: their feet are judged once they stand again
        s.on.add(w.id);if(s.log)s.log.push([w.id,performance.now(),q.x,q.y,q.z,f,w.actor.userData.unseen===true]);if(w.actor.userData.unseen===true)s.hidden=Math.max(s.hidden||0,d);else if(!(performance.now()-w.hopped<700)){s.seen.add(w.id);if(d>s.off){s.off=d;s.worst=[q.x,q.y,q.z,f]}}
        const l=last.get(w);if(l&&performance.now()-l[3]<40&&w.actor.userData.unseen!==true&&Math.hypot(q.x-l[0],q.z-l[2])<.4){const up=Math.abs(q.y-l[1]);s.jolt=Math.max(s.jolt,up);s.all=(s.all||0)+1;if(up>.06)s.hard=(s.hard||0)+1}last.set(w,[q.x,q.y,q.z,performance.now()])}
        requestAnimationFrame(look)};look()})
    // Few go there at a time: until three have been seen on them, for three minutes at the most.
    let long=0;for(let k=0;k<36;k++){await sleep(5000);long+=5;if(k%4===3)await picture('climbers-'+k);if(k>7&&await a.evaluate(()=>seen.seen.size)>=3)break}
    const s=await a.evaluate(()=>{const s=seen;window.seen=null;return {...s,on:s.on.size,seen:s.seen.size}});if(process.env.WALK_LOG)(await import('node:fs')).writeFileSync(process.env.WALK_LOG,JSON.stringify(s.log))
    say(s.seen>0&&s.off<.35&&s.jolt<.25&&(s.hard||0)<s.all/100,`${long} s of walkers on the two stairs: ${s.on}, ${s.seen} of them in the picture, at most ${s.off.toFixed(2)} m off the treads' line (${(s.hidden||0).toFixed(2)} m out of the picture), ${s.jolt.toFixed(2)} m in one frame, more than 0.06 in ${s.hard||0} of ${s.all}, ${s.hops||0} hops aside ${JSON.stringify(s.worst?.map(v=>+v.toFixed(1)))}`)}
  if(does('pairs')){
    await put(545,560);await a.evaluate(()=>{const last=new Map(),s=window.seen={ids:new Set(),n:0,most:0,jumps:[],from:performance.now()}
      const look=()=>{if(!window.seen)return;const at=performance.now(),time=g.net.now()/1000
        for(const t of g.town.tiles.values())for(const w of t.walkers){const q=w.actor.position;if(!w.mate||w.talking||w.still!=null||q.y<-50||w.actor.userData.unseen!==false){last.delete(w);continue}
          const l=last.get(w),c=w.route(time),h=c.heading,L=w.mate.actor.position;if(l&&at-l[2]<60){s.n++;s.ids.add(w.id);const d=Math.abs((q.x-l[0])*Math.cos(h)-(q.z-l[1])*Math.sin(h));if(d>.2&&at-l[8]<=300)s.fresh=(s.fresh||0)+1;else{s.most=Math.max(s.most,d);if(d>.2)s.jumps.push([w.id,d,Math.hypot(q.x-g.p.x,q.z-g.p.z),(at-l[8])/1000,(at-s.from)/1000,Math.hypot(c.x-l[3],c.z-l[4]),w.lag()-l[5],Math.hypot(l[0]-l[6],l[1]-l[7]),Math.hypot(q.x-L.x,q.z-L.z)].map(v=>+v.toFixed?.(2)||v))}}
          last.set(w,[q.x,q.z,at,c.x,c.z,w.lag(),L.x,L.z,l&&at-l[2]<60?l[8]:at])}
        requestAnimationFrame(look)};look()})
    await sleep(75000)
    const s=await a.evaluate(()=>{const s=seen;window.seen=null;return {...s,ids:s.ids.size}})
    say(s.n>500&&!s.jumps.length,`75 s of ${s.ids} who walk beside another, ${s.n} times looked at: at most ${s.most.toFixed(2)} m aside in one picture, ${s.jumps.length} too far (${s.fresh||0} who had just come into it; who, how far, metres away, s in the picture, after s, how far the way went, held back more, from who leads before and after) ${JSON.stringify(s.jumps.slice(0,6))}`)}
  say(!errors.length,'errors: '+([...new Set(errors)].slice(0,5).join(' | ')||'none'))
}finally{await browser.close()}
console.log(bad.length?'VIGU '+bad.length:'KORRAS');process.exitCode=bad.length?1:0
