// B2173: of two people who walk together the one beside does not jump aside in a picture, at a bend, a crossing, a narrow place or
// where the way turns back; every page has them in the same place at the same moment, and not in a wall. The real ticks of road-art.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import {world} from './helpers/street-world.mjs'

// Metres aside in one picture; who has been in it for less than FRESH s was first drawn where they rested, and may make up for that.
const MOST=.2,FRESH=.3
const dice=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647
// Two dozen tiles, straight and winding streets, every other with posts and houses that leave no room for two here and there.
const places=Array.from({length:24},(_,k)=>[300+k%6*150,150*Math.floor(k/6)-150,[0,4,9][k%3]])
const wall=(x,z)=>{const u=((x+z*.7)%31+31)%31,v=((z-x*.4)%23+23)%23;return u<1.2&&v<9}
const make=(k,o)=>world({at:places[k].slice(0,2),bend:places[k][2],hit:k%2?wall:undefined,...o})
// The player walks along the street and turns about: who is behind them is out of the picture.
const looker=(k,turn)=>(W,me)=>{
  const [X,Z]=places[k],a=W.time/turn;me.x=X+Math.sin(W.time/40)*70;me.z=Z-14
  for(const w of W.t.walkers){const q=w.actor.position,dx=q.x-me.x,dz=q.z-me.z,d=Math.hypot(dx,dz);w.actor.userData.unseen=d>3&&(dx*Math.sin(a)+dz*Math.cos(a))/d<.6}
}
// The most anybody goes across their way in a picture beyond what the picture before showed them do, of those who were in it before too.
function watch(W,secs){
  const out={mates:0,pictures:0,most:0,lead:0,bad:[],turns:0,inWall:0},was=new Map(),end=W.time+secs
  W.each=()=>{for(const w of W.t.walkers){
    const q=w.actor.position;if(q.y<-50||w.actor.userData.unseen){was.delete(w);continue}
    const l=was.get(w),c=w.route(W.time)
    if(l&&W.time-l.from>FRESH){
      const across=Math.abs((q.x-l.x)*Math.cos(c.heading)-(q.z-l.z)*Math.sin(c.heading))
      if(w.mate){
        out.pictures++;out.most=Math.max(out.most,across);if(Math.cos(c.heading-l.h)<-.5)out.turns++
        if(across>MOST)out.bad.push([w.id,W.time.toFixed(2),across.toFixed(2)].join(' '))
      }else out.lead=Math.max(out.lead,across)
    }
    was.set(w,{from:l?l.from:W.time,x:q.x,z:q.z,h:c.heading})
  }}
  while(W.time<end)W.step()
  W.each=null;out.mates=W.t.walkers.filter(w=>w.mate).length
  return out
}
const seen=W=>{for(const w of W.t.walkers)w.actor.userData.unseen=false}
for(const [name,open] of [['each decides in every picture',k=>make(k,{look:seen,deal:false})],
  ['dealt between the pictures',k=>{const r=dice(k+7);return make(k,{gaps:()=>.012+.036*r()*r(),look:looker(k,9)})}]])
  test('pairs of two dozen tiles walk two minutes and nobody jumps aside: '+name,()=>{
    let mates=0,pictures=0,turns=0,most=0,lead=0;const bad=[]
    for(let k=0;k<places.length;k++){const W=open(k);W.step(200);const r=watch(W,120);mates+=r.mates;pictures+=r.pictures;turns+=r.turns;most=Math.max(most,r.most);lead=Math.max(lead,r.lead);bad.push(...r.bad.map(b=>k+': '+b))}
    const say=JSON.stringify({mates,pictures,turns,most,lead,n:bad.length,bad:bad.slice(0,12)});if(process.env.SAY)console.log(name,say)
    assert.deepEqual(bad,[],say);assert.ok(mates>=25&&pictures>10000&&turns>5,say)
    if(name.startsWith('each'))assert.ok(lead<MOST,'nor does who leads: '+say) // B2136: past the turn of the way too, while stepping round somebody
  })
test('two pages that opened a minute and a half apart have the pairs in the same places, and in no wall',()=>{
  let same=0,far=0,most=0,inWall=0,all=0,beside=0,road=0,through=0
  for(let k=0;k<places.length;k++){
    const pages=[1000,1090].map(from=>{const W=make(k,{look:seen,deal:false,from}),rows=[];while(W.time<1200){W.step();if(W.time>1094)rows.push(new Map(W.t.walkers.map(w=>[w.id,[w.actor.position.x,w.actor.position.z,w.lag(),w.mate?.id,w.onRoad(w.actor.position.x,w.actor.position.z),w.route(W.time)]])))}return rows})
    for(let i=0;i<Math.min(pages[0].length,pages[1].length);i++)for(const [id,a] of pages[0][i])if(a[3]){
      const b=pages[1][i].get(id),A=pages[0][i].get(a[3]),B=pages[1][i].get(a[3]),L=Math.hypot(a[0]-A[0],a[1]-A[1])
      if(a[0]>1e5)continue
      all++;if(k%2&&wall(a[0],a[1]))inWall++;if(L<.3)through++;if(Math.abs(L-.65)<.05)beside++;if(a[4])road++
      if(Math.abs(a[2]-b[2])>.02||Math.hypot(A[0]-B[0],A[1]-B[1])>.03)continue // one of the two was held up by the traffic of its own page
      same++;const d=Math.hypot(a[0]-b[0],a[1]-b[1]);most=Math.max(most,d);if(d>.1)far++
    }
  }
  const say=JSON.stringify({all,same,far,most,inWall,beside,road,through});if(process.env.SAY)console.log(say)
  assert.ok(same>all/2&&far<same/200,say);assert.ok(inWall<all/500,say)
})
