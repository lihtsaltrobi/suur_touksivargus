// B1982: the heap of a street search (min-heap.js) and the free place on a wall without lists (street-name-rules.js spotOn).
import test from 'node:test'
import assert from 'node:assert/strict'
import {heap} from '../public/min-heap.js'
import {spotOn,SPOT} from '../public/street-name-rules.js'
import {freeRuns} from '../public/shop-sign-rules.js'

const dice=s=>()=>(s=(s*9301+49297)%233280)/233280
test('the heap gives the same keys in the same order as the heap of pairs did, ties and all', () => {
  const a=[],push=(c,k)=>{a.push([c,k]);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}}
  const pop=()=>{const top=a[0],last=a.pop();if(a.length){a[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<a.length&&a[l][0]<a[m][0])m=l;if(r<a.length&&a[r][0]<a[m][0])m=r;if(m===i)break;[a[m],a[i]]=[a[i],a[m]];i=m}}return top}
  const h=heap(),r=dice(3)
  for(let i=0;i<20000;i++){
    if(!a.length||r()<(i<12000?.6:.3)){const c=Math.floor(r()*60)/(i%3+1);push(c,i);h.push(c,i)}
    else{const [c,k]=pop();assert.equal(h.pop(),k);assert.equal(h.cost,c)}
    assert.equal(h.size,a.length)
  }
})
test('a sign finds the same place on its wall as by the lists of free runs', () => {
  const slow=(rects,len,{w,h},{want,ground=0,top=9,stray=SPOT.stray})=>{
    const S=SPOT,ideal=ground+S.ideal,a=S.edge,b=len-S.edge;let best=null,cost=Infinity
    if(b-a<w)return null
    for(let k=0;k<=24;k++)for(let s=k?-1:1;s<2;s+=2){
      const y=ideal+s*k*S.step,off=Math.abs(y-ideal)
      if(off*2>=cost||y-h/2<ground+S.low||y+h/2>Math.min(top-.1,ground+S.high))continue
      for(const [p,q] of freeRuns(rects,a,b,y-h/2-S.gap,y+h/2+S.gap)){
        const p0=p+(p>a?S.gap:0)+w/2,q0=q-(q<b?S.gap:0)-w/2;if(p0>q0)continue
        const u=Math.max(p0,Math.min(q0,want)),d=Math.abs(u-want),c=d+off*2
        if(d<=stray&&c<cost){cost=c;best={u:+u.toFixed(3),y:+y.toFixed(3),cost:c}}
      }
    }
    return best
  }
  const r=dice(11);let found=0,moved=0
  for(let i=0;i<3000;i++){
    // On a grid of half metres, so that two runs are often as good.
    const g=n=>Math.floor(r()*n*2)/2,len=3+g(12),rects=Array.from({length:i%9},()=>{const u=g(len),y=1+g(4);return [u,u+.5+g(2),y,y+.5+g(2)]})
    const size={w:.5+g(1),h:.3+g(1)/2},how={want:g(len),ground:g(1),top:4+g(4)}
    const p=spotOn(rects,len,size,how);assert.deepEqual(p,slow(rects,len,size,how));if(p){found++;if(p.cost>0)moved++}
  }
  assert.ok(found>1500&&moved>500,found+' '+moved)
})
