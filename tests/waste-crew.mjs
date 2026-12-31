// B2107, B2108: players of paper for the tests of the bin lorry: a server without a page, and a whole round played by the messages of a page.
import assert from 'node:assert/strict'
import * as R from '../public/waste-rules.js'
import * as L from '../public/waste-lorry-rules.js'
import {dealt} from '../public/waste-firm-places.js'
import {wasteKeeper} from '../server/waste.mjs'
import {prygi,wasteTick} from '../server/msg/waste.mjs'
import {moneyStore} from '../server/money.mjs'

// ---- The server, with players of paper.
let ids=0
export function world(path,o={}){
  const w={peers:new Map(),out:[],state:{rev:0,values:{}},leaps:null,waste:wasteKeeper(path,{test:true,random:()=>.123,...o}),money:o.money||moneyStore(':memory:',{})}
  w.room=()=>w.state;w.inRoom=()=>{};w.send=(s,m)=>{w.out.push([s,m])};return w
}
export function player(w,uid,at=1e9){w.money.open(uid,'tab-'+uid+'aaaaaaa',at);const p={id:++ids,uid,name:uid,room:'city',x:0,z:0,y:0,a:0,ride:'',dead:0,speed:0},s={};w.peers.set(s,p);p.say=(m,now)=>prygi.prygi({prygi:m},{s,p,now,c:p.c??={},w});p.s=s;return p}
export const put=(p,x,z)=>{p.x=x;p.z=z;return p}
export const lorry=w=>Object.values(w.state.values).find(v=>v.type==='BinLorry')
export const run=w=>w.waste.all()[0]
export function park(w,x,z,a){Object.assign(lorry(w),{x,z,a,owner:0})}
// A whole round by one or two players, everything solved on the way. Gives the time it ended.
export function play(w,crew,now,{haste=false}={}){
  const tick=()=>{now+=1000;wasteTick(w,now)},wait=n=>{for(let i=0;i<n;i++)tick()}
  const q=dealt(w.waste.view(run(w)));let turn=0
  for(let k=0;k<q.stops.length;k++){
    const s=q.stops[k],home=()=>{for(const p of crew)put(p,s.x+.5,s.z)};park(w,...s.lorry);tick()
    if(s.trouble==='auto'){for(let i=0;i<R.needs.auto;i++){put(crew[0],s.lorry[0]+1.5,s.lorry[1]);tick();crew[0].say({knock:k},now)}assert.equal(run(w).odd[k],2)}
    for(let i=0;i<q.bins.length;i++){
      if(q.bins[i].stop!==k)continue
      const p=crew[turn++%crew.length],b=()=>run(w).bins[i];home();tick()
      if(q.bins[i].trouble){p.say({grab:i},now);assert.equal(b().st,'home','not while '+q.bins[i].trouble)}
      if(q.bins[i].trouble==='kass')p.say({lid:i},now)
      if(q.bins[i].trouble==='kinni')for(let n=0;n<R.needs.kinni;n++){tick();p.say({kick:i},now)}
      p.say({grab:i},now);assert.equal(b().st,'held');if(s.trouble==='naaber'&&q.bins[i].squeak)assert.ok(run(w).odd[k]>0)
      const d=L.dockAt(lorry(w));put(p,d.x+Math.sin(d.a)*-1,d.z-Math.cos(d.a));tick()
      p.say({dock:{x:d.x,z:d.z,a:d.a}},now);assert.equal(b().st,'lift');const load=run(w).load
      p.say({lift:1},now);if(haste)now+=3000
      // By the eye: held while it is slow, let go once it is quick.
      for(let n=0;n<60&&!b().out;n++){now+=150;p.say({lift:haste||run(w).lift.s.v<.36?1:0},now)}
      assert.equal(b().out,1);assert.ok(run(w).load>load||R.rubbish(q.bins[i].kg)<2)
      if(run(w).ask)p.say({odd:'jata'},now)
      if(haste)assert.ok(b().bags>0)
      wait(4);while(b().bags){tick();p.say({bag:i},now)}
      p.say({grab:i},now);home();p.say({drop:{x:s.x,z:s.z,a:0}},now);assert.equal(b().tidy,1)
      if(s.trouble==='naaber'&&q.bins[i].squeak){p.say({oil:i},now);assert.equal(run(w).odd[k],2)}
    }
    if(s.trouble==='jooksja'){assert.equal(run(w).odd[k],1);wait(6);crew[0].say({caught:k},now);assert.equal(run(w).odd[k],2)}
  }
  const e=R.at(R.tip,R.weigh.u,R.weigh.v);park(w,e.x,e.z,e.a);for(const p of crew)put(p,e.x+2,e.z);tick();crew[0].say({weigh:true},now);assert.ok(run(w).kg>50)
  // The tail over the pit: the lorry's front away from the wall.
  const f=R.at(R.tip,R.pit.u,R.pit.v-5);park(w,f.x,f.z,f.a);for(const p of crew)put(p,f.x+2,f.z);tick();assert.ok(R.atPit(lorry(w)));crew[0].say({empty:true},now);assert.ok(run(w).out);crew[0].say({empty:true},now)
  wait(8);return now
}
